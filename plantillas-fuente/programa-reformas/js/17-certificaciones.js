/* ===== Certificaciones y cobros de todas las obras ===== */
MOD.certificaciones = {
  render(){
    const h = hoy(), pend = D.facturas.filter(f => !f.cobrado).sort((a, b) => a.vence.localeCompare(b.vence)), venc = pend.filter(f => f.vence < h);
    const obs = D.obras.map(o => ({o, c:calcObra(o)}));
    const porFact = obs.filter(x => ACTIVAS.includes(x.o.estado) || x.o.estado === "terminada").filter(x => x.c.sinFacturar >= 1 || x.c.extrasSinFacturar.length).sort((a, b) => b.c.sinFacturar - a.c.sinFacturar);
    const rets = obs.filter(x => x.c.retPend > 0);
    const cobradas = D.facturas.filter(f => f.cobrado && f.cobrado >= f.fecha), dm = cobradas.length ? sum(cobradas, f => (deIso(f.cobrado) - deIso(f.fecha)) / 864e5) / cobradas.length : NaN;
    const porCli = {}; pend.forEach(f => { const k = obraP(f.obra)?.cliente || ""; porCli[k] = (porCli[k] || 0) + tFac(f).total; });
    const filasP = pend.map(f => { const o = obraP(f.obra), d = Math.round((deIso(h) - deIso(f.vence)) / 864e5);
      return [`<strong>${esc(corto(nomCli(o?.cliente), 34))}</strong><span class="sub">${esc(corto(o?.nombre || "", 40))}</span>`, esc(f.concepto), fEur(tFac(f).total), fFecha(f.vence),
        d > 0 ? UI.estado(d > 30 ? "alto" : "medio", `Vencido hace ${pl(d, "día")}`) : UI.estado("info", d === 0 ? "Vence hoy" : `En ${pl(-d, "día")}`), `<button class="btn-sec btn-peq" type="button" data-accion="cobrar" data-id="${f.id}">Cobrado hoy</button>`]; });
    const filasF = porFact.map(({o, c}) => [`<strong>${esc(corto(o.nombre, 46))}</strong><span class="sub">${o.cobro === "certificaciones" ? "Por certificaciones" : "Por hitos"}</span>`, fEur0(c.produccion), fEur0(c.facturado), `<strong>${fEur0(c.sinFacturar)}</strong>`,
      c.extrasSinFacturar.length ? `${c.extrasSinFacturar.length} (${fEur0(sum(c.extrasSinFacturar, e => num(e.venta)))})` : "—", `<button class="btn-sec btn-peq" type="button" data-accion="ir-cobros-obra" data-id="${o.id}">Facturar</button>`]);
    const filasR = rets.map(({o, c}) => { const desde = o.finReal ? sumaDias(o.finReal, 365) : "";
      return [esc(corto(o.nombre, 46)), esc(corto(nomCli(o.cliente), 30)), fEur(c.retPend), o.finReal ? fFecha(o.finReal) : "En curso", desde ? (desde <= h ? UI.estado("ok", "Ya la puedes reclamar") : `Desde el ${fFecha(desde)}`) : "Al terminar + garantía",
        `<button class="btn-sec btn-peq" type="button" data-accion="ret-devuelta" data-id="${o.id}">Devuelta</button>`]; });
    return UI.cabecera("Certificaciones y cobros", "Certificaciones y cobros", "Quién te debe, qué obra hecha tienes sin facturar y cuánto dinero tienes retenido como garantía.", UI.btn("Exportar", "exportar", {icono:"download", sec:true}))
      + UI.pregunta("¿Quién me debe dinero?", pend.length ? `Te deben <strong>${fEur0(sum(pend, f => tFac(f).total))}</strong>${venc.length ? `, <strong>${fEur0(sum(venc, f => tFac(f).total))}</strong> ya vencidos` : ""}. El que más: <strong>${esc(nomCli(Object.entries(porCli).sort((a, b) => b[1] - a[1])[0][0]))}</strong>. ${isFinite(dm) ? `De media tardan <strong>${fNum(dm, 0)} días</strong> en pagarte.` : ""}` : "No te debe nadie.")
      + `<div class="kpis">${UI.kpi({etq:"Pendiente de cobro", val:fEur0(sum(pend, f => tFac(f).total)), per:`${pl(pend.length, "cobro")}`})}${UI.kpi({etq:"Vencido", val:fEur0(sum(venc, f => tFac(f).total)), per:`${pl(venc.length, "cobro")}`, mal:venc.length > 0})}${UI.kpi({etq:"Hecho sin facturar", val:fEur0(sum(porFact, x => x.c.sinFacturar)), per:"Obra ejecutada pendiente"})}${UI.kpi({etq:"Retenciones de garantía", val:fEur0(sum(rets, x => x.c.retPend)), per:"Dinero tuyo retenido"})}</div>`
      + `<div class="bloques">`
      + UI.caja("Te deben", UI.tabla([{t:"Cliente y obra"},{t:"Concepto"},{t:"Importe", num:true},{t:"Vence"},{t:"Estado"},{t:""}], filasP, {vacio:"Nada pendiente de cobro."}), {completo:true, nota:`Importes con IVA y descontada la retención.${activo("tesoreria") && !soloLectura ? ` ¿Ya te han pagado varios? <a href="#" data-ir="tesoreria">Sube el extracto del banco en Tesorería</a> y se marcan de una vez.` : ""}`})
      + UI.caja("Obra hecha sin facturar", UI.tabla([{t:"Obra"},{t:"Hecho", num:true},{t:"Facturado", num:true},{t:"Sin facturar", num:true},{t:"Extras aprobados"},{t:""}], filasF, {vacio:"Todo lo hecho está facturado."}), {completo:true, nota:"Sale del avance de las partidas. Si no actualizas el avance, el programa no sabe lo que has hecho."})
      + UI.caja("Retenciones de garantía", UI.tabla([{t:"Obra"},{t:"Cliente"},{t:"Retenido", num:true},{t:"Terminada"},{t:"Devolución"},{t:""}], filasR, {vacio:"Sin retenciones."}), {completo:true, nota:"Se suele devolver al acabar el plazo de garantía (lo normal es un año desde la recepción). Revisa lo que dice cada contrato."})
      + `</div>`;
  },
  acciones:{
    "cobrar"(el){ porId(D.facturas, el.dataset.id).cobrado = hoy(); guardar(); pintar(); },
    "ir-cobros-obra"(el){ obraSel = el.dataset.id; obraTab = "cobros"; ir("obras"); },
    async "ret-devuelta"(el){ if (!await confirmar("¿Te han devuelto ya la retención de esta obra?")) return; D.facturas.filter(f => f.obra === el.dataset.id).forEach(f => f.devuelta = hoy()); guardar(); pintar(); }
  },
  exportar(){ csv([["Fecha","Cliente","Obra","Concepto","Base","IVA","Retención","A cobrar","Vence","Cobrado"], ...[...D.facturas].sort((a, b) => a.fecha.localeCompare(b.fecha)).map(f => { const t = tFac(f), o = obraP(f.obra); return [fFecha(f.fecha), nomCli(o?.cliente), o?.nombre || "", f.concepto, t.base, t.iva, t.ret, t.total, fFecha(f.vence), f.cobrado ? fFecha(f.cobrado) : ""]; })], "cobros"); }
};
