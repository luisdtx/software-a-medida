// GET /api/prueba/estado · Con el enlace personal (Authorization: Bearer <token>) devuelve
// si la prueba sigue activa, cuántos días quedan y los datos guardados.
import { json, pruebaDeLaPeticion, estadoPublico } from '../lib/prueba.mjs';

export default async (req) => {
  if (req.method !== 'GET') return json({ error: 'metodo' }, 405);
  const p = await pruebaDeLaPeticion(req);
  if (!p) return json({ error: 'enlace' }, 401);
  return json(estadoPublico(p.r));
};
export const config = { path: '/api/prueba/estado' };
