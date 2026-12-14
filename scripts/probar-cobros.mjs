// Prueba completa de los cobros SIN claves y SIN internet: todo simulado en este ordenador.
//   npm run probar:cobros
// · Stripe: un Stripe falso (servidor local) que recuerda clientes, cobros y claves de idempotencia.
// · Netlify Blobs: el servidor local oficial (@netlify/blobs/server) en una carpeta temporal.
// · Brevo: los emails se capturan, no se envían.
// · El reloj se mueve para simular el día 1, el día 3, los reintentos a los 7 días…
// Opcional: `node scripts/probar-cobros.mjs --stripe-mock http://127.0.0.1:12111` comprueba además que las
// llamadas a Stripe son válidas con stripe-mock (el simulador oficial de la API de Stripe).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import Stripe from 'stripe';
import { BlobsServer } from '@netlify/blobs/server';

const raiz = new URL('..', import.meta.url);
const regenerarConfig = () => execFileSync(process.execPath, [new URL('config-funciones.mjs', import.meta.url).pathname], { stdio: 'ignore' });
const stripeMock = process.argv.includes('--stripe-mock') ? process.argv[process.argv.indexOf('--stripe-mock') + 1] : null;

// ------------------------------------------------------------ Preparación
// 1. Configuración de prueba para las funciones (remitente y email de avisos). Al terminar se regenera la real.
regenerarConfig();
const generado = new URL('netlify/generado/config.mjs', raiz);
const real = (await import(`${generado.href}?real`)).default;
fs.writeFileSync(generado, `export default ${JSON.stringify({ ...real, dominio: 'https://www.ejemplo-pruebas.es', remitente_email: 'hola@ejemplo-pruebas.es', aviso_email: 'luis@ejemplo-pruebas.es' }, null, 2)};\n`);

// 2. Netlify Blobs local
const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'cobros-'));
const blobs = new BlobsServer({ directory: carpeta, token: 'token-local' });
const { port: puertoBlobs } = await blobs.start();
const urlBlobs = `http://127.0.0.1:${puertoBlobs}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ siteID: 'sitio-local', token: 'token-local', edgeURL: urlBlobs, uncachedEdgeURL: urlBlobs })).toString('base64');

// 3. Emails: se capturan las llamadas a Brevo
const emails = [];
const fetchReal = globalThis.fetch;
globalThis.fetch = async (url, op = {}) => {
  if (String(url).startsWith('https://api.brevo.com/')) {
    assert.equal(op.headers['api-key'], 'xkeysib-simulacion');
    const b = JSON.parse(op.body);
    emails.push({ para: b.to[0].email, asunto: b.subject, html: b.htmlContent, de: b.sender.email });
    return new Response('{"messageId":"simulado"}', { status: 201 });
  }
  return fetchReal(url, op);
};

// 4. Stripe falso
const S = { n: 0, sesiones: new Map(), pis: new Map(), clientes: new Map(), idem: new Map(), llamadas: [], fallarCreacion: null };
const nuevoId = (p) => `${p}_sim${++S.n}`;
function anidar(params) {                     // "a[b][0]=x" → { a: { b: ["x"] } }
  const o = {};
  for (const [k, v] of params) {
    const partes = k.replace(/\]/g, '').split('[');
    let x = o;
    partes.forEach((p, i) => { if (i === partes.length - 1) x[p] = v; else x = x[p] ??= {}; });
  }
  const arreglar = (x) => {
    if (x && typeof x === 'object') {
      for (const k of Object.keys(x)) x[k] = arreglar(x[k]);
      const ks = Object.keys(x);
      if (ks.length && ks.every((k, i) => k === String(i))) return ks.map((k) => x[k]);
    }
    return x;
  };
  return arreglar(o);
}
let ahoraSeg = () => Math.floor(Date.now() / 1000);
const servidorStripe = http.createServer(async (req, res) => {
  let cuerpo = '';
  for await (const t of req) cuerpo += t;
  const url = new URL(req.url, 'http://x');
  const p = anidar(req.method === 'GET' ? url.searchParams : new URLSearchParams(cuerpo));
  const idem = req.headers['idempotency-key'];
  S.llamadas.push({ metodo: req.method, ruta: url.pathname, p, idem });
  const responder = (o, st = 200) => { res.writeHead(st, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (idem && S.idem.has(idem) && req.method === 'POST') return responder(S.idem.get(idem));
  const guardar = (o, st = 200) => { if (idem && req.method === 'POST' && st < 400) S.idem.set(idem, o); return responder(o, st); };
  let m;
  if (req.method === 'POST' && url.pathname === '/v1/checkout/sessions') {
    const id = nuevoId('cs_test');
    const s = { id, object: 'checkout.session', mode: p.mode, url: `https://checkout.stripe.com/c/pay/${id}`, metadata: p.metadata ?? {}, payment_intent: null, customer: null, _p: p };
    S.sesiones.set(id, s);
    return guardar(s);
  }
  if (req.method === 'GET' && url.pathname === '/v1/checkout/sessions') {
    return responder({ object: 'list', data: [...S.sesiones.values()].filter((s) => s.payment_intent === p.payment_intent), has_more: false });
  }
  if ((m = /^\/v1\/payment_intents\/([\w]+)$/.exec(url.pathname)) && req.method === 'GET') {
    return S.pis.has(m[1]) ? responder(S.pis.get(m[1])) : responder({ error: { type: 'invalid_request_error', message: 'No such payment_intent' } }, 404);
  }
  if (req.method === 'GET' && url.pathname === '/v1/payment_intents') {
    const desde = Number(p.created?.gte ?? 0);
    return responder({ object: 'list', data: [...S.pis.values()].filter((x) => x.customer === p.customer && x.created >= desde), has_more: false });
  }
  if (req.method === 'POST' && url.pathname === '/v1/payment_intents') {
    if (S.fallarCreacion === 'tecnico') { S.fallarCreacion = null; return responder({ error: { type: 'invalid_request_error', message: 'Simulación: error técnico' } }, 400); }
    const pi = { id: nuevoId('pi'), object: 'payment_intent', amount: Number(p.amount), currency: p.currency, customer: p.customer, payment_method: p.payment_method,
      status: 'processing', metadata: p.metadata ?? {}, created: ahoraSeg(), last_payment_error: null, _p: p };
    if (S.fallarCreacion === 'banco') {
      S.fallarCreacion = null;
      Object.assign(pi, { status: 'requires_payment_method', last_payment_error: { code: 'account_closed', message: 'The account is closed.' } });
      S.pis.set(pi.id, pi);
      return guardar({ error: { type: 'card_error', code: 'payment_intent_payment_attempt_failed', message: 'The payment attempt failed.', payment_intent: pi } }, 402);
    }
    S.pis.set(pi.id, pi);
    return guardar(pi);
  }
  if ((m = /^\/v1\/customers\/([\w]+)$/.exec(url.pathname)) && req.method === 'POST') {
    const c = S.clientes.get(m[1]) ?? { id: m[1] };
    Object.assign(c, { description: p.description, metadata: p.metadata });
    S.clientes.set(m[1], c);
    return responder(c);
  }
  return responder({ error: { type: 'invalid_request_error', message: `Simulación: ${req.method} ${url.pathname} no implementado` } }, 404);
});
await new Promise((r) => servidorStripe.listen(0, '127.0.0.1', r));

// 5. Claves de prueba (inventadas: no sirven fuera de este ordenador)
Object.assign(process.env, {
  STRIPE_SECRET_KEY: 'sk_test_simulacion',
  STRIPE_WEBHOOK_SECRET: 'whsec_simulacion',
  ADMIN_CLAVE: 'clave-del-panel-de-prueba-123',
  BREVO_API_KEY: 'xkeysib-simulacion',
  COBROS_SIMULACION_STRIPE_URL: stripeMock ?? `http://127.0.0.1:${servidorStripe.address().port}`,
});

const lib = await import('../netlify/lib/cobros.mjs');
const fn = {
  contratar: (await import('../netlify/functions/contratar.mjs')).default,
  webhook: (await import('../netlify/functions/stripe-webhook.mjs')).default,
  diario: (await import('../netlify/functions/cobros-diarios.mjs')).default,
  admin: (await import('../netlify/functions/admin-cobros.mjs')).default,
};
let reloj = new Date();
lib.tiempo.ahora = () => new Date(reloj);
ahoraSeg = () => Math.floor(reloj.getTime() / 1000);
const fijar = (iso) => { reloj = new Date(iso); };
const firmador = new Stripe('sk_test_simulacion');

let ok = 0;
const bien = (t) => { ok++; console.log(`  ✓ ${t}`); };
const seccion = (t) => console.log(`\n${t}`);
const emailsA = (para, desde) => emails.slice(desde).filter((e) => e.para === para);
const LUIS = 'luis@ejemplo-pruebas.es';
const cobro = (clave) => lib.almacenCobros().get(clave, { type: 'json' });
const cliente = (id) => lib.leerCliente(id);
const llamadasPI = () => S.llamadas.filter((l) => l.metodo === 'POST' && l.ruta === '/v1/payment_intents');

async function contratar(campos, { json = false, ip = '10.0.0.1' } = {}) {
  const req = json
    ? new Request('http://local/api/contratar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(campos) })
    : new Request('http://local/api/contratar', { method: 'POST', body: new URLSearchParams(campos) });
  return fn.contratar(req, { ip });
}
async function aviso(tipo, objeto, { firma, livemode = false } = {}) {
  const payload = JSON.stringify({ id: nuevoId('evt'), object: 'event', type: tipo, livemode, created: ahoraSeg(), data: { object: objeto } });
  const cabecera = firma ?? firmador.webhooks.generateTestHeaderString({ payload, secret: 'whsec_simulacion' });
  return fn.webhook(new Request('http://local/api/stripe-webhook', { method: 'POST', headers: { 'stripe-signature': cabecera }, body: payload }));
}
/** Simula que el cliente termina el pago en Stripe: crea cliente, domiciliación y el cobro de la puesta en marcha. */
function completarCheckout(sesionUrl, { titular = 'Ana Pérez', ciudad = 'Zaragoza' } = {}) {
  const s = S.sesiones.get(sesionUrl.split('/').pop());
  const cus = nuevoId('cus'), pm = nuevoId('pm');
  const pi = { id: nuevoId('pi'), object: 'payment_intent', amount: Number(s._p.line_items[0].price_data.unit_amount), currency: 'eur', customer: cus, payment_method: pm,
    status: 'processing', metadata: s._p.payment_intent_data.metadata, created: ahoraSeg(), last_payment_error: null };
  S.pis.set(pi.id, pi);
  Object.assign(s, { payment_intent: pi.id, customer: cus, status: 'complete', payment_status: 'unpaid',
    customer_details: { email: s._p.customer_email, name: titular, address: { line1: 'Calle Mayor 1', postal_code: '50001', city: ciudad, country: 'ES' } } });
  return { s, pi, cus };
}
const resolver = (pi, estado, error = null) => Object.assign(S.pis.get(pi.id ?? pi), { status: estado, last_payment_error: error });
const admin = (metodo, { clave = process.env.ADMIN_CLAVE, cuerpo, ip = '10.0.0.9' } = {}) => fn.admin(
  new Request('http://local/api/admin/cobros', { method: metodo, headers: { 'x-admin-clave': clave, 'content-type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }),
  { ip },
);

try {
  if (stripeMock) {
    // ------------------------------------------------------------ Solo validar las llamadas con stripe-mock
    seccion('Llamadas a Stripe validadas con stripe-mock (simulador oficial)');
    fijar('2027-01-20T09:00:00Z');
    const sesion = await lib.crearSesionContratacion({ plan: 'empresa', negocio: 'Bar La Plaza, S.L.', nif: 'B12345674', email: 'bar@ejemplo.es', telefono: '', sector: 'restauracion' }, 'https://www.ejemplo-pruebas.es');
    assert.match(sesion.id, /^cs_/);
    bien('Checkout (modo payment, solo SEPA, setup_future_usage off_session) aceptado por la API');
    const cli = { id: 'cus_stripemock', plan: 'empresa', negocio: 'Bar', nif: 'B12345674', email: 'bar@ejemplo.es', metodoPago: 'pm_stripemock', estado: 'activo', alta: '2026-12-01T10:00:00Z' };
    await lib.almacenClientes().setJSON(cli.id, cli);
    const c = await lib.cobrarCuota(cli, '2027-01');
    assert.ok(c.intentos.length === 1 && c.intentos[0].pi.startsWith('pi_'), JSON.stringify(c));
    bien('Cobro de la cuota (PaymentIntent off_session con sepa_debit) aceptado por la API');
    console.log(`\nTodo bien: ${ok} comprobaciones.`);
  } else {
    // ------------------------------------------------------------ 1. Contratar
    seccion('1. Formulario de contratación');
    fijar('2027-01-20T09:00:00Z');
    let r = await contratar({ plan: 'empresa', negocio: 'Bar La Plaza, S.L.', nif: 'b-12345674', email: 'Bar@Ejemplo.es', telefono: '600 123 456', sector: 'restauracion', soy_empresa: 'sí', acepto_condiciones: 'sí' });
    assert.equal(r.status, 303);
    const urlEmpresa = r.headers.get('location');
    assert.match(urlEmpresa, /^https:\/\/checkout\.stripe\.com\//);
    bien('El formulario lleva a Stripe Checkout (redirección 303)');
    const p = S.llamadas.findLast((l) => l.ruta === '/v1/checkout/sessions').p;
    assert.equal(p.mode, 'payment');
    assert.deepEqual(p.allowed_payment_method_types, ['sepa_debit']);
    assert.ok(!('payment_method_types' in p));
    assert.equal(p.customer_creation, 'always');
    assert.equal(p.payment_intent_data.setup_future_usage, 'off_session');
    assert.equal(p.line_items[0].price_data.unit_amount, '12100');
    assert.equal(p.line_items[0].price_data.currency, 'eur');
    assert.equal(p.metadata.nif, 'B12345674');
    assert.equal(p.customer_email, 'bar@ejemplo.es');
    assert.ok(!('subscription_data' in p) && !('invoice_creation' in p));
    bien('Stripe recibe: modo "payment", solo "sepa_debit" (allowed_payment_method_types), customer_creation "always", setup_future_usage "off_session"');
    bien('Puesta en marcha de empresa: 121,00 € (100 € + 21 % de IVA, de sitio.yaml). Sin Billing ni Invoicing');

    r = await contratar({ plan: 'trabajador', negocio: 'Comercial Ruiz', nif: '12345678Z', email: 'ruiz@ejemplo.es', sector: 'otro', soy_empresa: 'on', acepto_condiciones: 'on' }, { json: true });
    assert.equal(r.status, 200);
    const urlTrabajador = (await r.json()).url;
    assert.equal(S.llamadas.findLast((l) => l.ruta === '/v1/checkout/sessions').p.line_items[0].price_data.unit_amount, '6050');
    bien('Programa para un trabajador: 60,50 € de puesta en marcha (50 € + IVA)');

    const errores = [
      [{ plan: 'empresa', negocio: 'X S.L.', nif: 'B12345670', email: 'a@b.es', soy_empresa: 'sí', acepto_condiciones: 'sí' }, 'nif'],
      [{ plan: 'empresa', negocio: 'X S.L.', nif: 'B12345674', email: 'a@b.es', soy_empresa: 'sí' }, 'condiciones'],
      [{ plan: 'empresa', negocio: 'X S.L.', nif: 'B12345674', email: 'a@b.es', acepto_condiciones: 'sí' }, 'empresa'],
      [{ plan: 'premium', negocio: 'X S.L.', nif: 'B12345674', email: 'a@b.es', soy_empresa: 'sí', acepto_condiciones: 'sí' }, 'plan'],
      [{ plan: 'empresa', negocio: 'X S.L.', nif: 'B12345674', email: 'sin-arroba', soy_empresa: 'sí', acepto_condiciones: 'sí' }, 'email'],
      [{ plan: 'empresa', negocio: 'X S.L.', nif: 'B12345674', email: 'a@b.es', soy_empresa: 'sí', acepto_condiciones: 'sí', web: 'http://spam' }, 'datos'],
    ];
    const antes = S.llamadas.length;
    for (const [campos, codigo] of errores) {
      r = await contratar(campos);
      assert.equal(r.status, 303);
      assert.match(r.headers.get('location'), new RegExp(`^/contratar/\\?plan=\\w+&error=${codigo}#formulario$`));
    }
    assert.equal(S.llamadas.length, antes);
    bien('Datos mal (NIF, casillas, plan, email, robot): vuelve al formulario con el aviso y no llama a Stripe');
    assert.equal((await fn.contratar(new Request('http://local/api/contratar'), { ip: '1.1.1.1' })).status, 405);

    // ------------------------------------------------------------ 2. Avisos de Stripe
    seccion('2. Avisos de Stripe (webhook)');
    const e0 = emails.length;
    const A = completarCheckout(urlEmpresa);
    r = await aviso('checkout.session.completed', A.s);
    assert.equal(r.status, 200);
    let ca = await cliente(A.cus);
    assert.equal(ca.estado, 'pendiente');
    assert.equal(ca.metodoPago, A.pi.payment_method);
    assert.equal(ca.nif, 'B12345674');
    assert.equal(ca.direccion, 'Calle Mayor 1, 50001 Zaragoza, ES');
    let cp = await cobro(`2027-01/puesta-${A.cus}`);
    assert.equal(cp.estado, 'procesando');
    assert.equal(cp.importe, 12100); assert.equal(cp.base, 10000); assert.equal(cp.iva, 2100);
    bien('Pago completado → cliente guardado en "clientes" como "pendiente" (el adeudo SEPA tarda unos días)');
    assert.equal(emailsA(LUIS, e0).length, 1); assert.match(emailsA(LUIS, e0)[0].asunto, /Nuevo cliente: Bar La Plaza/);
    assert.equal(emailsA('bar@ejemplo.es', e0).length, 1);
    assert.equal(emails[e0].de, 'hola@ejemplo-pruebas.es');
    assert.equal(S.clientes.get(A.cus).description, 'Bar La Plaza, S.L.');
    bien('Emails por Brevo: aviso a Luis y bienvenida al cliente');

    r = await aviso('checkout.session.completed', A.s);
    assert.equal(r.status, 200); assert.equal(emails.length, e0 + 2);
    bien('Aviso repetido: no duplica nada');
    assert.equal((await aviso('checkout.session.completed', A.s, { firma: 't=1,v1=falsa' })).status, 400);
    bien('Aviso con firma falsa: rechazado (400)');
    assert.equal((await (await aviso('checkout.session.completed', A.s, { livemode: true })).json()).resultado, 'ignorado');
    bien('Aviso real con claves de prueba: ignorado');

    fijar('2027-01-24T10:00:00Z');
    const e1 = emails.length;
    await aviso('payment_intent.succeeded', resolver(A.pi, 'succeeded'));
    ca = await cliente(A.cus);
    assert.equal(ca.estado, 'activo');
    assert.equal((await cobro(`2027-01/puesta-${A.cus}`)).estado, 'pagado');
    assert.match(emailsA(LUIS, e1)[0].html, /día 1 del mes que viene/);
    bien('payment_intent.succeeded → puesta en marcha cobrada y cliente "activo"');

    // Trabajador: su puesta en marcha se confirma tarde (el 3 de febrero)
    fijar('2027-01-25T10:00:00Z');
    const B = completarCheckout(urlTrabajador, { titular: 'Luis Ruiz', ciudad: 'Huesca' });
    await aviso('checkout.session.completed', B.s);

    // Tercer cliente: el aviso del cobro llega ANTES que el de la contratación
    fijar('2027-01-26T10:00:00Z');
    r = await contratar({ plan: 'empresa', negocio: 'Taller Gómez', nif: 'X1234567L', email: 'taller@ejemplo.es', sector: 'talleres', soy_empresa: 'sí', acepto_condiciones: 'sí' });
    const C = completarCheckout(r.headers.get('location'));
    const e2 = emails.length;
    await aviso('payment_intent.succeeded', resolver(C.pi, 'succeeded'));
    await aviso('checkout.session.completed', C.s);
    assert.equal((await cliente(C.cus)).estado, 'activo');
    assert.equal(emailsA(LUIS, e2).filter((e) => /Nuevo cliente/.test(e.asunto)).length, 1);
    bien('Avisos desordenados (cobro antes que contratación): se registra bien y una sola vez');

    // ------------------------------------------------------------ 3. Cobro mensual
    seccion('3. Cuota mensual (día 1, 9:00 de Madrid)');
    fijar('2027-02-01T07:00:00Z');                       // 8:00 en Madrid (invierno)
    await fn.diario();
    assert.equal(llamadasPI().length, 0);
    bien('A las 7:00 UTC (8:00 en Madrid en invierno) no hace nada');
    fijar('2027-02-01T08:00:00Z');                       // 9:00 en Madrid
    await fn.diario();
    let pis = llamadasPI();
    assert.equal(pis.length, 2);
    for (const l of pis) {
      assert.equal(l.p.amount, '3025');
      assert.deepEqual(l.p.allowed_payment_method_types, ['sepa_debit']);
      assert.equal(l.p.off_session, 'true'); assert.equal(l.p.confirm, 'true');
      assert.match(l.idem, /^cuota-cus_sim\d+-2027-02-1$/);
    }
    assert.deepEqual(new Set(pis.map((l) => l.p.customer)), new Set([A.cus, C.cus]));
    bien('Cuota de febrero (30,25 € con IVA) a los 2 clientes activos, con clave de idempotencia por cliente y mes');
    bien('El trabajador (puesta en marcha aún sin confirmar) no se cobra todavía');
    await fn.diario();
    await Promise.all([lib.ejecutarDiario({ comprobarHora: false }), lib.ejecutarDiario({ comprobarHora: false })]);
    assert.equal(llamadasPI().length, 2);
    bien('Ejecutarlo otra vez, o dos a la vez: no cobra dos veces');

    fijar('2027-07-01T07:00:00Z');                       // 9:00 en Madrid (verano)
    assert.equal(lib.fechaMadrid().hora, 9);
    bien('En verano trabaja la ejecución de las 7:00 UTC (9:00 en Madrid)');

    // ------------------------------------------------------------ 4. Día 3: resumen y cuota del trabajador
    seccion('4. Día 3: resumen para facturar');
    fijar('2027-02-03T06:00:00Z');
    const e3 = emails.length;
    await aviso('payment_intent.succeeded', resolver(B.pi, 'succeeded'));
    assert.equal((await cliente(B.cus)).estado, 'activo');
    assert.match(emailsA(LUIS, e3)[0].html, /cuota de este mes se le cobrará hoy a las 9:00/);
    fijar('2027-02-03T08:00:00Z');
    await fn.diario();
    const cuotaB = llamadasPI().find((l) => l.p.customer === B.cus);
    assert.equal(cuotaB.p.amount, '1815');
    bien('Trabajador activado el día 3: su cuota de febrero (18,15 €) se cobra en la siguiente ejecución');
    const resumen = emailsA(LUIS, e3).find((e) => /Cobros para facturar/.test(e.asunto));
    assert.ok(resumen);
    for (const t of ['Bar La Plaza', 'Comercial Ruiz', 'Taller Gómez', 'B12345674', '12345678Z', 'X1234567L', '121,00', '30,25', '60,50', '18,15', '100,00', '21,00']) assert.ok(resumen.html.includes(t), t);
    bien('Email a Luis con cliente, NIF, base, IVA, total y estado de cada cobro');
    await lib.ejecutarDiario({ comprobarHora: false });
    assert.equal(emailsA(LUIS, e3).filter((e) => /Cobros para facturar/.test(e.asunto)).length, 1);
    bien('El resumen se envía una sola vez al mes');

    // ------------------------------------------------------------ 5. Cobro devuelto, reintento e impagado
    seccion('5. Cobro devuelto → reintento a los 7 días → impagado');
    fijar('2027-02-05T10:00:00Z');
    const cuotaA = [...S.pis.values()].find((x) => x.customer === A.cus && x.metadata.tipo === 'cuota');
    const e5 = emails.length;
    await aviso('payment_intent.payment_failed', resolver(cuotaA, 'requires_payment_method', { code: 'insufficient_funds', message: 'Insufficient funds' }));
    let cf = await cobro(`2027-02/cuota-${A.cus}`);
    assert.equal(cf.estado, 'fallido'); assert.equal(cf.reintentoEl, '2027-02-12');
    assert.match(emailsA('bar@ejemplo.es', e5)[0].html, /no había saldo suficiente/);
    assert.match(emailsA('bar@ejemplo.es', e5)[0].html, /viernes, 12 de febrero/);
    assert.equal(emailsA(LUIS, e5).length, 1);
    bien('Primer fallo: email al cliente y a Luis, reintento el 12 de febrero');
    await aviso('payment_intent.payment_failed', cuotaA);
    assert.equal(emails.length, e5 + 2);
    bien('Aviso de fallo repetido: no reenvía emails ni cuenta dos fallos');

    fijar('2027-02-11T08:00:00Z'); await fn.diario();
    assert.equal(llamadasPI().filter((l) => l.p.customer === A.cus).length, 1);
    fijar('2027-02-12T08:00:00Z'); await fn.diario();
    const reintento = llamadasPI().filter((l) => l.p.customer === A.cus);
    assert.equal(reintento.length, 2); assert.equal(reintento[1].idem, `cuota-${A.cus}-2027-02-2`);
    bien('A los 7 días (12 de febrero, 9:00) se reintenta, con otra clave de idempotencia');
    fijar('2027-02-16T10:00:00Z');
    const e6 = emails.length;
    const pi2 = [...S.pis.values()].findLast((x) => x.customer === A.cus);
    await aviso('payment_intent.payment_failed', resolver(pi2, 'requires_payment_method', { code: 'insufficient_funds', message: 'Insufficient funds' }));
    assert.equal((await cobro(`2027-02/cuota-${A.cus}`)).estado, 'impagado');
    assert.equal((await cliente(A.cus)).estado, 'impagado');
    assert.match(emailsA('bar@ejemplo.es', e6)[0].asunto, /pago pendiente/);
    assert.match(emailsA(LUIS, e6)[0].asunto, /Impagado/);
    bien('Segundo fallo seguido: cobro y cliente "impagado", email a los dos');

    seccion('6. Marzo: el impagado no se cobra; reintento que sí se cobra');
    fijar('2027-03-01T08:00:00Z'); await fn.diario();
    const marzo = llamadasPI().filter((l) => l.p.metadata.clave?.startsWith('2027-03/'));
    assert.deepEqual(new Set(marzo.map((l) => l.p.customer)), new Set([B.cus, C.cus]));
    bien('El día 1 se cobra a los activos y no al impagado');
    fijar('2027-03-04T10:00:00Z');
    const cuotaBmarzo = [...S.pis.values()].find((x) => x.metadata.clave === `2027-03/cuota-${B.cus}`);
    await aviso('payment_intent.payment_failed', resolver(cuotaBmarzo, 'requires_payment_method', { code: 'account_closed' }));
    fijar('2027-03-11T08:00:00Z'); await fn.diario();
    const e7 = emails.length;
    await aviso('payment_intent.succeeded', resolver([...S.pis.values()].findLast((x) => x.customer === B.cus), 'succeeded'));
    assert.equal((await cobro(`2027-03/cuota-${B.cus}`)).estado, 'pagado');
    assert.equal((await cliente(B.cus)).estado, 'activo');
    assert.match(emailsA(LUIS, e7)[0].asunto, /Reintento cobrado/);
    bien('Si el reintento se cobra: cobro "pagado", el cliente sigue activo y Luis recibe aviso');

    // ------------------------------------------------------------ 7. Fallos al crear el cobro
    seccion('7. Fallos al lanzar el cobro');
    fijar('2027-04-01T07:00:00Z');                       // 9:00 en Madrid (verano)
    S.fallarCreacion = 'banco';                          // el primero que se cobre: el banco lo rechaza al momento
    await fn.diario();
    const abril = await lib.listarCobrosDelMes('2027-04');
    assert.ok(abril.some((c) => c.estado === 'fallido' && c.reintentoEl === '2027-04-08'));
    bien('Rechazo inmediato del banco: se apunta como devuelto y se reintenta a los 7 días');
    const otro = abril.find((c) => c.estado !== 'fallido');
    // Error técnico (por ejemplo, Stripe caído): no cobra, avisa a Luis y lo reintenta solo al día siguiente
    await lib.almacenCobros().delete(otro.clave);
    S.idem.delete(`cuota-${otro.cliente}-2027-04-1`);
    S.pis.delete(otro.intentos[0].pi);
    const e8 = emails.length;
    S.fallarCreacion = 'tecnico';
    await fn.diario();
    assert.equal((await cobro(otro.clave)).estado, 'error');
    assert.match(emailsA(LUIS, e8)[0].asunto, /Error técnico/);
    bien('Error técnico: no se cobra nada, estado "error" y aviso a Luis');
    fijar('2027-04-02T07:00:00Z');
    await fn.diario();
    assert.equal((await cobro(otro.clave)).estado, 'procesando');
    bien('Al día siguiente se lanza solo (antes comprueba en Stripe que no exista ya)');
    // Ejecución cortada a medias: el cobro existe en Stripe pero no se llegó a apuntar
    const clave = `2027-04/cuota-${C.cus}`;
    const piHuérfano = [...S.pis.values()].find((x) => x.metadata.clave === clave);
    const reg = await cobro(clave);
    await lib.almacenCobros().setJSON(clave, { ...reg, estado: 'creando', intentos: [], creado: '2027-04-01T07:00:01Z' });
    const n0 = llamadasPI().length;
    fijar('2027-04-03T07:00:00Z');
    await fn.diario();
    assert.equal(llamadasPI().length, n0);
    assert.equal((await cobro(clave)).intentos[0].pi, piHuérfano.id);
    bien('Cobro cortado a medias: lo encuentra en Stripe y no lo vuelve a cobrar');

    // ------------------------------------------------------------ 8. Panel
    seccion('8. Panel /admin/cobros/');
    assert.equal((await admin('GET', { clave: '' })).status, 401);
    assert.equal((await admin('GET', { clave: 'no-es-la-clave-del-panel' })).status, 401);
    r = await admin('GET');
    assert.equal(r.status, 200);
    const datos = await r.json();
    assert.equal(datos.modo, 'prueba');
    assert.equal(datos.clientes.length, 3);
    assert.ok(datos.clientes.find((c) => c.id === A.cus).cobros.length >= 2);
    bien('Con la contraseña: lista de clientes con su estado y sus cobros. Sin ella: 401');
    for (let i = 0; i < 10; i++) await admin('GET', { clave: 'mal', ip: '10.6.6.6' });
    assert.equal((await admin('GET', { ip: '10.6.6.6' })).status, 429);
    bien('10 contraseñas mal desde la misma IP: bloqueado hasta mañana (429)');
    const e9 = emails.length;
    r = await admin('POST', { cuerpo: { accion: 'baja', cliente: C.cus } });
    assert.equal(r.status, 200);
    assert.equal((await cliente(C.cus)).estado, 'baja');
    assert.match(emailsA('taller@ejemplo.es', e9)[0].asunto, /baja/);
    fijar('2027-05-01T07:00:00Z'); await fn.diario();
    assert.ok(!llamadasPI().some((l) => l.p.customer === C.cus && l.p.metadata.clave?.startsWith('2027-05/')));
    bien('Baja: email de confirmación y deja de cobrarse el mes siguiente');
    r = await admin('POST', { cuerpo: { accion: 'reactivar', cliente: A.cus } });
    assert.equal((await cliente(A.cus)).estado, 'activo');
    fijar('2027-05-02T07:00:00Z'); await fn.diario();
    assert.ok(llamadasPI().some((l) => l.p.customer === A.cus && l.p.metadata.clave === `2027-05/cuota-${A.cus}`));
    bien('Reactivar a un impagado: se le vuelve a cobrar desde ese mes');
    r = await admin('POST', { cuerpo: { accion: 'probar-cobro-mensual' } });
    assert.equal(r.status, 200);
    bien('Botón "Probar el cobro mensual" disponible con claves de prueba');

    // ------------------------------------------------------------ 9. Sin configurar
    seccion('9. Sin claves');
    const guardadas = { ...process.env };
    delete process.env.STRIPE_WEBHOOK_SECRET;
    assert.equal((await aviso('checkout.session.completed', A.s)).status, 503);
    process.env.ADMIN_CLAVE = 'corta';
    assert.equal((await admin('GET', { clave: 'corta' })).status, 503);
    Object.assign(process.env, guardadas);
    bien('Sin STRIPE_WEBHOOK_SECRET o con ADMIN_CLAVE corta: no funciona (503) en vez de funcionar mal');

    console.log(`\nTodo bien: ${ok} comprobaciones. Emails capturados (no enviados): ${emails.length}.`);
  }
} finally {
  globalThis.fetch = fetchReal;
  servidorStripe.close();
  await blobs.stop();
  fs.rmSync(carpeta, { recursive: true, force: true });
  regenerarConfig();
}
