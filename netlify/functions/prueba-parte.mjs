// La pantalla de partes del trabajador (/prueba/reformas/parte/), con su enlace personal:
//   GET    /api/prueba/parte          → su nombre, la obra que le toca hoy según el cuadrante, las obras
//                                       en marcha (solo nombre y capítulos) y sus partes de los últimos días
//   POST   /api/prueba/parte          { id, fecha, obra, cap, horas, nota } → apunta un parte (al buzón)
//   DELETE /api/prueba/parte?id=<id>  → quita un parte suyo que la oficina todavía no ha recogido
// El trabajador no ve precios, costes ni datos de otros, y no puede tocar los datos de la empresa:
// sus partes van al buzón y el programa del dueño los recoge.
// No guarda la ubicación y no es el registro de jornada.
import { json, autorizar, activa, listarBuzon, leerBuzon, meterEnBuzon, sacarDelBuzon, claveBuzon, hoyMadrid, sumaDias, diaSem } from '../lib/prueba.mjs';

const ACTIVAS = ['preparacion', 'curso', 'parada'];
const DIAS_ATRAS = 7;              // se puede apuntar hasta 7 días atrás
const MAX_PENDIENTES = 60;         // partes sin recoger por persona
const MAX_PENDIENTES_PRUEBA = 400; // y en toda la prueba
const txt = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/** La obra que le toca hoy según el cuadrante (o nada si es fin de semana o está de vacaciones o de baja). */
function obraDeHoy(d, t, f) {
  const i = diaSem(f);
  if (i > 4) return '';
  if ((d.ausencias ?? []).some((a) => a?.trabajador === t && f >= a.desde && f <= (a.hasta || a.desde))) return '';
  const lunes = sumaDias(f, -i);
  const semana = d.semanas?.[lunes] ?? (lunes === sumaDias(hoyMadrid(), -diaSem(hoyMadrid())) ? d.cuadrante : null);
  return semana?.[t]?.[i] || '';
}

export default async (req) => {
  const a = await autorizar(req, ['trabajador']);
  if (a.resp) return a.resp;
  const { p } = a, acc = p.acceso, d = p.r.datos ?? {};
  const obras = (d.obras ?? []).filter((o) => o && ACTIVAS.includes(o.estado));
  const hoy = hoyMadrid();

  if (req.method === 'GET') {
    const deHoy = obraDeHoy(d, acc.trabajador, hoy), enEquipo = (o) => (o.equipo ?? []).includes(acc.trabajador);
    const orden = [...obras].sort((x, y) => (y.id === deHoy) - (x.id === deHoy) || enEquipo(y) - enEquipo(x));
    const lista = orden.slice(0, 60).map((o) => ({
      id: o.id, codigo: txt(o.codigo, 20), nombre: txt(o.nombre, 100),
      capitulos: (o.capitulos ?? []).slice(0, 40).map((c) => ({ id: c.id, nombre: txt(c.nombre, 60) })),
    }));
    const nombreObra = (id) => (d.obras ?? []).find((o) => o?.id === id);
    const desc = (x, estado) => {
      const o = nombreObra(x.obra);
      return { id: x.id, fecha: x.fecha, obra: txt(o?.nombre, 100) || 'Obra', cap: txt((o?.capitulos ?? []).find((c) => c.id === x.cap)?.nombre, 60), horas: Number(x.horas) || 0, nota: txt(x.nota, 300), estado };
    };
    const desde = sumaDias(hoy, -14);
    const recibidos = (d.partes ?? []).filter((x) => x?.trabajador === acc.trabajador && x.fecha >= desde).map((x) => desc(x, 'recibido'));
    const pendientes = (await Promise.all((await listarBuzon(p.clave, acc.id)).map((k) => leerBuzon(k).catch(() => null)))).filter(Boolean).map((x) => desc(x, 'pendiente'));
    const ids = new Set(recibidos.map((x) => x.id));
    const partes = [...pendientes.filter((x) => !ids.has(x.id)), ...recibidos].sort((x, y) => y.fecha.localeCompare(x.fecha)).slice(0, 40);
    return json({
      negocio: txt(d.ajustes?.negocio || p.r.negocio, 120), nombre: acc.nombre, activa: activa(p.r), fin: p.r.fin,
      hoy, desde: sumaDias(hoy, -DIAS_ATRAS), obraHoy: lista.some((o) => o.id === deHoy) ? deHoy : '', obras: lista, partes,
    });
  }

  if (req.method === 'POST') {
    if (!activa(p.r)) return json({ error: 'terminada' }, 403);
    let b; try { b = await req.json(); } catch { return json({ error: 'datos' }, 400); }
    const id = String(b?.id ?? ''), fecha = String(b?.fecha ?? ''), horas = Math.round(Number(b?.horas) * 4) / 4;
    if (!/^[a-z0-9]{6,40}$/i.test(id) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return json({ error: 'datos' }, 400);
    if (fecha > hoy || fecha < sumaDias(hoy, -DIAS_ATRAS)) return json({ error: 'fecha' }, 400);
    if (!(horas >= 0.25 && horas <= 16)) return json({ error: 'horas' }, 400);
    const o = obras.find((x) => x.id === b.obra);
    if (!o) return json({ error: 'obra' }, 400);
    const cap = String(b.cap ?? '');
    if (cap && !(o.capitulos ?? []).some((c) => c.id === cap)) return json({ error: 'datos' }, 400);
    if ((d.partes ?? []).some((x) => x?.id === id)) return json({ ok: true });   // ya estaba recogido
    const mios = await listarBuzon(p.clave, acc.id);
    if (!mios.some((k) => k.endsWith(`/${id}`))) {
      if (mios.length >= MAX_PENDIENTES || (await listarBuzon(p.clave)).length >= MAX_PENDIENTES_PRUEBA) return json({ error: 'demasiados' }, 429);
      await meterEnBuzon(claveBuzon(p.clave, acc.id, id), { id, fecha, trabajador: acc.trabajador, obra: o.id, cap, horas, nota: txt(b.nota, 300), acceso: acc.id, enviado: new Date().toISOString() });
    }
    return json({ ok: true });
  }

  if (req.method === 'DELETE') {
    const id = new URL(req.url).searchParams.get('id') ?? '';
    if (!/^[a-z0-9]{6,40}$/i.test(id)) return json({ error: 'datos' }, 400);
    const k = (await listarBuzon(p.clave, acc.id)).find((x) => x.endsWith(`/${id}`));
    if (!k) return json({ error: 'recibido' }, 409);   // la oficina ya lo ha recogido: que lo cambien allí
    await sacarDelBuzon(k);
    return json({ ok: true });
  }
  return json({ error: 'metodo' }, 405);
};
export const config = { path: '/api/prueba/parte' };
