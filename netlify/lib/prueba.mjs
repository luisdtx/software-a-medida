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

const almacen = (nombre) => getStore({ name: nombre, consistency: 'strong' });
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

/** Busca la prueba del enlace que trae la petición (cabecera Authorization: Bearer …). */
export async function pruebaDeLaPeticion(req) {
  const m = /^Bearer\s+([A-Za-z0-9_-]{20,100})$/.exec(req.headers.get('authorization') ?? '');
  if (!m) return null;
  const th = hash(m[1]);
  const ref = await almacen('pruebas-tokens').get(th, { type: 'json' });
  if (!ref?.clave) return null;
  const r = await leer(ref.clave);
  if (!r || !(r.tokens ?? []).includes(th)) return null;
  return { clave: ref.clave, r };
}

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

/** Cuenta las lecturas con foto de una prueba (aparte de sus datos, para no pisar un guardado a la vez). */
export async function sumarLectura(clave, max) {
  const s = almacen('pruebas-lecturas');
  const n = (await s.get(clave, { type: 'json' }))?.n ?? 0;
  if (n >= max) return false;
  await s.setJSON(clave, { n: n + 1 });
  return true;
}

export async function borrarPrueba(clave, r) {
  const tokens = almacen('pruebas-tokens');
  await Promise.all((r.tokens ?? []).map((t) => tokens.delete(t).catch(() => {})));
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
