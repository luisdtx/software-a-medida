// Partes que el equipo ha enviado desde el móvil y que el programa todavía no ha recogido.
//   GET    /api/prueba/buzon            → { partes: [...] }
//   DELETE /api/prueba/buzon  { ids }   → los quita del buzón (el programa ya los ha guardado en sus datos)
// El dueño y la oficina. El programa los junta con sus partes (sin repetir: cada parte tiene su id),
// guarda, y solo después los quita del buzón: si algo falla por el camino, se recogen la próxima vez.
import { json, autorizar, listarBuzon, leerBuzon, sacarDelBuzon } from '../lib/prueba.mjs';

const MAX = 400;

export default async (req) => {
  const a = await autorizar(req, ['dueno', 'oficina']);
  if (a.resp) return a.resp;
  const { p } = a;
  const claves = (await listarBuzon(p.clave)).slice(0, MAX);

  if (req.method === 'GET') {
    const partes = (await Promise.all(claves.map((k) => leerBuzon(k).catch(() => null)))).filter(Boolean);
    return json({ partes });
  }
  if (req.method === 'DELETE') {
    let b; try { b = await req.json(); } catch { return json({ error: 'datos' }, 400); }
    const ids = new Set((Array.isArray(b?.ids) ? b.ids : []).filter((x) => typeof x === 'string').slice(0, MAX));
    const quitar = claves.filter((k) => ids.has(k.split('/').pop()));
    await Promise.all(quitar.map((k) => sacarDelBuzon(k).catch(() => {})));
    return json({ ok: true, quitados: quitar.length });
  }
  return json({ error: 'metodo' }, 405);
};
export const config = { path: '/api/prueba/buzon' };
