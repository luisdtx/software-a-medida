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
    return UI.cabecera("Panel", "Cuadro de mando", `${fFechaLarga(h)} · ${act.length} obras en marcha · ${D.trabajadores.filter(t => t.activo !== false).length} personas en obra`)
      + UI.pregunta("¿Cómo van mis obras?", resp)
      + `<div class="kpis">${UI.kpi({etq:"Obra pendiente de hacer", val:fEur0(cartera), per:"De lo contratado en marcha"})}${UI.kpi({etq:"Margen previsto al terminar", val:fEur0(mFin), per:`${fPct(vTot > 0 ? mFin / vTot : NaN)} de lo que vas a facturar`, mal:mFin < 0})}${UI.kpi({etq:"Te deben", val:fEur0(pendCob), per:venc.length ? `${fEur0(sum(venc, f => tFac(f).total))} ya vencidos` : "Nada vencido", mal:venc.length > 0})}${UI.kpi({etq:"Banco dentro de 30 días", val:String(D.ajustes.saldo).trim() === "" ? "—" : fEur0(saldo), per:String(D.ajustes.saldo).trim() === "" ? "Pon tu saldo en Ajustes" : "Con cobros y pagos previstos", mal:saldo < 0})}</div>`
      + (acc.length ? `<div class="acciones"><p class="acc-tit">${ico("target")}Esta semana, haz esto</p><ol>${acc.map(a => `<li>${a.txt} <a href="#" ${a.obra ? `data-accion="abrir-obra" data-id="${a.obra}"` : `data-ir="${a.ir}"`}>Ver</a></li>`).join("")}</ol></div>` : "")
      + `<div class="bloques">`
      + UI.caja("Obras en marcha", UI.tabla([{t:"Obra"},{t:"Avance"},{t:"Importe", num:true},{t:"Coste frente a lo previsto"},{t:"Margen al terminar", num:true},{t:"Hecho sin facturar", num:true}], filas, {vacio:"Sin obras en marcha."}),
          {completo:true, nota:"Coste frente a lo previsto: lo que llevas gastado comparado con lo que debería haber costado lo que ya está hecho. Margen al terminar: si el resto de la obra sigue al mismo ritmo."})
      + UI.caja("Avisos", UI.avisos(avisos(), 8))
      + UI.caja("Facturado y gastado en obra por mes", G.linea({etq:meses.map(m => nombreMes(m, true)), series:[{nombre:"Facturado", vals:meses.map(facturadoMes), color:"#1D6B3A"}, {nombre:"Gastado en obra", vals:meses.map(costeMes), color:"#F2540D"}], cero:true}), {nota:"Gastado en obra: horas, materiales, subcontratas y máquinas imputados a cada obra ese mes."})
      + `</div>`;
  },
  acciones:{ "abrir-obra"(el){ obraSel = el.dataset.id; obraTab = "resumen"; ir("obras"); } }
};
