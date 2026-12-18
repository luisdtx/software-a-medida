/* ===== Cálculos: obras, costes, cobros, tesorería y avisos ===== */
const porId = (lista, id) => (lista || []).find(x => x.id === id);
const trab = id => porId(D.trabajadores, id);
const obraP = id => porId(D.obras, id);
const cli = id => porId(D.clientes, id);
const prov = id => porId(D.proveedores, id);
const maq = id => porId(D.maquinas, id);
const nomCli = id => cli(id)?.nombre || "Sin cliente";
const nomProv = id => prov(id)?.nombre || "Sin proveedor";
const nomObra = id => obraP(id)?.nombre || "Sin obra";
const corto = (s, n = 38) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
const ACTIVAS = ["preparacion","curso","parada"];
const obrasActivas = () => D.obras.filter(o => ACTIVAS.includes(o.estado));
const capNombre = (o, id) => o.capitulos.find(c => c.id === id)?.nombre || "Sin capítulo";
const costeH = id => num(trab(id)?.costeHora);
const vacioN = () => ({mo:0, mat:0, sub:0, maq:0, otros:0});
const totN = n => n.mo + n.mat + n.sub + n.maq + n.otros;

/* Costes reales de una obra (opcionalmente hasta una fecha y por capítulo) */
function realDe(obraId, {cap = null, hasta = null, desde = null} = {}){
  const r = vacioN(), ok = f => (!hasta || f <= hasta) && (!desde || f >= desde), capOk = c => cap === null || (c || "") === cap;
  D.partes.forEach(p => { if (p.obra === obraId && ok(p.fecha) && capOk(p.cap)) r.mo += num(p.horas) * costeH(p.trabajador); });
  D.costes.forEach(c => { if (c.obra === obraId && ok(c.fecha) && capOk(c.cap)) r[c.tipo in r ? c.tipo : "otros"] += num(c.importe); });
  if (cap === null || cap === "") D.usos.forEach(u => { if (u.obra === obraId && ok(u.fecha)) r.maq += num(u.horas) * num(maq(u.maquina)?.costeHora); });
  return r;
}
const extrasDe = (obraId, estados = ["aprobado","facturado"]) => D.extras.filter(e => e.obra === obraId && estados.includes(e.estado));
const tFac = f => { const base = num(f.importe), iva = base * num(f.iva) / 100, ret = base * num(f.retencion) / 100; return {base, iva, ret, total:base + iva - ret}; };

/* La foto completa de una obra */
function calcObra(o){
  const prev = vacioN(), ej = vacioN();
  let venta = 0, prod = 0;
  o.partidas.forEach(p => { const m = num(p.med), a = Math.min(Math.max(num(p.av), 0), 100) / 100;
    venta += m * num(p.pv); prod += m * num(p.pv) * a;
    ["mo","mat","maq","sub"].forEach(k => { prev[k] += m * num(p[k]); ej[k] += m * num(p[k]) * a; }); });
  const ex = extrasDe(o.id), vEx = sum(ex, e => num(e.venta)), cEx = sum(ex, e => num(e.coste));
  prev.otros += cEx; ej.otros += cEx;
  const ventaTot = venta + vEx, produccion = prod + vEx, real = realDe(o.id);
  const costePrev = totN(prev), costeEj = totN(ej), costeReal = totN(real);
  const terminada = ["terminada","cerrada"].includes(o.estado);
  const cpi = costeReal > 0 && costeEj > 0 ? costeEj / costeReal : 1;
  const eac = terminada ? costeReal : costeEj > costePrev * .08 ? costeReal + (costePrev - costeEj) / Math.max(cpi, .5) : costeReal + (costePrev - costeEj);
  const fs = D.facturas.filter(f => f.obra === o.id), facturado = sum(fs, f => num(f.importe));
  const cobrado = sum(fs.filter(f => f.cobrado), f => tFac(f).total), pendienteCobro = sum(fs.filter(f => !f.cobrado), f => tFac(f).total);
  const retPend = sum(fs.filter(f => !f.devuelta), f => tFac(f).ret);
  const horas = sum(D.partes.filter(p => p.obra === o.id), p => num(p.horas));
  return {venta, ventaTot, vEx, cEx, produccion, avance: ventaTot > 0 ? produccion / ventaTot : 0, prev, ej, real, costePrev, costeEj, costeReal,
    desvio: costeReal - costeEj, desvioPct: costeEj > 0 ? (costeReal - costeEj) / costeEj : 0, eac,
    margenIni: ventaTot - costePrev, margenIniPct: ventaTot > 0 ? (ventaTot - costePrev) / ventaTot : NaN,
    margenFin: ventaTot - eac, margenFinPct: ventaTot > 0 ? (ventaTot - eac) / ventaTot : NaN,
    margenHoy: produccion - costeReal, facturado, cobrado, pendienteCobro, retPend, sinFacturar: Math.max(produccion - facturado, 0), horas,
    extrasPend: extrasDe(o.id, ["pendiente"]), extrasSinFacturar: extrasDe(o.id, ["aprobado"])};
}
/* Por capítulo: previsto, ejecutado y real */
function porCapitulo(o){
  const filas = o.capitulos.map(cap => { const ps = o.partidas.filter(p => p.cap === cap.id);
    const v = sum(ps, p => num(p.med) * num(p.pv)), cp = sum(ps, p => num(p.med) * (num(p.mo) + num(p.mat) + num(p.maq) + num(p.sub)));
    const ce = sum(ps, p => num(p.med) * (num(p.mo) + num(p.mat) + num(p.maq) + num(p.sub)) * num(p.av) / 100), cr = totN(realDe(o.id, {cap:cap.id}));
    return {cap, venta:v, costePrev:cp, costeEj:ce, costeReal:cr, avance: v > 0 ? sum(ps, p => num(p.med) * num(p.pv) * num(p.av) / 100) / v : 0, desvio:cr - ce}; });
  const sinCap = realDe(o.id, {cap:""}); sinCap.maq += 0;
  const resto = totN(sinCap);
  return {filas, resto};
}

/* Presupuestos */
function calcPresu(p){
  const directo = vacioN();
  p.lineas.forEach(l => ["mo","mat","maq","sub"].forEach(k => { directo[k] += num(l.med) * num(l[k]); }));
  const cd = totN(directo), ci = cd * num(p.ci) / 100, pem = cd + ci, gg = pem * num(p.gg) / 100, bi = pem * num(p.bi) / 100, base = pem + gg + bi, iva = base * num(p.iva) / 100;
  return {directo, cd, ci, pem, gg, bi, base, iva, total:base + iva, margen:base - cd - ci, margenPct: base > 0 ? (base - cd - ci) / base : NaN,
    factor: cd > 0 ? base / cd : 1};
}
const precioUnit = (p, l) => { const c = num(l.mo) + num(l.mat) + num(l.maq) + num(l.sub); return c * (1 + num(p.ci) / 100) * (1 + (num(p.gg) + num(p.bi)) / 100); };

/* Empresa */
const estructuraMes = () => sum(D.estructura, e => num(e.mensual));
const nominasMes = () => sum(D.trabajadores.filter(t => t.activo !== false), t => num(t.costeHora) * num(D.ajustes.horasMes || 160));
function horasDisponibles(t, desde, hasta){ let n = 0; for (let f = desde; f <= hasta; f = sumaDias(f, 1)) if (diaSem(f) < 5) n += 8; return n; }
/* Producción por mes: lo facturado de cada mes (es la mejor aproximación sin un registro mensual de avance) */
const facturadoMes = m => sum(D.facturas.filter(f => mesDe(f.fecha) === m), f => num(f.importe));
const costeMes = m => { const d = m + "-01", h = m + "-" + String(diasDelMes(m)).padStart(2, "0"); return sum(D.obras, o => totN(realDe(o.id, {desde:d, hasta:h}))); };

/* Tesorería: movimientos de las próximas semanas */
function movimientos(dias = 91){
  const h = hoy(), fin = sumaDias(h, dias), M = [];
  D.facturas.filter(f => !f.cobrado).forEach(f => M.push({fecha: f.vence < h ? h : f.vence, tipo:"cobro", texto:`${corto(nomObra(f.obra), 30)} · ${f.concepto}`, importe:tFac(f).total, vencido: f.vence < h}));
  D.costes.filter(c => !c.pagado).forEach(c => { const imp = num(c.importe) * 1.21; M.push({fecha: c.vence < h ? h : c.vence, tipo:"pago", texto:`${nomProv(c.proveedor)} · ${c.concepto}`, importe:-imp, vencido: c.vence < h}); });
  // Lo que queda por facturar de cada obra en curso, repartido hasta su fin previsto
  obrasActivas().forEach(o => { const c = calcObra(o), resta = c.ventaTot - c.facturado; if (resta <= 0) return;
    const f0 = o.fin && o.fin > h ? o.fin : sumaDias(h, 60), dc = num(cli(o.cliente)?.diasPago);
    const meses = Math.max(1, Math.round((deIso(f0) - deIso(h)) / 864e5 / 30));
    for (let i = 1; i <= meses; i++) { const f = sumaDias(sumaDias(h, Math.round(i * 30)), dc); if (f <= fin) M.push({fecha:f, tipo:"previsto", texto:`${corto(o.nombre, 30)} · facturación prevista`, importe:resta / meses * (1 + num(D.ajustes.iva) / 100), vencido:false}); }
  });
  // Nóminas y gastos de estructura cada fin de mes
  for (let m = mesActual(); m <= mesDe(fin); m = mesMas(m, 1)) {
    const f = m + "-" + String(diasDelMes(m)).padStart(2, "0"); if (f < h || f > fin) continue;
    if (nominasMes() > 0) M.push({fecha:f, tipo:"nomina", texto:"Nóminas y Seguridad Social del equipo de obra", importe:-nominasMes(), vencido:false});
    if (estructuraMes() > 0) M.push({fecha:f, tipo:"estructura", texto:"Gastos de estructura", importe:-estructuraMes(), vencido:false});
  }
  return M.filter(x => x.fecha <= fin).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/* Avisos */
function avisos(){
  const A = [], h = hoy(), aj = D.ajustes, act = id => activo(id);
  obrasActivas().forEach(o => { const c = calcObra(o);
    if (c.costeEj > 500 && c.desvioPct * 100 > num(aj.avisoDesvio)) A.push(["alto", `${corto(o.nombre)}: gastas más de lo presupuestado`, `Llevas ${fEur0(c.costeReal)} gastados y lo hecho debería costar ${fEur0(c.costeEj)} (+${fPct(c.desvioPct)}). Si sigue así, la obra acabará dejando ${fEur0(c.margenFin)}.`, "obras", o.id]);
    else if (c.ventaTot > 0 && c.margenFinPct * 100 < num(aj.objetivoMargen) && c.costeEj > 500) A.push(["medio", `${corto(o.nombre)}: margen por debajo de tu objetivo`, `Acabará en un ${fPct(c.margenFinPct)} frente al ${fNum(num(aj.objetivoMargen), 0)} % que buscas.`, "obras", o.id]);
    c.extrasPend.filter(e => e.fecha <= sumaDias(h, -7)).forEach(e => A.push(["medio", `Extra sin firmar: ${corto(e.desc, 40)}`, `${fEur(num(e.venta))} en ${corto(o.nombre, 30)} desde el ${fFecha(e.fecha)}. Que el cliente lo firme antes de hacerlo.`, "obras", o.id]));
    c.extrasSinFacturar.forEach(e => A.push(["medio", `Extra aprobado sin facturar: ${corto(e.desc, 40)}`, `${fEur(num(e.venta))} en ${corto(o.nombre, 30)}.`, "certificaciones", o.id]));
    if (act("certificaciones") && c.sinFacturar >= num(aj.avisoSinFacturar)) A.push(["medio", `${corto(o.nombre)}: ${fEur0(c.sinFacturar)} hechos sin facturar`, o.cobro === "certificaciones" ? "Prepara la certificación de este mes." : "Revisa si ya toca el siguiente hito de cobro.", "certificaciones", o.id]);
    if (o.fin && o.fin < h && o.estado === "curso") A.push(["medio", `${corto(o.nombre)}: fuera de plazo`, `Tenía que acabar el ${fFecha(o.fin)} y va por el ${fPct(c.avance, 0)}.`, "planificacion", o.id]);
    if (act("prl") && o.estado === "curso") { const falta = [["plan","plan de seguridad"],["apertura","comunicación de apertura"]].filter(([k]) => !o.docs?.[k]).map(x => x[1]);
      if (falta.length) A.push(["alto", `${corto(o.nombre)}: falta ${falta.join(" y ")}`, "Es de lo primero que piden en una inspección de trabajo.", "prl", o.id]); }
  });
  D.facturas.filter(f => !f.cobrado && f.vence < h).forEach(f => A.push(["alto", `Cobro vencido: ${corto(nomCli(obraP(f.obra)?.cliente), 34)}`, `${f.concepto}: ${fEur(tFac(f).total)}, venció el ${fFecha(f.vence)}.`, "certificaciones"]));
  D.obras.filter(o => o.estado === "terminada" && o.finReal && o.finReal <= sumaDias(h, -365)).forEach(o => { const r = calcObra(o).retPend; if (r > 0) A.push(["medio", `Retención que ya puedes reclamar`, `${fEur(r)} de ${corto(o.nombre, 34)}: hace más de un año que la terminaste.`, "certificaciones"]); });
  if (act("compras")) D.costes.filter(c => !c.pagado && c.vence < h).forEach(c => A.push(["medio", `Pago vencido: ${nomProv(c.proveedor)}`, `${c.concepto}: ${fEur(num(c.importe) * 1.21)} con IVA, venció el ${fFecha(c.vence)}.`, "compras"]));
  if (act("subcontratas")) D.subcontratos.forEach(s => { const o = obraP(s.obra); if (!o || !ACTIVAS.includes(o.estado)) return;
    [["rea","inscripción en el REA"],["seguro","seguro de responsabilidad civil"]].forEach(([k, n]) => { if (s[k] && s[k] < h) A.push(["alto", `${nomProv(s.proveedor)}: ${n} caducado`, `Trabaja en ${corto(o.nombre, 34)}. Pídeselo antes de que siga trabajando.`, "subcontratas"]); else if (s[k] && s[k] <= sumaDias(h, 30)) A.push(["medio", `${nomProv(s.proveedor)}: ${n} vence pronto`, `El ${fFecha(s[k])}.`, "subcontratas"]); });
    if (s.tc && s.tc < mesMas(mesActual(), -1)) A.push(["medio", `${nomProv(s.proveedor)}: faltan sus seguros sociales`, `El último que te entregó es de ${mesAnio(s.tc).toLowerCase()}.`, "subcontratas"]); });
  if (act("prl")) {
    D.trabajadores.filter(t => t.activo !== false).forEach(t => {
      if (t.prl && t.prl < h) A.push(["alto", `${t.nombre}: formación de PRL caducada`, `Desde el ${fFecha(t.prl)}.`, "prl"]);
      if (t.reconocimiento && t.reconocimiento < h) A.push(["medio", `${t.nombre}: reconocimiento médico caducado`, `Desde el ${fFecha(t.reconocimiento)}.`, "prl"]); });
    D.documentos.forEach(d => { if (d.vence && d.vence < h) A.push(["alto", `${d.nombre}: caducado`, `Desde el ${fFecha(d.vence)}. Lo piden en las licitaciones y las constructoras.`, "prl"]); else if (d.vence && d.vence <= sumaDias(h, 30)) A.push(["medio", `${d.nombre}: vence pronto`, `El ${fFecha(d.vence)}.`, "prl"]); });
  }
  if (act("maquinaria")) D.maquinas.forEach(m => [["itv","ITV"],["revision","revisión"],["seguro","seguro"]].forEach(([k, n]) => { if (m[k] && m[k] < h) A.push(["alto", `${m.nombre}: ${n} caducada`, `Desde el ${fFecha(m[k])}.`, "maquinaria"]); else if (m[k] && m[k] <= sumaDias(h, 30)) A.push(["medio", `${m.nombre}: ${n} el ${fFecha(m[k])}`, "Pide cita ya.", "maquinaria"]); }));
  if (act("presupuestos")) D.presupuestos.filter(p => p.estado === "enviado" && p.fecha <= sumaDias(h, -14)).forEach(p => A.push(["info", `Presupuesto sin respuesta: ${corto(p.nombre, 40)}`, `Lo enviaste el ${fFecha(p.fecha)}. Llama a ${nomCli(p.cliente)}.`, "presupuestos"]));
  if (act("postventa")) D.incidencias.filter(i => i.estado === "abierta" && i.fecha <= sumaDias(h, -7)).forEach(i => A.push(["medio", `Incidencia sin resolver: ${corto(i.desc, 40)}`, `En ${corto(nomObra(i.obra), 34)} desde el ${fFecha(i.fecha)}.`, "postventa"]));
  if (act("tesoreria")) { let s = num(aj.saldo), min = s, fmin = null; movimientos(90).forEach(m => { s += m.importe; if (s < min) { min = s; fmin = m.fecha; } });
    if (String(aj.saldo).trim() !== "" && min < 0) A.push(["alto", "Te vas a quedar sin dinero en el banco", `Con lo previsto, el ${fFecha(fmin)} estarías en ${fEur0(min)}. Adelanta cobros o retrasa pagos.`, "tesoreria"]); }
  const orden = {alto:0, medio:1, info:2, ok:3};
  return A.map(([nivel, titulo, detalle, modulo, obra]) => ({nivel, titulo, detalle, modulo, obra})).filter(a => !a.modulo || activo(a.modulo) || ["obras"].includes(a.modulo)).sort((a, b) => orden[a.nivel] - orden[b.nivel]);
}

/* Las tres cosas que más dinero te ahorran esta semana */
function acciones3(){
  const out = [], h = hoy();
  const venc = D.facturas.filter(f => !f.cobrado && f.vence < h).sort((a, b) => tFac(b).total - tFac(a).total);
  if (venc.length) out.push({peso:sum(venc, f => tFac(f).total), txt:`Reclama <strong>${fEur0(sum(venc, f => tFac(f).total))}</strong> de cobros vencidos, empezando por ${esc(nomCli(obraP(venc[0].obra)?.cliente))}.`, ir:"certificaciones"});
  obrasActivas().forEach(o => { const c = calcObra(o);
    if (c.costeEj > 500 && c.desvio > 0 && c.desvioPct > .05) { const capPeor = porCapitulo(o).filas.sort((a, b) => b.desvio - a.desvio)[0];
      out.push({peso:c.desvio * 1.5, txt:`Revisa <strong>${esc(corto(o.nombre, 40))}</strong>: lleva ${fEur0(c.desvio)} de más${capPeor && capPeor.desvio > 0 ? `, sobre todo en ${esc(capPeor.cap.nombre.toLowerCase())}` : ""}. Habla con el encargado antes de que se coma el margen.`, ir:"obras", obra:o.id}); }
    const pe = sum(c.extrasPend, e => num(e.venta)); if (pe > 0) out.push({peso:pe * 2, txt:`Haz firmar <strong>${fEur0(pe)}</strong> de extras en ${esc(corto(o.nombre, 40))}. Lo que no se firma, luego cuesta cobrarlo.`, ir:"obras", obra:o.id});
    if (c.sinFacturar > num(D.ajustes.avisoSinFacturar)) out.push({peso:c.sinFacturar, txt:`Factura <strong>${fEur0(c.sinFacturar)}</strong> de obra hecha en ${esc(corto(o.nombre, 40))}.`, ir:"certificaciones"});
  });
  const pres = D.presupuestos.filter(p => p.estado === "enviado" && p.fecha <= sumaDias(h, -10));
  if (pres.length) out.push({peso:sum(pres, p => calcPresu(p).base) * .2, txt:`Llama por ${pres.length === 1 ? "el presupuesto" : `los ${pres.length} presupuestos`} sin respuesta: ${fEur0(sum(pres, p => calcPresu(p).base))} en juego.`, ir:"presupuestos"});
  return out.sort((a, b) => b.peso - a.peso).slice(0, 3);
}
