// PUT /api/prueba/datos · Guarda los datos del programa: { datos, base }
// Solo mientras la prueba está activa: cuando termina, el servidor no deja guardar.
//
// «base» es la versión de los datos sobre la que ha trabajado el programa (la marca
// «actualizado» que recibió al abrir o al guardar por última vez). Si entre medias otro
// dispositivo ha guardado, no se pisa: se responde 409 con los datos nuevos y el programa
// junta los dos cambios y vuelve a guardar. Sin «base» (programas antiguos) se guarda sin mirar.
//
// La oficina y los jefes de obra también guardan, pero solo se aplica lo que su papel permite
// (netlify/lib/permisos.mjs). Si se ha dejado algo sin aplicar, la respuesta trae los datos como
// han quedado para que el programa se ponga al día.
import { json, autorizar, activa, actualizarPrueba, nuevaVersion, MAX_DATOS } from '../lib/prueba.mjs';
import { filtrar, aplicar } from '../lib/permisos.mjs';

export default async (req) => {
  if (req.method !== 'PUT') return json({ error: 'metodo' }, 405);
  const a = await autorizar(req, ['dueno', 'oficina', 'jefe']);
  if (a.resp) return a.resp;
  const { p } = a;
  if (!activa(p.r)) return json({ error: 'terminada' }, 403);
  const texto = await req.text();
  if (texto.length > MAX_DATOS) return json({ error: 'grande' }, 413);
  let b; try { b = JSON.parse(texto); } catch { return json({ error: 'datos' }, 400); }
  if (!b || typeof b.datos !== 'object' || b.datos === null || Array.isArray(b.datos)) return json({ error: 'datos' }, 400);
  if (b.base !== undefined && b.base !== null && typeof b.base !== 'string') return json({ error: 'datos' }, 400);
  if (p.rol !== 'dueno' && b.base === undefined) return json({ error: 'datos' }, 400);   // el equipo siempre dice de qué versión parte
  let ajustado = false;
  const res = await actualizarPrueba(p.clave, (r) => {
    if (!activa(r)) return json({ error: 'terminada' }, 403);
    if (p.acceso && !(r.accesos ?? []).some((x) => x.id === p.acceso.id)) return json({ error: 'enlace' }, 401);   // le han quitado el acceso
    if (b.base !== undefined && r.actualizado && b.base !== r.actualizado)
      return json({ error: 'version', datos: filtrar(r.datos, p.acceso), actualizado: r.actualizado }, 409);
    if (p.rol === 'dueno') r.datos = b.datos;
    else {
      const x = aplicar(r.datos, filtrar(r.datos, p.acceso), b.datos, p.acceso);
      if (x.error) return json({ error: x.error }, 400);
      r.datos = x.datos; ajustado = x.ajustado;
    }
    r.actualizado = nuevaVersion(r.actualizado);
  });
  if (res.corte) return res.corte;
  if (res.error) return json({ error: 'ocupado' }, 503);
  return json({ ok: true, actualizado: res.r.actualizado, ...(ajustado ? { datos: filtrar(res.r.datos, p.acceso) } : {}) });
};
export const config = { path: '/api/prueba/datos' };
