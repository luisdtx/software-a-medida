// POST /api/prueba/alta  · Pide la prueba gratis: { email, sector, negocio, acepto_privacidad }
// Si ese email ya tuvo prueba en ese sector, NO crea otra: reenvía el enlace a la misma prueba
// (con su misma fecha de fin). Así no sirve pedirla otra vez ni cambiar de navegador.
import { json, normEmail, emailValido, SECTORES, siMarcado, dentroDelLimite, claveDe, leer, escribir, nuevoRegistro, nuevoToken, enviarEnlace } from '../lib/prueba.mjs';

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: 'datos' }, 400); }
  const email = normEmail(b.email), sector = String(b.sector ?? '');
  if (!emailValido(email) || !SECTORES.includes(sector)) return json({ error: 'datos' }, 400);
  if (!siMarcado(b.acepto_privacidad)) return json({ error: 'privacidad' }, 400);
  if (!(await dentroDelLimite(context.ip, 'alta', 10))) return json({ error: 'demasiados' }, 429);

  const clave = claveDe(email, sector);
  const r = (await leer(clave)) ?? nuevoRegistro(email, sector, b.negocio);
  const token = await nuevoToken(clave, r);
  await escribir(clave, r);
  const envio = await enviarEnlace(r, token);
  if (envio.error === 'sin_email') return json({ error: 'sin_email' }, 503);
  if (envio.error) return json({ error: 'envio' }, 502);
  // Respuesta igual exista o no la prueba: no revela qué emails la han pedido.
  return json({ ok: true, ...(envio.enlace ? { enlace: envio.enlace } : {}) });
};
export const config = { path: '/api/prueba/alta' };
