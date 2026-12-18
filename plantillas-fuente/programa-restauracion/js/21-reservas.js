/* ===== Reservas ===== */
let reservasDia = null, reservaBorr = null;
const nuevaReserva = f => ({fecha:f, turno:"cena", hora:"21:00", nombre:"", personas:2, telefono:"", nota:""});
MOD.reservas = {
  render(){
    const hoyS = hoy(), f = reservasDia || hoyS, aforo = num(D.ajustes.aforo);
    if (!reservaBorr) reservaBorr = nuevaReserva(f);
    const dias = []; for (let k = 0; k < 14; k++) dias.push(sumaDias(hoyS, k));
    const chips = `<div class="dias-res">${dias.map(g => { const pax = sum(reservasDe(g), r => num(r.personas)); return `<button type="button" class="dia-res" data-accion="res-dia" data-f="${g}" aria-pressed="${g === f}"><span>${DIAS_C[diaSem(g)]}</span><strong>${+g.slice(8, 10)}</strong><small>${abierto(g) ? (pax ? `${pax} pers.` : "—") : "Cerrado"}</small></button>`; }).join("")}</div>`;
    const rs = reservasDe(f).sort((a,b) => String(a.hora).localeCompare(String(b.hora)));
    const turno = t => { const xs = rs.filter(r => (r.turno || "cena") === t), pax = sum(xs, r => num(r.personas));
      const barra = aforo ? `<div class="progreso" style="margin:4px 0 10px"><div class="hecho ${pax > aforo ? "corto" : ""}" style="width:${Math.min(pax / aforo, 1) * 100}%"></div></div><p class="caja-nota sin-m">${pax} de ${aforo} plazas${pax > aforo ? ": por encima del aforo" : ""}</p>` : "";
      return UI.caja(`${t === "comida" ? "Comida" : "Cena"} · ${xs.length} ${xs.length === 1 ? "reserva" : "reservas"}, ${pax} personas`, barra + UI.tabla([{t:"Hora"},{t:"Nombre"},{t:"Personas", num:true},{t:"Teléfono"},{t:"Nota"},{t:""}],
        xs.map(r => [esc(r.hora), esc(r.nombre), num(r.personas), esc(r.telefono || ""), esc(r.nota || ""), r.grupo ? `<button class="btn-sec btn-peq" type="button" data-accion="res-grupo" data-id="${r.grupo}">Ver grupo</button>` : `<button class="quitar" type="button" data-accion="res-borrar" data-id="${r.id}" aria-label="Anular">${ico("x")}</button>`]), {vacio:"Sin reservas."})); };
    const p = prevision(f), pax = sum(rs, r => num(r.personas));
    const sem = dias.slice(0, 7).map(g => { const xs = reservasDe(g), pv = prevision(g); return [`${DIAS[diaSem(g)]} ${fFecha(g)}`, sum(xs.filter(r => r.turno === "comida"), r => num(r.personas)) || "—", sum(xs.filter(r => r.turno !== "comida"), r => num(r.personas)) || "—", abierto(g) ? fNum(pv.comensales, 0) : "Cerrado"]; });
    const b = reservaBorr;
    const form = `<div class="form-g form-res">
        <div class="fcampo"><label>Día</label><input class="campo" type="date" data-res="fecha" value="${b.fecha}" min="${hoyS}"></div>
        <div class="fcampo"><label>Turno</label><select class="campo" data-res="turno"><option value="comida" ${b.turno === "comida" ? "selected" : ""}>Comida</option><option value="cena" ${b.turno !== "comida" ? "selected" : ""}>Cena</option></select></div>
        <div class="fcampo"><label>Hora</label><input class="campo" type="time" data-res="hora" value="${esc(b.hora)}"></div>
        <div class="fcampo"><label>Personas</label><input class="campo dcha num" data-res="personas" value="${ec(b.personas)}" inputmode="numeric"></div>
        <div class="fcampo"><label>Nombre</label><input class="campo" data-res="nombre" value="${esc(b.nombre)}"></div>
        <div class="fcampo"><label>Teléfono</label><input class="campo" data-res="telefono" value="${esc(b.telefono)}" inputmode="tel"></div>
        <div class="fcampo ancho2"><label>Nota</label><input class="campo" data-res="nota" value="${esc(b.nota)}" placeholder="Trona, alergia, cumpleaños…"></div>
      </div><div class="form-pie">${UI.btn("Guardar reserva", "res-guardar")}</div>`;
    return UI.cabecera("Reservas", "Reservas", "El libro de reservas del local. Los comensales reservados entran en la previsión del día, para pedir género y poner turnos.", "")
      + chips
      + `<div class="kpis">${UI.kpi({etq:`Reservas ${f === hoyS ? "de hoy" : `del ${fFecha(f)}`}`, val:String(rs.length), per:`${pax} personas`})}${UI.kpi({etq:"Comensales previstos", val:fNum(Math.max(p.comensales, pax), 0), per:"Media de ese día de la semana"})}${UI.kpi({etq:"Ocupación de la cena", val:aforo ? fPct(sum(rs.filter(r => r.turno !== "comida"), r => num(r.personas)) / aforo, 0) : "—", per:aforo ? `Aforo: ${aforo} plazas` : "Pon tu aforo en Ajustes"})}${UI.kpi({etq:"Reservados en 7 días", val:fNum(sum(dias.slice(0, 7), g => sum(reservasDe(g), r => num(r.personas))), 0), per:"personas"})}</div>`
      + `<div class="bloques">`
      + UI.caja("Nueva reserva", form, {completo:true})
      + turno("comida") + turno("cena")
      + UI.caja("Próximos 7 días", UI.tabla([{t:"Día"},{t:"Comida (reservados)", num:true},{t:"Cena (reservados)", num:true},{t:"Comensales previstos", num:true}], sem), {completo:true, nota:"Las reservas de Google, TheFork o tu web pueden entrar solas en tu programa a medida."})
      + `</div>`;
  },
  acciones:{
    "res-dia"(el){ reservasDia = el.dataset.f; reservaBorr = nuevaReserva(reservasDia); pintar(); },
    "res-guardar"(){
      const b = reservaBorr; if (!String(b.nombre).trim() || !(num(b.personas) > 0)) return avisar("Pon al menos el nombre y cuántas personas.");
      (D.reservas ||= []).push({id:uid(), fecha:b.fecha, turno:b.turno, hora:b.hora, nombre:String(b.nombre).trim(), personas:num(b.personas), telefono:b.telefono, nota:b.nota});
      reservasDia = b.fecha; reservaBorr = nuevaReserva(b.fecha); guardar(); pintar();
    },
    "res-grupo"(el){ grupoSel = el.dataset.id; ir("grupos"); },
    "res-borrar"(el){ borrarDe("reservas", el.dataset.id, "¿Anular esta reserva?"); }
  }
};
document.addEventListener("input", e => { const el = e.target; if (reservaBorr && el.dataset.res) reservaBorr[el.dataset.res] = el.value; });
document.addEventListener("change", e => { const el = e.target; if (reservaBorr && el.dataset.res) reservaBorr[el.dataset.res] = el.value; });
