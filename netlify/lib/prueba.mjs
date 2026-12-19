// Lógica común de la prueba gratis del programa.
//
// Cómo evita que alguien se salte el pago cambiando de navegador:
//  · La prueba va ligada al EMAIL (y al sector), no al navegador.
//  · Se entra con un enlace personal que llega por email (prueba que el email es suyo).
//  · La fecha de fin la guarda el servidor (Netlify Blobs). Pedirla otra vez con el
//    mismo email, o abrirla en otro navegador o móvil, da la MISMA prueba con la MISMA fecha.
//  · Los datos también se guardan en el servidor: el navegador no decide nada.
//  · Cuando termina, el servidor no deja guardar más (solo ver y descargar los datos).
//
// Enlaces de acceso del equipo (construcción): el dueño de la prueba crea un enlace personal
// para cada trabajador. Ese enlace solo sirve para apuntar sus partes desde el móvil
// (/api/prueba/parte): no ve los datos de la empresa ni puede guardarlos. Sus partes van a un
// buzón aparte («pruebas-buzon») y el programa del dueño los recoge, así nunca pisan sus datos.
// Se pueden quitar en cualquier momento.
//
// Claves secretas (en Netlify, nunca en el código):
//   BREVO_API_KEY            para enviar el email con el enlace
//   ANTHROPIC_API_KEY        para leer con IA las fotos de albaranes y tickets de cierre
//   ANTHROPIC_MODEL          (opcional) modelo para leer las fotos; por defecto claude-haiku-5-5
//   PRUEBA_MOSTRAR_ENLACE=1  SOLO para probar sin Brevo: la respuesta incluye el enlace.
//                            Nunca en producción: dejaría pedir pruebas sin email real.
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import cfg from '../generado/config.mjs';

export const DIAS = Number(cfg.prueba_dias) || 7;
export const RETENCION_DIAS = Number(cfg.prueba_retencion_dias) || 30; // días que se guardan los datos tras terminar
export const SECTORES = ['restauracion', 'reformas'];                              // sectores con prueba disponible
export const MAX_DATOS = 400_000;                                      // tamaño máximo de los datos de una prueba (bytes)
const MAX_ENLACES = 5;                                                 // enlaces válidos a la vez (ordenador, móvil…)
export const MAX_ACCESOS = 40;                                         // enlaces del equipo por prueba
export const MAX_FOTOS = 60;                                           // fotos de obra por prueba (unos 9 MB)
export const MAX_FOTO = 400_000;                                       // bytes por foto (el programa las deja en unos 150 KB)
export const ROLES = ['dueno', 'oficina', 'jefe', 'trabajador'];       // quién puede entrar en una prueba (ver permisos.mjs)

const almacen = (nombre) => getStore({ name: nombre, consistency: 'strong' });
const espera = () => new Promise((res) => setTimeout(res, 30 + Math.random() * 120));
export const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
export const normEmail = (e) => String(e ?? '').trim().toLowerCase();
export const emailValido = (e) => e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export const claveDe = (email, sector) => `${sector}/${hash(email)}`;
export const activa = (r) => Date.now() < Date.parse(r.fin);
export const diasRestantes = (r) => Math.max(0, Math.ceil((Date.parse(r.fin) - Date.now()) / 864e5));
export const siMarcado = (v) => ['sí', 'si', 'on', 'true', 'yes', true].includes(typeof v === 'string' ? v.toLowerCase() : v);

export const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export const leer = (clave) => almacen('pruebas').get(clave, { type: 'json' });
export const escribir = (clave, r) => almacen('pruebas').setJSON(clave, r);

/**
 * Cambia una prueba sin pisar otro cambio hecho a la vez (otro dispositivo, un enlace nuevo…):
 * lee la prueba, aplica `cambio(r)` y la guarda solo si nadie la ha tocado entre medias; si la
 * han tocado, vuelve a empezar con la versión nueva. Si `cambio` devuelve algo (una respuesta),
 * se corta sin guardar y se devuelve en `corte`.
 */
export async function actualizarPrueba(clave, cambio, intentos = 8) {
  const s = almacen('pruebas');
  for (let i = 0; i < intentos; i++) {
    const x = await s.getWithMetadata(clave, { type: 'json' });
    if (!x?.data) return { error: 'no_existe' };
    const corte = await cambio(x.data);
    if (corte !== undefined) return { corte, r: x.data };
    const w = await s.setJSON(clave, x.data, { onlyIfMatch: x.etag });
    if (w.modified) return { r: x.data };
    await espera();
  }
  return { error: 'ocupado' };
}

/** Marca de versión de los datos: la hora del guardado, siempre posterior a la anterior. */
export const nuevaVersion = (anterior) => new Date(Math.max(Date.now(), (Date.parse(anterior ?? '') || 0) + 1)).toISOString();

export function nuevoRegistro(email, sector, negocio) {
  const inicio = new Date();
  return {
    sector, email, negocio: String(negocio ?? '').slice(0, 120),
    inicio: inicio.toISOString(),
    fin: new Date(inicio.getTime() + DIAS * 864e5).toISOString(),
    datos: null, actualizado: null, tokens: [],
  };
}

/** Crea un enlace personal nuevo. Se guardan solo huellas (hash) de los enlaces, nunca el enlace. */
export async function nuevoToken(clave, r) {
  const token = crypto.randomBytes(32).toString('base64url');
  const th = hash(token);
  r.tokens = [...(r.tokens ?? []), th];
  const sobran = r.tokens.splice(0, Math.max(0, r.tokens.length - MAX_ENLACES));
  const tokens = almacen('pruebas-tokens');
  await Promise.all(sobran.map((t) => tokens.delete(t).catch(() => {})));
  await tokens.setJSON(th, { clave });
  return token;
}

/**
 * Da un enlace personal nuevo al dueño de una prueba, sin pisar cambios hechos a la vez.
 * Con `nueva` (función que crea el registro) da de alta la prueba si no existe; sin ella,
 * devuelve null si no existe. Se guarda solo la huella (hash) del enlace.
 */
export async function darEnlace(clave, nueva) {
  const token = crypto.randomBytes(32).toString('base64url'), th = hash(token);
  const s = almacen('pruebas');
  for (let i = 0; i < 8; i++) {
    const x = await s.getWithMetadata(clave, { type: 'json' });
    if (!x?.data && !nueva) return null;
    const r = x?.data ?? nueva();
    r.tokens = [...(r.tokens ?? []), th];
    const sobran = r.tokens.splice(0, Math.max(0, r.tokens.length - MAX_ENLACES));
    const w = await s.setJSON(clave, r, x?.data ? { onlyIfMatch: x.etag } : { onlyIfNew: true });
    if (w.modified) {
      const tokens = almacen('pruebas-tokens');
      await tokens.setJSON(th, { clave });
      await Promise.all(sobran.map((t) => tokens.delete(t).catch(() => {})));
      return { token, r };
    }
    await espera();
  }
  throw new Error('No se ha podido guardar el enlace: la prueba estaba ocupada');
}

/** Quién entra con el enlace de la petición (cabecera Authorization: Bearer …), sea del rol que sea. */
async function quienEntra(req) {
  const m = /^Bearer\s+([A-Za-z0-9_-]{20,100})$/.exec(req.headers.get('authorization') ?? '');
  if (!m) return null;
  const th = hash(m[1]);
  const ref = await almacen('pruebas-tokens').get(th, { type: 'json' });
  if (!ref?.clave) return null;
  const r = await leer(ref.clave);
  if (!r) return null;
  if (ref.acceso) {
    const acceso = (r.accesos ?? []).find((a) => a.id === ref.acceso && a.th === th);
    return acceso ? { clave: ref.clave, r, rol: acceso.rol, acceso } : null;
  }
  return (r.tokens ?? []).includes(th) ? { clave: ref.clave, r, rol: 'dueno', acceso: null } : null;
}

/** Busca la prueba del enlace del DUEÑO que trae la petición. Los enlaces del equipo no sirven aquí. */
export async function pruebaDeLaPeticion(req) {
  const p = await quienEntra(req);
  return p?.rol === 'dueno' ? p : null;
}

/**
 * Comprueba el enlace y el rol: devuelve { p } si puede, o { resp } con la respuesta de error
 * (401 si el enlace no vale; 403 si vale pero su rol no puede hacer esto).
 */
export async function autorizar(req, roles) {
  const p = await quienEntra(req);
  if (!p) return { resp: json({ error: 'enlace' }, 401) };
  if (!roles.includes(p.rol)) return { resp: json({ error: 'rol' }, 403) };
  return { p };
}

/** Crea el enlace de una persona del equipo. Si ya tenía uno para lo mismo, el anterior deja de valer. */
export async function nuevoAcceso(clave, datosAcceso) {
  const token = crypto.randomBytes(32).toString('base64url'), th = hash(token);
  const id = crypto.randomBytes(6).toString('hex');
  let quitados = [];
  const res = await actualizarPrueba(clave, (r) => {
    if (!activa(r)) return { error: 'terminada', status: 403 };
    const antes = r.accesos ?? [];
    // Una persona tiene como mucho un enlace al programa (oficina o jefe de obra) y otro para sus partes
    const programa = (rol) => rol === 'oficina' || rol === 'jefe';
    quitados = antes.filter((a) => datosAcceso.trabajador && a.trabajador === datosAcceso.trabajador && (a.rol === datosAcceso.rol || (programa(a.rol) && programa(datosAcceso.rol))));
    const quedan = antes.filter((a) => !quitados.includes(a));
    if (quedan.length >= MAX_ACCESOS) return { error: 'demasiados', status: 409 };
    r.accesos = [...quedan, { ...datosAcceso, id, th, creado: new Date().toISOString() }];
  });
  if (res.error) return { error: res.error === 'no_existe' ? 'enlace' : 'ocupado', status: res.error === 'no_existe' ? 401 : 503 };
  if (res.corte) return res.corte;
  const tokens = almacen('pruebas-tokens');
  await tokens.setJSON(th, { clave, acceso: id });
  await Promise.all(quitados.map((a) => tokens.delete(a.th).catch(() => {})));
  return { token, acceso: accesoPublico(res.r.accesos.find((a) => a.id === id)) };
}

/** Quita el enlace de una persona del equipo: deja de funcionar al momento. */
export async function quitarAcceso(clave, id) {
  let quitado = null;
  const res = await actualizarPrueba(clave, (r) => {
    quitado = (r.accesos ?? []).find((a) => a.id === id);
    if (!quitado) return { error: 'no_existe', status: 404 };
    r.accesos = r.accesos.filter((a) => a.id !== id);
  });
  if (res.error) return { error: 'ocupado', status: 503 };
  if (res.corte) return res.corte;
  await almacen('pruebas-tokens').delete(quitado.th).catch(() => {});
  return { ok: true };
}

/** Lo que se enseña de un enlace del equipo (nunca la huella del enlace). */
export const accesoPublico = ({ th, ...a }) => a;

/** Límite sencillo por IP y día para que nadie pida cientos de pruebas o enlaces. */
export async function dentroDelLimite(ip, accion, max) {
  const k = `${accion}/${hash(ip || 'desconocida')}/${new Date().toISOString().slice(0, 10)}`;
  const s = almacen('pruebas-limites');
  const n = (await s.get(k, { type: 'json' }))?.n ?? 0;
  if (n >= max) return false;
  await s.setJSON(k, { n: n + 1 });
  return true;
}

const NOMBRE_SECTOR = { restauracion: 'restauración', reformas: 'construcción y reformas' };
const web = () => cfg.dominio || process.env.URL || '';
export const enlaceDe = (sector, token) => `${web()}/prueba/${sector}/?t=${token}`;

/** Envía por email el enlace personal (Brevo, email transaccional). */
export async function enviarEnlace(r, token) {
  const url = enlaceDe(r.sector, token);
  const terminada = !activa(r);
  const fin = new Date(r.fin).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
  const marca = cfg.remitente_nombre || 'Software a Medida';
  const asunto = terminada ? 'Tu prueba ha terminado: aquí tienes tus datos' : `Tu prueba gratis del programa de ${NOMBRE_SECTOR[r.sector] ?? r.sector}`;
  const cuerpo = terminada
    ? `<p>Hola:</p><p>Tu prueba gratis del programa terminó el ${fin}. Con este enlace puedes ver tus datos y descargarlos; si quieres tu programa a medida, los cargamos en él y no empiezas de cero.</p>`
    : `<p>Hola:</p><p>Aquí tienes tu prueba gratis del programa de ${NOMBRE_SECTOR[r.sector] ?? r.sector}. Está activa hasta el <strong>${fin}</strong>.</p><p>El enlace es personal: sirve en el ordenador y en el móvil, y tus datos se guardan solos. No lo compartas.</p>`;
  const html = `<!doctype html><html lang="es"><body style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#17140F">${cuerpo}
    <p><a href="${url}" style="display:inline-block;background:#F2540D;color:#17140F;font-weight:bold;text-decoration:none;padding:12px 20px;border-radius:10px">${terminada ? 'Ver mis datos' : 'Entrar en mi prueba'}</a></p>
    <p style="color:#5F574C;font-size:14px">Si no has pedido esta prueba, ignora este email.</p><p>${marca}</p></body></html>`;

  if (cfg.proveedor !== 'brevo' || !process.env.BREVO_API_KEY || !cfg.remitente_email) {
    if (process.env.PRUEBA_MOSTRAR_ENLACE === '1') return { enlace: url };
    console.error('Prueba: falta configurar Brevo (proveedor, BREVO_API_KEY o remitente) para enviar el enlace');
    return { error: 'sin_email' };
  }
  try {
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: { name: marca, email: cfg.remitente_email }, to: [{ email: r.email }], subject: asunto, htmlContent: html }),
    });
    if (!resp.ok) { console.error('Brevo (prueba) respondió', resp.status, await resp.text()); return { error: 'envio' }; }
  } catch (e) { console.error('No se pudo enviar el enlace de la prueba:', e); return { error: 'envio' }; }
  return {};
}

/** Lo que el programa necesita saber de la prueba (nunca se devuelve el email completo). */
export function estadoPublico(r) {
  const [u, d] = r.email.split('@');
  return {
    sector: r.sector, negocio: r.negocio, email: `${u.slice(0, 2)}…@${d}`,
    inicio: r.inicio, fin: r.fin, activa: activa(r), diasRestantes: diasRestantes(r),
    datos: r.datos, actualizado: r.actualizado,
  };
}

/* ===== Buzón de partes enviados desde el móvil =====
   Cada parte es un archivo aparte (clave «prueba/acceso/parte»): dos trabajadores que envían
   a la vez nunca se pisan, y el programa del dueño los recoge y los borra del buzón. */
const buzon = () => almacen('pruebas-buzon');
export const claveBuzon = (clave, acceso, id) => `${clave}/${acceso}/${id}`;
export async function listarBuzon(clave, acceso) {
  const { blobs } = await buzon().list({ prefix: acceso ? `${clave}/${acceso}/` : `${clave}/` });
  return blobs.map((b) => b.key);
}
export const leerBuzon = (k) => buzon().get(k, { type: 'json' });
export const meterEnBuzon = (k, parte) => buzon().setJSON(k, parte, { onlyIfNew: true });
export const sacarDelBuzon = (k) => buzon().delete(k);

/* ===== Fechas en hora de Madrid (la del cliente) ===== */
export const hoyMadrid = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
export const sumaDias = (f, n) => { const d = new Date(`${f}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const diaSem = (f) => (new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7;   // 0 = lunes

/** Cuenta las lecturas con foto de una prueba (aparte de sus datos, para no pisar un guardado a la vez). */
export async function sumarLectura(clave, max) {
  const s = almacen('pruebas-lecturas');
  const n = (await s.get(clave, { type: 'json' }))?.n ?? 0;
  if (n >= max) return false;
  await s.setJSON(clave, { n: n + 1 });
  return true;
}

/* ===== Fotos de obra (construcción) =====
   Cada foto es un archivo aparte del almacén «pruebas-fotos» («prueba/foto»); la lista, con la obra y
   para qué es, va en la propia prueba (r.fotos). Se borran con la prueba. */
const fotos = () => almacen('pruebas-fotos');
export const guardarFoto = (clave, id, bytes) => fotos().set(`${clave}/${id}`, bytes);
export const leerFoto = (clave, id) => fotos().get(`${clave}/${id}`, { type: 'arrayBuffer' });
export const quitarFoto = (clave, id) => fotos().delete(`${clave}/${id}`);

export async function borrarPrueba(clave, r) {
  const tokens = almacen('pruebas-tokens');
  const { blobs } = await fotos().list({ prefix: `${clave}/` });
  await Promise.all(blobs.map((b) => fotos().delete(b.key).catch(() => {})));
  await Promise.all([...(r.tokens ?? []), ...(r.accesos ?? []).map((a) => a.th)].map((t) => tokens.delete(t).catch(() => {})));
  await Promise.all((await listarBuzon(clave)).map((k) => sacarDelBuzon(k).catch(() => {})));
  await almacen('pruebas-lecturas').delete(clave).catch(() => {});
  await almacen('pruebas').delete(clave);
}
export const listarPruebas = () => almacen('pruebas').list();
export const limpiarLimites = async () => {
  const s = almacen('pruebas-limites');
  const hoy = new Date().toISOString().slice(0, 10);
  const { blobs } = await s.list();
  await Promise.all(blobs.filter((b) => !b.key.endsWith(hoy)).map((b) => s.delete(b.key)));
};
