/* ===== Cuadro de mando ===== */
function comparable(m){
  // Mes actual: hasta ayer, frente a los mismos días del mes anterior. Mes pasado: completo frente al anterior.
  const act = m === mesActual(), finDia = act ? Math.max(+sumaDias(hoy(), -1).slice(8, 10), 1) : diasDelMes(m);
  const mp = mesMas(m, -1), dp = Math.min(finDia, diasDelMes(mp));
  const a = resumen(`${m}-01`, `${m}-${String(finDia).padStart(2,"0")}`), b = resumen(`${mp}-01`, `${mp}-${String(dp).padStart(2,"0")}`);
  return {a, b};
}
const variacion = (x, y) => y ? x / y - 1 : NaN;
const fVar = v => isFinite(v) ? `${v >= 0 ? "+" : "−"}${fPct(Math.abs(v))}` : "";
function semanasAtras(n, f = totalV){
  const out = [];
  for (let k = n; k >= 1; k--) { const fin = sumaDias(hoy(), -7 * (k - 1) - 1), ini = sumaDias(fin, -6); out.push(sum(ventasEntre(ini, fin), f)); }
  return out;
}

MOD.panel = {
  render(){
    const m = MES, c = cuentaMes(m), {a, b} = comparable(m), O = D.objetivos, act = m === mesActual();
    const nm = nombreMes(m).toLowerCase();
    let resp;
    if (!c.bruto) resp = `Aún no hay ventas apuntadas en ${nm}. Empieza por el <a href="#" data-ir="ventas">cierre de caja de hoy</a> y aquí verás cómo va el mes.`;
    else {
      const dv = variacion(a.netas, b.netas);
      resp = act
        ? `Llevas <strong class="num">${fEur0(c.bruto)}</strong> vendidos${isFinite(dv) ? ` (${dv >= 0 ? "un" : "un"} <strong class="${dv >= 0 ? "t-sube" : "t-baja"}">${fPct(Math.abs(dv))} ${dv >= 0 ? "más" : "menos"}</strong> que a estas alturas del mes pasado)` : ""}. Al ritmo actual cerrarás ${nm} con unos <strong class="num">${fEur0(c.brutoCierre)}</strong> de ventas y un resultado de <strong class="num ${c.ebitda >= 0 ? "t-sube" : "t-baja"}">${fEur0(c.ebitda)}</strong> (${fPct(c.pEbitda)} de las ventas).`
        : `En ${nm} vendiste <strong class="num">${fEur0(c.bruto)}</strong>${isFinite(dv) ? ` (${fVar(dv)} frente al mes anterior)` : ""} y el resultado fue de <strong class="num ${c.ebitda >= 0 ? "t-sube" : "t-baja"}">${fEur0(c.ebitda)}</strong> (${fPct(c.pEbitda)} de las ventas).`;
      resp += ` Tu <em>prime cost</em> (materia prima + personal) está en el <strong>${fPct(c.pPrime)}</strong>; tu objetivo es el ${ec(num(O.prime))} %.`;
    }
    const esc_ = Math.max(c.equilibrio * 1.1, c.bruto, 1), cubierto = c.bruto >= c.equilibrio;
    const barra = c.bruto && isFinite(c.equilibrio) ? `<div class="progreso"><div class="hecho ${cubierto ? "" : "corto"}" style="width:${c.bruto / esc_ * 100}%"></div><div class="meta" style="left:calc(${c.equilibrio / esc_ * 100}% - 1px)"></div></div>
      <div class="progreso-pie num"><span>Vendido: ${fEur0(c.bruto)}</span><span>${cubierto ? "Gastos del mes cubiertos" : `Te faltan ${fEur0(c.equilibrio - c.bruto)} para cubrir gastos`}</span><span>Punto de equilibrio: ${fEur0(c.equilibrio)}</span></div>` : "";
    const semV = semanasAtras(8, v => sinIva(totalV(v)));
    const kpis = [
      UI.kpi({etq:"Ventas netas", val:fEur0(a.netas), delta:fVar(variacion(a.netas, b.netas)), bueno:a.netas >= b.netas, per:"vs. mes anterior", serie:semV}),
      UI.kpi({etq:"Ticket medio por comensal", val:fEur(a.ticket), delta:fVar(variacion(a.ticket, b.ticket)), bueno:a.ticket >= b.ticket, per:"vs. mes anterior"}),
      UI.kpi({etq:"Comensales", val:fNum(a.comensales, 0), delta:fVar(variacion(a.comensales, b.comensales)), bueno:a.comensales >= b.comensales, per:"vs. mes anterior", serie:semanasAtras(8, v => num(v.comensales))}),
      UI.kpi({etq:"Venta media por día abierto", val:fEur0(a.dias ? a.bruto / a.dias : 0), delta:fVar(variacion(a.dias ? a.bruto/a.dias : 0, b.dias ? b.bruto/b.dias : 0)), bueno:(a.dias ? a.bruto/a.dias : 0) >= (b.dias ? b.bruto/b.dias : 0), per:"vs. mes anterior"}),
      UI.kpi({etq:`Materia prima${c.materiaEsReal ? " (real)" : ""}`, val:fPct(c.pFood), per:`Objetivo: ${ec(num(O.food))} %`, mal:c.pFood > num(O.food)/100}),
      UI.kpi({etq:"Coste de personal", val:fPct(c.pPersonal), per:`Objetivo: ${ec(num(O.personal))} %`, mal:c.pPersonal > num(O.personal)/100}),
      UI.kpi({etq:"Prime cost", val:fPct(c.pPrime), per:`Objetivo: ${ec(num(O.prime))} %`, mal:c.pPrime > num(O.prime)/100}),
      UI.kpi({etq:act ? "Resultado previsto del mes" : "Resultado del mes", val:fEur0(c.ebitda), per:`${fPct(c.pEbitda)} de las ventas (objetivo ${ec(num(O.ebitda))} %)`, mal:c.ebitda < 0})
    ].join("");
    // Ventas por día, con previsión de lo que queda de mes
    const dm = diasDelMes(m), etq = [], vals = [], prev = [], cols = [];
    const necesaria = D.ajustes.abiertos.filter(Boolean).length ? c.equilibrio / (dm * D.ajustes.abiertos.filter(Boolean).length / 7) : NaN;
    for (let d = 1; d <= dm; d++) {
      const f = `${m}-${String(d).padStart(2,"0")}`, v = D.ventas.find(x => x.fecha === f);
      etq.push(String(d)); vals.push(v ? totalV(v) : 0); prev.push(!v && f >= hoy() ? prevision(f).total : 0);
      cols.push(v && isFinite(necesaria) && totalV(v) >= necesaria ? "#1D6B3A" : "#D6CDBF");
    }
    const grafDias = G.columnas({etq, vals, colores:cols, marca:prev, ref:isFinite(necesaria) ? necesaria : null, refTxt:`Lo que necesitas al día: ${fEur0(necesaria)}`, cadaEtq:3});
    // Por día de la semana (últimas 8 semanas)
    const desde = sumaDias(hoy(), -56), porDia = DIAS.map((n, i) => { const vs = ventasEntre(desde, sumaDias(hoy(), -1)).filter(v => diaSem(v.fecha) === i); return {etq:n, val: vs.length ? sum(vs, totalV) / vs.length : 0}; }).filter(x => x.val > 0);
    const mxD = Math.max(...porDia.map(x => x.val)); porDia.forEach(x => x.color = x.val === mxD ? "#F2540D" : "#D6CDBF");
    // Mix de canales y platos estrella del mes
    const mix = [{etq:"Comida en sala", val:sum(a.vs.filter(v => !v.turnoUnico), v => num(v.comida))}, {etq:"Cena en sala", val:sum(a.vs.filter(v => !v.turnoUnico), v => num(v.cena))}, {etq:"Sala (sin separar turnos)", val:sum(a.vs.filter(v => v.turnoUnico), v => num(v.comida) + num(v.cena))}, {etq:"Delivery", val:a.delivery}].filter(x => x.val > 0 || x.etq !== "Sala (sin separar turnos)");
    const totMix = sum(mix, x => x.val) || 1; mix.forEach(x => { x.val = x.val / totMix; x.color = x.etq === "Delivery" ? "#2D6FB0" : "#D6CDBF"; });
    const top = D.platos.map(p => ({p, u:num(p.vendidas?.[m]), x:calcPlato(p)})).filter(o => o.u).sort((x,y) => y.u * y.x.margen - x.u * x.x.margen).slice(0, 6);
    const etqE = {ok:"Rentable", medio:"Revisar", alto:"Deja poco", vacio:"Sin receta"};
    const av = avisos(), acc = act ? acciones3() : [];
    const rh = reservasDe(hoy()), paxHoy = sum(rh, r => num(r.personas));
    const accHtml = acc.length ? `<ol class="acciones">${acc.map(x => `<li><div><p class="av-tit">${esc(x.txt)} <a href="#" data-ir="${x.ir}">Ver</a></p><p class="av-det">${esc(x.det)}</p></div></li>`).join("")}</ol>` : `<p class="vacio-msg">Nada urgente esta semana: todo va dentro de tus objetivos.</p>`;
    return UI.cabecera("Cuadro de mando", `Cómo va ${act ? "el mes" : nombreMes(m).toLowerCase()}`, act ? `Datos hasta ayer, con previsión hasta final de ${nm}.` : `${mesAnio(m)}, mes cerrado.`,
        `${UI.mesSelect(m)}<button class="btn-sec btn-peq" type="button" data-accion="imprimir">${ico("printer")}Imprimir</button>`)
      + UI.pregunta(act ? "¿Cómo va el negocio este mes?" : `¿Cómo fue ${nm}?`, resp + (act && rh.length ? ` Hoy tienes <a href="#" data-ir="reservas">${rh.length} ${rh.length === 1 ? "reserva" : "reservas"}</a> (${paxHoy} personas).` : ""), barra)
      + `<div class="kpis">${kpis}</div>`
      + `<div class="bloques">`
      + (act ? UI.caja("Esta semana, haz esto", accHtml, {completo:true, nota:"Ordenado por lo que te hace ganar o ahorrar al mes. Se recalcula cada día con tus datos."}) : "")
      + UI.caja(`Ventas de cada día de ${nm}`, grafDias, {completo:true, nota:"En verde, los días que llegaron a lo necesario para cubrir gastos. Con línea discontinua, la previsión de los días que quedan."})
      + UI.caja("Avisos", UI.avisos(av, 7), {derecha:`<span class="caja-nota sin-m">${av.length} pendientes</span>`})
      + UI.caja("Lo que más dinero te deja este mes", UI.tabla([{t:"Plato"},{t:"Vendidos", num:true},{t:"Margen total", num:true},{t:"Estado"}],
          top.map(o => [esc(o.p.nombre), fNum(o.u, 0), fEur0(o.u * o.x.margen), UI.estado(o.x.est === "vacio" ? "info" : o.x.est, etqE[o.x.est])]), {vacio:"Apunta las unidades vendidas en “Carta y menú”."}))
      + UI.caja("Venta media por día de la semana", G.barrasH(porDia), {nota:"Últimas 8 semanas."})
      + UI.caja("De dónde vienen las ventas", G.barrasH(mix, {fmt:v => fPct(v)}), {nota:`Comisión de las plataformas de delivery: ${ec(num(D.ajustes.comDelivery))} %.`})
      + `</div>`;
  }
};
