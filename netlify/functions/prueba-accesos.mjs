// Enlaces del equipo (solo el dueño de la prueba, y solo en construcción):
//   GET    /api/prueba/accesos           → los enlaces creados (a quién, cuándo); nunca el enlace en sí
//   POST   /api/prueba/accesos           { rol, trabajador: <id>, margenes } → crea el enlace y lo devuelve UNA vez
//          rol: "trabajador" (solo sus partes desde el móvil), "oficina" o "jefe" (jefe de obra; con
//          margenes: true ve precios y márgenes de sus obras). Qué puede hacer cada uno: netlify/lib/permisos.mjs
//   DELETE /api/prueba/accesos?id=<id>   → quita el enlace: deja de funcionar al momento
// Del enlace solo se guarda su huella (hash): si se pierde, se crea otro y el anterior deja de valer.
import { json, autorizar, activa, nuevoAcceso, quitarAcceso, accesoPublico } from '../lib/prueba.mjs';

const SECTORES_EQUIPO = ['reformas'];
const txt = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export default async (req) => {
  const a = await autorizar(req, ['dueno']);
  if (a.resp) return a.resp;
  const { p } = a;
  if (!SECTORES_EQUIPO.includes(p.r.sector)) return json({ error: 'sector' }, 400);

  if (req.method === 'GET') return json({ accesos: (p.r.accesos ?? []).map(accesoPublico) });

  if (req.method === 'POST') {
    if (!activa(p.r)) return json({ error: 'terminada' }, 403);
    let b; try { b = await req.json(); } catch { return json({ error: 'datos' }, 400); }
    if (!['trabajador', 'oficina', 'jefe'].includes(b?.rol)) return json({ error: 'datos' }, 400);
    const t = (p.r.datos?.trabajadores ?? []).find((x) => x && x.id === b.trabajador && x.activo !== false);
    if (!t) return json({ error: 'trabajador' }, 400);   // primero hay que guardar a esa persona en Personal
    const res = await nuevoAcceso(p.clave, { rol: b.rol, trabajador: t.id, nombre: txt(t.nombre, 80) || 'Sin nombre', ...(b.rol === 'jefe' ? { margenes: b.margenes === true } : {}) });
    if (res.error) return json({ error: res.error }, res.status);
    return json(res);
  }

  if (req.method === 'DELETE') {
    const id = new URL(req.url).searchParams.get('id') ?? '';
    if (!/^[a-f0-9]{6,40}$/.test(id)) return json({ error: 'datos' }, 400);
    const res = await quitarAcceso(p.clave, id);
    if (res.error) return json({ error: res.error }, res.status);
    return json({ ok: true });
  }
  return json({ error: 'metodo' }, 405);
};
export const config = { path: '/api/prueba/accesos' };
