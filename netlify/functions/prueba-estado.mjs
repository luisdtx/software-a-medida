// GET /api/prueba/estado · Con el enlace personal (Authorization: Bearer <token>) devuelve
// si la prueba sigue activa, cuántos días quedan y los datos guardados.
// Con ?solo=version devuelve solo la versión de los datos (para ver si otro dispositivo ha
// guardado algo sin descargar todos los datos cada vez).
import { json, pruebaDeLaPeticion, estadoPublico, activa } from '../lib/prueba.mjs';

export default async (req) => {
  if (req.method !== 'GET') return json({ error: 'metodo' }, 405);
  const p = await pruebaDeLaPeticion(req);
  if (!p) return json({ error: 'enlace' }, 401);
  if (new URL(req.url).searchParams.get('solo') === 'version') return json({ actualizado: p.r.actualizado, activa: activa(p.r) });
  return json(estadoPublico(p.r));
};
export const config = { path: '/api/prueba/estado' };
