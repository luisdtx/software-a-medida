// Cobros por domiciliación bancaria (adeudo directo SEPA) con Stripe. Explicación para Luis: COBROS.md.
//
//  1. /contratar/ → POST /api/contratar crea una sesión de Stripe Checkout (solo SEPA, modo "payment").
//     El cliente firma la orden de domiciliación (mandato SEPA) una vez y paga la puesta en marcha.
//  2. Stripe avisa a /api/stripe-webhook. Se guarda el cliente en el almacén "clientes" de Netlify Blobs.
//     Un adeudo SEPA tarda unos días en confirmarse: el cliente pasa a "activo" cuando llega el aviso de cobro.
//  3. Cada día a las 9:00 (hora de Madrid), netlify/functions/cobros-diarios.mjs:
//       · el día 1 cobra la cuota del mes a los clientes activos (y si un cliente se activa más tarde,
//         su cuota de ese mes se cobra a las 9:00 del día siguiente);
//       · reintenta a los 7 días los cobros devueltos (2 fallos seguidos → cliente "impagado");
//       · el día 3 envía a Luis el resumen de cobros para hacer las facturas.
//
// Solo se usa Stripe Payments (PaymentIntents con sepa_debit). NI Stripe Billing NI Stripe Invoicing.
// NUNCA se cobra dos veces lo mismo: cada cobro tiene una clave fija por cliente y mes, el registro se
// crea antes de llamar a Stripe ("solo si no existe") y Stripe recibe una clave de idempotencia.
//
// Claves secretas (en Netlify, nunca en el código):
//   STRIPE_SECRET_KEY      sk_test_… (pruebas) o sk_live_… (real)
//   STRIPE_WEBHOOK_SECRET  whsec_… del webhook creado en Stripe
//   ADMIN_CLAVE            contraseña de /admin/cobros/ (16 caracteres o más)
//   BREVO_API_KEY          para los emails (netlify/lib/email.mjs)
// Con claves de prueba (sk_test_) todo se guarda en almacenes aparte ("clientes-prueba", "cobros-prueba"),
// así los clientes de prueba nunca se mezclan con los reales.
import crypto from 'node:crypto';
import Stripe from 'stripe';
import { getStore } from '@netlify/blobs';
import cfg from '../generado/config.mjs';
import { enviarEmail, emailAvisos, esc, botonEmail } from './email.mjs';

/** Planes y precios (de sitio.yaml, con IVA, en céntimos). */
export const PLANES = cfg.planes;
export const DIAS_REINTENTO = 7;
const INTENTOS_MAX = 2;          // 1 cobro + 1 reintento; si los dos fallan → "impagado"
const ERRORES_MAX = 3;           // fallos técnicos (no del banco) antes de dejarlo para Luis
const CREANDO_CADUCA_MIN = 15;   // un cobro "creando" más antiguo se revisa en la siguiente ejecución

/** Reloj (las pruebas locales lo cambian para simular el día 1, el día 3…). */
export const tiempo = { ahora: () => new Date() };
const isoAhora = () => tiempo.ahora().toISOString();

// ---------------------------------------------------------------- Stripe
export const modoPrueba = () => /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY ?? '');
let clienteStripe = null;
export function stripe() {
  const clave = process.env.STRIPE_SECRET_KEY;
  if (!clave) return null;
  if (!clienteStripe) {
    const op = { maxNetworkRetries: 2, timeout: 20_000 };
    // Solo para las pruebas locales (y solo con claves de prueba): un Stripe simulado en este ordenador.
    const sim = process.env.COBROS_SIMULACION_STRIPE_URL;
    if (sim && modoPrueba()) {
      const u = new URL(sim);
      Object.assign(op, { host: u.hostname, port: Number(u.port), protocol: u.protocol.replace(':', '') });
    }
    clienteStripe = new Stripe(clave, op);
  }
  return clienteStripe;
}

// ---------------------------------------------------------------- Almacenes (Netlify Blobs)
const sufijo = () => (modoPrueba() ? '-prueba' : '');
const almacen = (nombre) => getStore({ name: nombre + sufijo(), consistency: 'strong' });
export const almacenClientes = () => almacen('clientes');
export const almacenCobros = () => almacen('cobros');
const almacenLimites = () => getStore({ name: 'cobros-limites', consistency: 'strong' });

/**
 * Lee, cambia y guarda un registro sin pisar un cambio hecho a la vez (por ejemplo, el aviso de Stripe
 * llegando mientras se crea el cobro). `cambio(registro|null)` devuelve el registro nuevo, o null si no
 * hay nada que cambiar. Si el registro no existe, solo se crea si nadie lo ha creado antes.
 */
async function actualizar(store, clave, cambio) {
  for (let i = 0; i < 8; i++) {
    const actual = await store.getWithMetadata(clave, { type: 'json' });
    const antes = actual?.data ?? null;
    const nuevo = cambio(antes ? structuredClone(antes) : null);
    if (!nuevo) return { antes, despues: antes, cambiado: false };
    const res = actual
      ? await store.setJSON(clave, nuevo, { onlyIfMatch: actual.etag })
      : await store.setJSON(clave, nuevo, { onlyIfNew: true });
    if (res.modified) return { antes, despues: nuevo, cambiado: true };
    await new Promise((r) => setTimeout(r, 40 * (i + 1)));
  }
  throw new Error(`No se pudo guardar "${clave}": demasiados cambios a la vez`);
}

async function leerTodos(store, prefijo) {
  const { blobs } = await store.list(prefijo ? { prefix: prefijo } : undefined);
  const datos = await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' })));
  return datos.filter(Boolean);
}
export const leerCliente = (id) => almacenClientes().get(id, { type: 'json' });
export const listarClientes = () => leerTodos(almacenClientes());
export const listarCobrosDelMes = (ym) => leerTodos(almacenCobros(), `${ym}/`);

// ---------------------------------------------------------------- Utilidades
export const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
export const eur = (centimos) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(centimos / 100);
const idDe = (x) => (typeof x === 'string' ? x : x?.id ?? null);
const web = () => cfg.dominio || process.env.URL || '';

/** Fecha y hora en Madrid: { ymd: "2027-01-03", ym: "2027-01", dia: 3, hora: 9 } */
export function fechaMadrid(d = tiempo.ahora()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).filter((x) => x.type !== 'literal').map((x) => [x.type, x.value]),
  );
  return { ymd: `${p.year}-${p.month}-${p.day}`, ym: `${p.year}-${p.month}`, dia: Number(p.day), hora: Number(p.hour) };
}
export const sumarDias = (ymd, n) => new Date(Date.parse(`${ymd}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const mesAnterior = (ym) => {
  const [a, m] = ym.split('-').map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
};
const mesLargo = (ym) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const diaLargo = (ymd) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const concepto = (c) => (c.tipo === 'puesta' ? 'la puesta en marcha' : `la cuota de ${mesLargo(c.mes)}`);
const Concepto = (c) => (c.tipo === 'puesta' ? 'Puesta en marcha' : `Cuota de ${mesLargo(c.mes)}`);

/** Valida un NIF, NIE o CIF español (con su letra o dígito de control). Devuelve el número limpio o null. */
export function validarNif(valor) {
  const v = String(valor ?? '').toUpperCase().replace(/[\s.\-/]/g, '').replace(/^ES/, '');
  const letras = 'TRWAGMYFPDXBNJZSQVHLCKE';
  let m = /^(\d{8})([A-Z])$/.exec(v);                                    // DNI
  if (m) return letras[Number(m[1]) % 23] === m[2] ? v : null;
  m = /^([XYZ])(\d{7})([A-Z])$/.exec(v);                                // NIE
  if (m) return letras[Number('XYZ'.indexOf(m[1]) + m[2]) % 23] === m[3] ? v : null;
  m = /^([KLM])(\d{7})([A-Z])$/.exec(v);                                // NIF especiales
  if (m) return letras[Number(m[2]) % 23] === m[3] ? v : null;
  m = /^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/.exec(v);               // CIF (sociedades)
  if (m) {
    const d = m[2].split('').map(Number);
    let suma = 0;
    d.forEach((n, i) => { suma += i % 2 === 0 ? Math.floor((n * 2) / 10) + ((n * 2) % 10) : n; });
    const control = (10 - (suma % 10)) % 10;
    return m[3] === String(control) || m[3] === 'JABCDEFGHI'[control] ? v : null;
  }
  return null;
}

/** Límite sencillo por IP y día (para que nadie pruebe contraseñas o cree cientos de sesiones). */
export async function dentroDelLimite(ip, accion, max, sumar = true) {
  const k = `${accion}/${hash(ip || 'desconocida')}/${fechaMadrid().ymd}`;
  const s = almacenLimites();
  const n = (await s.get(k, { type: 'json' }))?.n ?? 0;
  if (n >= max) return false;
  if (sumar) await s.setJSON(k, { n: n + 1 });
  return true;
}
async function limpiarLimites() {
  const s = almacenLimites();
  const hoy = fechaMadrid().ymd;
  const { blobs } = await s.list();
  await Promise.all(blobs.filter((b) => !b.key.endsWith(hoy)).map((b) => s.delete(b.key)));
}

// ---------------------------------------------------------------- 1. Contratar (Stripe Checkout)
/**
 * Crea la sesión de Stripe Checkout: solo adeudo SEPA, cobra la puesta en marcha (con IVA)
 * y guarda la domiciliación para las cuotas (setup_future_usage: off_session).
 */
export async function crearSesionContratacion(d, base = web()) {
  const plan = PLANES[d.plan];
  const ahora = isoAhora();
  return stripe().checkout.sessions.create({
    mode: 'payment',
    allowed_payment_method_types: ['sepa_debit'],   // solo adeudo SEPA (antes se llamaba payment_method_types)
    customer_creation: 'always',
    customer_email: d.email,
    billing_address_collection: 'required',
    locale: 'es',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'eur',
        unit_amount: plan.puesta_centimos,
        product_data: {
          name: `Puesta en marcha · ${plan.nombre}`,
          description: `Pago único, IVA (${cfg.iva} %) incluido. Después, cuota de ${eur(plan.cuota_centimos)} al mes (IVA incluido).`,
        },
      },
    }],
    payment_intent_data: {
      setup_future_usage: 'off_session',
      description: `Puesta en marcha · ${d.negocio}`,
      metadata: { tipo: 'puesta', plan: d.plan, nif: d.nif },
    },
    metadata: {
      plan: d.plan, negocio: d.negocio, nif: d.nif, email: d.email,
      telefono: d.telefono ?? '', sector: d.sector ?? '', acepto_condiciones: ahora,
    },
    custom_text: {
      submit: {
        message: `Hoy se domicilia la puesta en marcha (${eur(plan.puesta_centimos)}). A partir del mes siguiente, la cuota de ${eur(plan.cuota_centimos)} se cobra por domiciliación el día 1 de cada mes. IVA incluido. Sin permanencia.`,
      },
    },
    success_url: `${base}/contratar/gracias/?s={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/contratar/?plan=${encodeURIComponent(d.plan)}&cancelado=1`,
  });
}

// ---------------------------------------------------------------- 2. Avisos de Stripe (webhook)
const ESTADO_PI = { succeeded: 'pagado', processing: 'procesando', requires_payment_method: 'fallido', canceled: 'fallido' };
const estadoDePi = (pi) => ESTADO_PI[pi.status] ?? 'procesando';
const FINALES = ['pagado', 'fallido'];
const clavePuesta = (pi) => `${fechaMadrid(new Date(pi.created * 1000)).ym}/puesta-${idDe(pi.customer)}`;
const claveDePi = (pi) => pi.metadata?.clave || clavePuesta(pi);

/** Atiende un aviso (evento) de Stripe ya verificado. */
export async function procesarEvento(evento) {
  if (evento.livemode === modoPrueba()) {
    console.warn(`Aviso de Stripe ${evento.id} ignorado: es ${evento.livemode ? 'real' : 'de prueba'} y las claves no`);
    return 'ignorado';
  }
  const o = evento.data?.object ?? {};
  switch (evento.type) {
    case 'checkout.session.completed': {
      if (o.mode !== 'payment' || !PLANES[o.metadata?.plan] || !o.payment_intent) return 'ignorado';
      const pi = await stripe().paymentIntents.retrieve(idDe(o.payment_intent));
      await registrarAlta(o, pi);
      await registrarResultado(clavePuesta(pi), pi);
      return 'alta';
    }
    case 'payment_intent.succeeded':
    case 'payment_intent.payment_failed': {
      if (!['puesta', 'cuota'].includes(o.metadata?.tipo) || !o.customer) return 'ignorado';
      if (o.metadata.tipo === 'puesta' && !o.metadata.clave && !(await leerCliente(idDe(o.customer)))) {
        // El aviso del cobro ha llegado antes que el de la contratación: se registra el alta ahora.
        const { data } = await stripe().checkout.sessions.list({ payment_intent: o.id, limit: 1 });
        if (data[0]) await registrarAlta(data[0], o);
      }
      await registrarResultado(claveDePi(o), o);
      return evento.type === 'payment_intent.succeeded' ? 'pagado' : 'fallido';
    }
    default:
      return 'ignorado';
  }
}

const direccionTexto = (a) =>
  a ? [a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.state, a.country].filter(Boolean).join(', ') : '';

function nuevoCobro({ clave, tipo, mes, cliente, importe, base }) {
  const ahora = isoAhora();
  return {
    clave, tipo, mes, cliente: cliente.id, negocio: cliente.negocio, nif: cliente.nif, plan: cliente.plan,
    importe, base, iva: importe - base, estado: 'creando', intentos: [], reintentoEl: null, creado: ahora, actualizado: ahora,
  };
}

/** Guarda el cliente nuevo (estado "pendiente" hasta que se confirme el cobro de la puesta en marcha). */
async function registrarAlta(sesion, pi) {
  const id = idDe(sesion.customer) ?? idDe(pi.customer);
  const m = sesion.metadata ?? {};
  if (!id || !PLANES[m.plan]) return;
  const cd = sesion.customer_details ?? {};
  const cliente = {
    id, plan: m.plan, negocio: m.negocio ?? '', nif: m.nif ?? '', email: m.email || cd.email || '',
    telefono: m.telefono ?? '', sector: m.sector ?? '', titular: cd.name ?? '', direccion: direccionTexto(cd.address),
    metodoPago: idDe(pi.payment_method), estado: 'pendiente', alta: isoAhora(), activoDesde: null, baja: null,
    sesion: sesion.id, aceptoCondiciones: m.acepto_condiciones ?? null,
  };
  const alta = await actualizar(almacenClientes(), id, (antes) => (antes ? null : cliente));
  const clave = clavePuesta(pi);
  await actualizar(almacenCobros(), clave, (antes) => antes ? null : nuevoCobro({
    clave, tipo: 'puesta', mes: clave.slice(0, 7), cliente, importe: pi.amount,
    base: Math.round(PLANES[m.plan].puesta_sin_iva * 100),
  }));
  if (!alta.cambiado) return;

  // Para que Luis lo reconozca en el panel de Stripe (no cambia nada del cobro).
  await stripe().customers.update(id, { description: cliente.negocio, metadata: { nif: cliente.nif, plan: cliente.plan, sector: cliente.sector } })
    .catch((e) => console.warn('No se pudo poner el nombre del negocio en Stripe:', e.message));
  const plan = PLANES[m.plan];
  await enviarEmail({
    para: emailAvisos(),
    asunto: `Nuevo cliente: ${cliente.negocio}`,
    html: `<p><strong>${esc(cliente.negocio)}</strong> ha contratado el ${esc(plan.nombre.toLowerCase())}.</p>
      <ul><li>NIF/CIF: ${esc(cliente.nif)}</li><li>Email: ${esc(cliente.email)}</li><li>Teléfono: ${esc(cliente.telefono || '—')}</li>
      <li>Sector: ${esc(cliente.sector || '—')}</li><li>Titular de la cuenta: ${esc(cliente.titular || '—')}</li><li>Dirección: ${esc(cliente.direccion || '—')}</li></ul>
      <p>La puesta en marcha (${eur(pi.amount)}, IVA incluido) se está cobrando por domiciliación: tarda unos días en confirmarse. Te avisaremos.</p>
      ${botonEmail(`${web()}/admin/cobros/`, 'Ver clientes y cobros')}`,
  });
  await enviarEmail({
    para: cliente.email,
    asunto: 'Hemos recibido tu contratación',
    html: `<p>Hola:</p><p>Gracias por confiar en nosotros. Hemos recibido la contratación de tu programa para <strong>${esc(cliente.negocio)}</strong> y tu orden de domiciliación.</p>
      <ul><li><strong>Puesta en marcha:</strong> ${eur(pi.amount)} (IVA incluido). Se cargará en tu cuenta en los próximos días.</li>
      <li><strong>Cuota:</strong> ${eur(plan.cuota_centimos)} al mes (IVA incluido), por domiciliación el día 1 de cada mes, a partir del mes que viene.</li></ul>
      <p>Stripe, la plataforma con la que cobramos, te enviará también el justificante de la orden de domiciliación.</p>
      <p>Te escribimos muy pronto para empezar con tu programa. Si tienes cualquier duda, responde a este email.</p>`,
  });
}

/** Recalcula el estado de un cobro a partir de sus intentos. */
function recalcular(c, hoy) {
  const pagado = c.intentos.some((i) => i.estado === 'pagado');
  const enCurso = c.intentos.some((i) => i.estado === 'procesando');
  const fallos = c.intentos.filter((i) => i.estado === 'fallido').length;
  if (pagado) { c.estado = 'pagado'; c.reintentoEl = null; }
  else if (enCurso) c.estado = 'procesando';
  else if (fallos >= INTENTOS_MAX) { c.estado = 'impagado'; c.reintentoEl = null; }
  else if (fallos > 0) { c.estado = 'fallido'; c.reintentoEl ??= sumarDias(hoy, DIAS_REINTENTO); }
}

/** Apunta en el cobro lo que ha pasado con un PaymentIntent y hace lo que toque (emails, estado del cliente). */
export async function registrarResultado(clave, pi) {
  const estado = estadoDePi(pi);
  const err = pi.last_payment_error;
  const ahora = isoAhora(), hoy = fechaMadrid().ymd;
  const res = await actualizar(almacenCobros(), clave, (c) => {
    if (!c) { console.error(`Cobro "${clave}" no encontrado para ${pi.id}`); return null; }
    let i = c.intentos.find((x) => x.pi === pi.id);
    if (i && (i.estado === estado || FINALES.includes(i.estado))) return null;   // ya apuntado
    if (!i) { i = { pi: pi.id, fecha: ahora }; c.intentos.push(i); }
    i.estado = estado;
    if (estado === 'fallido' && err) i.motivo = { codigo: err.code ?? err.decline_code ?? '', texto: err.message ?? '' };
    delete c.error;
    recalcular(c, hoy);
    c.actualizado = ahora;
    return c;
  });
  if (res.cambiado && res.antes?.estado !== res.despues.estado) await efectos(res.antes, res.despues);
  return res.despues;
}

const MOTIVOS = {
  insufficient_funds: 'no había saldo suficiente en la cuenta',
  account_closed: 'la cuenta está cerrada',
  bank_account_restricted: 'la cuenta no admite adeudos domiciliados',
  debit_not_authorized: 'el banco indica que la domiciliación no está autorizada',
  debit_authorization_not_match: 'el banco indica que la domiciliación no está autorizada',
  invalid_account_number: 'el número de cuenta no es válido',
  no_account: 'la cuenta no existe',
  incorrect_account_holder_name: 'el titular de la cuenta no coincide',
  refer_to_customer: 'el banco ha devuelto el recibo',
};
const motivoTexto = (c) => {
  const m = [...c.intentos].reverse().find((i) => i.motivo)?.motivo;
  return m ? MOTIVOS[m.codigo] ?? 'el banco ha devuelto el recibo' : 'el banco ha devuelto el recibo';
};

async function efectos(antes, c) {
  const cli = await leerCliente(c.cliente);
  const negocio = esc(cli?.negocio ?? c.negocio);
  const admin = botonEmail(`${web()}/admin/cobros/`, 'Ver clientes y cobros');
  if (c.estado === 'pagado') {
    if (c.tipo === 'puesta') {
      await actualizar(almacenClientes(), c.cliente, (r) => r && r.estado === 'pendiente' ? { ...r, estado: 'activo', activoDesde: isoAhora() } : null);
      const altaEsteMes = cli?.alta && fechaMadrid(new Date(cli.alta)).ym === fechaMadrid().ym;
      await enviarEmail({ para: emailAvisos(), asunto: `Cobro confirmado: puesta en marcha de ${cli?.negocio ?? c.negocio}`,
        html: `<p>Se ha confirmado el cobro de la puesta en marcha de <strong>${negocio}</strong> (${eur(c.importe)}, IVA incluido). El cliente ya está activo: ${altaEsteMes ? 'su primera cuota se cobrará el día 1 del mes que viene' : `la cuota de este mes se le cobrará ${fechaMadrid().hora < 9 ? 'hoy' : 'mañana'} a las 9:00`}.</p>${admin}` });
    } else if (c.intentos.length > 1) {
      await enviarEmail({ para: emailAvisos(), asunto: `Reintento cobrado: ${cli?.negocio ?? c.negocio}`,
        html: `<p>El reintento de ${esc(concepto(c))} de <strong>${negocio}</strong> (${eur(c.importe)}) se ha cobrado bien.</p>${admin}` });
    }
  } else if (c.estado === 'fallido') {
    const cuando = diaLargo(c.reintentoEl);
    await enviarEmail({ para: emailAvisos(), asunto: `Cobro devuelto: ${cli?.negocio ?? c.negocio}`,
      html: `<p>No se ha podido cobrar ${esc(concepto(c))} de <strong>${negocio}</strong> (${eur(c.importe)}). Motivo: ${esc(motivoTexto(c))}.</p>
        <p>Le hemos escrito y se reintentará el ${esc(cuando)}.</p>${admin}` });
    if (cli?.email) await enviarEmail({ para: cli.email, asunto: `No hemos podido cobrar ${concepto(c)}`,
      html: `<p>Hola:</p><p>No hemos podido cobrar ${esc(concepto(c))} de tu programa (${eur(c.importe)}, IVA incluido): ${esc(motivoTexto(c))}.</p>
        <p>Lo volveremos a intentar el <strong>${esc(cuando)}</strong>. No tienes que hacer nada si ese día hay saldo en la cuenta. Si has cambiado de cuenta o necesitas algo, responde a este email.</p>` });
  } else if (c.estado === 'impagado') {
    await actualizar(almacenClientes(), c.cliente, (r) => r && ['activo', 'pendiente'].includes(r.estado) ? { ...r, estado: 'impagado', impagadoDesde: isoAhora() } : null);
    await enviarEmail({ para: emailAvisos(), asunto: `Impagado: ${cli?.negocio ?? c.negocio}`,
      html: `<p>${esc(Concepto(c))} de <strong>${negocio}</strong> (${eur(c.importe)}) ha fallado dos veces seguidas. El cliente queda como <strong>impagado</strong> y no se le cobrarán más cuotas hasta que lo reactives.</p>
        <p>Motivo del último intento: ${esc(motivoTexto(c))}. Le hemos escrito para que se ponga en contacto contigo.</p>${admin}` });
    if (cli?.email) await enviarEmail({ para: cli.email, asunto: `Tienes un pago pendiente`,
      html: `<p>Hola:</p><p>Hemos intentado cobrar dos veces ${esc(concepto(c))} de tu programa (${eur(c.importe)}, IVA incluido) y el banco lo ha devuelto: ${esc(motivoTexto(c))}.</p>
        <p>Responde a este email y lo solucionamos. Mientras el pago esté pendiente, tu programa puede pasar a modo solo lectura: podrás ver y descargar tus datos, pero no guardar cambios.</p>` });
  }
}

// ---------------------------------------------------------------- 3. Cobros del día (función programada)
/**
 * Lanza un intento de cobro en Stripe. Si `comprobarAntes`, primero mira si Stripe ya tiene ese intento
 * (por si una ejecución anterior se cortó después de cobrar): así nunca se cobra dos veces.
 */
async function lanzarCobro(c, n, { comprobarAntes = false } = {}) {
  const cli = await leerCliente(c.cliente);
  if (!cli) { console.error(`Cobro ${c.clave}: el cliente ya no existe`); return null; }
  if (comprobarAntes) {
    const desde = Math.floor(Date.parse(c.creado) / 1000) - 3600;
    const { data } = await stripe().paymentIntents.list({ customer: c.cliente, created: { gte: desde }, limit: 100 });
    const ya = data.find((p) => p.metadata?.clave === c.clave && p.metadata?.intento === String(n));
    if (ya) return registrarResultado(c.clave, ya);
  }
  try {
    const pi = await stripe().paymentIntents.create({
      amount: c.importe,
      currency: 'eur',
      customer: c.cliente,
      payment_method: cli.metodoPago,
      allowed_payment_method_types: ['sepa_debit'],   // solo adeudo SEPA (antes se llamaba payment_method_types)
      off_session: true,
      confirm: true,
      description: `${Concepto(c)} · ${cli.negocio}`,
      metadata: { tipo: c.tipo, clave: c.clave, intento: String(n), plan: c.plan, nif: cli.nif },
    }, { idempotencyKey: `${c.tipo}-${c.cliente}-${c.mes}-${n}` });
    return await registrarResultado(c.clave, pi);
  } catch (e) {
    const pi = e?.raw?.payment_intent ?? e?.payment_intent;
    if (pi?.id) return registrarResultado(c.clave, pi);     // Stripe o el banco lo han rechazado al momento
    // Fallo técnico (no del banco del cliente): no se ha cobrado nada. Se vuelve a intentar mañana.
    const hoy = fechaMadrid().ymd;
    const { despues } = await actualizar(almacenCobros(), c.clave, (r) => {
      if (!r) return null;
      const veces = (r.error?.veces ?? 0) + 1;
      r.error = { fecha: isoAhora(), mensaje: String(e?.message ?? e).slice(0, 300), intento: n, veces };
      if (r.estado === 'creando') r.estado = 'error';
      if (r.estado === 'fallido') r.reintentoEl = veces < ERRORES_MAX ? sumarDias(hoy, 1) : null;
      r.actualizado = isoAhora();
      return r;
    });
    console.error(`Cobro ${c.clave}: error técnico: ${e?.message ?? e}`);
    const seguira = (despues?.error?.veces ?? ERRORES_MAX) < ERRORES_MAX;
    await enviarEmail({ para: emailAvisos(), asunto: `Error técnico al cobrar a ${cli.negocio}`,
      html: `<p>No se ha podido lanzar el cobro de ${esc(concepto(c))} de <strong>${esc(cli.negocio)}</strong>. No se le ha cobrado nada.</p>
        <p>Error: ${esc(String(e?.message ?? e).slice(0, 300))}</p>
        <p>${seguira ? 'Se volverá a intentar mañana a las 9:00.' : 'Ha fallado ya varias veces: no se volverá a intentar solo. Revísalo en Stripe o escríbenos.'}</p>
        ${botonEmail(`${web()}/admin/cobros/`, 'Ver clientes y cobros')}` });
    return despues;
  }
}

/** Cobra la cuota de un mes a un cliente. Devuelve null si ese mes ya tenía su cobro (nunca cobra dos veces). */
export async function cobrarCuota(cli, ym) {
  const plan = PLANES[cli.plan];
  if (!plan || !cli.metodoPago) { console.error(`Cliente ${cli.id} sin plan o sin domiciliación`); return null; }
  const clave = `${ym}/cuota-${cli.id}`;
  const c = nuevoCobro({ clave, tipo: 'cuota', mes: ym, cliente: cli, importe: plan.cuota_centimos, base: Math.round(plan.cuota_sin_iva * 100) });
  const { cambiado } = await actualizar(almacenCobros(), clave, (r) => (r ? null : c));
  if (!cambiado) return null;
  return lanzarCobro(c, 1);
}

/**
 * Lo que se hace cada día a las 9:00 de Madrid. La función programada se ejecuta a las 7:00 y a las 8:00 UTC
 * (las 9:00 de Madrid en verano y en invierno) y solo trabaja en la que cae a las 9:00.
 */
export async function ejecutarDiario({ comprobarHora = true } = {}) {
  const f = fechaMadrid();
  if (comprobarHora && f.hora !== 9) return { omitido: 'no son las 9:00 en Madrid' };
  if (!stripe()) { console.error('Cobros: falta STRIPE_SECRET_KEY en Netlify'); return { error: 'sin_stripe' }; }
  const fin = Date.now() + 22_000;   // las funciones programadas de Netlify cortan a los 30 s
  const r = { cuotas: 0, reintentos: 0, revisados: 0, pendientes: 0, resumen: false };
  const clientes = new Map((await listarClientes()).map((c) => [c.id, c]));
  const cobros = [...(await listarCobrosDelMes(mesAnterior(f.ym))), ...(await listarCobrosDelMes(f.ym))];
  const existe = new Set(cobros.map((c) => c.clave));
  const cobrable = (c) => ['activo', 'pendiente'].includes(clientes.get(c.cliente)?.estado);

  // 1. Cobros que se quedaron a medias (corte de la ejecución anterior o fallo técnico)
  for (const c of cobros) {
    const aMedias = (c.estado === 'creando' && Date.parse(c.creado) < tiempo.ahora().getTime() - CREANDO_CADUCA_MIN * 6e4)
      || (c.estado === 'error' && (c.error?.veces ?? 0) < ERRORES_MAX);
    if (!aMedias || !cobrable(c)) continue;
    if (Date.now() > fin) { r.pendientes++; continue; }
    await lanzarCobro(c, 1, { comprobarAntes: true });
    r.revisados++;
  }
  // 2. Cuota del mes a cada cliente activo dado de alta en un mes anterior
  for (const cli of clientes.values()) {
    if (cli.estado !== 'activo' || fechaMadrid(new Date(cli.alta)).ym >= f.ym || existe.has(`${f.ym}/cuota-${cli.id}`)) continue;
    if (Date.now() > fin) { r.pendientes++; continue; }
    if (await cobrarCuota(cli, f.ym)) r.cuotas++;
  }
  // 3. Reintentos (7 días después de un cobro devuelto)
  for (const c of cobros) {
    if (c.estado !== 'fallido' || !c.reintentoEl || c.reintentoEl > f.ymd || !cobrable(c)) continue;
    if (Date.now() > fin) { r.pendientes++; continue; }
    const n = c.intentos.length + 1;
    const { cambiado, despues } = await actualizar(almacenCobros(), c.clave, (x) =>
      x?.estado === 'fallido' && x.reintentoEl && x.reintentoEl <= f.ymd ? { ...x, reintentoEl: null, actualizado: isoAhora() } : null);
    if (!cambiado) continue;
    await lanzarCobro(despues, n, { comprobarAntes: true });
    r.reintentos++;
  }
  if (r.pendientes) console.error(`Cobros: ${r.pendientes} cobros quedan para mañana (no ha dado tiempo)`);
  // 4. Resumen para facturar: el día 3 (o el primer día después, si ese día no se pudo enviar)
  if (f.dia >= 3) r.resumen = await enviarResumen(f);
  await limpiarLimites().catch(() => {});
  return r;
}

/** Email a Luis con los cobros para hacer las facturas (Stripe no hace facturas). Una vez al mes. */
async function enviarResumen(f) {
  const s = almacenCobros();
  const marca = `resumenes/${f.ym}`;
  if (await s.get(marca)) return false;
  const todos = [...(await listarCobrosDelMes(mesAnterior(f.ym))), ...(await listarCobrosDelMes(f.ym))]
    .filter((c) => c.estado !== 'creando');
  const clientes = new Map((await listarClientes()).map((c) => [c.id, c]));
  const nuevos = todos.filter((c) => !c.resumen).sort((a, b) => a.creado.localeCompare(b.creado));
  const incidencias = todos.filter((c) => c.resumen && ['fallido', 'impagado', 'error'].includes(c.estado));
  const ESTADOS = { procesando: 'En curso (se confirma en unos días)', pagado: 'Cobrado', fallido: 'Devuelto (se reintentará)', impagado: 'Impagado', error: 'Error técnico' };
  const celda = 'style="border:1px solid #E4DDD2;padding:6px 8px;text-align:left;vertical-align:top"';
  const tabla = (filas) => `<table style="border-collapse:collapse;font-size:14px"><thead><tr>${['Fecha', 'Cliente', 'NIF/CIF', 'Concepto', 'Base', 'IVA', 'Total', 'Estado'].map((t) => `<th ${celda}>${t}</th>`).join('')}</tr></thead><tbody>
    ${filas.map((c) => {
      const cli = clientes.get(c.cliente);
      return `<tr><td ${celda}>${esc(new Date(c.creado).toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }))}</td>
        <td ${celda}><strong>${esc(cli?.negocio ?? c.negocio)}</strong><br><span style="color:#5F574C">${esc(cli?.direccion ?? '')}</span></td>
        <td ${celda}>${esc(c.nif)}</td><td ${celda}>${esc(Concepto(c))}</td><td ${celda}>${eur(c.base)}</td><td ${celda}>${eur(c.iva)}</td>
        <td ${celda}><strong>${eur(c.importe)}</strong></td><td ${celda}>${esc(ESTADOS[c.estado] ?? c.estado)}</td></tr>`;
    }).join('')}</tbody></table>`;
  const total = nuevos.reduce((t, c) => t + c.importe, 0);
  const envio = await enviarEmail({
    para: emailAvisos(),
    asunto: `Cobros para facturar · ${mesLargo(f.ym)}`,
    html: `<p>Hola, Luis:</p><p>Estos son los cobros desde el último resumen, para que hagas sus facturas con tu programa de facturación (Stripe no hace facturas).</p>
      ${nuevos.length ? `${tabla(nuevos)}<p>Total: <strong>${eur(total)}</strong> (IVA incluido) en ${nuevos.length} cobro${nuevos.length === 1 ? '' : 's'}.</p>` : '<p>No hay cobros nuevos.</p>'}
      ${incidencias.length ? `<p><strong>Cobros de resúmenes anteriores que siguen sin cobrarse:</strong></p>${tabla(incidencias)}` : ''}
      <p style="color:#5F574C;font-size:14px">Los adeudos SEPA tardan unos días en confirmarse: los que salen "en curso" pueden devolverse todavía. Si alguno se devuelve, te llegará un aviso.</p>
      ${botonEmail(`${web()}/admin/cobros/`, 'Ver clientes y cobros')}`,
  });
  if (envio.error) return false;
  await s.setJSON(marca, { enviado: isoAhora(), cobros: nuevos.length });
  await Promise.all(nuevos.map((c) => actualizar(s, c.clave, (x) => (x && !x.resumen ? { ...x, resumen: f.ym } : null))));
  return true;
}

// ---------------------------------------------------------------- 4. Panel /admin/cobros/
/** Comprueba la contraseña del panel (cabecera x-admin-clave). Devuelve una respuesta de error o null si vale. */
export async function rechazoAdmin(req, ip) {
  const clave = process.env.ADMIN_CLAVE ?? '';
  if (clave.length < 16) return json({ error: 'sin_configurar' }, 503);
  if (!(await dentroDelLimite(ip, 'admin-fallos', 10, false))) return json({ error: 'demasiados' }, 429);
  const dada = req.headers.get('x-admin-clave') ?? '';
  const ok = crypto.timingSafeEqual(Buffer.from(hash(dada)), Buffer.from(hash(clave)));
  if (ok) return null;
  await dentroDelLimite(ip, 'admin-fallos', 10);
  return json({ error: 'clave' }, 401);
}

/** Clientes con sus cobros, para el panel. */
export async function estadoAdmin() {
  const s = almacenCobros();
  const { blobs } = await s.list();
  const cobros = (await Promise.all(blobs.filter((b) => /^\d{4}-\d{2}\//.test(b.key)).map((b) => s.get(b.key, { type: 'json' })))).filter(Boolean);
  const clientes = (await listarClientes()).sort((a, b) => b.alta.localeCompare(a.alta));
  return {
    modo: modoPrueba() ? 'prueba' : 'real',
    planes: PLANES,
    clientes: clientes.map((c) => ({
      ...c,
      cobros: cobros.filter((x) => x.cliente === c.id).sort((a, b) => b.creado.localeCompare(a.creado))
        .map(({ clave, tipo, mes, importe, estado, intentos, reintentoEl, creado, error }) => ({
          clave, concepto: Concepto({ tipo, mes }), importe, estado, reintentoEl, creado, intentos: intentos.length, error: error?.mensaje ?? null,
        })),
    })),
  };
}

/** Baja: deja de cobrarse a partir del mes siguiente (lo ya cobrado no se toca). */
export async function darDeBaja(id) {
  const { cambiado, despues } = await actualizar(almacenClientes(), id, (r) =>
    r && r.estado !== 'baja' ? { ...r, estado: 'baja', estadoAntesDeBaja: r.estado, baja: isoAhora() } : null);
  if (!cambiado) return null;
  if (despues.email) await enviarEmail({ para: despues.email, asunto: 'Confirmamos tu baja',
    html: `<p>Hola:</p><p>Confirmamos la baja de tu programa para <strong>${esc(despues.negocio)}</strong>. No se te cobrarán más cuotas.</p>
      <p>Si quieres una copia de tus datos, responde a este email. Gracias por haber confiado en nosotros.</p>` });
  return despues;
}

/** Vuelve a activar a un cliente (por ejemplo, un impagado que ya ha pagado por otra vía). */
export async function reactivar(id) {
  const { cambiado, despues } = await actualizar(almacenClientes(), id, (r) =>
    r && ['baja', 'impagado'].includes(r.estado)
      ? (r.estado === 'baja' && r.estadoAntesDeBaja === 'pendiente'
        ? { ...r, estado: 'pendiente', reactivado: isoAhora() }
        : { ...r, estado: 'activo', activoDesde: r.activoDesde ?? isoAhora(), reactivado: isoAhora() })
      : null);
  return cambiado ? despues : null;
}
