/* ===== Tesorería: el dinero de los próximos 90 días ===== */
MOD.tesoreria = {
  render(){
    const h = hoy(), M = movimientos(91), conSaldo = String(D.ajustes.saldo).trim() !== "";
    let s = num(D.ajustes.saldo);
    const semanas = Array.from({length:13}, (_, i) => { const a = sumaDias(h, i * 7), b = sumaDias(h, i * 7 + 6), ms = M.filter(m => m.fecha >= a && m.fecha <= b);
      const ent = sum(ms.filter(m => m.importe > 0), m => m.importe), sal = sum(ms.filter(m => m.importe < 0), m => m.importe); s += ent + sal; return {a, ent, sal, saldo:s}; });
    const min = semanas.reduce((m, x) => x.saldo < m.saldo ? x : m, semanas[0]), pz = calcPolizas();
    const resp = !conSaldo ? "Pon en Ajustes cuánto tienes hoy en el banco y verás semana a semana cómo va a ir tu dinero."
      : min.saldo < 0 && pz.limite && min.saldo >= -pz.disponible ? `La semana del <strong>${fFecha(min.a)}</strong> te quedarías en <strong class="t-baja">${fEur0(min.saldo)}</strong>: la póliza lo cubre (te quedan <strong>${fEur0(pz.disponible)}</strong> disponibles), pero pagarás intereses. Si puedes, adelanta algún cobro.`
      : min.saldo < 0 ? `Con los cobros y pagos previstos, la semana del <strong>${fFecha(min.a)}</strong> te quedarías en <strong class="t-baja">${fEur0(min.saldo)}</strong>. Reclama los cobros vencidos, factura lo hecho o habla con el banco antes de llegar ahí.`
      : `Tu peor momento es la semana del <strong>${fFecha(min.a)}</strong>, con <strong>${fEur0(min.saldo)}</strong>. Dentro de 90 días tendrías <strong>${fEur0(semanas.at(-1).saldo)}</strong>.`;
    const tipoTxt = {cobro:"Cobro", pago:"Pago a proveedor", previsto:"Facturación prevista", nomina:"Nóminas", estructura:"Estructura", pedido:"Pedido sin factura", poliza:"Póliza"};
    const prox = M.filter(m => m.fecha <= sumaDias(h, 30));
    return UI.cabecera("Tesorería", "Tesorería", "Lo que vas a cobrar y pagar en las próximas 13 semanas, con el saldo que te quedaría cada semana.")
      + UI.pregunta("¿Voy a tener dinero para pagar?", resp)
      + `<div class="kpis">${UI.kpi({etq:"En el banco hoy", val:conSaldo ? fEur0(num(D.ajustes.saldo)) : "—", per:pz.limite ? `Y ${fEur0(pz.disponible)} libres en la póliza` : "Lo actualizas en Ajustes"})}${UI.kpi({etq:"Entra en 30 días", val:fEur0(sum(prox.filter(m => m.importe > 0), m => m.importe)), per:"Cobros y facturación prevista"})}${UI.kpi({etq:"Sale en 30 días", val:fEur0(-sum(prox.filter(m => m.importe < 0), m => m.importe)), per:"Proveedores, nóminas y estructura"})}${UI.kpi({etq:"Saldo más bajo", val:conSaldo ? fEur0(min.saldo) : "—", per:conSaldo ? `Semana del ${fFecha(min.a)}` : "", mal:conSaldo && min.saldo < 0})}</div>`
      + `<div class="bloques">` + cajaBanco()
      + UI.caja("Saldo previsto semana a semana", conSaldo ? G.linea({etq:semanas.map(x => fFecha(x.a).slice(0, 5)), series:[{nombre:"Saldo", vals:semanas.map(x => x.saldo), color:"#17140F", area:true}], cadaEtq:2, cero:true, ...(pz.limite ? {ref:-pz.disponible, refTxt:"Hasta aquí llega tu póliza"} : {})}) : `<p class="vacio-msg">Pon tu saldo de hoy en Ajustes.</p>`, {completo:true, nota:"Incluye los cobros pendientes, lo que queda por facturar de cada obra repartido hasta su fin previsto (cobrado según los días de pago del cliente), los pagos a proveedores, las nóminas del equipo de obra y los gastos de estructura. No incluye impuestos: pregunta a tu gestoría cuánto te toca pagar de IVA y de IRPF o Sociedades."})
      + UI.caja("Pólizas de crédito", UI.tabla([{t:"Banco"},{t:"Límite", num:true},{t:"Dispuesto hoy", num:true},{t:"Interés", num:true},{t:"Vence"},{t:"Notas"},{t:""}], pz.ps.map(p => { const r = `polizas:${p.id}`;
          return [UI.txtT(`${r}:banco`, p.banco, {ancho:"150px"}), UI.numT(`${r}:limite`, p.limite, {ancho:"90px", re:true}), UI.numT(`${r}:dispuesto`, p.dispuesto, {ancho:"90px", re:true}), `<span class="av-in">${UI.numT(`${r}:interes`, p.interes, {ancho:"56px", re:true})}<span>%</span></span>`,
            `${p.vence && p.vence <= sumaDias(h, 60) ? UI.estado(p.vence < h ? "alto" : "medio", p.vence < h ? "Vencida" : "Vence pronto") + "<br>" : ""}${UI.fechaT(`${r}:vence`, p.vence)}`, UI.txtT(`${r}:nota`, p.nota, {ancho:"160px"}), UI.quitar("poliza-quitar", p.id)]; }), {vacio:"Sin pólizas. Si tienes una, añádela: verás hasta dónde puedes llegar y cuánto te cuesta."})
          + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir póliza", "poliza-nueva", {icono:"plus", sec:true})}</div>`,
          {completo:true, nota:"«Dispuesto hoy»: lo que estás usando de la póliza ahora (el saldo de la cuenta de crédito en negativo). El saldo de arriba es el de tus cuentas sin la póliza. Los intereses son una estimación; el banco cobra también comisiones."})
      + UI.caja("Próximos 30 días", UI.tabla([{t:"Fecha"},{t:"Tipo"},{t:"Concepto"},{t:"Importe", num:true}], prox.map(m => [m.vencido ? `${UI.estado("alto", "Vencido")}` : fFecha(m.fecha), tipoTxt[m.tipo], esc(m.texto), `<span class="${m.importe < 0 ? "t-baja" : "t-sube"}">${m.importe > 0 ? "+" : ""}${fEur0(m.importe)}</span>`]), {vacio:"Nada previsto."}), {completo:true})
      + `</div>`;
  },
  acciones:{
    "extracto-ejemplo"(){ abrirExtracto("Extracto de ejemplo.csv", filasAMovs(partirCsv(extractoEjemplo()))); },
    "extracto-filtro"(el){ bancoFiltro2 = el.dataset.v; pintar(); },
    "extracto-marcar"(){ marcarExtracto(); },
    "extracto-deshacer"(){ deshacerExtracto(); },
    "extracto-cerrar"(){ banco = null; bancoHecho = null; pintar(); },
    "extracto-saldo"(){ if (!banco || banco.saldo == null) return; D.ajustes.saldo = banco.saldo; guardar(); pintar(); },
    "poliza-nueva"(){ D.polizas.push({id:uid(), banco:"", limite:"", dispuesto:"", interes:"", vence:"", nota:""}); guardar(); pintar(); },
    async "poliza-quitar"(el){ if (!await confirmar("¿Quitar esta póliza?")) return; D.polizas = D.polizas.filter(p => p.id !== el.dataset.id); guardar(); pintar(); }
  },
  ui(el){
    const m = banco?.movs[+el.dataset.i]; if (!m || m.hecho) return;
    if (el.dataset.ui === "extracto-ok") { m.ok = el.checked; return pintar(); }
    if (el.dataset.ui === "extracto-par") { const id = el.value;
      banco.movs.forEach(x => { if (x !== m && !x.hecho && x.par?.ids.includes(id)) { x.par = null; x.ok = false; } });
      m.par = id ? {tipo:m.importe > 0 ? "cobro" : "pago", ids:[id]} : null; m.ok = m.seguro = !!id; pintar(); }
  }
};

/* ===== Resultados: por obra, por tipo, por cliente y de la empresa ===== */
let resAnio = null;
REINICIAR.push(() => { resAnio = null; });
MOD.resultados = {
  render(){
    const h = hoy(); resAnio ||= h.slice(0, 4);
    const obs = D.obras.filter(o => o.partidas.length).map(o => ({o, c:calcObra(o)}));
    const fin = obs.filter(x => !ACTIVAS.includes(x.o.estado));
    const primero = [...D.partes, ...D.costes, ...D.facturas].map(x => x.fecha).filter(Boolean).sort()[0]?.slice(0, 7) || mesActual();
    const meses = Array.from({length:12}, (_, i) => `${resAnio}-${String(i + 1).padStart(2, "0")}`).filter(m => m <= mesActual() && m >= primero);
    const fac = sum(meses, facturadoMes), cst = sum(meses, costeMes), estr = estructuraMes() * meses.length, res = fac - cst - estr;
    const mb = fac > 0 ? (fac - cst) / fac : NaN, equil = isFinite(mb) && mb > 0 ? estructuraMes() / mb : NaN;
    const agrupa = f => { const g = {}; obs.forEach(x => { const k = f(x.o); (g[k] ||= {v:0, m:0, n:0}); g[k].v += x.c.ventaTot; g[k].m += x.c.margenFin; g[k].n++; });
      return Object.entries(g).sort((a, b) => b[1].m - a[1].m).map(([k, x]) => ({k, ...x, p:x.v > 0 ? x.m / x.v : NaN})); };
    const porTipo = agrupa(o => o.tipo), porCli = agrupa(o => nomCli(o.cliente)), obj = num(D.ajustes.objetivoMargen) / 100;
    const filasO = obs.sort((a, b) => b.c.margenFin - a.c.margenFin).map(({o, c}) => [`<a href="#" data-accion="abrir-obra" data-id="${o.id}" class="enlace-fila">${esc(corto(o.nombre, 48))}</a><span class="sub">${estadoObra(o.estado)}</span>`, fEur0(c.ventaTot), fEur0(c.eac), fEur0(c.margenFin), `<span class="${c.margenFinPct < obj ? "t-baja" : "t-sube"}">${fPct(c.margenFinPct)}</span>`, fPct(c.margenIniPct)]);
    const resp = fac > 0 ? `En ${resAnio}${meses[0] && meses[0] > resAnio + "-01" ? ` (desde ${nombreMes(meses[0]).toLowerCase()}, cuando empiezan tus datos)` : ""} llevas <strong>${fEur0(fac)}</strong> facturados. Después de lo gastado en obra (${fEur0(cst)}) y de la estructura (${fEur0(estr)}), el resultado es <strong class="${res < 0 ? "t-baja" : ""}">${fEur0(res)}</strong>. ${isFinite(equil) ? `Para cubrir tu estructura necesitas facturar unos <strong>${fEur0(equil)}</strong> al mes.` : ""}` : "Cuando tengas cobros y costes apuntados, aquí verás el resultado de la empresa.";
    const peorTipo = porTipo.filter(x => x.v > 0).sort((a, b) => a.p - b.p)[0];
    return UI.cabecera("Resultados", "Resultados", "Lo que te deja cada obra, cada tipo de obra y cada cliente, y lo que gana la empresa después de pagar su estructura.", `<select class="campo campo-mes" data-ui="anio">${[...new Set([h.slice(0, 4), String(+h.slice(0, 4) - 1)])].map(a => `<option ${a === resAnio ? "selected" : ""}>${a}</option>`).join("")}</select>`)
      + UI.pregunta("¿Cuánto gana de verdad mi empresa?", resp + (peorTipo && peorTipo.p < obj ? ` El tipo de obra que menos te deja: <strong>${esc(peorTipo.k.toLowerCase())}</strong> (${fPct(peorTipo.p)}).` : ""))
      + `<div class="kpis">${UI.kpi({etq:`Facturado en ${resAnio}`, val:fEur0(fac), per:"Sin IVA"})}${UI.kpi({etq:"Margen de obra", val:fPct(mb), per:`${fEur0(fac - cst)} sobre lo facturado`})}${UI.kpi({etq:"Estructura", val:fEur0(estr), per:`${fEur0(estructuraMes())} al mes`})}${UI.kpi({etq:"Resultado", val:fEur0(res), per:"Antes de impuestos", mal:res < 0})}</div>`
      + `<div class="bloques">`
      + UI.caja("Por mes", G.linea({etq:meses.map(m => nombreMes(m, true)), series:[{nombre:"Facturado", vals:meses.map(facturadoMes), color:"#2D6FB0"}, {nombre:"Resultado", vals:meses.map(m => facturadoMes(m) - costeMes(m) - estructuraMes()), color:"#17140F"}], cero:true}), {completo:true, nota:"Facturado del mes menos lo gastado en obra ese mes y la estructura. Es una aproximación: un mes con mucha obra hecha y poco facturado sale peor de lo que es."})
      + UI.caja("Por obra", UI.tabla([{t:"Obra"},{t:"Importe", num:true},{t:"Coste previsto al terminar", num:true},{t:"Te deja", num:true},{t:"Margen", num:true},{t:"Presupuestado", num:true}], filasO, {vacio:"Sin obras."}), {completo:true, nota:"Las obras en curso, con su previsión al terminar; las terminadas, con su coste real."})
      + UI.caja("Por tipo de obra", G.barrasH(porTipo.map(x => ({etq:x.k, val:x.p * 100, mal:x.p < obj, color:x.p < obj ? "#E8A7A0" : "#A9D3B5"})), {fmt:v => fNum(v, 1) + " %", ref:obj * 100, refTxt:"Tu objetivo de margen"}))
      + UI.caja("Por cliente", UI.tabla([{t:"Cliente"},{t:"Obras", num:true},{t:"Importe", num:true},{t:"Margen", num:true}], porCli.map(x => [esc(corto(x.k, 36)), x.n, fEur0(x.v), `<span class="${x.p < obj ? "t-baja" : ""}">${fPct(x.p)}</span>`])))
      + `</div>`;
  },
  ui(el){ if (el.dataset.ui === "anio") { resAnio = el.value; pintar(); } }
};
