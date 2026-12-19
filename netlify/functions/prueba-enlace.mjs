// POST /api/prueba/enlace · Reenvía el enlace personal a quien ya tiene prueba: { email, sector }
// Responde siempre lo mismo, tenga o no prueba ese email (no revela quién la ha pedido).
import { json, normEmail, emailValido, SECTORES, dentroDelLimite, claveDe, darEnlace, enviarEnlace } from '../lib/prueba.mjs';

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: 'datos' }, 400); }
  const email = normEmail(b.email), sector = String(b.sector ?? '');
  if (!emailValido(email) || !SECTORES.includes(sector)) return json({ error: 'datos' }, 400);
  if (!(await dentroDelLimite(context.ip, 'enlace', 10))) return json({ error: 'demasiados' }, 429);
  const clave = claveDe(email, sector);
  const dado = await darEnlace(clave);
  let extra = {};
  if (dado) {
    const envio = await enviarEnlace(dado.r, dado.token);
    if (envio.enlace) extra = { enlace: envio.enlace };
  }
  return json({ ok: true, ...extra });
};
export const config = { path: '/api/prueba/enlace' };
