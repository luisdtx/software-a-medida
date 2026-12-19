// PUT /api/prueba/datos · Guarda los datos del programa: { datos, base }
// Solo mientras la prueba está activa: cuando termina, el servidor no deja guardar.
//
// «base» es la versión de los datos sobre la que ha trabajado el programa (la marca
// «actualizado» que recibió al abrir o al guardar por última vez). Si entre medias otro
// dispositivo ha guardado, no se pisa: se responde 409 con los datos nuevos y el programa
// junta los dos cambios y vuelve a guardar. Sin «base» (programas antiguos) se guarda sin mirar.
import { json, pruebaDeLaPeticion, activa, actualizarPrueba, nuevaVersion, MAX_DATOS } from '../lib/prueba.mjs';

export default async (req) => {
  if (req.method !== 'PUT') return json({ error: 'metodo' }, 405);
  const p = await pruebaDeLaPeticion(req);
  if (!p) return json({ error: 'enlace' }, 401);
  if (!activa(p.r)) return json({ error: 'terminada' }, 403);
  const texto = await req.text();
  if (texto.length > MAX_DATOS) return json({ error: 'grande' }, 413);
  let b; try { b = JSON.parse(texto); } catch { return json({ error: 'datos' }, 400); }
  if (!b || typeof b.datos !== 'object' || b.datos === null || Array.isArray(b.datos)) return json({ error: 'datos' }, 400);
  if (b.base !== undefined && b.base !== null && typeof b.base !== 'string') return json({ error: 'datos' }, 400);
  const res = await actualizarPrueba(p.clave, (r) => {
    if (!activa(r)) return json({ error: 'terminada' }, 403);
    if (b.base !== undefined && r.actualizado && b.base !== r.actualizado)
      return json({ error: 'version', datos: r.datos, actualizado: r.actualizado }, 409);
    r.datos = b.datos;
    r.actualizado = nuevaVersion(r.actualizado);
  });
  if (res.corte) return res.corte;
  if (res.error) return json({ error: 'ocupado' }, 503);
  return json({ ok: true, actualizado: res.r.actualizado });
};
export const config = { path: '/api/prueba/datos' };
