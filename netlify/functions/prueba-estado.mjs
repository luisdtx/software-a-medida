// GET /api/prueba/estado · Con el enlace personal (Authorization: Bearer <token>) devuelve
// si la prueba sigue activa, cuántos días quedan y los datos guardados.
// Con ?solo=version devuelve solo la versión de los datos (para ver si otro dispositivo ha
// guardado algo sin descargar todos los datos cada vez).
// Entran el dueño, la oficina y los jefes de obra; cada uno recibe lo que su papel puede ver
// (el jefe de obra, solo sus obras: ver netlify/lib/permisos.mjs).
import { json, autorizar, estadoPublico, activa } from '../lib/prueba.mjs';
import { filtrar } from '../lib/permisos.mjs';

export default async (req) => {
  if (req.method !== 'GET') return json({ error: 'metodo' }, 405);
  const a = await autorizar(req, ['dueno', 'oficina', 'jefe']);
  if (a.resp) return a.resp;
  const { p } = a;
  if (new URL(req.url).searchParams.get('solo') === 'version') return json({ actualizado: p.r.actualizado, activa: activa(p.r) });
  const e = estadoPublico(p.r);
  if (p.rol === 'dueno') return json({ ...e, rol: 'dueno' });
  const { email, ...resto } = e;
  return json({ ...resto, datos: filtrar(p.r.datos, p.acceso), rol: p.rol, permisos: { nombre: p.acceso.nombre, margenes: !!p.acceso.margenes } });
};
export const config = { path: '/api/prueba/estado' };
