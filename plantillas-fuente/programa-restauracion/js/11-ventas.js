/* ===== Ventas y cierres de caja ===== */
let cierre = null;   // borrador del formulario de cierre
function nuevoCierre(f = hoy()){
  const v = D.ventas.find(x => x.fecha === f);
  return v ? {...v} : {id:null, fecha:f, comida:"", cena:"", delivery:"", comensales:"", efectivo:"", tarjeta:""};
}
MOD.ventas = {
  render(){
    if (!cierre) cierre = nuevoCierre();
    const m = MES, vs = ventasMes(m).sort((a,b) => b.fecha.localeCompare(a.fecha)), r = resumen(`${m}-01`, `${m}-${diasDelMes(m)}`);
    const campos = [["Comida en sala","comida"],["Cena en sala","cena"],["Delivery","delivery"],["Comensales","comensales"],["Cobrado en efectivo","efectivo"],["Cobrado con tarjeta","tarjeta"]];
    const form = `<div class="form-cierre">
        <div class="fcampo"><label>Fecha</label><input class="campo" type="date" value="${cierre.fecha}" data-cierre="fecha"></div>
        ${campos.map(([t,k]) => `<div class="fcampo"><label>${t}${k === "comensales" ? "" : " (€)"}</label><input class="campo dcha num" inputmode="decimal" data-cierre="${k}" value="${ec(cierre[k])}" placeholder="0"></div>`).join("")}
      </div><div class="form-pie"><p id="cierre-calc" class="num"></p>${UI.btn(cierre.id ? "Guardar cambios" : "Guardar cierre", "guardar-cierre")}</div>`;
    // Previsión de los próximos 7 días
    const prox = []; for (let k = 0; k < 7; k++) { const f = sumaDias(hoy(), k), p = prevision(f); prox.push([`${DIAS[diaSem(f)]} ${fFecha(f)}`, abierto(f) ? fEur0(p.total) : "Cerrado", abierto(f) ? fNum(p.comensales, 0) : "—"]); }
    const filas = vs.map(v => { const d = descuadreV(v); return {attrs:`data-accion="editar-cierre" data-f="${v.fecha}" class="fila-clic"`, celdas:[
      `${DIAS_C[diaSem(v.fecha)]} ${fFecha(v.fecha)}`, fEur0(num(v.comida)), fEur0(num(v.cena)), fEur0(num(v.delivery)), `<strong>${fEur0(totalV(v))}</strong>`, fNum(num(v.comensales), 0),
      num(v.comensales) ? fEur(salaV(v) / num(v.comensales)) : "—",
      Math.abs(d) < 0.5 ? UI.estado("ok", "Cuadra") : UI.estado(d < -10 ? "alto" : "medio", `${d > 0 ? "+" : "−"}${fEur(Math.abs(d))}`)]}; });
    const porDia = DIAS.map((n, i) => { const x = vs.filter(v => diaSem(v.fecha) === i); return {etq:n, val:x.length ? sum(x, totalV) / x.length : 0}; }).filter(x => x.val);
    const mx = Math.max(...porDia.map(x => x.val)); porDia.forEach(x => x.color = x.val === mx ? "#F2540D" : "#D6CDBF");
    return UI.cabecera("Ventas y caja", "Ventas y cierres de caja", "El cierre de cada día: lo vendido por turno y canal, y lo cobrado. Si no cuadra, te avisa.", `${UI.mesSelect(m)}<button class="btn-sec btn-peq" type="button" data-accion="exportar">${ico("download")}Exportar</button>`)
      + `<div class="kpis">`
      + UI.kpi({etq:"Ventas del mes (con IVA)", val:fEur0(r.bruto), per:`${r.dias} días con ventas`})
      + UI.kpi({etq:"Comensales", val:fNum(r.comensales, 0), per:"En sala"})
      + UI.kpi({etq:"Ticket medio", val:fEur(r.ticket), per:"Por comensal, en sala"})
      + UI.kpi({etq:"Descuadre de caja", val:fEur(r.descuadre), per:"Acumulado del mes", mal:r.descuadre < -20})
      + `</div><div class="bloques">`
      + UI.caja(cierre.id ? `Editar el cierre del ${fFecha(cierre.fecha)}` : "Cierre de caja del día", form, {completo:true, derecha: cierre.id ? `<button class="enlace-btn" data-accion="nuevo-cierre" type="button">Nuevo cierre</button>` : ""})
      + UI.caja("Previsión de los próximos 7 días", D.ventas.length < 7 ? `<p class="vacio-msg">Con una semana de cierres apuntados, el programa empieza a prever lo que vas a vender cada día.</p>` : UI.tabla([{t:"Día"},{t:"Ventas previstas", num:true},{t:"Comensales", num:true}], prox), {nota:"Media del mismo día de la semana en las últimas 4 semanas. Úsala para pedir género y organizar turnos."})
      + UI.caja(`Venta media por día de la semana en ${nombreMes(m).toLowerCase()}`, porDia.some(x => x.val > 0) ? G.barrasH(porDia) : `<p class="vacio-msg">Aquí verás qué días de la semana vendes más.</p>`)
      + UI.caja(`Cierres de ${nombreMes(m).toLowerCase()}`, UI.tabla([{t:"Día"},{t:"Comida", num:true},{t:"Cena", num:true},{t:"Delivery", num:true},{t:"Total", num:true},{t:"Comensales", num:true},{t:"Ticket", num:true},{t:"Caja"}], filas, {vacio:"Sin cierres este mes.", pie:"Toca un día para corregirlo. Caja: lo cobrado en efectivo y tarjeta frente a lo vendido en sala."}), {completo:true})
      + `</div>`;
  },
  refrescar(){},
  ui(){},
  acciones:{
    "guardar-cierre"(){
      const c = cierre; if (!(num(c.comida) + num(c.cena) + num(c.delivery) > 0)) { $("#cierre-calc").textContent = "Pon lo vendido en algún turno."; return; }
      const ex = D.ventas.find(v => v.fecha === c.fecha);
      const reg = {id: ex?.id || uid(), fecha:c.fecha, comida:num(c.comida), cena:num(c.cena), delivery:num(c.delivery), comensales:num(c.comensales), efectivo:num(c.efectivo), tarjeta:num(c.tarjeta)};
      if (ex) Object.assign(ex, reg); else D.ventas.push(reg);
      guardar(); cierre = nuevoCierre(sumaDias(c.fecha, 1) <= hoy() ? sumaDias(c.fecha, 1) : hoy()); MES = mesDe(reg.fecha); pintar();
    },
    "editar-cierre"(el){ cierre = nuevoCierre(el.dataset.f); pintar(); $("#contenido").scrollIntoView({behavior:"smooth"}); },
    "nuevo-cierre"(){ cierre = nuevoCierre(); pintar(); }
  },
  exportar(){
    csv([["Fecha","Comida","Cena","Delivery","Total con IVA","Comensales","Efectivo","Tarjeta","Descuadre"], ...[...D.ventas].sort((a,b) => a.fecha.localeCompare(b.fecha)).map(v => [fFecha(v.fecha), num(v.comida), num(v.cena), num(v.delivery), totalV(v), String(num(v.comensales)), num(v.efectivo), num(v.tarjeta), descuadreV(v)])], "ventas");
  }
};
document.addEventListener("input", e => {
  const el = e.target; if (!el.dataset.cierre || !cierre) return;
  if (el.dataset.cierre === "fecha") return;
  cierre[el.dataset.cierre] = vn(el.value);
  const sala = num(cierre.comida) + num(cierre.cena), d = num(cierre.efectivo) + num(cierre.tarjeta) - sala;
  $("#cierre-calc").innerHTML = `Total del día: <strong>${fEur(sala + num(cierre.delivery))}</strong>${num(cierre.efectivo) + num(cierre.tarjeta) ? `. Caja: ${Math.abs(d) < .5 ? '<span class="t-sube">cuadra</span>' : `<span class="${d < 0 ? "t-baja" : ""}">${d > 0 ? "sobran" : "faltan"} ${fEur(Math.abs(d))}</span>`}` : ""}`;
});
document.addEventListener("change", e => {
  const el = e.target; if (el.dataset.cierre !== "fecha" || !cierre) return;
  cierre = nuevoCierre(el.value || hoy()); pintar();
});
