/* ===== Cuenta de resultados ===== */
MOD.resultados = {
  render(){
    const meses = mesesDisponibles().sort().slice(-4), cs = meses.map(cuentaMes), O = D.objetivos;
    const act = cs.find(c => c.actual), ant = cs.filter(c => !c.actual).at(-1);
    const resp = act && !act.netasCierre ? `Aún no hay ventas este mes. En cuanto apuntes los cierres de caja verás aquí cuánto ganas de verdad, partida a partida.` : act ? `Si el mes sigue como va, ${nombreMes(act.m).toLowerCase()} cerrará con <strong class="num">${fEur0(act.netasCierre)}</strong> de ventas sin IVA y un resultado de <strong class="num ${act.ebitda >= 0 ? "t-sube" : "t-baja"}">${fEur0(act.ebitda)}</strong> (${fPct(act.pEbitda)}).${ant ? ` El mes pasado fue de ${fEur0(ant.ebitda)} (${fPct(ant.pEbitda)}).` : ""} ${act.personal + act.fijos > 0 ? ` Para no perder dinero necesitas vender <strong class="num">${fEur0(act.equilibrio)}</strong> al mes con IVA.` : ` Pon tu equipo y tus gastos fijos y te diré cuánto necesitas vender para no perder dinero.`}`
      : ant ? `En ${nombreMes(ant.m).toLowerCase()} el resultado fue de ${fEur0(ant.ebitda)} (${fPct(ant.pEbitda)}).` : "Cuando apuntes ventas, aquí tendrás tu cuenta de resultados de cada mes.";
    const celda = (v, base, obj, inv = true, neg = false) => { const p = base ? v / base : NaN, mal = obj != null && isFinite(p) && (inv ? p > obj / 100 : p < obj / 100);
      return `<span class="${mal ? "t-baja" : ""}">${neg && v > 0 ? "−" : ""}${fEur0(v)}</span><span class="pc">${fPct(p)}</span>`; };
    const cats = [...new Set(D.fijos.map(f => f.categoria))];
    const fila = (cl, nombre, f, objTxt = "") => `<tr class="${cl}"><td>${nombre}</td>${cs.map(c => `<td class="dcha num">${f(c)}</td>`).join("")}<td class="dcha num obj">${objTxt}</td></tr>`;
    const tabla = `<div class="scroll"><table class="tabla-demo tabla-pyg"><thead><tr><th>Concepto</th>${cs.map(c => `<th class="dcha">${nombreMes(c.m)}${c.actual ? "<span class='sub'>previsión al cierre</span>" : ""}</th>`).join("")}<th class="dcha">Objetivo</th></tr></thead><tbody>
      ${fila("", "Ventas con IVA", c => fEur0(c.brutoCierre))}
      ${fila("sub-t", "Ventas netas (sin IVA)", c => `${fEur0(c.netasCierre)}<span class="pc">100 %</span>`)}
      ${fila("", "Materia prima", c => celda(c.materia, c.netasCierre, O.food, true, true) + `<span class="pc">${c.materiaEsReal ? "real, con inventario" : "según recetas"}</span>`, `${ec(num(O.food))} %`)}
      ${fila("", "Comisiones (tarjeta y delivery)", c => celda(c.comisionesCierre, c.netasCierre, null, true, true))}
      ${fila("sub-t", "Margen bruto", c => celda(c.margenBruto, c.netasCierre, null))}
      ${fila("", "Personal", c => celda(c.personal, c.netasCierre, O.personal, true, true), `${ec(num(O.personal))} %`)}
      ${fila("", "<em>Prime cost</em> (materia prima + personal)", c => `<span class="${c.pPrime > num(O.prime)/100 ? "t-baja" : ""}">${fPct(c.pPrime)}</span>`, `${ec(num(O.prime))} %`)}
      ${cats.map(k => fila("", `Gastos: ${k.toLowerCase()}`, c => celda(c.porCategoria[k] || 0, c.netasCierre, null, true, true))).join("")}
      ${fila("total", "Resultado (EBITDA)", c => `<span class="${c.ebitda < 0 || c.pEbitda < num(O.ebitda)/100 ? "t-baja" : "t-sube"}">${fEur0(c.ebitda)}</span><span class="pc">${fPct(c.pEbitda)}</span>`, `${ec(num(O.ebitda))} %`)}
    </tbody></table></div>`;
    const etq = cs.map(c => nombreMes(c.m, true));
    const graf = G.linea({etq, series:[{nombre:"Ventas netas", color:"#D6CDBF", vals:cs.map(c => c.netasCierre)}, {nombre:"Resultado (EBITDA)", color:"#1D6B3A", vals:cs.map(c => c.ebitda), area:true}], cero:true});
    const gastos = act || ant;
    const reparto = gastos ? G.barrasH([
      {etq:"Materia prima", val:gastos.materia / gastos.netasCierre, color:"#B3261E"}, {etq:"Personal", val:gastos.personal / gastos.netasCierre, color:"#2D6FB0"},
      ...cats.map(k => ({etq:`Gastos: ${k.toLowerCase()}`, val:(gastos.porCategoria[k] || 0) / gastos.netasCierre})),
      {etq:"Comisiones", val:gastos.comisionesCierre / gastos.netasCierre}, {etq:"Resultado", val:Math.max(gastos.ebitda, 0) / gastos.netasCierre, color:"#1D6B3A"}], {fmt:v => fPct(v)}) : "";
    return UI.cabecera("Cuenta de resultados", "Cuenta de resultados", "Lo que ganas de verdad cada mes, partida a partida, comparado con los meses anteriores y con tus objetivos.", `<button class="btn-sec btn-peq" type="button" data-accion="exportar">${ico("download")}Exportar</button><button class="btn-sec btn-peq" type="button" data-accion="imprimir">${ico("printer")}Imprimir</button>`)
      + UI.pregunta("¿Cuánto gano de verdad cada mes?", resp)
      + (act ? `<div class="kpis">${UI.kpi({etq:"Ventas netas previstas", val:fEur0(act.netasCierre), per:"Al cierre del mes"})}${UI.kpi({etq:"Margen bruto", val:fPct(act.netasCierre ? act.margenBruto / act.netasCierre : NaN), per:"Después de materia prima y comisiones"})}${UI.kpi({etq:"Prime cost", val:fPct(act.pPrime), per:`Objetivo: ${ec(num(O.prime))} %`, mal:act.pPrime > num(O.prime)/100})}${UI.kpi({etq:"Punto de equilibrio", val:fEur0(act.equilibrio), per:"Ventas al mes, con IVA"})}</div>` : "")
      + `<div class="bloques">`
      + UI.caja("Cuenta de resultados por meses", tabla, {completo:true, nota:"Materia prima real cuando hay recuento de inventario al principio y al final del mes; si no, según recetas. Personal con Seguridad Social. No incluye amortizaciones ni impuestos sobre el beneficio: es un resultado de gestión, no contable."})
      + UI.caja("Evolución", graf)
      + UI.caja(`A dónde va cada euro que vendes (${nombreMes(gastos?.m || mesActual()).toLowerCase()})`, reparto)
      + `</div>`;
  },
  exportar(){
    const meses = mesesDisponibles().sort().slice(-4), cs = meses.map(cuentaMes), cats = [...new Set(D.fijos.map(f => f.categoria))];
    csv([["Concepto", ...cs.map(c => mesAnio(c.m) + (c.actual ? " (previsión)" : ""))], ["Ventas con IVA", ...cs.map(c => c.brutoCierre)], ["Ventas netas", ...cs.map(c => c.netasCierre)], ["Materia prima", ...cs.map(c => -c.materia)],
      ["Comisiones", ...cs.map(c => -c.comisionesCierre)], ["Margen bruto", ...cs.map(c => c.margenBruto)], ["Personal", ...cs.map(c => -c.personal)], ...cats.map(k => [`Gastos: ${k}`, ...cs.map(c => -(c.porCategoria[k] || 0))]), ["Resultado (EBITDA)", ...cs.map(c => c.ebitda)]], "cuenta-de-resultados");
  }
};
