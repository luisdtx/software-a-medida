// Qué puede ver y cambiar cada persona que entra en el programa de una prueba (construcción).
//
//   dueño        todo.
//   oficina      todo, salvo los ajustes (empresa, módulos, listas) y borrar fichas importantes
//                (obras, clientes, proveedores, personas, presupuestos, facturas, compras…).
//   jefe de obra solo SUS obras (las que tienen a esa persona como «Jefe de obra» en Obras → Datos):
//                partes, compras (sin marcar pagos), avance de las partidas, repasos e incidencias.
//                Sin «ver márgenes», no recibe precios de venta, costes por unidad ni el coste por
//                hora de las personas: el servidor ni siquiera se los manda (cada partida lleva solo
//                su «peso» en la obra, para calcular el % hecho).
//   trabajador   solo sus partes desde el móvil (/api/prueba/parte): no entra en el programa.
//
// Lo que manda es el SERVIDOR: el programa esconde botones, pero aunque alguien los forzara, aquí
// solo se aplica lo que su papel permite. Lo que no puede cambiar, no se aplica (y se le devuelven
// los datos como han quedado).

const esObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
// Igualdad sin importar el orden de las claves (el navegador y el servidor pueden ordenarlas distinto)
const canon = (x) => Array.isArray(x) ? x.map(canon) : esObj(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon(x[k])])) : x;
const igual = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const copia = (o) => JSON.parse(JSON.stringify(o));
const idOk = (x) => esObj(x) && typeof x.id === 'string' && x.id.length > 0 && x.id.length <= 40;
const txt = (v, n) => String(v ?? '').slice(0, n);
const numOTxt = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : txt(v, 20));   // los números del programa pueden ir como texto («8,5»)
// Lee un número como lo lee el programa («1.250,5», «8,5 €»…)
function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let s = String(v ?? '').replace(/[€%\s]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s); return Number.isFinite(n) ? n : 0;
}

// Fichas que la oficina no puede borrar (si desaparecen en lo que envía, se recuperan)
export const PROTEGIDAS = ['obras', 'clientes', 'proveedores', 'trabajadores', 'presupuestos', 'facturas', 'costes', 'subcontratos', 'extras', 'maquinas', 'polizas', 'pedidos', 'comparativos', 'precios', 'estructura'];
// Lo que solo toca el dueño
const SOLO_DUENO = ['ajustes', 'listas', 'campos', 'v', 'ejemplo'];

export const obrasDe = (d, acceso) => new Set((d?.obras ?? []).filter((o) => o?.jefe && o.jefe === acceso.trabajador).map((o) => o.id));

/** Lo que recibe cada papel. El dueño y la oficina, todo; el jefe de obra, solo lo de sus obras. */
export function filtrar(d, acceso) {
  if (!d || !acceso || acceso.rol !== 'jefe') return d;
  const mias = obrasDe(d, acceso), dinero = !!acceso.margenes, enMias = (x) => mias.has(x?.obra);
  const obras = (d.obras ?? []).filter((o) => mias.has(o.id)).map((o) => {
    if (dinero) return o;
    const { cobro, retencion, ...resto } = o;
    // Sin precios, cada partida lleva solo lo que pesa en la obra (para calcular el % hecho de la obra)
    const ps = o.partidas ?? [], total = ps.reduce((t, p) => t + num(p.med) * num(p.pv), 0);
    const peso = (p) => (total > 0 ? Math.round((num(p.med) * num(p.pv) / total) * 1e4) / 1e4 : 1);
    return { ...resto, partidas: ps.map((p) => ({ id: p.id, cap: p.cap, codigo: p.codigo, desc: p.desc, ud: p.ud, med: p.med, av: p.av, peso: peso(p), ...(p.lineas ? { lineas: p.lineas } : {}) })) };
  });
  const clientes = new Set(obras.map((o) => o.cliente));
  return {
    v: d.v, ejemplo: false,
    ajustes: { negocio: d.ajustes?.negocio ?? '', ...(d.ajustes?.modulos ? { modulos: d.ajustes.modulos } : {}),
      ...(dinero ? { objetivoMargen: d.ajustes?.objetivoMargen ?? '', avisoDesvio: d.ajustes?.avisoDesvio ?? '' } : {}) },
    trabajadores: (d.trabajadores ?? []).filter((t) => t?.activo !== false).map((t) => ({ id: t.id, nombre: t.nombre, puesto: t.puesto, activo: t.activo, enObra: t.enObra, costeHora: dinero ? t.costeHora : '' })),
    clientes: (d.clientes ?? []).filter((c) => clientes.has(c?.id)).map((c) => ({ id: c.id, nombre: c.nombre, tipo: c.tipo, telefono: c.telefono })),
    proveedores: (d.proveedores ?? []).map((p) => ({ id: p.id, nombre: p.nombre, tipo: p.tipo, telefono: p.telefono, diasPago: p.diasPago })),
    obras,
    partes: (d.partes ?? []).filter(enMias),
    costes: (d.costes ?? []).filter(enMias),
    usos: (d.usos ?? []).filter(enMias),
    maquinas: (d.maquinas ?? []).map((m) => ({ id: m.id, nombre: m.nombre, tipo: m.tipo, costeHora: dinero ? m.costeHora : '' })),
    repasos: (d.repasos ?? []).filter(enMias),
    incidencias: (d.incidencias ?? []).filter(enMias),
    subcontratos: [], extras: [], facturas: [], presupuestos: [], precios: [], estructura: [], documentos: [],
    cuadrante: {}, semanas: {}, ausencias: [], pedidos: [], comparativos: [], polizas: [],
    listas: d.listas ?? {}, campos: d.campos ?? {},
  };
}

/* Fotos de obra: el dueño y la oficina, todas; el jefe de obra, las de sus obras, y solo quita las suyas.
   `acceso` null = el dueño. */
export function puedeVerFoto(d, acceso, f) {
  if (!acceso || acceso.rol === 'oficina') return true;
  return acceso.rol === 'jefe' && obrasDe(d, acceso).has(f?.obra);
}
export function puedeSubirFoto(d, acceso, obra) {
  const o = (d?.obras ?? []).find((x) => x?.id === obra);
  if (!o) return false;
  if (!acceso || acceso.rol === 'oficina') return true;
  return acceso.rol === 'jefe' && !!o.jefe && o.jefe === acceso.trabajador;
}
export function puedeQuitarFoto(d, acceso, f) {
  if (!acceso || acceso.rol === 'oficina') return true;
  return acceso.rol === 'jefe' && f?.autor === acceso.id && obrasDe(d, acceso).has(f?.obra);
}

/**
 * Aplica a los datos completos de la empresa (`actual`) lo que envía alguien que no es el dueño.
 * `antes` es lo que esa persona recibió (filtrado) y `nuevo` lo que envía. Devuelve
 * { datos, ajustado } (ajustado = se ha dejado algo sin aplicar) o { error }.
 */
export function aplicar(actual, antes, nuevo, acceso) {
  if (!esObj(nuevo)) return { error: 'datos' };
  if (acceso.rol === 'oficina') return aplicarOficina(actual, nuevo);
  if (acceso.rol === 'jefe') return aplicarJefe(actual, antes, nuevo, acceso);
  return { error: 'rol' };
}

function aplicarOficina(actual, nuevo) {
  const d = copia(nuevo);
  let ajustado = false;
  if (!actual) return { datos: d, ajustado };
  for (const k of SOLO_DUENO) { if (k in actual) d[k] = copia(actual[k]); else delete d[k]; }   // se queda lo del dueño
  for (const col of PROTEGIDAS) {
    const viejas = Array.isArray(actual[col]) ? actual[col] : [];
    if (!Array.isArray(d[col])) { if (viejas.length) { d[col] = copia(viejas); ajustado = true; } continue; }
    const ids = new Set(d[col].filter(idOk).map((x) => x.id));
    const faltan = viejas.filter((x) => idOk(x) && !ids.has(x.id));
    if (faltan.length) { d[col].push(...copia(faltan)); ajustado = true; }
  }
  return { datos: d, ajustado };
}

/* Cambios de una colección: nuevas, cambiadas y quitadas respecto a lo que recibió */
function cambiosDe(antes, nuevo, col) {
  const A = new Map((Array.isArray(antes?.[col]) ? antes[col] : []).filter(idOk).map((x) => [x.id, x]));
  const N = new Map((Array.isArray(nuevo?.[col]) ? nuevo[col] : []).filter(idOk).map((x) => [x.id, x]));
  const nuevas = [], cambiadas = [], quitadas = [];
  for (const [id, x] of N) { const a = A.get(id); if (!a) nuevas.push(x); else if (!igual(a, x)) cambiadas.push(x); }
  for (const [id, a] of A) if (!N.has(id)) quitadas.push(a);
  return { nuevas, cambiadas, quitadas, raras: (Array.isArray(nuevo?.[col]) ? nuevo[col].length : 0) !== N.size };
}

function aplicarJefe(actual, antes, nuevo, acceso) {
  if (!actual) return { error: 'datos' };
  const d = copia(actual), mias = obrasDe(d, acceso);
  const trabajadores = new Set((d.trabajadores ?? []).map((t) => t.id)), maquinas = new Set((d.maquinas ?? []).map((m) => m.id));
  let ajustado = false;
  const no = () => { ajustado = true; };

  // Colecciones de sus obras: puede añadir y cambiar (solo dentro de sus obras); quitar, solo partes.
  const REGLAS = {
    partes: { ok: (x) => mias.has(x.obra) && trabajadores.has(x.trabajador), quitar: true,
      limpiar: (x) => ({ id: x.id, fecha: txt(x.fecha, 10), trabajador: x.trabajador, obra: x.obra, cap: txt(x.cap, 40), horas: numOTxt(x.horas), nota: txt(x.nota, 300), ...(x.movil ? { movil: true } : {}) }) },
    // Las compras las apunta, pero lo pagado o no lo lleva la oficina: una compra suya entra como no pagada
    costes: { ok: (x) => mias.has(x.obra), quitar: false, prohibido: (x, viejo) => (viejo ? String(x.pagado || '') !== String(viejo.pagado || '') : !!x.pagado),
      limpiar: (x, viejo) => ({ id: x.id, fecha: txt(x.fecha, 10), obra: x.obra, cap: txt(x.cap, 40), tipo: txt(x.tipo, 10), proveedor: txt(x.proveedor, 40), concepto: txt(x.concepto, 200), doc: txt(x.doc, 60),
        importe: numOTxt(x.importe), iva: numOTxt(x.iva), vence: txt(x.vence, 10), pagado: viejo ? viejo.pagado : false, ...(viejo?.pedido ? { pedido: viejo.pedido } : {}) }) },
    usos: { ok: (x) => mias.has(x.obra) && maquinas.has(x.maquina), quitar: false,
      limpiar: (x) => ({ id: x.id, fecha: txt(x.fecha, 10), maquina: x.maquina, obra: x.obra, horas: numOTxt(x.horas) }) },
    repasos: { ok: (x) => mias.has(x.obra), quitar: true, limpiar: (x) => copia(x) },
    incidencias: { ok: (x) => mias.has(x.obra), quitar: false, limpiar: (x) => copia(x) },
  };
  for (const [col, r] of Object.entries(REGLAS)) {
    const c = cambiosDe(antes, nuevo, col);
    if (c.raras) no();
    d[col] = Array.isArray(d[col]) ? d[col] : [];
    for (const x of c.nuevas) {
      if (d[col].some((y) => y.id === x.id) || !r.ok(x)) { no(); continue; }
      if (r.prohibido?.(x, null)) no();
      d[col].push(r.limpiar(x));
    }
    for (const x of c.cambiadas) {
      const i = d[col].findIndex((y) => y.id === x.id);
      if (i < 0 || !r.ok(d[col][i]) || !r.ok(x)) { no(); continue; }
      if (r.prohibido?.(x, d[col][i])) no();
      d[col][i] = r.limpiar(x, d[col][i]);
    }
    for (const x of c.quitadas) {
      const i = d[col].findIndex((y) => y.id === x.id);
      if (i < 0) continue;
      if (!r.quitar || !r.ok(d[col][i])) { no(); continue; }
      d[col].splice(i, 1);
    }
  }

  // Proveedores: puede dar de alta uno nuevo (al apuntar un albarán), no cambiar ni quitar los que hay
  const cp = cambiosDe(antes, nuevo, 'proveedores');
  d.proveedores = Array.isArray(d.proveedores) ? d.proveedores : [];
  for (const x of cp.nuevas) {
    if (d.proveedores.some((y) => y.id === x.id)) { no(); continue; }
    d.proveedores.push({ id: x.id, nombre: txt(x.nombre, 120), tipo: txt(x.tipo, 10), telefono: txt(x.telefono, 30), diasPago: Number(x.diasPago) || 60 });
  }
  if (cp.cambiadas.length || cp.quitadas.length) no();

  // Obras: solo el avance de las partidas (% hecho) y su historial, y solo en sus obras
  const A = new Map((antes?.obras ?? []).filter(idOk).map((o) => [o.id, o]));
  for (const o of (Array.isArray(nuevo.obras) ? nuevo.obras : []).filter(idOk)) {
    const a = A.get(o.id);
    if (!a) { no(); continue; }                        // no puede crear obras
    if (igual(a, o)) continue;
    const real = d.obras.find((x) => x.id === o.id);
    if (!real || !mias.has(o.id)) { no(); continue; }
    const av = new Map((o.partidas ?? []).filter(idOk).map((p) => [p.id, p.av]));
    for (const p of real.partidas ?? []) if (av.has(p.id)) { const v = Number(av.get(p.id)); if (Number.isFinite(v) && v >= 0 && v <= 100) p.av = v; else no(); }
    if (Array.isArray(o.avances)) real.avances = o.avances.filter((x) => idOk(x) && esObj(x.valores)).slice(-200).map((x) => ({ id: x.id, fecha: txt(x.fecha, 10), nota: txt(x.nota, 120), valores: x.valores }));
    // Cualquier otro cambio en la obra no se aplica
    const { partidas: p1, avances: v1, ...resto1 } = a, { partidas: p2, avances: v2, ...resto2 } = o;
    const sinAv = (ps) => (ps ?? []).map(({ av, ...p }) => p);
    if (!igual(resto1, resto2) || !igual(sinAv(p1), sinAv(p2))) no();
  }
  if ((antes?.obras ?? []).some((o) => !(nuevo.obras ?? []).some((x) => x?.id === o.id))) no();   // no puede quitar obras

  // Todo lo demás (personas, clientes, ajustes, presupuestos…) no lo puede cambiar: se queda como está.
  // Sin «ver márgenes», los precios que no recibió siguen como estaban en `actual`.
  return { datos: d, ajustado };
}
