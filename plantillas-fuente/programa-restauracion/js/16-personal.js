/* ===== Personal y turnos ===== */
function previsionDiaSemana(i){
  const fs = []; for (let k = 0; k < 7; k++) { const f = sumaDias(hoy(), k); if (diaSem(f) === i) fs.push(f); }
  return fs.length ? sinIva(prevision(fs[0]).total) : 0;
}
MOD.personal = {
  render(){
    const O = D.objetivos, coste = personalMes();
    const horasSem = sum(D.empleados, horasSemana);
    const porDia = DIAS.map((n, i) => {
      const h = sum(D.empleados, e => horasTurno(e.turnos[i]) || 0), c = sum(D.empleados, e => (horasTurno(e.turnos[i]) || 0) * costeHora(e)), v = previsionDiaSemana(i);
      return {n, i, h, c, v, pct: v ? c / v : NaN, pers: D.empleados.filter(e => horasTurno(e.turnos[i]) > 0).length};
    });
    const ventasSem = sum(porDia, d => d.v), costeSem = sum(porDia, d => d.c);
    const cm = cuentaMes(mesActual());
    const peor = porDia.filter(d => d.v).sort((a,b) => b.pct - a.pct)[0];
    const resp = `Tu equipo te cuesta <strong class="num">${fEur0(coste)}</strong> al mes, el <strong>${fPct(cm.pPersonal)}</strong> de lo que prevés vender este mes (objetivo: ${ec(num(O.personal))} %). Con el cuadrante de esta semana, cada hora trabajada genera <strong class="num">${fEur(horasSem ? ventasSem / horasSem : 0)}</strong> de ventas.${peor && peor.pct > num(O.personal) / 100 ? ` El día que más pesa el personal es el <strong>${peor.n.toLowerCase()}</strong>: ${fPct(peor.pct)} de lo que se vende.` : ""}`;
    const filasEq = D.empleados.map(e => [
      `<input class="campo campo-tabla" style="min-width:110px" data-b="empleados:${e.id}:nombre" data-t="txt" value="${esc(e.nombre)}">`,
      `<input class="campo campo-tabla" style="min-width:150px" data-b="empleados:${e.id}:puesto" data-t="txt" value="${esc(e.puesto)}">`,
      `<input class="campo campo-tabla dcha num" style="width:90px" data-b="empleados:${e.id}:bruto" data-t="num" value="${ec(e.bruto)}">`,
      `<select class="campo campo-tabla" data-b="empleados:${e.id}:pagas" data-t="num"><option ${num(e.pagas) == 12 ? "selected" : ""}>12</option><option ${num(e.pagas) == 14 ? "selected" : ""}>14</option></select>`,
      `<input class="campo campo-tabla dcha num" style="width:64px" data-b="empleados:${e.id}:horas" data-t="num" value="${ec(e.horas)}">`,
      `<span data-ce="${e.id}">${fEur0(costeEmp(e))}</span>`, `<span data-ch="${e.id}">${fEur(costeHora(e))}</span>`,
      `<button class="quitar" type="button" data-accion="emp-borrar" data-id="${e.id}" aria-label="Quitar">${ico("x")}</button>`]);
    const cuad = `<div class="scroll"><table class="tabla-demo cuadrante"><thead><tr><th>Persona</th>${DIAS.map(d => `<th>${d}</th>`).join("")}<th class="dcha">Horas</th><th class="dcha">Contrato</th></tr></thead><tbody>
      ${D.empleados.map(e => { const dif = horasSemana(e) - num(e.horas); return `<tr><td>${esc(e.nombre) || "Sin nombre"}<span class="sub">${esc(e.puesto)}</span></td>${e.turnos.map((t, i) => `<td><input class="campo campo-tabla turno ${isNaN(horasTurno(t)) ? "error" : ""}" data-b="empleados:${e.id}:turnos#${i}" data-t="txt" value="${esc(t)}" aria-label="${esc(e.nombre)} ${DIAS[i]}"></td>`).join("")}
        <td class="dcha num" data-hs="${e.id}"><strong>${fNum(horasSemana(e))}</strong></td><td class="dcha num">${fNum(num(e.horas))}${Math.abs(dif) > .01 ? `<span class="sub ${dif > 0 ? "t-baja" : ""}">${dif > 0 ? "+" : "−"}${fNum(Math.abs(dif))} h</span>` : ""}</td></tr>`; }).join("")}
      </tbody></table></div>`;
    const filasDia = porDia.map(d => [d.n, d.pers ? `${d.pers} pers.` : "—", fNum(d.h), fEur0(d.c), d.v ? fEur0(d.v) : "Cerrado", d.v ? UI.estado(d.pct > num(O.personal) / 100 + .05 ? "alto" : d.pct > num(O.personal) / 100 ? "medio" : "ok", fPct(d.pct)) : "—"]);
    return UI.cabecera("Personal y turnos", "Personal y turnos", "Lo que te cuesta de verdad cada persona y si los turnos encajan con lo que vas a vender cada día.", `<button class="btn-sec btn-peq" type="button" data-accion="imprimir">${ico("printer")}Imprimir cuadrante</button>`)
      + UI.pregunta("¿Tengo el equipo bien dimensionado?", resp)
      + `<div class="kpis">${UI.kpi({etq:"Coste del equipo al mes", val:fEur0(coste), per:`${D.empleados.length} personas, con Seguridad Social`})}${UI.kpi({etq:"Personal sobre ventas", val:fPct(cm.pPersonal), per:`Objetivo: ${ec(num(O.personal))} %`, mal:cm.pPersonal > num(O.personal) / 100})}${UI.kpi({etq:"Ventas por hora trabajada", val:fEur(horasSem ? ventasSem / horasSem : 0), per:"Previsión de esta semana, sin IVA"})}${UI.kpi({etq:"Horas en el cuadrante", val:fNum(horasSem), per:`Coste de la semana: ${fEur0(costeSem)}`})}</div>`
      + `<div class="bloques">`
      + UI.caja("Coste de personal de cada día frente a lo que vas a vender", UI.tabla([{t:"Día"},{t:"Personas"},{t:"Horas", num:true},{t:"Coste del turno", num:true},{t:"Ventas previstas", num:true},{t:"Personal / ventas"}], filasDia), {completo:true, nota:"Ventas previstas sin IVA, según la media de las últimas 4 semanas. Los días en rojo tienen más personal del que pagan sus ventas: ajusta turnos o refuerza la venta."})
      + UI.caja("Cuadrante de la semana", cuad + `<p class="caja-nota">Turnos como 10-16 o partidos 10-14/20-24. En blanco, libre. El cuadrante sirve para organizarte: no sustituye al registro de jornada obligatorio ni a las nóminas.</p>`, {completo:true})
      + UI.caja("Equipo", UI.tabla([{t:"Nombre"},{t:"Puesto"},{t:"Bruto al mes (€)", num:true},{t:"Pagas"},{t:"Horas/semana", num:true},{t:"Coste al mes", num:true},{t:"Coste por hora", num:true},{t:""}], filasEq, {vacio:"Añade a tu equipo."})
          + `<button class="btn-sec btn-peq" type="button" data-accion="emp-nuevo" style="margin-top:12px">${ico("plus")}Añadir persona</button>`, {completo:true, nota:`Coste = bruto × pagas / 12 + Seguridad Social de la empresa (${ec(num(D.ajustes.ss))} %, ajustable en Objetivos y ajustes). Es aproximado: tu gestoría tiene la cifra exacta.`})
      + `</div>`;
  },
  refrescar(el){
    const r = el?.dataset.b?.split(":"); if (!r || r[0] !== "empleados") return;
    const e = porId(D.empleados, r[1]); if (!e) return;
    const ce = $(`[data-ce="${e.id}"]`), ch = $(`[data-ch="${e.id}"]`), hs = $(`[data-hs="${e.id}"]`);
    if (ce) ce.textContent = fEur0(costeEmp(e)); if (ch) ch.textContent = fEur(costeHora(e)); if (hs) hs.innerHTML = `<strong>${fNum(horasSemana(e))}</strong>`;
    if (el.classList.contains("turno")) el.classList.toggle("error", isNaN(horasTurno(el.value)));
  },
  acciones:{
    "emp-nuevo"(){ D.empleados.push({id:uid(), nombre:"", puesto:"", bruto:"", pagas:14, horas:40, turnos:["","","","","","",""]}); guardar(); pintar(); },
    "emp-borrar"(el){ borrarDe("empleados", el.dataset.id, "¿Quitar a esta persona del equipo y del cuadrante?"); }
  }
};
