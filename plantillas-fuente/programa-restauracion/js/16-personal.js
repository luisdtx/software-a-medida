/* ===== Personal y turnos ===== */
function previsionDiaSemana(i){
  const fs = []; for (let k = 0; k < 7; k++) { const f = sumaDias(hoy(), k); if (diaSem(f) === i) fs.push(f); }
  return fs.length ? sinIva(prevision(fs[0]).total) : 0;
}
let personalVista = "coste";
const ahoraHM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`; };
MOD.personal = {
  render(){
    const tabs = `<div class="subnav">${[["coste","Coste y turnos"],["fichaje","Fichaje"]].map(([k,t]) => `<button type="button" class="subtab" aria-selected="${personalVista === k}" data-accion="pers-vista" data-v="${k}">${t}</button>`).join("")}</div>`;
    return personalVista === "fichaje" ? this.fichaje(tabs) : this.coste(tabs);
  },
  fichaje(tabs){
    const hoyS = hoy(), F = D.fichajes || [];
    const abiertoDe = e => F.find(x => x.emp === e.id && x.fecha === hoyS && x.entrada && !x.salida);
    const hoyHtml = D.empleados.length ? `<ul class="fichar">${D.empleados.map(e => { const ab = abiertoDe(e), hechos = F.filter(x => x.emp === e.id && x.fecha === hoyS && x.salida), turno = e.turnos[diaSem(hoyS)];
      return `<li><div><p class="av-tit">${esc(e.nombre) || "Sin nombre"}</p><p class="av-det">${turno ? `Turno de hoy: ${esc(turno)}` : "Hoy libra"}${hechos.length ? ` · Fichado: ${hechos.map(x => `${x.entrada}–${x.salida}`).join(", ")}` : ""}${ab ? ` · <strong>Dentro desde las ${ab.entrada}</strong>` : ""}</p></div>
        ${soloLectura ? "" : ab ? `<button class="btn-sec btn-peq" type="button" data-accion="fichar-salida" data-id="${e.id}">${ico("log-out")}Fichar salida</button>` : `<button class="btn btn-peq" type="button" data-accion="fichar-entrada" data-id="${e.id}">${ico("log-in")}Fichar entrada</button>`}</li>`; }).join("")}</ul>` : `<p class="vacio-msg">Añade a tu equipo en «Coste y turnos».</p>`;
    // Semana: horas fichadas frente a cuadrante y contrato
    const lunes = sumaDias(hoyS, -6), dias7 = [0,1,2,3,4,5,6].map(k => sumaDias(lunes, k));
    const filasSem = D.empleados.map(e => { const hf = horasFichadas(e.id, lunes, sumaDias(lunes, 6)), hc = horasSemana(e), dif = hf - num(e.horas);
      return [`${esc(e.nombre)}<span class="sub">${esc(e.puesto)}</span>`, ...dias7.map(f => { const xs = F.filter(x => x.emp === e.id && x.fecha === f); return xs.length ? xs.map(x => `${x.entrada}–${x.salida || "…"}`).join("<br>") : (f <= hoyS && e.turnos[diaSem(f)] ? `<span class="t-baja">Sin fichar</span>` : ""); }),
        fNum(hf), fNum(hc), `<span class="${dif > .25 ? "t-baja" : ""}">${dif > .01 ? "+" : dif < -.01 ? "−" : ""}${fNum(Math.abs(dif))}</span>`]; });
    const recientes = F.filter(x => x.fecha >= sumaDias(hoyS, -13)).sort((a,b) => b.fecha.localeCompare(a.fecha) || String(b.entrada).localeCompare(String(a.entrada)));
    const filasReg = recientes.slice(0, 60).map(x => [`<input class="campo campo-tabla" style="width:160px" type="date" data-b="fichajes:${x.id}:fecha" data-t="txt" value="${x.fecha}">`, esc(porId(D.empleados, x.emp)?.nombre || "—"),
      `<input class="campo campo-tabla num" style="width:76px" data-b="fichajes:${x.id}:entrada" data-t="txt" value="${esc(x.entrada || "")}" placeholder="hh:mm">`, `<input class="campo campo-tabla num" style="width:76px" data-b="fichajes:${x.id}:salida" data-t="txt" value="${esc(x.salida || "")}" placeholder="hh:mm">`,
      `<button class="quitar" type="button" data-accion="fich-borrar" data-id="${x.id}" aria-label="Quitar">${ico("x")}</button>`]);
    const extras = sum(D.empleados, e => Math.max(horasFichadas(e.id, lunes, sumaDias(lunes, 6)) - num(e.horas), 0));
    return UI.cabecera("Personal y turnos", "Fichaje y registro de jornada", "Cada persona ficha al entrar y al salir desde el móvil o la tablet del local. Ves al momento las horas de más.", `<button class="btn-sec btn-peq" type="button" data-accion="imprimir">${ico("printer")}Imprimir registro</button>`)
      + tabs
      + `<div class="kpis">${UI.kpi({etq:"Dentro ahora", val:String(D.empleados.filter(abiertoDe).length), per:`de ${D.empleados.length} personas`})}${UI.kpi({etq:"Horas fichadas en 7 días", val:fNum(sum(D.empleados, e => horasFichadas(e.id, lunes, sumaDias(lunes, 6)))), per:`En el cuadrante: ${fNum(sum(D.empleados, horasSemana))} h`})}${UI.kpi({etq:"Horas por encima del contrato", val:fNum(extras), per:"Últimos 7 días", mal:extras > .5})}${UI.kpi({etq:"Fichajes sin salida", val:String(F.filter(x => x.fecha < hoyS && !x.salida).length), per:"Días anteriores", mal:F.some(x => x.fecha < hoyS && !x.salida)})}</div>`
      + `<div class="bloques">`
      + UI.caja("Fichar hoy", hoyHtml, {completo:true})
      + UI.caja("Últimos 7 días", UI.tabla([{t:"Persona"}, ...dias7.map(f => ({t:`${DIAS_C[diaSem(f)]} ${+f.slice(8, 10)}`})), {t:"Fichadas", num:true},{t:"Cuadrante", num:true},{t:"Sobre contrato", num:true}], filasSem, {vacio:"Sin equipo."}), {completo:true})
      + UI.caja("Registro de los últimos 14 días", UI.tabla([{t:"Fecha"},{t:"Persona"},{t:"Entrada"},{t:"Salida"},{t:""}], filasReg, {vacio:"Sin fichajes todavía."}) + `<p class="caja-nota">Si alguien se olvidó de fichar, corrígelo aquí.</p>`, {completo:true,
        nota:"El registro diario de jornada es obligatorio (art. 34.9 del Estatuto de los Trabajadores): hay que guardarlo 4 años y tenerlo a disposición de tu equipo y de la Inspección. En la prueba gratis los datos se borran al terminar; en tu programa a medida se conservan. Cuando se publique el reglamento del registro digital, lo adaptamos."})
      + `</div>`;
  },
  coste(tabs){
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
      + tabs + UI.pregunta("¿Tengo el equipo bien dimensionado?", resp)
      + `<div class="kpis">${UI.kpi({etq:"Coste del equipo al mes", val:fEur0(coste), per:`${D.empleados.length} personas, con Seguridad Social`})}${UI.kpi({etq:"Personal sobre ventas", val:fPct(cm.pPersonal), per:`Objetivo: ${ec(num(O.personal))} %`, mal:cm.pPersonal > num(O.personal) / 100})}${UI.kpi({etq:"Ventas por hora trabajada", val:fEur(horasSem ? ventasSem / horasSem : 0), per:"Previsión de esta semana, sin IVA"})}${UI.kpi({etq:"Horas en el cuadrante", val:fNum(horasSem), per:`Coste de la semana: ${fEur0(costeSem)}`})}</div>`
      + `<div class="bloques">`
      + UI.caja("Coste de personal de cada día frente a lo que vas a vender", UI.tabla([{t:"Día"},{t:"Personas"},{t:"Horas", num:true},{t:"Coste del turno", num:true},{t:"Ventas previstas", num:true},{t:"Personal / ventas"}], filasDia), {completo:true, nota:"Ventas previstas sin IVA, según la media de las últimas 4 semanas. Los días en rojo tienen más personal del que pagan sus ventas: ajusta turnos o refuerza la venta."})
      + UI.caja("Cuadrante de la semana", cuad + `<p class="caja-nota">Turnos como 10-16 o partidos 10-14/20-24. En blanco, libre. El cuadrante sirve para organizarte; el registro de jornada obligatorio está en «Fichaje». Las nóminas las hace tu gestoría.</p>`, {completo:true})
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
    "pers-vista"(el){ personalVista = el.dataset.v; pintar(); },
    "fichar-entrada"(el){ (D.fichajes ||= []).push({id:uid(), emp:el.dataset.id, fecha:hoy(), entrada:ahoraHM(), salida:""}); guardar(); pintar(); },
    "fichar-salida"(el){ const x = (D.fichajes || []).find(f => f.emp === el.dataset.id && f.fecha === hoy() && !f.salida); if (x) { x.salida = ahoraHM(); guardar(); pintar(); } },
    "fich-borrar"(el){ borrarDe("fichajes", el.dataset.id, "¿Borrar este fichaje?"); },
    "emp-nuevo"(){ D.empleados.push({id:uid(), nombre:"", puesto:"", bruto:"", pagas:14, horas:40, turnos:["","","","","","",""]}); guardar(); pintar(); },
    "emp-borrar"(el){ borrarDe("empleados", el.dataset.id, "¿Quitar a esta persona del equipo y del cuadrante?"); }
  }
};
