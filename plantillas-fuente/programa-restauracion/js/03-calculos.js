/* ===== Cálculos ===== */
let D = null;
const porId = (lista, id) => lista.find(x => x.id === id);
const ing = id => porId(D.ingredientes, id);
const prov = id => porId(D.proveedores, id);
const IVA = () => num(D.ajustes.iva) / 100;
const sinIva = x => x / (1 + IVA());

/* Ingredientes y platos */
const costeUnit = i => num(i.cantidad) > 0 ? num(i.precio) / num(i.cantidad) : 0;                 // € por kg, l o ud comprado
const costeReal = i => costeUnit(i) / (1 - Math.min(num(i.merma), 99) / 100);                     // con la merma de limpieza
const costeLinea = l => { const i = ing(l.ing); return i ? num(l.cantidad) / UNI[i.unidad].f * costeReal(i) : 0; };
const costePlato = p => sum(p.lineas, costeLinea);
function calcPlato(p){
  const precio = num(p.precio), coste = costePlato(p), neto = sinIva(precio), margen = neto - coste;
  const pct = neto > 0 ? coste / neto : NaN, obj = num(D.objetivos.food) / 100;
  const est = precio > 0 && coste > 0 ? (pct <= obj ? "ok" : pct <= obj + .05 ? "medio" : "alto") : "vacio";
  return {precio, coste, neto, margen, pct, est, recomendado: obj > 0 && coste > 0 ? Math.ceil(coste / obj * (1 + IVA()) * 20) / 20 : NaN};
}

/* Ventas */
const totalV = v => num(v.comida) + num(v.cena) + num(v.delivery);
const salaV = v => num(v.comida) + num(v.cena);
const descuadreV = v => num(v.efectivo) + num(v.tarjeta) - salaV(v);
const ventasEntre = (a, b) => D.ventas.filter(v => entre(v.fecha, a, b));
const ventasMes = m => D.ventas.filter(v => mesDe(v.fecha) === m);
const abierto = f => !!D.ajustes.abiertos[diaSem(f)];
/** Previsión del día: media del mismo día de la semana en las 4 semanas anteriores */
function prevision(f){
  if (!abierto(f)) return {total:0, sala:0, delivery:0, comensales:0};
  const prev = [];
  for (let k = 1; prev.length < 4 && k <= 12; k++) { const v = D.ventas.find(x => x.fecha === sumaDias(f, -7 * k)); if (v && v.fecha < hoy()) prev.push(v); }
  if (!prev.length) return {total:0, sala:0, delivery:0, comensales:0};
  return {total:sum(prev, totalV) / prev.length, sala:sum(prev, salaV) / prev.length, delivery:sum(prev, v => num(v.delivery)) / prev.length, comensales:sum(prev, v => num(v.comensales)) / prev.length};
}
/** Unidades de un plato vendidas entre dos fechas: reparte las del mes según lo vendido cada día */
function unidadesEntre(p, a, b){
  let u = 0;
  for (let m = mesDe(a); m <= mesDe(b); m = mesMas(m, 1)) {
    const vm = sum(ventasMes(m), totalV); if (!vm) continue;
    const parte = sum(ventasMes(m).filter(v => entre(v.fecha, a, b)), totalV);
    u += num(p.vendidas?.[m]) * parte / vm;
  }
  return u;
}

/* Personal */
const costeEmp = e => num(e.bruto) * num(e.pagas) / 12 * (1 + num(D.ajustes.ss) / 100);
const costeHora = e => { const h = num(e.horas) * 52 / 12; return h > 0 ? costeEmp(e) / h : 0; };
const personalMes = () => sum(D.empleados, costeEmp);
function horasTurno(txt){
  const s = String(txt || "").trim().toLowerCase(); if (!s) return 0;
  const re = /(\d{1,2})(?:[:.h](\d{2}))?\s*(?:-|–|a)\s*(\d{1,2})(?:[:.h](\d{2}))?/g; let m, t = 0, hay = false;
  while ((m = re.exec(s))) { hay = true; const a = +m[1] + (+m[2] || 0) / 60; let b = +m[3] + (+m[4] || 0) / 60; if (a > 24 || b > 24) return NaN; if (b <= a) b += 24; t += b - a; }
  if (hay) return t; const solo = s.match(/^(\d+(?:[.,]\d+)?)\s*h?$/); return solo ? num(solo[1]) : NaN;
}
const horasSemana = e => sum(e.turnos, t => horasTurno(t) || 0);
const fijosMes = () => sum(D.fijos, f => num(f.importe));

/* Compras e inventario */
const totalCompra = c => sum(c.lineas, l => num(l.paquetes) * num(l.precio));
const comprasEntre = (a, b) => D.compras.filter(c => entre(c.fecha, a, b));
const valorRecuento = r => sum(Object.entries(r.lineas || {}), ([id, q]) => { const i = ing(id); return i ? num(q) * costeUnit(i) : 0; });
const recuentoEn = f => D.recuentos.find(r => r.fecha === f);
const ultimoRecuento = () => [...D.recuentos].filter(r => r.fecha <= hoy()).sort((a,b) => b.fecha.localeCompare(a.fecha))[0];
function stockTeorico(i){
  const r = ultimoRecuento(); if (!r) return NaN;
  const ent = sum(D.compras.filter(c => c.fecha >= r.fecha), c => sum(c.lineas.filter(l => l.ing === i.id), l => num(l.paquetes) * num(i.cantidad)));
  const sal = sum(D.platos, p => { const l = p.lineas.filter(x => x.ing === i.id); if (!l.length) return 0;
    return unidadesEntre(p, r.fecha, sumaDias(hoy(), -1)) * sum(l, x => num(x.cantidad)) / UNI[i.unidad].f / (1 - Math.min(num(i.merma), 99) / 100); });
  return num(r.lineas?.[i.id]) + ent - sal;
}
/** Coste de materia prima real de un mes: inventario inicial + compras − inventario final */
function materiaReal(m){
  const ini = recuentoEn(`${m}-01`), fin = recuentoEn(`${mesMas(m, 1)}-01`);
  if (!ini || !fin) return null;
  return valorRecuento(ini) + sum(comprasEntre(`${m}-01`, `${m}-${diasDelMes(m)}`), totalCompra) - valorRecuento(fin);
}
const materiaTeorica = (a, b) => sum(D.platos, p => unidadesEntre(p, a, b) * costePlato(p));

/* Resumen de un mes (o de un tramo) para el cuadro de mando y la cuenta de resultados */
function resumen(a, b){
  const vs = ventasEntre(a, b);
  const bruto = sum(vs, totalV), sala = sum(vs, salaV), delivery = sum(vs, v => num(v.delivery)), comensales = sum(vs, v => num(v.comensales));
  const tarjeta = sum(vs, v => num(v.tarjeta));
  const netas = sinIva(bruto);
  const teo = materiaTeorica(a, b);
  const comisiones = delivery * num(D.ajustes.comDelivery) / 100 + tarjeta * num(D.ajustes.comTarjeta) / 100;
  return {vs, bruto, sala, delivery, comensales, tarjeta, netas, dias:vs.length, ticket: comensales ? sala / comensales : NaN,
    teo, foodTeo: netas ? teo / netas : NaN, comisiones, descuadre: sum(vs, descuadreV)};
}
function cuentaMes(m){
  const fin = `${m}-${String(diasDelMes(m)).padStart(2,"0")}`, actual = m === mesActual();
  const r = resumen(`${m}-01`, fin);
  let brutoCierre = r.bruto;
  if (actual) for (let f = hoy(); f <= fin; f = sumaDias(f, 1)) { if (!D.ventas.find(v => v.fecha === f)) brutoCierre += prevision(f).total; }
  const netas = sinIva(brutoCierre), factor = r.bruto ? brutoCierre / r.bruto : 1;
  const real = actual ? null : materiaReal(m);
  const foodTeo = isFinite(r.foodTeo) ? r.foodTeo : num(D.objetivos.food) / 100;
  const materia = real ?? netas * foodTeo;
  const comisiones = r.comisiones * factor, personal = personalMes(), fijos = fijosMes();
  const porCategoria = {}; D.fijos.forEach(f => porCategoria[f.categoria] = (porCategoria[f.categoria] || 0) + num(f.importe));
  const margenBruto = netas - materia - comisiones, ebitda = margenBruto - personal - fijos;
  const varRate = netas ? (materia + comisiones) / netas : NaN;
  const equilibrio = varRate < 1 ? (personal + fijos) / (1 - varRate) * (1 + IVA()) : NaN;
  return {m, actual, ...r, brutoCierre, netasCierre:netas, materia, materiaEsReal: real != null, foodReal: real != null ? real / netas : NaN,
    comisionesCierre:comisiones, personal, fijos, porCategoria, margenBruto, ebitda,
    pFood: netas ? materia / netas : NaN, pPersonal: netas ? personal / netas : NaN, pPrime: netas ? (materia + personal) / netas : NaN, pEbitda: netas ? ebitda / netas : NaN, equilibrio};
}

/* Ingeniería de menú (método Kasavana-Smith) */
const enGrupo = (p, g) => !g || g === "todo" ? true : g === "comida" ? (p.categoria || "Raciones") !== "Bebidas" : (p.categoria || "Raciones") === g;
function ingenieriaMenu(m, grupo = "todo"){
  const items = D.platos.filter(p => enGrupo(p, grupo)).map(p => ({p, c:calcPlato(p), u:num(p.vendidas?.[m])})).filter(x => x.u > 0 && x.c.coste > 0);
  const n = items.length, totalU = sum(items, x => x.u);
  const margenMedio = totalU ? sum(items, x => x.c.margen * x.u) / totalU : 0, umbral = n ? 0.7 / n : 0;
  items.forEach(x => {
    x.pop = totalU ? x.u / totalU : 0; x.contrib = x.c.margen * x.u;
    const alta = x.pop >= umbral, rentable = x.c.margen >= margenMedio;
    x.clase = alta && rentable ? "estrella" : alta ? "caballo" : rentable ? "puzle" : "perro";
  });
  return {items, margenMedio, umbral, totalU};
}
const CLASES_MENU = {
  estrella:{nombre:"Estrella", nivel:"ok", que:"Se vende mucho y deja buen margen. Mantenla visible y no la toques."},
  caballo:{nombre:"Caballo de batalla", nivel:"medio", que:"Se vende mucho pero deja poco. Sube un poco el precio o ajusta la ración."},
  puzle:{nombre:"Puzle", nivel:"info", que:"Deja buen margen pero se vende poco. Promociónalo: recomiéndalo en sala o mejora su sitio en la carta."},
  perro:{nombre:"Perro", nivel:"alto", que:"Se vende poco y deja poco. Cámbialo o quítalo de la carta."}
};

/* Tesorería: previsión del saldo día a día */
function tesoreria(horizonte){
  const T = D.tesoreria, hoyS = hoy(), filas = [], movs = [];
  const r3 = resumen(sumaDias(hoyS, -28), sumaDias(hoyS, -1));
  const foodTeo = isFinite(r3.foodTeo) ? r3.foodTeo : num(D.objetivos.food) / 100;
  const pesos = D.compras.length ? sum(D.compras, c => totalCompra(c) * num(prov(c.proveedor)?.plazo)) / sum(D.compras, totalCompra) : 15;
  const plazoMedio = Math.round(pesos);
  const add = (fecha, concepto, importe, tipo) => { if (Math.abs(importe) >= .5) movs.push({fecha, concepto, importe, tipo}); };
  // Pagos a proveedores pendientes (los vencidos, hoy)
  D.compras.filter(c => !c.pagada).forEach(c => add(c.vence < hoyS ? hoyS : c.vence, `${prov(c.proveedor)?.nombre || "Proveedor"} · ${c.numero}`, -totalCompra(c) * (1 + num(D.ajustes.ivaSoportado) / 100), c.vence < hoyS ? "vencido" : "proveedor"));
  const finH = sumaDias(hoyS, horizonte);
  for (let f = hoyS; f <= finH; f = sumaDias(f, 1)) {
    const p = D.ventas.find(v => v.fecha === f) ? null : prevision(f);
    if (p && p.sala) add(f, "Cobros en sala (previstos)", p.sala * (1 - num(D.ajustes.comTarjeta) / 100 * .7), "cobro");
    if (diaSem(f) === 0) { // las plataformas de delivery pagan los lunes lo de la semana anterior
      let d = 0; for (let k = 1; k <= 7; k++) { const g = sumaDias(f, -k), v = D.ventas.find(x => x.fecha === g); d += v ? num(v.delivery) : prevision(g).delivery; }
      if (d) add(f, "Liquidación de plataformas de delivery", d * (1 - num(D.ajustes.comDelivery) / 100), "cobro");
    }
    const dm = diasDelMes(mesDe(f)), dia = +f.slice(8, 10);
    D.fijos.forEach(x => { if (num(x.importe) && Math.min(num(x.dia) || 1, dm) === dia) add(f, x.nombre, -num(x.importe), "fijo"); });
    if (Math.min(num(D.ajustes.diaNominas) || 30, dm) === dia && D.empleados.length) add(f, "Nóminas y Seguridad Social", -personalMes(), "nomina");
    const fc = sumaDias(f, -plazoMedio);
    if (fc >= hoyS) add(f, "Compras a proveedores (previstas)", -sinIva(prevision(fc).total) * foodTeo * (1 + num(D.ajustes.ivaSoportado) / 100), "compraPrev");
    // IVA trimestral (modelo 303): días 20 de abril, julio y octubre, y 30 de enero
    const mm = +f.slice(5, 7);
    if ((dia === 20 && [4,7,10].includes(mm)) || (dia === 30 && mm === 1)) {
      const a = f.slice(0,4), qIni = mm === 1 ? `${+a - 1}-10-01` : `${a}-${String(mm - 3).padStart(2,"0")}-01`, qFin = sumaDias(`${a}-${String(mm).padStart(2,"0")}-01`, -1);
      let rep = 0; for (let g = qIni; g <= qFin; g = sumaDias(g, 1)) { const v = D.ventas.find(x => x.fecha === g); rep += v ? totalV(v) : (g >= hoyS ? prevision(g).total : 0); }
      const ivaRep = rep - sinIva(rep), sop = sum(comprasEntre(qIni, qFin), totalCompra) * num(D.ajustes.ivaSoportado) / 100;
      if (ivaRep - sop > 0) add(f, `IVA del trimestre (modelo 303, aproximado)`, -(ivaRep - sop), "impuesto");
    }
  }
  (T.movimientos || []).forEach(x => { if (entre(x.fecha, hoyS, finH)) add(x.fecha, x.concepto, num(x.importe), "manual"); });
  let saldo = num(T.saldo); let min = {saldo, fecha:hoyS};
  for (let f = hoyS; f <= finH; f = sumaDias(f, 1)) {
    const delDia = movs.filter(x => x.fecha === f);
    saldo += sum(delDia, x => x.importe);
    filas.push({fecha:f, saldo, entra:sum(delDia.filter(x => x.importe > 0), x => x.importe), sale:-sum(delDia.filter(x => x.importe < 0), x => x.importe)});
    if (saldo < min.saldo) min = {saldo, fecha:f};
  }
  return {filas, movs, min, final:saldo, plazoMedio};
}

/* Centro de avisos */
function avisos(){
  const A = [], hoyS = hoy(), O = D.objetivos;
  const c = cuentaMes(mesActual());
  if (c.bruto && c.ebitda < 0) A.push(["alto", "Este mes vas camino de perder dinero", `Al ritmo actual cerrarías el mes con ${fEur0(c.ebitda)} de resultado.`, "resultados"]);
  D.compras.filter(x => !x.pagada && x.vence < hoyS).forEach(x => A.push(["alto", `Factura vencida: ${prov(x.proveedor)?.nombre || "proveedor"}`, `${x.numero} venció el ${fFecha(x.vence)} (${fEur(totalCompra(x))} sin IVA).`, "compras"]));
  D.ventas.filter(v => v.fecha >= sumaDias(hoyS, -7) && descuadreV(v) <= -20).forEach(v => A.push(["alto", `Descuadre de caja el ${DIAS[diaSem(v.fecha)].toLowerCase()} ${fFecha(v.fecha)}`, `Faltan ${fEur(-descuadreV(v))} entre lo cobrado y lo vendido en sala.`, "ventas"]));
  D.ingredientes.forEach(i => {
    const h = (i.historial || []).filter(x => x.fecha >= sumaDias(hoyS, -45)).sort((a,b) => a.fecha.localeCompare(b.fecha));
    const antes = [...(i.historial || [])].filter(x => x.fecha < (h[0]?.fecha || "9")).sort((a,b) => b.fecha.localeCompare(a.fecha))[0];
    if (h.length && antes && num(antes.precio) > 0) { const sube = num(i.precio) / num(antes.precio) - 1; if (sube >= .05) A.push([sube >= .1 ? "alto" : "medio", `${i.nombre} ha subido un ${fPct(sube, 0)}`, `Ahora ${fEur(num(i.precio))} el paquete. Afecta a ${D.platos.filter(p => p.lineas.some(l => l.ing === i.id)).length} platos.`, "compras"]); }
  });
  D.platos.map(p => ({p, x:calcPlato(p)})).filter(o => o.x.est === "alto").sort((a,b) => b.x.pct - a.x.pct).slice(0, 3)
    .forEach(({p,x}) => A.push(["medio", `${p.nombre} deja poco margen`, `Materia prima: ${fPct(x.pct)} del precio. Para tu objetivo, cóbralo a ${fEur(x.recomendado)}.`, "carta"]));
  if (c.bruto && c.pPrime > num(O.prime) / 100) A.push(["medio", `Prime cost del ${fPct(c.pPrime)}`, `Materia prima + personal por encima de tu objetivo (${ec(num(O.prime))} %).`, "resultados"]);
  const bajos = D.ingredientes.filter(i => { const s = stockTeorico(i); return isFinite(s) && num(i.min) > 0 && s < num(i.min); });
  if (bajos.length) A.push(["medio", `${bajos.length} ${bajos.length === 1 ? "producto está" : "productos están"} bajo mínimos`, bajos.slice(0, 4).map(i => i.nombre).join(", ") + (bajos.length > 4 ? "…" : ""), "inventario"]);
  D.empleados.forEach(e => { const d = horasSemana(e) - num(e.horas); if (d > .01) A.push(["medio", `${e.nombre}: ${fNum(d)} h por encima de su contrato`, "Según el cuadrante de esta semana.", "personal"]); });
  if (num(D.tesoreria.saldo) || D.tesoreria.saldo === 0) {
    const t = tesoreria(30);
    if (t.min.saldo < 0) A.push(["alto", "El banco se queda en negativo", `Previsión: ${fEur0(t.min.saldo)} el ${fFechaLarga(t.min.fecha)}.`, "tesoreria"]);
    else if (t.min.saldo < 1500) A.push(["medio", "Saldo bajo en los próximos 30 días", `Mínimo previsto: ${fEur0(t.min.saldo)} el ${fFechaLarga(t.min.fecha)}.`, "tesoreria"]);
  }
  const mp = mesMas(mesActual(), -1), real = materiaReal(mp), teo = materiaTeorica(`${mp}-01`, `${mp}-${diasDelMes(mp)}`);
  if (real != null && teo > 0 && real / teo - 1 > .03) A.push(["medio", `Merma oculta en ${nombreMes(mp).toLowerCase()}: ${fEur0(real - teo)}`, `Has gastado un ${fPct(real / teo - 1)} más de materia prima de lo que dicen tus recetas.`, "inventario"]);
  const orden = {alto:0, medio:1, ok:2, info:3};
  return A.map(([nivel, titulo, detalle, modulo]) => ({nivel, titulo, detalle, modulo})).sort((a,b) => orden[a.nivel] - orden[b.nivel]);
}
