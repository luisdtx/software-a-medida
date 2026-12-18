/* ===== Cálculos ===== */
let D = null;
const porId = (lista, id) => lista.find(x => x.id === id);
const ing = id => porId(D.ingredientes, id);
const prov = id => porId(D.proveedores, id);
const IVA = () => num(D.ajustes.iva) / 100;
const sinIva = x => x / (1 + IVA());

/* Ingredientes, elaboraciones intermedias y platos */
const elab = id => porId(D.elaboraciones || [], id);
const costeUnit = i => num(i.cantidad) > 0 ? num(i.precio) / num(i.cantidad) : 0;                 // € por kg, l o ud comprado
const costeReal = i => costeUnit(i) / (1 - Math.min(num(i.merma), 99) / 100);                     // con la merma de limpieza
/** Unidad base (kg, l, ud) de un producto o de una elaboración */
const unidadDe = id => (ing(id) || elab(id))?.unidad || "kg";
/** € por unidad base de un producto (con su merma) o de una elaboración (coste de la receta / lo que rinde) */
function costeBase(id, prof = 0){
  const i = ing(id); if (i) return costeReal(i);
  const e = elab(id); if (!e || prof > 4 || !(num(e.rinde) > 0)) return 0;
  return sum(e.lineas, l => num(l.cantidad) / UNI[unidadDe(l.ing)].f * costeBase(l.ing, prof + 1)) / num(e.rinde);
}
const costeLinea = l => (ing(l.ing) || elab(l.ing)) ? num(l.cantidad) / UNI[unidadDe(l.ing)].f * costeBase(l.ing) : 0;
const costePlato = p => sum(p.lineas, costeLinea);
const costeElab = e => sum(e.lineas, costeLinea);
/** Recorre una cantidad (en g, ml o ud) de un producto o elaboración hasta sus productos de compra: f(producto, cantidad en kg, l o ud) */
function expandir(id, cantUso, f, prof = 0){
  const i = ing(id); if (i) return f(i, cantUso / UNI[i.unidad].f);
  const e = elab(id); if (!e || prof > 4 || !(num(e.rinde) > 0)) return;
  const parte = cantUso / UNI[e.unidad].f / num(e.rinde);
  e.lineas.forEach(l => expandir(l.ing, num(l.cantidad) * parte, f, prof + 1));
}
/** Productos que gasta una ración, en su unidad de compra y contando la merma de limpieza */
function consumoPlato(p){
  const c = {};
  p.lineas.forEach(l => expandir(l.ing, num(l.cantidad), (i, q) => { c[i.id] = (c[i.id] || 0) + q / (1 - Math.min(num(i.merma), 99) / 100); }));
  return c;
}
/** Alérgenos de un producto, una elaboración o un plato (pasan solos de los ingredientes) */
function alergenosDe(x){
  const out = new Set(), ver = (id, prof = 0) => { const i = ing(id); if (i) return (i.alergenos || []).forEach(a => out.add(a)); const e = elab(id); if (e && prof < 5) e.lineas.forEach(l => ver(l.ing, prof + 1)); };
  (x.lineas || []).forEach(l => ver(l.ing)); (x.alergenos || []).forEach(a => out.add(a));
  return ALERGENOS.map(a => a[0]).filter(a => out.has(a));
}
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
const eventoEn = f => (D.eventos || []).find(e => e.fecha === f);
const abierto = f => { const ev = eventoEn(f); return ev && String(ev.factor) !== "" && num(ev.factor) === 0 ? false : !!D.ajustes.abiertos[diaSem(f)]; };
/** Reservas del día, con los grupos confirmados (que también ocupan sala) */
const reservasDe = f => [...(D.reservas || []).filter(r => r.fecha === f),
  ...(D.grupos || []).filter(g => g.fecha === f && g.estado === "confirmado").map(g => ({id:"g-" + g.id, grupo:g.id, fecha:f, turno:g.turno, hora:g.hora, nombre:`${g.tipo}: ${g.cliente}`, personas:num(g.personas), telefono:g.telefono, nota:"Grupo"}))];
/** Previsión del día: media del mismo día de la semana en las 4 semanas anteriores, corregida si es un día especial */
function prevision(f){
  const ev = eventoEn(f), nada = {total:0, sala:0, delivery:0, comensales:0, evento:ev};
  if (!abierto(f)) return nada;
  const prev = [];
  for (let k = 1; prev.length < 4 && k <= 12; k++) { const g = sumaDias(f, -7 * k), v = D.ventas.find(x => x.fecha === g); if (v && v.fecha < hoy() && !eventoEn(g)) prev.push(v); }
  if (!prev.length) return nada;
  const fx = ev && String(ev.factor) !== "" ? num(ev.factor) : 1;
  return {total:sum(prev, totalV) / prev.length * fx, sala:sum(prev, salaV) / prev.length * fx, delivery:sum(prev, v => num(v.delivery)) / prev.length * fx, comensales:sum(prev, v => num(v.comensales)) / prev.length * fx, evento:ev};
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
const ivaCompra = c => sum(c.lineas, l => num(l.paquetes) * num(l.precio) * (ing(l.ing)?.iva ?? num(D.ajustes.ivaSoportado)) / 100);
const comprasEntre = (a, b) => D.compras.filter(c => entre(c.fecha, a, b));
const valorRecuento = r => sum(Object.entries(r.lineas || {}), ([id, q]) => { const i = ing(id); return i ? num(q) * costeUnit(i) : 0; });
const recuentoEn = f => D.recuentos.find(r => r.fecha === f && !r.parcial);
const ultimoRecuento = () => [...D.recuentos].filter(r => r.fecha <= hoy() && !r.parcial).sort((a,b) => b.fecha.localeCompare(a.fecha))[0];
/** Último recuento (completo o rápido) en el que se contó este producto */
const ultimoConteo = i => [...D.recuentos].filter(r => r.fecha <= hoy() && r.lineas?.[i.id] !== undefined && r.lineas[i.id] !== "").sort((a,b) => b.fecha.localeCompare(a.fecha))[0];
function stockTeorico(i){
  const r = ultimoConteo(i); if (!r) return NaN;
  const ent = sum(D.compras.filter(c => c.fecha >= r.fecha), c => sum(c.lineas.filter(l => l.ing === i.id), l => num(l.paquetes) * num(i.cantidad)));
  const sal = sum(D.platos, p => { const q = consumoPlato(p)[i.id]; return q ? unidadesEntre(p, r.fecha, sumaDias(hoy(), -1)) * q : 0; });
  return num(r.lineas?.[i.id]) + ent - sal;
}
/** Lo que se gasta de un producto al mes según las recetas (media de los últimos meses cerrados) */
function consumoMensual(i){
  const ms = mesesDisponibles().filter(m => m < mesActual()).slice(0, 2); if (!ms.length) return 0;
  return sum(ms, m => sum(D.platos, p => num(p.vendidas?.[m]) * (consumoPlato(p)[i.id] || 0))) / ms.length;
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
  D.compras.filter(c => !c.pagada).forEach(c => add(c.vence < hoyS ? hoyS : c.vence, `${prov(c.proveedor)?.nombre || "Proveedor"} · ${c.numero}`, -(totalCompra(c) + ivaCompra(c)), c.vence < hoyS ? "vencido" : "proveedor"));
  const recientes = comprasEntre(sumaDias(hoyS, -90), hoyS), ivaMedio = sum(recientes, totalCompra) ? sum(recientes, ivaCompra) / sum(recientes, totalCompra) : num(D.ajustes.ivaSoportado) / 100;
  const modulos = D.ajustes.regimen === "modulos";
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
    if (fc >= hoyS) add(f, "Compras a proveedores (previstas)", -sinIva(prevision(fc).total) * foodTeo * (1 + ivaMedio), "compraPrev");
    // Impuestos trimestrales: días 20 de abril, julio y octubre, y 30 de enero
    const mm = +f.slice(5, 7);
    if ((dia === 20 && [4,7,10].includes(mm)) || (dia === 30 && mm === 1)) {
      if (modulos) { if (num(D.ajustes.cuotaModulos)) add(f, "Pago trimestral de módulos (IVA e IRPF)", -num(D.ajustes.cuotaModulos), "impuesto"); }
      else {
        const a = f.slice(0,4), qIni = mm === 1 ? `${+a - 1}-10-01` : `${a}-${String(mm - 3).padStart(2,"0")}-01`, qFin = sumaDias(`${a}-${String(mm).padStart(2,"0")}-01`, -1);
        let rep = 0; for (let g = qIni; g <= qFin; g = sumaDias(g, 1)) { const v = D.ventas.find(x => x.fecha === g); rep += v ? totalV(v) : (g >= hoyS ? prevision(g).total : 0); }
        const ivaRep = rep - sinIva(rep), sop = sum(comprasEntre(qIni, qFin), ivaCompra);
        if (ivaRep - sop > 0) add(f, "IVA del trimestre (modelo 303, aproximado)", -(ivaRep - sop), "impuesto");
        if (num(D.ajustes.impTrimestral)) add(f, "Pago a cuenta de IRPF o Sociedades", -num(D.ajustes.impTrimestral), "impuesto");
      }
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
  // Precio pactado con el proveedor
  D.compras.filter(c => c.fecha >= sumaDias(hoyS, -30)).forEach(c => c.lineas.forEach(l => { const i = ing(l.ing); if (i && num(i.pactado) > 0 && num(l.precio) > num(i.pactado) * 1.005)
    A.push(["alto", `${prov(c.proveedor)?.nombre || "Un proveedor"} te ha cobrado de más`, `${i.nombre}: ${fEur(num(l.precio))} el paquete en el albarán ${c.numero}; el precio pactado es ${fEur(num(i.pactado))}. Diferencia: ${fEur((num(l.precio) - num(i.pactado)) * num(l.paquetes))}.`, "compras"]); }));
  // APPCC: temperaturas fuera de rango sin medida tomada, y registros de hoy
  const AP = D.appcc;
  if (AP) {
    AP.registros.filter(r => r.fecha >= sumaDias(hoyS, -7) && fueraDeRango(r) && !String(r.accion || "").trim()).forEach(r => A.push(["alto", `${porId(AP.equipos, r.equipo)?.nombre || "Equipo"} a ${ec(r.temp)} ºC el ${fFecha(r.fecha)}`, "Fuera de su rango y sin anotar qué se hizo. Apúntalo: es lo primero que mira Sanidad.", "appcc"]));
    const faltan = AP.equipos.filter(q => !AP.registros.some(r => r.fecha === hoyS && r.equipo === q.id));
    if (abierto(hoyS) && faltan.length) A.push(["medio", "Temperaturas de hoy sin apuntar", `${faltan.map(q => q.nombre).join(", ")}.`, "appcc"]);
  }
  // Grupos: alérgenos del grupo en el menú y señales sin cobrar
  (D.grupos || []).filter(g => g.estado === "confirmado" && g.fecha >= hoyS && g.fecha <= sumaDias(hoyS, 21)).forEach(g => {
    const x = calcGrupo(g);
    if (x.conflictos.length) A.push(["alto", `El menú de ${g.cliente} lleva ${[...new Set(x.conflictos.map(c => nombreAlergeno(c.alergeno).toLowerCase()))].join(" y ")}`, `En el grupo hay alguien con esa alergia: ${[...new Set(x.conflictos.map(c => c.plato))].join(", ")}. Cámbialo o prepara una alternativa.`, "grupos"]);
    if (num(g.senal) > 0 && !g.senalCobrada && g.fecha <= sumaDias(hoyS, 7)) A.push(["medio", `Señal sin cobrar: ${g.cliente}`, `${fEur0(num(g.senal))} del ${g.tipo.toLowerCase()} del ${fFecha(g.fecha)}.`, "grupos"]);
  });
  // Elaboraciones caducadas o que caducan hoy
  lotesActivos().forEach(l => { const c = caducaLote(l), e = elab(l.elab); if (!c) return;
    if (c < hoyS) A.push(["alto", `${e.nombre} caducada (lote ${l.codigo})`, `Caducó el ${fFecha(c)}. Retírala y apúntala como merma.`, "produccion"]);
    else if (c === hoyS) A.push(["medio", `${e.nombre} caduca hoy (lote ${l.codigo})`, `Quedan ${fNum(num(l.cantidad), 2)} ${UNI[e.unidad].txt}. Úsala hoy o retírala.`, "produccion"]); });
  // Revisiones y documentos
  (D.appcc?.documentos || []).forEach(x => { const p = proximaRevision(x); if (!p || !String(x.nombre).trim()) return;
    if (p < hoyS) A.push(["alto", `${x.nombre}: caducado`, `Tocaba el ${fFecha(p)}. Es de lo primero que piden en una inspección.`, "appcc"]);
    else if (p <= sumaDias(hoyS, 30)) A.push(["medio", `${x.nombre}: vence pronto`, `El ${fFecha(p)}. Llama ya para pedir cita.`, "appcc"]); });
  // Fichajes sin salida
  (D.fichajes || []).filter(x => x.fecha < hoyS && x.entrada && !x.salida).forEach(x => A.push(["medio", `${porId(D.empleados, x.emp)?.nombre || "Alguien"} no fichó la salida el ${fFecha(x.fecha)}`, "Corrígelo en el registro de jornada.", "personal"]));
  const orden = {alto:0, medio:1, ok:2, info:3};
  return A.map(([nivel, titulo, detalle, modulo]) => ({nivel, titulo, detalle, modulo})).sort((a,b) => orden[a.nivel] - orden[b.nivel]);
}

/* Grupos y eventos */
const ESTADOS_GRUPO = [["presupuesto","Presupuesto enviado"],["confirmado","Confirmado"],["celebrado","Celebrado"],["anulado","Anulado"]];
const TIPOS_GRUPO = ["Comunión","Bautizo","Boda","Cumpleaños","Cena de empresa","Comida de empresa","Despedida","Otro"];
function calcGrupo(g){
  const items = (g.menu || []).map(x => { const p = porId(D.platos, x.plato); return {x, p, coste: p ? costePlato(p) * num(x.raciones) : 0, alerg: p ? alergenosDe(p) : []}; });
  const coste = sum(items, i => i.coste) + num(g.extra), precio = num(g.precio), neto = sinIva(precio), margen = neto - coste;
  const pax = num(g.personas), obj = num(D.objetivos.food) / 100, pct = neto > 0 ? coste / neto : NaN;
  const conflictos = items.flatMap(i => i.alerg.filter(a => (g.alergias || []).includes(a)).map(a => ({plato:i.p.nombre, alergeno:a})));
  return {items, coste, precio, neto, margen, pct, pax, total:precio * pax, totalNeto:neto * pax, margenTotal:margen * pax, conflictos,
    pendiente: Math.max(precio * pax - (g.senalCobrada ? num(g.senal) : 0), 0),
    recomendado: obj > 0 && coste > 0 ? Math.ceil(coste / obj * (1 + IVA())) : NaN};
}
const nombreAlergeno = k => (ALERGENOS.find(a => a[0] === k) || [k, k])[1];

/* Producción: qué preparar cada día según la previsión y los grupos */
function racionesPrevistas(f){
  const b = sumaDias(hoy(), -1), a = sumaDias(b, -27), v28 = sum(ventasEntre(a, b), totalV), pv = prevision(f).total;
  const r = {};
  D.platos.forEach(p => { const u = v28 > 0 ? unidadesEntre(p, a, b) / v28 * pv : 0; if (u > 0) r[p.id] = {plato:p, carta:u, grupos:0}; });
  (D.grupos || []).filter(g => g.fecha === f && g.estado === "confirmado").forEach(g => (g.menu || []).forEach(x => {
    const p = porId(D.platos, x.plato); if (!p) return;
    (r[p.id] ||= {plato:p, carta:0, grupos:0}).grupos += num(x.raciones) * num(g.personas);
  }));
  return Object.values(r).map(x => ({...x, total:x.carta + x.grupos})).sort((a, b) => b.total - a.total);
}
const caducaLote = l => { const e = elab(l.elab); return e && num(e.vida) > 0 ? sumaDias(l.fecha, num(e.vida)) : null; };
const lotesActivos = () => (D.lotes || []).filter(l => l.estado === "activo" && elab(l.elab));
function produccion(f){
  const rac = racionesPrevistas(f), nec = {};
  rac.forEach(r => r.plato.lineas.forEach(l => { const e = elab(l.ing); if (!e) return; nec[e.id] = (nec[e.id] || 0) + num(l.cantidad) / UNI[e.unidad].f * r.total; }));
  return (D.elaboraciones || []).map(e => {
    const hay = sum(lotesActivos().filter(l => l.elab === e.id && (!caducaLote(l) || caducaLote(l) >= f)), l => num(l.cantidad));
    const necesita = nec[e.id] || 0;
    return {e, necesita, hay, preparar:Math.max(necesita - hay, 0)};
  });
}

/* Revisiones y documentos */
const sumaMeses = (s, n) => { const f = deIso(s), d = f.getDate(); f.setDate(1); f.setMonth(f.getMonth() + n); f.setDate(Math.min(d, diasDelMes(iso(f).slice(0, 7)))); return iso(f); };
const proximaRevision = x => x.ultima && num(x.cada) > 0 ? sumaMeses(x.ultima, num(x.cada)) : null;

/* Delivery: lo que te deja un plato en la plataforma */
function calcDelivery(p, comision){
  const c = calcPlato(p), pd = num(p.precioDelivery) || c.precio, com = num(comision) / 100;
  const margen = sinIva(pd) - pd * com - c.coste - num(p.envase);
  const den = 1 / (1 + IVA()) - com;
  const minimo = c.coste > 0 && den > 0 ? Math.ceil((c.margen + c.coste + num(p.envase)) / den * 20) / 20 : NaN;
  return {sala:c.margen, precio:pd, margen, minimo, propio:!!num(p.precioDelivery)};
}

/* APPCC */
const fueraDeRango = r => { const q = porId(D.appcc?.equipos || [], r.equipo); return q && r.temp !== "" && r.temp != null && (num(r.temp) < num(q.min) || num(r.temp) > num(q.max)); };
const tareasDelDia = f => (D.appcc?.tareas || []).filter(t => t.frecuencia === "diaria" || (t.frecuencia === "semanal" && num(t.dia) === diaSem(f)));

/* Fichaje */
const minutos = h => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(h || "")); return m ? +m[1] * 60 + +m[2] : NaN; };
function horasFichadas(empId, a, b){
  return sum((D.fichajes || []).filter(x => x.emp === empId && entre(x.fecha, a, b) && x.entrada && x.salida), x => { let d = minutos(x.salida) - minutos(x.entrada); if (d < 0) d += 1440; return isFinite(d) ? d / 60 : 0; });
}

/* Las 3 cosas que hacer esta semana, ordenadas por lo que te ahorran o te hacen ganar al mes */
function acciones3(){
  const out = [], hoyS = hoy(), mp = mesMas(mesActual(), -1), O = D.objetivos;
  // Platos con poco margen: subir al precio recomendado
  // (como mucho un 15 % de subida de golpe: más que eso espanta al cliente; el resto, ajustando la ración)
  D.platos.forEach(p => { const c = calcPlato(p), u = num(p.vendidas?.[mp]); if (c.est !== "alto" || !u || !isFinite(c.recomendado)) return;
    const tope = Math.ceil(c.precio * 1.15 * 20) / 20, nuevo = Math.min(c.recomendado, tope), gana = (sinIva(nuevo) - c.neto) * u * .9;
    out.push({imp:gana, txt:`Sube «${p.nombre}» de ${fEur(c.precio)} a ${fEur(nuevo)}`, det:`Con lo que vendes, son unos ${fEur0(gana)} más al mes${nuevo < c.recomendado ? `. Aun así seguirá por encima de tu objetivo: revisa también la ración` : ""}.`, ir:"carta"}); });
  // Merma oculta del mes pasado
  const real = materiaReal(mp), teo = materiaTeorica(`${mp}-01`, `${mp}-${diasDelMes(mp)}`);
  if (real != null && teo > 0 && real - teo > teo * .02) out.push({imp:(real - teo) * .6, txt:"Pesa las raciones y apunta las mermas", det:`El mes pasado se fueron ${fEur0(real - teo)} de género sin cobrar. Recuperar la mitad ya son ${fEur0((real - teo) / 2)} al mes.`, ir:"inventario"});
  // Subidas de precio de los proveedores
  D.ingredientes.forEach(i => { const h = [...(i.historial || [])].sort((a,b) => a.fecha.localeCompare(b.fecha)), u = h.at(-1), an = h.at(-2);
    if (!u || !an || u.fecha < sumaDias(hoyS, -45) || !(num(an.precio) > 0) || num(u.precio) / num(an.precio) - 1 < .05) return;
    const coste = (num(u.precio) - num(an.precio)) / (num(i.cantidad) || 1) * consumoMensual(i);
    if (coste > 5) out.push({imp:coste, txt:`Pide precio a otro proveedor de ${i.nombre.toLowerCase()}`, det:`Ha subido un ${fPct(num(u.precio) / num(an.precio) - 1, 0)} y te cuesta ${fEur0(coste)} más al mes.`, ir:"compras"}); });
  // Días en los que el personal pesa demasiado
  if (D.empleados.length) DIAS.forEach((n, i) => {
    const fs = [0,1,2,3,4,5,6].map(k => sumaDias(hoyS, k)).find(f => diaSem(f) === i), v = fs ? sinIva(prevision(fs).total) : 0;
    const c = sum(D.empleados, e => (horasTurno(e.turnos[i]) || 0) * costeHora(e)), sobra = c - v * num(O.personal) / 100;
    if (v > 0 && sobra > 15) out.push({imp:sobra * 4.3 * .5, txt:`Ajusta los turnos del ${n.toLowerCase()}`, det:`Ese día el personal se lleva el ${fPct(c / v, 0)} de lo que vendes. Recortar ${fNum(sobra / (c / Math.max(sum(D.empleados, e => horasTurno(e.turnos[i]) || 0), 1)), 0)} horas son unos ${fEur0(sobra * 4.3)} al mes.`, ir:"personal"}); });
  // Facturas vencidas y descuadres: urgentes aunque no ahorren
  const venc = D.compras.filter(c => !c.pagada && c.vence < hoyS);
  if (venc.length) out.push({imp:9e9, txt:`Paga ${venc.length === 1 ? "la factura vencida" : `las ${venc.length} facturas vencidas`}`, det:`${fEur0(sum(venc, c => totalCompra(c) + ivaCompra(c)))} con IVA. Un proveedor contento te sirve antes y mejor.`, ir:"compras"});
  const desc = D.ventas.filter(v => v.fecha >= sumaDias(hoyS, -7) && descuadreV(v) <= -20);
  if (desc.length) out.push({imp:8e9, txt:"Aclara el descuadre de caja", det:`Faltan ${fEur(-sum(desc, descuadreV))} en ${desc.length === 1 ? "un cierre" : `${desc.length} cierres`} de esta semana.`, ir:"ventas"});
  return out.sort((a,b) => b.imp - a.imp).slice(0, 3);
}
