/* ===== Planificación: fases de cada obra y quién va a qué obra esta semana ===== */
let planObra = null;
REINICIAR.push(() => { planObra = null; });
MOD.planificacion = {
  render(){
    const h = hoy(), obs = D.obras.filter(o => ACTIVAS.includes(o.estado));
    const ini = sumaDias(h, -60), fin = sumaDias(h, 180), total = (deIso(fin) - deIso(ini)) / 864e5, X = f => Math.max(0, Math.min(100, (deIso(f) - deIso(ini)) / 864e5 / total * 100));
    const meses = []; for (let m = mesDe(ini); m <= mesDe(fin); m = mesMas(m, 1)) { const x = X(m + "-01"); if (x > 0 && x < 100) meses.push([m, x]); }
    const filas = obs.map(o => { const c = calcObra(o), retraso = o.fin && o.fin < h;
      const fases = (o.fases || []).filter(f => f.inicio && f.fin).map(f => { const l = X(f.inicio), w = Math.max(X(f.fin) - l, .8), tarde = f.fin < h && num(f.pct) < 100;
        return `<span class="g-fase${tarde ? " tarde" : ""}" style="left:${l}%;width:${w}%" title="${esc(f.nombre)}: ${fFecha(f.inicio)} a ${fFecha(f.fin)} · ${fNum(num(f.pct), 0)} % hecho"><i style="width:${Math.min(num(f.pct), 100)}%"></i><b>${esc(f.nombre)}</b></span>`; }).join("");
      const finM = o.fin ? `<span class="g-fin" style="left:${X(o.fin)}%" title="Fin previsto ${fFecha(o.fin)}"></span>` : "";
      return `<div class="g-fila"><button type="button" class="g-obra${planObra === o.id ? " sel" : ""}" data-accion="plan-obra" data-id="${o.id}"><strong>${esc(corto(o.nombre, 34))}</strong><small>${fPct(c.avance, 0)} hecho${retraso ? " · fuera de plazo" : o.fin ? ` · fin ${fFecha(o.fin)}` : ""}</small><em class="g-editar">${planObra === o.id ? "Editando fases" : "Editar fases"}</em></button><div class="g-pista" data-accion="plan-obra" data-id="${o.id}" title="Pulsa para editar las fases de esta obra">${fases}${finM}</div></div>`; }).join("");
    const gantt = `<div class="gantt"><div class="g-fila g-cab"><span class="g-obra"></span><div class="g-pista">${meses.map(([m, x]) => `<span class="g-mes" style="left:${x}%">${nombreMes(m, true)}</span>`).join("")}<span class="g-hoy" style="left:${X(h)}%"><em>Hoy</em></span></div></div>${filas || `<p class="vacio-msg">Sin obras en marcha.</p>`}</div>`;
    const o = planObra && obraP(planObra);
    const edit = o ? `<div id="fases-editor" class="completo-envoltorio">` + UI.caja(`Fases de ${esc(corto(o.nombre, 50))}`, UI.tabla([{t:"Fase"},{t:"Empieza"},{t:"Termina"},{t:"Hecho", num:true},{t:""}], (o.fases || []).map(f => { const r = `obras:${o.id}:fases:${f.id}`;
        return [UI.txtT(`${r}:nombre`, f.nombre, {ancho:"220px", re:true}), UI.fechaT(`${r}:inicio`, f.inicio), UI.fechaT(`${r}:fin`, f.fin), `<span class="av-in">${UI.numT(`${r}:pct`, f.pct, {ancho:"56px", re:true})}<span>%</span></span>`, UI.quitar("fase-quitar", f.id)]; }), {vacio:"Sin fases todavía."})
        + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir fase", "fase-nueva", {icono:"plus", sec:true})}${UI.btn("Listo", "plan-cerrar", {icono:"check"})}</div>`,
        {completo:true, nota:"Cambia las fechas y el porcentaje hecho de cada fase: el calendario de arriba se actualiza al momento. El fin previsto de la obra se cambia en Obras → Datos de la obra."}) + `</div>` : "";
    const lunes = sumaDias(h, -diaSem(h)), dias = [0,1,2,3,4].map(i => sumaDias(lunes, i)), act = D.trabajadores.filter(t => t.activo !== false && t.enObra !== false), opO = opObras();
    const cuad = act.map(t => [`<strong>${esc(t.nombre)}</strong><span class="sub">${esc(t.puesto)}</span>`, ...dias.map((d, i) => `<select class="campo campo-tabla" data-cuad="${t.id}:${i}" style="min-width:140px"><option value="">—</option>${opO.map(([v, tx]) => `<option value="${v}" ${(D.cuadrante[t.id] || [])[i] === v ? "selected" : ""}>${esc(corto(tx, 26))}</option>`).join("")}</select>`)]);
    const hoyI = diaSem(h), sinAsignar = hoyI < 5 ? act.filter(t => !(D.cuadrante[t.id] || [])[hoyI]).length : 0;
    return UI.cabecera("Planificación", "Planificación", "Las fases de cada obra en el calendario y quién va a qué obra cada día de la semana.")
      + UI.pregunta("¿Qué obras van con retraso?", (() => { const r = obs.filter(o => (o.fin && o.fin < h) || (o.fases || []).some(f => f.fin < h && num(f.pct) < 100)); return r.length ? `<strong>${r.map(o => esc(corto(o.nombre, 40))).join(", ")}</strong> ${r.length === 1 ? "tiene" : "tienen"} fases que tenían que haber terminado y siguen abiertas.` : "Ninguna: todas las fases van en plazo."; })())
      + `<div class="bloques">`
      + UI.caja("Calendario de obras", gantt, {completo:true, nota:"Cada barra es una fase; la parte verde es lo hecho. En rojo, las fases que tenían que haber terminado. Pulsa una obra o sus barras para editar sus fases."})
      + edit + cajaCarga()
      + UI.caja(`Quién va a qué obra (semana del ${fFecha(lunes)})`, UI.tabla([{t:"Persona"}, ...dias.map(d => ({t:`${DIAS_C[diaSem(d)]} ${d.slice(8)}`}))], cuad, {vacio:"Añade a tu equipo en Personal."})
          + `<div class="fila-btns" style="margin-top:12px">${hoyI < 5 ? UI.btn("Crear los partes de hoy con este cuadrante", "cuad-partes", {icono:"check", sec:true}) : ""}</div>`,
          {completo:true, nota:`${sinAsignar ? `<strong class="t-baja">${sinAsignar === 1 ? "1 persona sin obra asignada" : `${sinAsignar} personas sin obra asignada`} hoy.</strong> ` : ""}Con un clic se crean los partes de hoy (8 horas cada uno, en la obra asignada). Luego puedes corregirlos en Partes de horas.`})
      + `</div>`;
  },
  acciones:{
    "plan-obra"(el){ planObra = el.dataset.id; pintar(); requestAnimationFrame(() => $("#fases-editor")?.scrollIntoView({behavior:"smooth", block:"start"})); },
    "plan-cerrar"(){ planObra = null; pintar(); },
    "fase-nueva"(){ const o = obraP(planObra), u = (o.fases || []).at(-1); (o.fases ||= []).push({id:uid(), nombre:"", inicio:u ? u.fin : hoy(), fin:sumaDias(u ? u.fin : hoy(), 14), pct:0}); guardar(); pintar(); },
    "fase-quitar"(el){ const o = obraP(planObra); o.fases = o.fases.filter(f => f.id !== el.dataset.id); guardar(); pintar(); },
    "cuad-partes"(){ const h = hoy(), i = diaSem(h); let n = 0;
      Object.entries(D.cuadrante).forEach(([t, ds]) => { const ob = ds?.[i]; if (!ob || !trab(t) || D.partes.some(p => p.fecha === h && p.trabajador === t)) return; D.partes.push({id:uid(), fecha:h, trabajador:t, obra:ob, cap:"", horas:8, nota:"Desde el cuadrante"}); n++; });
      guardar(); avisar(n ? `${n === 1 ? "Creado 1 parte" : `Creados ${n} partes`} de hoy.` : "No había nada que crear: o ya tienen parte o no están asignados."); pintar(); }
  }
};
document.addEventListener("change", e => {
  const el = e.target; if (!D || soloLectura || !el.dataset.cuad) return;
  const [t, i] = el.dataset.cuad.split(":"); (D.cuadrante[t] ||= ["","","","",""])[+i] = el.value; guardar();
});

/* Carga de trabajo: ¿tengo gente para lo que viene, o me sobra? */
function cajaCarga(){
  const k = cargaTrabajo(12); if (!k.obreros) return "";
  const maxV = Math.max(k.cap * 1.4, ...k.semanas.map(s => s.contratado + s.probable)), pct = v => `${Math.min(v / maxV * 100, 100)}%`;
  const filas = k.semanas.map(s => { const t = s.contratado + s.probable, r = t / k.cap;
    return `<div class="carga-fila"><span>Semana ${fFecha(s.ini).slice(0, 5)}</span><div class="carga-pista" title="${fNum(s.contratado, 0)} h contratadas + ${fNum(s.probable, 0)} h probables"><span class="carga-c" style="width:${pct(s.contratado)}"></span><span class="carga-p" style="left:${pct(s.contratado)};width:${pct(s.probable)}"></span><i class="carga-cap" style="left:${pct(k.cap)}"></i></div>
      <span class="num">${r > 1.1 ? UI.estado("alto", `Te faltan ${fNum(t - k.cap, 0)} h`) : r < .6 ? UI.estado("medio", `Te sobran ${fNum(k.cap - t, 0)} h`) : UI.estado("ok", `${fPct(r, 0)} ocupado`)}</span></div>`; }).join("");
  const huecos = k.semanas.filter(s => (s.contratado + s.probable) / k.cap < .6), faltas = k.semanas.filter(s => (s.contratado + s.probable) / k.cap > 1.1);
  const frase = faltas.length ? `En <strong>${pl(faltas.length, "semana")}</strong> de las próximas 12 vas a tener más trabajo que gente: piensa en subcontratar o en mover fechas.` : huecos.length ? `A partir de la semana del <strong>${fFecha(huecos[0].ini)}</strong> te sobra gente: es el momento de cerrar presupuestos.` : "Las próximas 12 semanas tienen un trabajo parecido a lo que puede hacer tu equipo.";
  return UI.caja("Carga de trabajo de las próximas 12 semanas", `<p class="caja-frase">${frase}</p><div class="carga">${filas}</div>
    <div class="carga-ley"><span><i style="background:var(--tinta)"></i>Obras contratadas</span><span><i style="background:#C9BFB2"></i>Presupuestos enviados × ${fPct(k.tasa, 0)} que sueles cerrar</span><span><i style="border-left:2px solid var(--naranja);width:0;border-radius:0"></i>Lo que puede hacer tu equipo (${pl(k.obreros, "persona")}, ${fNum(k.cap, 0)} h/semana)</span></div>`,
    {completo:true, nota:"Horas de mano de obra que quedan en cada obra (según sus partidas y lo hecho) repartidas hasta su fecha de fin. La capacidad tiene en cuenta las horas que de verdad llegan a obra. Orientativo."});
}
