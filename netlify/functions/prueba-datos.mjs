// PUT /api/prueba/datos · Guarda los datos del programa: { datos }
// Solo mientras la prueba está activa: cuando termina, el servidor no deja guardar.
import { json, pruebaDeLaPeticion, activa, escribir, MAX_DATOS } from '../lib/prueba.mjs';

export default async (req) => {
  if (req.method !== 'PUT') return json({ error: 'metodo' }, 405);
  const p = await pruebaDeLaPeticion(req);
  if (!p) return json({ error: 'enlace' }, 401);
  if (!activa(p.r)) return json({ error: 'terminada' }, 403);
  const texto = await req.text();
  if (texto.length > MAX_DATOS) return json({ error: 'grande' }, 413);
  let b; try { b = JSON.parse(texto); } catch { return json({ error: 'datos' }, 400); }
  if (!b || typeof b.datos !== 'object' || Array.isArray(b.datos)) return json({ error: 'datos' }, 400);
  p.r.datos = b.datos;
  p.r.actualizado = new Date().toISOString();
  await escribir(p.clave, p.r);
  return json({ ok: true, actualizado: p.r.actualizado });
};
export const config = { path: '/api/prueba/datos' };
