/* ===== Cuadro de mando ===== */
MOD.panel = {
  render(){
    const act = obrasActivas(), cs = act.map(o => ({o, c:calcObra(o)})), h = hoy();
    const cartera = sum(cs, x => Math.max(x.c.ventaTot - x.c.produccion, 0));
    const mFin = sum(cs, x => x.c.margenFin), vTot = sum(cs, x => x.c.ventaTot);
    const venc = D.facturas.filter(f => !f.cobrado && f.vence < h), pendCob = sum(D.facturas.filter(f => !f.cobrado), f => tFac(f).total);
    let saldo = num(D.ajustes.saldo); movimientos(30).forEach(m => saldo += m.importe);
    const peor = cs.filter(x => x.c.costeEj > 500).sort((a, b) => b.c.desvio - a.c.desvio)[0];
    const resp = !act.length ? "Todavía no tienes obras en marcha. Crea una en Obras o convierte en obra un presupuesto aceptado."
      : `Tienes <strong>${act.length} ${act.length === 1 ? "obra" : "obras"} en marcha</strong> por ${fEur0(vTot)}. Si siguen como van, te dejarán <strong>${fEur0(mFin)}</strong> (${fPct(vTot > 0 ? mFin / vTot : NaN)}).`
        + (peor && peor.c.desvio > 0 && peor.c.desvioPct > .02 ? ` La que más se desvía es <strong>${esc(corto(peor.o.nombre, 50))}</strong>: lleva ${fEur0(peor.c.desvio)} más de lo previsto.` : " Ninguna se sale de lo presupuestado.")
        + (venc.length ? ` Y te deben <strong>${fEur0(sum(venc, f => tFac(f).total))}</strong> ya vencidos.` : "");
    const acc = acciones3();
    const filas = cs.sort((a, b) => b.c.ventaTot - a.c.ventaTot).map(({o, c}) => [
      `<a href="#" data-accion="abrir-obra" data-id="${o.id}" class="enlace-fila"><strong>${esc(corto(o.nombre, 52))}</strong></a><span class="sub">${esc(o.codigo || "")} · ${esc(corto(nomCli(o.cliente), 34))}</span>`,
      `${UI.barra(c.avance)} <span class="num">${fPct(c.avance, 0)}</span>`, fEur0(c.ventaTot), UI.desvio(c.desvioPct, c.costeEj),
      `<span class="${c.margenFinPct * 100 < num(D.ajustes.objetivoMargen) ? "t-baja" : ""}">${fPct(c.margenFinPct)}</span>`, c.sinFacturar > 1 ? fEur0(c.sinFacturar) : "—"]);
    const meses = Array.from({length:6}, (_, i) => mesMas(mesActual(), i - 5));
    return UI.cabecera("Panel", "Cuadro de mando", `${fFechaLarga(h)} · ${act.length} obras en marcha · ${D.trabajadores.filter(t => t.activo !== false).length} personas en obra`, UI.btn("Resumen del mes para imprimir", "resumen-mes", {icono:"printer", sec:true}))
      + UI.pregunta("¿Cómo van mis obras?", resp)
      + `<div class="kpis">${(D.ajustes.panel?.length ? D.ajustes.panel : ajustesBase().panel).filter(k => KPIS[k]).map(k => UI.kpi(KPIS[k][1]({cs, cartera, mFin, vTot, venc, pendCob, saldo}))).join("")}</div>`
      + (acc.length ? `<div class="acciones"><p class="acc-tit">${ico("target")}Esta semana, haz esto</p><ol>${acc.map(a => `<li>${a.txt} <a href="#" ${a.obra ? `data-accion="abrir-obra" data-id="${a.obra}"` : `data-ir="${a.ir}"`}>Ver</a></li>`).join("")}</ol></div>` : "")
      + `<div class="bloques">`
      + UI.caja("Obras en marcha", UI.tabla([{t:"Obra"},{t:"Avance"},{t:"Importe", num:true},{t:"Coste frente a lo previsto"},{t:"Margen al terminar", num:true},{t:"Hecho sin facturar", num:true}], filas, {vacio:"Sin obras en marcha."}),
          {completo:true, nota:"Coste frente a lo previsto: lo que llevas gastado comparado con lo que debería haber costado lo que ya está hecho. Margen al terminar: si el resto de la obra sigue al mismo ritmo."})
      + UI.caja("Avisos", UI.avisos(avisos(), 8))
      + UI.caja("Facturado y gastado en obra por mes", G.linea({etq:meses.map(m => nombreMes(m, true)), series:[{nombre:"Facturado", vals:meses.map(facturadoMes), color:"#1D6B3A"}, {nombre:"Gastado en obra", vals:meses.map(costeMes), color:"#F2540D"}], cero:true}), {nota:"Gastado en obra: horas, materiales, subcontratas y máquinas imputados a cada obra ese mes."})
      + resumenMes() + `</div>`;
  },
  acciones:{ "abrir-obra"(el){ obraSel = el.dataset.id; obraTab = "resumen"; ir("obras"); }, "resumen-mes"(){ imprimirSolo("#resumen-mes"); } }
};

/* Indicadores que el cliente puede elegir para su cuadro de mando (Ajustes → Cuadro de mando) */
const KPIS = {
  cartera:["Obra pendiente de hacer", x => ({etq:"Obra pendiente de hacer", val:fEur0(x.cartera), per:"De lo contratado en marcha"})],
  margen:["Margen previsto al terminar", x => ({etq:"Margen previsto al terminar", val:fEur0(x.mFin), per:`${fPct(x.vTot > 0 ? x.mFin / x.vTot : NaN)} de lo que vas a facturar`, mal:x.mFin < 0})],
  deben:["Te deben", x => ({etq:"Te deben", val:fEur0(x.pendCob), per:x.venc.length ? `${fEur0(sum(x.venc, f => tFac(f).total))} ya vencidos` : "Nada vencido", mal:x.venc.length > 0})],
  banco30:["Banco dentro de 30 días", x => ({etq:"Banco dentro de 30 días", val:String(D.ajustes.saldo).trim() === "" ? "—" : fEur0(x.saldo), per:String(D.ajustes.saldo).trim() === "" ? "Pon tu saldo en Ajustes" : "Con cobros y pagos previstos", mal:x.saldo < 0})],
  financias:["Dinero tuyo puesto en obras", x => { const ns = x.cs.map(({o}) => cajaObra(o).saldo).filter(v => v < 0); return {etq:"Dinero tuyo puesto en obras", val:fEur0(-sum(ns, v => v)), per:ns.length ? `${pl(ns.length, "obra")} que financias tú` : "Ninguna obra en negativo", mal:ns.length > 0}; }],
  costeHora:["Coste real de la hora", () => { const c = costeHoraEmpresa(); return {etq:"Coste real de la hora", val:c.horasObra ? fEur(c.conEstructura) : "—", per:c.horasObra ? `${fPct(c.pct, 0)} de las horas llegan a obra` : "Apunta partes de horas", mal:c.horasObra > 0 && c.pct < .8}; }],
  carga:["Carga de trabajo (4 semanas)", () => { const k = cargaTrabajo(4), t = sum(k.semanas, s => s.contratado + s.probable), cap = sum(k.semanas, s => s.cap); return {etq:"Carga de las próximas 4 semanas", val:cap ? fPct(t / cap, 0) : "—", per:cap ? (t > cap * 1.1 ? "Te falta gente" : t < cap * .6 ? "Te sobra gente: cierra presupuestos" : "De lo que puede hacer tu equipo") : "Añade a tu equipo", mal:cap > 0 && (t > cap * 1.1 || t < cap * .6)}; }],
  facturarMes:["Facturado este mes", () => { const m = mesActual(), f = facturadoMes(m), e = estructuraMes() + sum(D.trabajadores.filter(t => t.activo !== false && t.enObra === false), t => num(t.costeHora) * num(D.ajustes.horasMes || 160)); return {etq:`Facturado en ${nombreMes(m).toLowerCase()}`, val:fEur0(f), per:`Tu estructura cuesta ${fEur0(e)} al mes`}; }],
  presus:["Presupuestos esperando respuesta", () => { const env = D.presupuestos.filter(p => p.estado === "enviado"); return {etq:"Presupuestos esperando", val:fEur0(sum(env, p => calcPresu(p).base)), per:pl(env.length, "presupuesto") + " enviados"}; }],
  cierre:["Presupuestos que cierras", () => ({etq:"Presupuestos que cierras", val:fPct(tasaCierre(), 0), per:"Último año"})],
  repasos:["Repasos sin hacer", () => { const r = D.repasos.filter(x => x.estado !== "hecho"); return {etq:"Repasos sin hacer", val:String(r.length), per:pl(new Set(r.map(x => x.obra)).size, "obra"), mal:r.length > 5}; }],
  vencidoPagar:["Pagos vencidos a proveedores", () => { const v = D.costes.filter(c => !c.pagado && c.vence && c.vence < hoy()); return {etq:"Pagos vencidos", val:fEur0(sum(v, conIva)), per:pl(v.length, "factura") + " de proveedores", mal:v.length > 0}; }]
};

/* Resumen del mes para el socio, el banco o la gestoría */
function resumenMes(){
  const m = mesActual(), f = facturadoMes(m), g = costeMes(m), e = estructuraMes() + sum(D.trabajadores.filter(t => t.activo !== false && t.enObra === false), t => num(t.costeHora) * num(D.ajustes.horasMes || 160));
  const d = m + "-01", hasta = hoy(), cob = sum(D.facturas.filter(x => x.cobrado && x.cobrado >= d && x.cobrado <= hasta), x => tFac(x).total), pag = sum(D.costes.filter(c => c.pagado && c.pagado >= d && c.pagado <= hasta), conIva);
  const cs = obrasActivas().map(o => ({o, c:calcObra(o), cj:cajaObra(o)})), altos = avisos().filter(a => a.nivel === "alto");
  return `<div class="solo-imp" id="resumen-mes"><div class="presu ancho">${cabDoc(`Resumen de ${nombreMes(m).toLowerCase()} de ${m.slice(0, 4)}`, `A ${fFecha(hoy())}`)}
    <table class="presu-tabla"><tbody>
      <tr><td>Facturado en el mes (sin IVA)</td><td class="dcha num">${fEur0(f)}</td><td>Gastado en obras</td><td class="dcha num">${fEur0(g)}</td></tr>
      <tr><td>Estructura del mes</td><td class="dcha num">${fEur0(e)}</td><td>Resultado aproximado</td><td class="dcha num"><strong>${fEur0(f - g - e)}</strong></td></tr>
      <tr><td>Cobrado (con IVA)</td><td class="dcha num">${fEur0(cob)}</td><td>Pagado a proveedores (con IVA)</td><td class="dcha num">${fEur0(pag)}</td></tr></tbody></table>
    <table class="presu-tabla"><thead><tr><th>Obra</th><th class="dcha">Importe</th><th class="dcha">Hecho</th><th class="dcha">Margen al terminar</th><th class="dcha">Caja de la obra</th></tr></thead><tbody>
      ${cs.map(({o, c, cj}) => `<tr><td>${esc(corto(o.nombre, 50))}</td><td class="dcha num">${fEur0(c.ventaTot)}</td><td class="dcha num">${fPct(c.avance, 0)}</td><td class="dcha num">${fPct(c.margenFinPct)}</td><td class="dcha num">${fEur0(cj.saldo)}</td></tr>`).join("")}</tbody></table>
    ${altos.length ? `<p><strong>Lo urgente:</strong></p><ul>${altos.slice(0, 8).map(a => `<li>${a.titulo}</li>`).join("")}</ul>` : ""}
    <p class="presu-nota">Datos de gestión interna, orientativos. No sustituyen a la contabilidad.</p>${pieDoc()}</div></div>`;
}
