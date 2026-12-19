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
/* IVA de cada compra: 21 % si no se ha dicho otro (0 = inversión del sujeto pasivo) */
const ivaDe = c => (c.iva === undefined || c.iva === null || c.iva === "") ? 21 : num(c.iva);
const conIva = c => num(c.importe) * (1 + ivaDe(c) / 100);
const nombreIva = v => (IVAS.find(x => x[0] === String(num(v))) || [0, `${fNum(num(v), 1)} %`])[1];
/* Documentos de una obra: {ok, vence} (antes era solo sí o no) */
const docEst = (o, k) => { const v = o.docs?.[k]; return v && typeof v === "object" ? {ok:!!v.ok, vence:v.vence || "", nota:v.nota || ""} : {ok:!!v, vence:"", nota:""}; };
const docOk = (o, k) => { const d = docEst(o, k); return d.ok && (!d.vence || d.vence >= hoy()); };
const tFac = f => { const base = num(f.importe), iva = base * num(f.iva) / 100, ret = base * num(f.retencion) / 100; return {base, iva, ret, total:base + iva - ret}; };

/* La foto completa de una obra */
/* % hecho de unas partidas: cada una pesa por su importe. Si no se ven los precios (jefe de obra sin
   «ver precios»), por el «peso» que manda el servidor. «valores» = una foto del avance ({id: %}). */
const pesoP = p => num(p.med) * num(p.pv) || num(p.peso);
const avP = (p, valores) => Math.min(Math.max(num(valores ? valores[p.id] ?? 0 : p.av), 0), 100) / 100;
function avanceDe(ps, valores){ const t = sum(ps, pesoP); return t > 0 ? sum(ps, p => pesoP(p) * avP(p, valores)) / t : 0; }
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
  return {venta, ventaTot, vEx, cEx, produccion, avance: ventaTot > 0 ? produccion / ventaTot : avanceDe(o.partidas), prev, ej, real, costePrev, costeEj, costeReal,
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
  D.costes.filter(c => !c.pagado).forEach(c => { const imp = conIva(c); M.push({fecha: c.vence < h ? h : c.vence, tipo:"pago", texto:`${nomProv(c.proveedor)} · ${c.concepto}`, importe:-imp, vencido: c.vence < h}); });
  // Lo que queda por facturar de cada obra en curso, repartido hasta su fin previsto
  obrasActivas().forEach(o => { const c = calcObra(o), resta = c.ventaTot - c.facturado; if (resta <= 0) return;
    const f0 = o.fin && o.fin > h ? o.fin : sumaDias(h, 60), dc = num(cli(o.cliente)?.diasPago);
    const meses = Math.max(1, Math.round((deIso(f0) - deIso(h)) / 864e5 / 30));
    for (let i = 1; i <= meses; i++) { const f = sumaDias(sumaDias(h, Math.round(i * 30)), dc); if (f <= fin) M.push({fecha:f, tipo:"previsto", texto:`${corto(o.nombre, 30)} · facturación prevista`, importe:resta / meses * (1 + ivaObra(o) / 100), vencido:false}); }
  });
  // Pedidos todavía sin factura: se pagarán al plazo de cada proveedor después de la entrega
  (D.pedidos || []).filter(p => p.estado !== "facturado").forEach(p => { const f = sumaDias(p.entrega && p.entrega > h ? p.entrega : h, num(prov(p.proveedor)?.diasPago) || 60);
    if (f <= fin) M.push({fecha:f, tipo:"pedido", texto:`${nomProv(p.proveedor)} · pedido: ${corto(p.desc, 34)}`, importe:-num(p.importe) * 1.21, vencido:false}); });
  // Intereses de las pólizas de crédito, a fin de cada mes
  const intPol = calcPolizas().interesMes;
  // Nóminas y gastos de estructura cada fin de mes
  for (let m = mesActual(); m <= mesDe(fin); m = mesMas(m, 1)) {
    const f = m + "-" + String(diasDelMes(m)).padStart(2, "0"); if (f < h || f > fin) continue;
    if (nominasMes() > 0) M.push({fecha:f, tipo:"nomina", texto:"Nóminas y Seguridad Social del equipo de obra", importe:-nominasMes(), vencido:false});
    if (estructuraMes() > 0) M.push({fecha:f, tipo:"estructura", texto:"Gastos de estructura", importe:-estructuraMes(), vencido:false});
    if (intPol > 0) M.push({fecha:f, tipo:"poliza", texto:"Intereses de la póliza de crédito", importe:-intPol, vencido:false});
  }
  return M.filter(x => x.fecha <= fin).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/* Avisos */
/* Avisos del jefe de obra: los de sus obras, sin cobros ni pagos (de eso se ocupan la oficina y el dueño) */
function avisosJefe(){
  const A = [], h = hoy();
  obrasActivas().forEach(o => { const c = calcObra(o);
    if (verDinero() && c.costeEj > 500 && c.desvioPct * 100 > num(D.ajustes.avisoDesvio || 10)) A.push(["alto", `${corto(o.nombre)}: gastas más de lo presupuestado`, `Llevas ${fEur0(c.costeReal)} gastados y lo hecho debería haber costado ${fEur0(c.costeEj)}.`, "obras", o.id]);
    if (o.fin && o.fin < h && o.estado === "curso") A.push(["medio", `${corto(o.nombre)}: fuera de plazo`, `Tenía que acabar el ${fFecha(o.fin)} y va por el ${fPct(c.avance, 0)}.`, "obras", o.id]);
    const rp = D.repasos.filter(r => r.obra === o.id && r.estado !== "hecho"); if (rp.length && c.avance > .85) A.push(["info", `${corto(o.nombre)}: ${pl(rp.length, "repaso")} sin hacer`, "Ciérralos antes de entregar la obra.", "postventa", o.id]);
  });
  if (activo("postventa")) D.incidencias.filter(i => i.estado === "abierta" && i.fecha <= sumaDias(h, -7)).forEach(i => A.push(["medio", `Incidencia sin resolver: ${corto(i.desc || "sin descripción", 40)}`, `En ${corto(nomObra(i.obra), 40)} desde el ${fFecha(i.fecha)}.`, "postventa", i.obra]));
  return A.map(([nivel, titulo, detalle, modulo, obra]) => ({nivel, titulo, detalle, modulo, obra})).filter(a => activo(a.modulo));
}
function avisos(){
  if (esJefe()) return avisosJefe();
  const A = [], h = hoy(), aj = D.ajustes, act = id => activo(id);
  obrasActivas().forEach(o => { const c = calcObra(o);
    if (c.costeEj > 500 && c.desvioPct * 100 > num(aj.avisoDesvio)) A.push(["alto", `${corto(o.nombre)}: gastas más de lo presupuestado`, `Llevas ${fEur0(c.costeReal)} gastados y lo hecho debería costar ${fEur0(c.costeEj)} (+${fPct(c.desvioPct)}). Si sigue así, la obra acabará dejando ${fEur0(c.margenFin)}.`, "obras", o.id]);
    else if (c.ventaTot > 0 && c.margenFinPct * 100 < num(aj.objetivoMargen) && c.costeEj > 500) A.push(["medio", `${corto(o.nombre)}: margen por debajo de tu objetivo`, `Acabará en un ${fPct(c.margenFinPct)} frente al ${fNum(num(aj.objetivoMargen), 0)} % que buscas.`, "obras", o.id]);
    c.extrasPend.filter(e => e.fecha <= sumaDias(h, -7)).forEach(e => A.push(["medio", `Extra sin firmar: ${corto(e.desc, 40)}`, `${fEur(num(e.venta))} en ${corto(o.nombre, 30)} desde el ${fFecha(e.fecha)}. Que el cliente lo firme antes de hacerlo.`, "obras", o.id]));
    c.extrasSinFacturar.forEach(e => A.push(["medio", `Extra aprobado sin facturar: ${corto(e.desc, 40)}`, `${fEur(num(e.venta))} en ${corto(o.nombre, 30)}.`, "certificaciones", o.id]));
    if (act("certificaciones") && c.sinFacturar >= num(aj.avisoSinFacturar)) A.push(["medio", `${corto(o.nombre)}: ${fEur0(c.sinFacturar)} hechos sin facturar`, o.cobro === "certificaciones" ? "Prepara la certificación de este mes." : "Revisa si ya toca el siguiente hito de cobro.", "certificaciones", o.id]);
    if (o.fin && o.fin < h && o.estado === "curso") A.push(["medio", `${corto(o.nombre)}: fuera de plazo`, `Tenía que acabar el ${fFecha(o.fin)} y va por el ${fPct(c.avance, 0)}.`, "planificacion", o.id]);
    if (o.estado === "curso") { const nec = act("prl") ? ["licencia","contrato","plan","apertura"] : ["licencia","contrato"];
      const falta = lista("docsObra").filter(d => nec.includes(d.k) && !docEst(o, d.k).ok).map(d => d.nombre.toLowerCase());
      if (falta.length) A.push(["alto", `${corto(o.nombre)}: falta ${falta.join(", ")}`, "Sin estos papeles una inspección o el propio cliente pueden parar la obra.", "obras", o.id]);
      lista("docsObra").forEach(d => { const e = docEst(o, d.k); if (e.ok && e.vence && e.vence < h) A.push(["alto", `${corto(o.nombre)}: ${d.nombre.toLowerCase()} caducado`, `Desde el ${fFecha(e.vence)}.`, "obras", o.id]); else if (e.ok && e.vence && e.vence <= sumaDias(h, 30)) A.push(["medio", `${corto(o.nombre)}: ${d.nombre.toLowerCase()} vence el ${fFecha(e.vence)}`, "Renuévalo a tiempo.", "obras", o.id]); }); }
    const cj = cajaObra(o); if (cj.saldo < -Math.max(3000, c.ventaTot * .05)) A.push(["medio", `${corto(o.nombre)}: la estás financiando tú`, `Has pagado ${fEur0(cj.pagado)} y cobrado ${fEur0(cj.cobrado)}: llevas ${fEur0(-cj.saldo)} de tu dinero puestos en esta obra.`, "obras", o.id]);
    const rp = D.repasos.filter(r => r.obra === o.id && r.estado !== "hecho"); if (rp.length && c.avance > .85) A.push(["info", `${corto(o.nombre)}: ${pl(rp.length, "repaso")} sin hacer`, "Cierra los repasos antes de entregar para no tener que volver.", "postventa", o.id]);
  });
  D.facturas.filter(f => !f.cobrado && f.vence < h).forEach(f => A.push(["alto", `Cobro vencido: ${corto(nomCli(obraP(f.obra)?.cliente), 34)}`, `${f.concepto}: ${fEur(tFac(f).total)}, venció el ${fFecha(f.vence)}.`, "certificaciones"]));
  D.obras.filter(o => o.estado === "terminada" && o.finReal && o.finReal <= sumaDias(h, -365)).forEach(o => { const r = calcObra(o).retPend; if (r > 0) A.push(["medio", `Retención que ya puedes reclamar`, `${fEur(r)} de ${corto(o.nombre, 34)}: hace más de un año que la terminaste.`, "certificaciones"]); });
  if (act("compras")) D.costes.filter(c => !c.pagado && c.vence < h).forEach(c => A.push(["medio", `Pago vencido: ${nomProv(c.proveedor)}`, `${c.concepto}: ${fEur(conIva(c))} con IVA, venció el ${fFecha(c.vence)}.`, "compras"]));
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
  if (act("presupuestos")) D.presupuestos.filter(p => ["enviado","borrador"].includes(p.estado)).forEach(p => {
    if (p.proxima && p.proxima <= h) A.push(["medio", `Presupuesto: ${p.accion ? corto(p.accion, 40) : "toca seguimiento"}`, `${corto(p.nombre, 40)} (${nomCli(p.cliente)}), previsto para el ${fFecha(p.proxima)}.`, "presupuestos"]);
    else if (p.estado === "enviado" && !p.proxima && p.fecha <= sumaDias(h, -num(D.ajustes.avisoPresu || 10))) A.push(["info", `Presupuesto sin respuesta: ${corto(p.nombre, 40)}`, `Lo enviaste el ${fFecha(p.fecha)}. Llama a ${nomCli(p.cliente)}.`, "presupuestos"]); });
  if (act("postventa")) D.incidencias.filter(i => i.estado === "abierta" && i.fecha <= sumaDias(h, -7)).forEach(i => A.push(["medio", `Incidencia sin resolver: ${corto(i.desc, 40)}`, `En ${corto(nomObra(i.obra), 34)} desde el ${fFecha(i.fecha)}.`, "postventa"]));
  if (act("tesoreria")) { let s = num(aj.saldo), min = s, fmin = null; movimientos(90).forEach(m => { s += m.importe; if (s < min) { min = s; fmin = m.fecha; } });
    const pz = calcPolizas();
    if (String(aj.saldo).trim() !== "" && min < -pz.disponible) A.push(["alto", pz.limite ? "Ni con la póliza te llega" : "Te vas a quedar sin dinero en el banco", `Con lo previsto, el ${fFecha(fmin)} estarías en ${fEur0(min)}${pz.limite ? ` y en la póliza solo te quedan ${fEur0(pz.disponible)}` : ""}. Adelanta cobros o retrasa pagos.`, "tesoreria"]);
    else if (String(aj.saldo).trim() !== "" && min < 0) A.push(["medio", "Vas a tener que tirar de la póliza", `El ${fFecha(fmin)} estarías en ${fEur0(min)}: la póliza lo cubre, pero pagarás intereses.`, "tesoreria"]);
    pz.vencen.forEach(p => A.push([p.vence < h ? "alto" : "medio", `Póliza de ${p.banco || "crédito"}: ${p.vence < h ? "vencida" : `vence el ${fFecha(p.vence)}`}`, `Tienes dispuestos ${fEur0(num(p.dispuesto))}. Habla con el banco con tiempo para renovarla.`, "tesoreria"])); }
  /* Fase 2: lo comprometido, los contratos de subcontrata, los pedidos y los precios del banco */
  if (act("pedidos")) obrasActivas().forEach(o => { const k = comprometidoObra(o);
    if (k.previsto > 0 && k.total > k.previsto * 1.02) A.push(["alto", `${corto(o.nombre)}: ya tienes comprometido más de lo presupuestado`, `Entre lo gastado, los pedidos y los contratos pendientes son ${fEur0(k.total)}, frente a ${fEur0(k.previsto)} de coste previsto.`, "obras", o.id]); });
  if (act("pedidos")) D.pedidos.filter(p => p.estado === "pedido" && p.entrega && p.entrega < h).forEach(p => A.push(["medio", `Pedido sin llegar: ${corto(p.desc, 40)}`, `${nomProv(p.proveedor)} tenía que entregarlo el ${fFecha(p.entrega)} en ${corto(nomObra(p.obra), 30)}.`, "pedidos"]));
  if (act("subcontratas")) D.subcontratos.forEach(s => { const o = obraP(s.obra); if (!o || !ACTIVAS.includes(o.estado) || !s.proveedor) return; const k = calcSub(s);
    if (k.exceso > 1) A.push(["alto", `${nomProv(s.proveedor)}: ha certificado más de lo contratado`, `${fEur0(k.cert)} frente a ${fEur0(k.contratado)} en ${corto(o.nombre, 30)}. No pagues el exceso sin una ampliación firmada.`, "subcontratas"]);
    else if (k.contratado > 0 && k.adelanto > Math.max(k.contratado * .1, 500)) A.push(["medio", `${nomProv(s.proveedor)}: certifica por delante de la obra`, `Te ha certificado ${fEur0(k.cert)} y lo hecho en su capítulo vale ${fEur0(k.debido)}: ${fEur0(k.adelanto)} de más.`, "subcontratas"]); });
  if (act("presupuestos") && D.precios.length) { const v = D.precios.filter(precioViejo).length;
    if (v) A.push(["info", `${pl(v, "precio")} del banco sin revisar en ${fNum(num(aj.mesesPrecios || 12), 0)} meses`, "Los costes de construcción suben cada año: revísalos antes de presupuestar.", "presupuestos"]); }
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

/* IVA con el que se factura una obra: el del último cobro, o el habitual */
const ivaObra = o => { if (o.iva !== undefined && o.iva !== null && o.iva !== "") return num(o.iva); const f = D.facturas.filter(x => x.obra === o.id).sort((a, b) => b.fecha.localeCompare(a.fecha))[0]; return f ? num(f.iva) : num(D.ajustes.iva); };

/* Caja de una obra (sin IVA): lo cobrado frente a lo que has puesto (compras pagadas, horas y máquinas) */
function cajaObra(o){
  const cobrado = sum(D.facturas.filter(f => f.obra === o.id && f.cobrado), f => num(f.importe) - tFac(f).ret);
  const compras = sum(D.costes.filter(c => c.obra === o.id && c.pagado), c => num(c.importe));
  const mo = sum(D.partes.filter(p => p.obra === o.id), p => num(p.horas) * costeH(p.trabajador));
  const mq = sum(D.usos.filter(u => u.obra === o.id), u => num(u.horas) * num(maq(u.maquina)?.costeHora));
  const pagado = compras + mo + mq;
  return {cobrado, compras, mo, maq:mq, pagado, saldo:cobrado - pagado};
}

/* Coste real de la hora de la empresa: lo que cuesta el equipo de obra entre las horas que de verdad llegan a las obras */
function costeHoraEmpresa(dias = 30){
  const h = hoy(), primero = D.partes.reduce((m, p) => !m || p.fecha < m ? p.fecha : m, ""), hasta = sumaDias(h, -1);
  const desde = primero && primero > sumaDias(h, -dias) ? primero : sumaDias(h, -dias); dias = Math.max(1, Math.round((deIso(hasta) - deIso(desde)) / 864e5) + 1);
  const obreros = D.trabajadores.filter(t => t.activo !== false && t.enObra !== false), ids = new Set(obreros.map(t => t.id));
  const horasPagadas = sum(obreros, t => horasDisponibles(t, desde, hasta)), costeEquipo = sum(obreros, t => horasDisponibles(t, desde, hasta) * num(t.costeHora));
  const horasObra = sum(D.partes.filter(p => p.fecha >= desde && p.fecha <= hasta && ids.has(p.trabajador)), p => num(p.horas));
  const meses = dias / 30.4, indirectos = sum(D.trabajadores.filter(t => t.activo !== false && t.enObra === false), t => num(t.costeHora) * num(D.ajustes.horasMes || 160));
  const estrPeriodo = (estructuraMes() + indirectos) * meses;
  /* Parte de la estructura que le toca a la mano de obra: su peso en el coste de las obras del periodo */
  const costes = D.obras.reduce((acc, o) => { const r = realDe(o.id, {desde, hasta}); acc.mo += r.mo; acc.tot += totN(r); return acc; }, {mo:0, tot:0});
  const pesoMO = costes.tot > 0 ? costes.mo / costes.tot : 0;
  const teorico = horasPagadas > 0 ? costeEquipo / horasPagadas : 0, real = horasObra > 0 ? costeEquipo / horasObra : 0;
  return {dias, obreros:obreros.length, horasPagadas, horasObra, pct:horasPagadas > 0 ? horasObra / horasPagadas : 0, costeEquipo, teorico, real,
    estructura:estrPeriodo, pesoMO, conEstructura:horasObra > 0 ? (costeEquipo + estrPeriodo * pesoMO) / horasObra : 0, perdidoHoras:Math.max(horasPagadas - horasObra, 0) * teorico};
}

/* Tasa de cierre de presupuestos (último año) */
function tasaCierre(){
  const d = D.presupuestos.filter(p => ["aceptado","rechazado"].includes(p.estado) && p.fecha >= sumaDias(hoy(), -365));
  return d.length >= 2 ? d.filter(p => p.estado === "aceptado").length / d.length : .35;
}
/* Carga de trabajo: horas de mano de obra pendientes frente a las que puede hacer la plantilla, semana a semana */
function cargaTrabajo(semanas = 12){
  const h = hoy(), lunes = sumaDias(h, -diaSem(h)), ch = costeHoraEmpresa();
  const obreros = D.trabajadores.filter(t => t.activo !== false && t.enObra !== false);
  const medio = obreros.length ? sum(obreros, t => num(t.costeHora)) / obreros.length : 22;
  const util = ch.horasPagadas > 0 ? Math.min(Math.max(ch.pct, .5), .95) : .85, cap = obreros.length * 40 * util;
  const S = Array.from({length:semanas}, (_, i) => { const ini = sumaDias(lunes, i * 7);
    const fuera = sum(obreros, t => [0,1,2,3,4].filter(d => ausenteEl(t.id, sumaDias(ini, d))).length) * 8 * util;
    return {ini, contratado:0, probable:0, cap:Math.max(cap - fuera, 0), ausencias:fuera}; });
  const reparte = (horas, desde, hasta, campo) => { const a = Math.max(0, Math.floor((deIso(desde) - deIso(lunes)) / 864e5 / 7)), b = Math.max(a, Math.floor((deIso(hasta) - deIso(lunes)) / 864e5 / 7));
    const n = b - a + 1; for (let i = a; i <= b; i++) if (S[i]) S[i][campo] += horas / n; };
  obrasActivas().forEach(o => { const pend = sum(o.partidas, p => num(p.med) * num(p.mo) * (1 - Math.min(num(p.av), 100) / 100)) / medio; if (pend <= 0) return;
    const ini = o.inicio > h ? o.inicio : h, fin = o.fin && o.fin > ini ? o.fin : sumaDias(ini, 56); reparte(pend, ini, fin, "contratado"); });
  const tasa = tasaCierre();
  D.presupuestos.filter(p => p.estado === "enviado").forEach(p => { const horas = sum(p.lineas, l => num(l.med) * num(l.mo)) / medio * tasa; if (horas <= 0) return;
    const ini = sumaDias(h, 21), fin = sumaDias(ini, Math.max(28, Math.round(horas / Math.max(cap * .5, 1) * 7))); reparte(horas, ini, fin, "probable"); });
  return {semanas:S, cap, obreros:obreros.length, util, tasa, medio};
}

/* Historial de avance */
function fotoAvance(o){ return Object.fromEntries(o.partidas.map(p => [p.id, Math.min(Math.max(num(p.av), 0), 100)])); }
function guardarAvance(o, nota = "Avance guardado"){
  o.avances ||= []; const h = hoy(), ya = o.avances.find(a => a.fecha === h);
  if (ya) { ya.valores = fotoAvance(o); ya.nota = nota; } else o.avances.push({id:uid(), fecha:h, nota, valores:fotoAvance(o)});
}
const prodDe = (o, valores) => sum(o.partidas, p => num(p.med) * num(p.pv) * Math.min(num(valores?.[p.id] ?? 0), 100) / 100);
/* Avance a origen en una certificación: el que se guardó al hacerla; si no hay, el que encaja con lo certificado hasta ese día */
function avanceEnCert(o, f){
  if (f.avance) return f.avance;
  const acum = sum(D.facturas.filter(x => x.obra === o.id && x.fecha <= f.fecha && !/^Extra/i.test(x.concepto)), x => num(x.importe));
  const prod = prodDe(o, fotoAvance(o)), k = prod > 0 ? Math.min(1, acum / prod) : 0;
  return Object.fromEntries(o.partidas.map(p => [p.id, Math.round(Math.min(num(p.av), 100) * k * 100) / 100]));
}
/* Avance que corresponde a lo ya facturado (sin extras) hasta una fecha: para obras por hitos o sin historial */
function avanceFacturado(o, hasta, excluir){
  const acum = sum(D.facturas.filter(x => x.obra === o.id && x.fecha <= hasta && x.id !== excluir && !/^Extra/i.test(x.concepto)), x => num(x.importe));
  const prod = prodDe(o, fotoAvance(o)), k = prod > 0 ? Math.min(1, acum / prod) : 0;
  return Object.fromEntries(o.partidas.map(p => [p.id, Math.round(Math.min(num(p.av), 100) * k * 100) / 100]));
}
const certsDe = o => D.facturas.filter(f => f.obra === o.id && /^Certificaci/i.test(f.concepto)).sort((a, b) => a.fecha.localeCompare(b.fecha));

/* Riesgo de un cliente: lo que te debe, lo hecho sin facturar y lo que tarda de verdad en pagar */
function riesgoCliente(id){
  const h = hoy(), obs = D.obras.filter(o => o.cliente === id), ids = new Set(obs.map(o => o.id));
  const fs = D.facturas.filter(f => ids.has(f.obra)), pend = fs.filter(f => !f.cobrado), cob = fs.filter(f => f.cobrado);
  const debe = sum(pend, f => tFac(f).total), vencido = sum(pend.filter(f => f.vence < h), f => tFac(f).total);
  const sinFacturar = sum(obs.filter(o => ACTIVAS.includes(o.estado)), o => calcObra(o).sinFacturar), retenido = sum(obs, o => calcObra(o).retPend);
  const peso = sum(cob, f => tFac(f).total), diasReales = peso > 0 ? sum(cob, f => tFac(f).total * Math.max(0, (deIso(f.cobrado) - deIso(f.fecha)) / 864e5)) / peso : NaN;
  const margen = sum(obs, o => calcObra(o).margenFin), venta = sum(obs, o => calcObra(o).ventaTot);
  return {obras:obs, debe, vencido, sinFacturar, retenido, exposicion:debe + sinFacturar, diasReales, cobros:cob.length, margen, venta, margenPct:venta > 0 ? margen / venta : NaN};
}

/* ===== Fase 2: contratos de subcontrata, pedidos, mediciones, precios, cuadrante y pólizas ===== */
/* Contrato de subcontrata: lo contratado (con ampliaciones), lo certificado y lo que debería llevar certificado según el avance de su capítulo */
function calcSub(s){
  const lineas = s.lineas || [], porLineas = sum(lineas, l => num(l.med) * num(l.precio));
  const base = lineas.length ? porLineas : num(s.importe), amp = sum(s.ampliaciones || [], a => num(a.importe)), contratado = base + amp;
  const cs = D.costes.filter(c => c.obra === s.obra && c.proveedor === s.proveedor && c.tipo === "sub" && (c.sub ? c.sub === s.id : (!s.cap || (c.cap || "") === s.cap)));
  const cert = sum(cs, c => num(c.importe)), pag = sum(cs.filter(c => c.pagado), c => num(c.importe));
  const o = obraP(s.obra), ps = o && s.cap ? o.partidas.filter(p => p.cap === s.cap) : [];
  const subPrev = sum(ps, p => num(p.med) * num(p.sub)), hecho = sum(ps, p => num(p.med) * num(p.sub) * Math.min(num(p.av), 100) / 100);
  const avance = subPrev > 0 ? hecho / subPrev : NaN, debido = isFinite(avance) ? contratado * avance : NaN;
  return {cs, base, amp, contratado, cert, pag, pend:Math.max(contratado - cert, 0), exceso:Math.max(cert - contratado, 0), avance, debido,
    adelanto:isFinite(debido) ? cert - debido : 0, ret:cert * num(s.retencion) / 100, pct:contratado > 0 ? cert / contratado : 0};
}
/* Lo que ya tienes comprometido en una obra: gastado + pedidos sin facturar + contratos de subcontrata sin certificar */
function comprometidoObra(o){
  const ped = D.pedidos.filter(p => p.obra === o.id && p.estado !== "facturado"), pedidos = sum(ped, p => num(p.importe));
  const subs = sum(D.subcontratos.filter(s => s.obra === o.id), s => calcSub(s).pend);
  const c = calcObra(o), total = c.costeReal + pedidos + subs;
  return {real:c.costeReal, pedidos, subs, total, previsto:c.costePrev, libre:c.costePrev - total, pct:c.costePrev > 0 ? total / c.costePrev : 0, nPed:ped.length};
}
/* Presupuesto de un capítulo por naturaleza (para comparar ofertas) */
function presupuestadoCap(obraId, capId, tipo){
  const o = obraP(obraId); if (!o || !capId) return NaN;
  const k = tipo === "sub" ? "sub" : tipo === "maq" ? "maq" : "mat";
  return sum(o.partidas.filter(p => p.cap === capId), p => num(p.med) * num(p[k]));
}
/* Mediciones detalladas: unidades × largo × ancho × alto (los vacíos cuentan como 1) */
const parcialMed = x => (x.uds === "" || x.uds == null ? 1 : num(x.uds)) * (num(x.l) || 1) * (num(x.a) || 1) * (num(x.h) || 1) * ((x.l === "" || x.l == null) && (x.a === "" || x.a == null) && (x.h === "" || x.h == null) && (x.uds === "" || x.uds == null) ? 0 : 1);
const totalMed = l => Math.round(sum(l.mediciones || [], parcialMed) * 100) / 100;
/* Precios del banco sin revisar */
const precioViejo = x => !x.rev || x.rev < sumaDias(hoy(), -Math.round(num(D.ajustes.mesesPrecios || 12) * 30.4));
/* Ausencias: ¿está fuera ese día? */
const ausenteEl = (t, f) => D.ausencias.find(a => a.trabajador === t && f >= a.desde && f <= (a.hasta || a.desde));
/* Cuadrante por semanas: la semana empieza el lunes */
function semanaCuad(lunes){
  const sm = D.semanas[lunes]; if (sm) return sm;
  if (lunes === lunesDe(hoy()) && Object.keys(D.cuadrante || {}).length) return D.cuadrante;   // cuadrante antiguo (una sola semana)
  return {};
}
/* Pólizas de crédito: lo disponible y lo que cuestan */
function calcPolizas(){
  const ps = D.polizas || [];
  const limite = sum(ps, p => num(p.limite)), dispuesto = sum(ps, p => num(p.dispuesto));
  return {ps, limite, dispuesto, disponible:Math.max(limite - dispuesto, 0), interesMes:sum(ps, p => num(p.dispuesto) * num(p.interes) / 100 / 12),
    vencen:ps.filter(p => p.vence && p.vence <= sumaDias(hoy(), 60))};
}
