// Fotos de obra (construcción): el avance, los repasos y las incidencias, con su foto.
// Cada foto se guarda aparte de los datos (almacén «pruebas-fotos») y la lista va en la prueba
// (r.fotos). Se borran con la prueba, `prueba.retencion_dias` días después de que termine.
// Solo las ve quien tiene un enlace de esa prueba; el jefe de obra, solo las de sus obras.
//
//   GET    /api/prueba/fotos           → { fotos: [...], max }
//   GET    /api/prueba/fotos?id=<id>   → la imagen (JPEG)
//   POST   /api/prueba/fotos           { id, imagen (JPEG en base64), obra, donde, ref, nota } → { ok, foto }
//   DELETE /api/prueba/fotos?id=<id>
import { json, autorizar, activa, actualizarPrueba, MAX_FOTOS, MAX_FOTO, guardarFoto, leerFoto, quitarFoto } from '../lib/prueba.mjs';
import { puedeVerFoto, puedeSubirFoto, puedeQuitarFoto } from '../lib/permisos.mjs';

const SECTORES_FOTOS = ['reformas'];
const DONDE = ['avance', 'repaso', 'incidencia'];   // para qué es la foto
const ID = /^[A-Za-z0-9_-]{6,40}$/;

export default async (req) => {
  const a = await autorizar(req, ['dueno', 'oficina', 'jefe']);
  if (a.resp) return a.resp;
  const { p } = a, r = p.r, acceso = p.acceso;
  if (!SECTORES_FOTOS.includes(r.sector)) return json({ error: 'sector' }, 400);
  const id = new URL(req.url).searchParams.get('id');
  const lista = r.fotos ?? [];
  // Lo que ve el programa de cada foto: sin el acceso que la subió, y si quien pregunta la puede quitar
  const publica = ({ autor, ...f }) => ({ ...f, quitar: activa(r) && puedeQuitarFoto(r.datos, acceso, { autor, ...f }) });

  if (req.method === 'GET') {
    if (!id) return json({ fotos: lista.filter((f) => puedeVerFoto(r.datos, acceso, f)).map(publica), max: MAX_FOTOS });
    const f = lista.find((x) => x.id === id);
    if (!f || !puedeVerFoto(r.datos, acceso, f)) return json({ error: 'no' }, 404);
    const b = await leerFoto(p.clave, id);
    if (!b) return json({ error: 'no' }, 404);
    return new Response(b, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=604800, immutable', 'x-content-type-options': 'nosniff' } });
  }
  if (!activa(r)) return json({ error: 'terminada' }, 403);

  if (req.method === 'POST') {
    let b; try { b = await req.json(); } catch { return json({ error: 'datos' }, 400); }
    if (!b || !ID.test(String(b.id ?? '')) || typeof b.imagen !== 'string' || !DONDE.includes(b.donde)) return json({ error: 'datos' }, 400);
    if (!puedeSubirFoto(r.datos, acceso, b.obra)) return json({ error: 'obra' }, 403);
    if (b.imagen.length > MAX_FOTO * 1.4) return json({ error: 'grande' }, 413);
    const bytes = Buffer.from(b.imagen, 'base64');
    if (bytes.length > MAX_FOTO) return json({ error: 'grande' }, 413);
    if (bytes.length < 100 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return json({ error: 'imagen' }, 400);   // solo JPEG
    const foto = { id: b.id, obra: b.obra, donde: b.donde, ref: String(b.ref ?? '').slice(0, 40), nota: String(b.nota ?? '').slice(0, 140),
      fecha: new Date().toISOString(), autor: acceso ? acceso.id : 'dueno', quien: acceso ? acceso.nombre : '', tam: bytes.length };
    // Primero se aparta su sitio en la lista (sin pasarse del máximo aunque suban varias a la vez) y luego se guarda la imagen
    const res = await actualizarPrueba(p.clave, (x) => {
      x.fotos = x.fotos ?? [];
      if (x.fotos.some((f) => f.id === foto.id)) return json({ error: 'repetida' }, 409);
      if (x.fotos.length >= MAX_FOTOS) return json({ error: 'demasiadas', max: MAX_FOTOS }, 409);
      x.fotos.push(foto);
    });
    if (res.corte) return res.corte;
    if (res.error) return json({ error: 'ocupado' }, 503);
    try { await guardarFoto(p.clave, foto.id, bytes); }
    catch {
      await actualizarPrueba(p.clave, (x) => { x.fotos = (x.fotos ?? []).filter((f) => f.id !== foto.id); });
      return json({ error: 'guardar' }, 500);
    }
    return json({ ok: true, foto: publica(foto) });
  }

  if (req.method === 'DELETE') {
    const f = lista.find((x) => x.id === id);
    if (!f) return json({ error: 'no' }, 404);
    if (!puedeQuitarFoto(r.datos, acceso, f)) return json({ error: 'rol' }, 403);
    const res = await actualizarPrueba(p.clave, (x) => { x.fotos = (x.fotos ?? []).filter((y) => y.id !== id); });
    if (res.corte) return res.corte;
    if (res.error) return json({ error: 'ocupado' }, 503);
    await quitarFoto(p.clave, id).catch(() => {});
    return json({ ok: true });
  }
  return json({ error: 'metodo' }, 405);
};
export const config = { path: '/api/prueba/fotos' };
