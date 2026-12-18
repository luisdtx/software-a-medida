/* ===== Planificación: fases de cada obra y quién va a qué obra esta semana ===== */
let planObra = null, cuadSemana = null;
REINICIAR.push(() => { planObra = null; cuadSemana = null; });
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
    const lunesHoy = lunesDe(h); cuadSemana ||= lunesHoy;
    const lunes = cuadSemana, dias = [0,1,2,3,4].map(i => sumaDias(lunes, i)), act = D.trabajadores.filter(t => t.activo !== false && t.enObra !== false), opO = opObras(), sm = semanaCuad(lunes);
    const cuad = act.map(t => [`<strong>${esc(t.nombre)}</strong><span class="sub">${esc(t.puesto)}</span>`, ...dias.map((d, i) => { const au = ausenteEl(t.id, d);
      return au ? `<span class="cuad-aus">${esc(au.tipo)}</span>` : `<select class="campo campo-tabla" data-cuad="${lunes}|${t.id}|${i}" style="min-width:140px"><option value="">—</option>${opO.map(([v, tx]) => `<option value="${v}" ${(sm[t.id] || [])[i] === v ? "selected" : ""}>${esc(corto(tx, 26))}</option>`).join("")}</select>`; })]);
    const hoyI = diaSem(h), smHoy = semanaCuad(lunesHoy), sinAsignar = hoyI < 5 ? act.filter(t => !(smHoy[t.id] || [])[hoyI] && !ausenteEl(t.id, h)).length : 0;
    /* Las próximas 4 semanas de un vistazo */
    const sem4 = [0,1,2,3].map(k => sumaDias(lunesHoy, k * 7));
    const vista4 = act.map(t => [`<strong>${esc(t.nombre)}</strong>`, ...sem4.map(l => { const x = semanaCuad(l)[t.id] || [], fuera = [0,1,2,3,4].filter(i => ausenteEl(t.id, sumaDias(l, i))).length;
      const obs4 = [...new Set(x.filter(Boolean))].map(id => obraP(id)?.codigo || corto(nomObra(id), 14));
      return `${obs4.length ? obs4.map(esc).join(", ") : fuera < 5 ? `<span class="t-baja">Sin asignar</span>` : ""}${fuera ? `<span class="sub">${fuera === 5 ? (ausenteEl(t.id, sumaDias(l, 2))?.tipo || "Fuera") + " toda la semana" : `Fuera ${pl(fuera, "día")}`}</span>` : ""}`; })]);
    const libres = sem4.map(l => act.filter(t => { const x = semanaCuad(l)[t.id] || []; return [0,1,2,3,4].some(i => !x[i] && !ausenteEl(t.id, sumaDias(l, i))); }).length);
    const filasAus = [...D.ausencias].sort((a, b) => (b.hasta || b.desde).localeCompare(a.hasta || a.desde)).map(a => { const r = `ausencias:${a.id}`;
      return [UI.sel(`${r}:trabajador`, a.trabajador, D.trabajadores.filter(t => t.activo !== false).map(t => [t.id, t.nombre]), {clase:"campo campo-tabla", ancho:"170px", re:true}), UI.sel(`${r}:tipo`, a.tipo, ["Vacaciones","Baja","Permiso","Formación","Otro"].map(x => [x, x]), {clase:"campo campo-tabla", re:true}),
        UI.fechaT(`${r}:desde`, a.desde), UI.fechaT(`${r}:hasta`, a.hasta), UI.txtT(`${r}:nota`, a.nota, {ancho:"130px"}), (a.hasta || a.desde) < h ? UI.estado("info", "Pasada") : a.desde <= h ? UI.estado("medio", "Ahora") : UI.estado("ok", "Próxima"), UI.quitar("aus-quitar", a.id)]; });
    return UI.cabecera("Planificación", "Planificación", "Las fases de cada obra en el calendario y quién va a qué obra cada día de la semana.")
      + UI.pregunta("¿Qué obras van con retraso?", (() => { const r = obs.filter(o => (o.fin && o.fin < h) || (o.fases || []).some(f => f.fin < h && num(f.pct) < 100)); return r.length ? `<strong>${r.map(o => esc(corto(o.nombre, 40))).join(", ")}</strong> ${r.length === 1 ? "tiene" : "tienen"} fases que tenían que haber terminado y siguen abiertas.` : "Ninguna: todas las fases van en plazo."; })())
      + `<div class="bloques">`
      + UI.caja("Calendario de obras", gantt, {completo:true, nota:"Cada barra es una fase; la parte verde es lo hecho. En rojo, las fases que tenían que haber terminado. Pulsa una obra o sus barras para editar sus fases."})
      + edit + cajaCarga()
      + `<div id="cuadrante" class="completo-envoltorio">` + UI.caja(`Quién va a qué obra · semana del ${fFecha(lunes)}${lunes === lunesHoy ? " (esta semana)" : ""}`,
          `<div class="fila-btns" style="justify-content:flex-start;margin:0 0 12px">${UI.btn("Semana anterior", "cuad-semana", {sec:true, extra:'data-v="-1"'})}${lunes !== lunesHoy ? UI.btn("Esta semana", "cuad-semana", {sec:true, extra:'data-v="0"'}) : ""}${UI.btn("Semana siguiente", "cuad-semana", {sec:true, extra:'data-v="1"'})}${UI.btn("Copiar la semana anterior", "cuad-copiar", {sec:true, icono:"copy"})}</div>`
          + UI.tabla([{t:"Persona"}, ...dias.map(d => ({t:`${DIAS_C[diaSem(d)]} ${d.slice(8)}`}))], cuad, {vacio:"Añade a tu equipo en Personal."})
          + `<div class="fila-btns" style="margin-top:12px">${hoyI < 5 && lunes === lunesHoy ? UI.btn("Crear los partes de hoy con este cuadrante", "cuad-partes", {icono:"check", sec:true}) : ""}</div>`,
          {completo:true, nota:`${sinAsignar ? `<strong class="t-baja">${sinAsignar === 1 ? "1 persona sin obra asignada" : `${sinAsignar} personas sin obra asignada`} hoy.</strong> ` : ""}Con un clic se crean los partes de hoy (8 horas cada uno, en la obra asignada). Las vacaciones y bajas salen solas en su hueco.`}) + `</div>`
      + UI.caja("Las próximas 4 semanas", UI.tabla([{t:"Persona"}, ...sem4.map((l, k) => ({t:`${k === 0 ? "Esta semana" : `Semana del ${fFecha(l).slice(0, 5)}`}${libres[k] ? ` · ${libres[k]} con huecos` : ""}`}))], vista4, {vacio:"Añade a tu equipo en Personal."}),
          {completo:true, nota:"Las obras de cada persona en cada semana (por su código). «Sin asignar»: tiene días libres sin obra. Antes de comprometer una fecha con un cliente, mira aquí si tienes gente."})
      + UI.caja("Vacaciones, bajas y permisos", UI.tabla([{t:"Persona"},{t:"Tipo"},{t:"Desde"},{t:"Hasta"},{t:"Notas"},{t:""},{t:""}], filasAus, {vacio:"Sin ausencias apuntadas."})
          + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir ausencia", "aus-nueva", {icono:"plus", sec:true})}</div>`,
          {completo:true, nota:"Lo que pongas aquí se descuenta de la carga de trabajo (lo que puede hacer tu equipo cada semana) y deja libre ese hueco en el cuadrante. No sustituye al registro de jornada ni a las bajas oficiales."})
      + `</div>`;
  },
  acciones:{
    "plan-obra"(el){ planObra = el.dataset.id; pintar(); requestAnimationFrame(() => $("#fases-editor")?.scrollIntoView({behavior:"smooth", block:"start"})); },
    "plan-cerrar"(){ planObra = null; pintar(); },
    "fase-nueva"(){ const o = obraP(planObra), u = (o.fases || []).at(-1); (o.fases ||= []).push({id:uid(), nombre:"", inicio:u ? u.fin : hoy(), fin:sumaDias(u ? u.fin : hoy(), 14), pct:0}); guardar(); pintar(); },
    "fase-quitar"(el){ const o = obraP(planObra); o.fases = o.fases.filter(f => f.id !== el.dataset.id); guardar(); pintar(); },
    "cuad-semana"(el){ const v = +el.dataset.v; cuadSemana = v === 0 ? lunesDe(hoy()) : sumaDias(cuadSemana || lunesDe(hoy()), v * 7); pintar(); requestAnimationFrame(() => $("#cuadrante")?.scrollIntoView({block:"start"})); },
    "cuad-copiar"(){ const l = cuadSemana || lunesDe(hoy()), ant = semanaCuad(sumaDias(l, -7)), sm = {};
      Object.entries(ant).forEach(([t, ds]) => { sm[t] = (ds || []).map((o, i) => ausenteEl(t, sumaDias(l, i)) ? "" : o); }); D.semanas[l] = sm; guardar(); pintar(); requestAnimationFrame(() => $("#cuadrante")?.scrollIntoView({block:"start"})); },
    "aus-nueva"(){ const t = D.trabajadores.find(x => x.activo !== false); if (!t) return avisar("Añade primero a tu equipo en Personal."); D.ausencias.unshift({id:uid(), trabajador:t.id, tipo:"Vacaciones", desde:hoy(), hasta:sumaDias(hoy(), 4), nota:""}); guardar(); pintar(); },
    "aus-quitar"(el){ D.ausencias = D.ausencias.filter(a => a.id !== el.dataset.id); guardar(); pintar(); },
    "cuad-partes"(){ const h = hoy(), i = diaSem(h); let n = 0;
      Object.entries(semanaCuad(lunesDe(h))).forEach(([t, ds]) => { if (ausenteEl(t, h)) return; const ob = ds?.[i]; if (!ob || !trab(t) || D.partes.some(p => p.fecha === h && p.trabajador === t)) return; D.partes.push({id:uid(), fecha:h, trabajador:t, obra:ob, cap:"", horas:8, nota:"Desde el cuadrante"}); n++; });
      guardar(); avisar(n ? `${n === 1 ? "Creado 1 parte" : `Creados ${n} partes`} de hoy.` : "No había nada que crear: o ya tienen parte o no están asignados."); pintar(); }
  }
};
document.addEventListener("change", e => {
  const el = e.target; if (!D || soloLectura || !el.dataset.cuad) return;
  const [l, t, i] = el.dataset.cuad.split("|");
  if (!D.semanas[l]) { const base = semanaCuad(l); D.semanas[l] = JSON.parse(JSON.stringify(base)); }
  (D.semanas[l][t] ||= ["","","","",""])[+i] = el.value; guardar();
});

/* Carga de trabajo: ¿tengo gente para lo que viene, o me sobra? */
function cajaCarga(){
  const k = cargaTrabajo(12); if (!k.obreros) return "";
  const maxV = Math.max(k.cap * 1.4, ...k.semanas.map(s => s.contratado + s.probable)), pct = v => `${Math.min(v / maxV * 100, 100)}%`;
  const filas = k.semanas.map(s => { const t = s.contratado + s.probable, r = s.cap > 0 ? t / s.cap : 9;
    return `<div class="carga-fila"><span>Semana ${fFecha(s.ini).slice(0, 5)}</span><div class="carga-pista" title="${fNum(s.contratado, 0)} h contratadas + ${fNum(s.probable, 0)} h probables"><span class="carga-c" style="width:${pct(s.contratado)}"></span><span class="carga-p" style="left:${pct(s.contratado)};width:${pct(s.probable)}"></span><i class="carga-cap" style="left:${pct(s.cap)}"></i>${s.ausencias > 0 ? `<em class="carga-aus" title="Vacaciones y bajas">−${fNum(s.ausencias, 0)} h</em>` : ""}</div>
      <span class="num">${r > 1.1 ? UI.estado("alto", `Te faltan ${fNum(t - s.cap, 0)} h`) : r < .6 ? UI.estado("medio", `Te sobran ${fNum(s.cap - t, 0)} h`) : UI.estado("ok", `${fPct(r, 0)} ocupado`)}</span></div>`; }).join("");
  const huecos = k.semanas.filter(s => (s.contratado + s.probable) / Math.max(s.cap, 1) < .6), faltas = k.semanas.filter(s => (s.contratado + s.probable) / Math.max(s.cap, 1) > 1.1);
  const frase = faltas.length ? `En <strong>${pl(faltas.length, "semana")}</strong> de las próximas 12 vas a tener más trabajo que gente: piensa en subcontratar o en mover fechas.` : huecos.length ? `A partir de la semana del <strong>${fFecha(huecos[0].ini)}</strong> te sobra gente: es el momento de cerrar presupuestos.` : "Las próximas 12 semanas tienen un trabajo parecido a lo que puede hacer tu equipo.";
  return UI.caja("Carga de trabajo de las próximas 12 semanas", `<p class="caja-frase">${frase}</p><div class="carga">${filas}</div>
    <div class="carga-ley"><span><i style="background:var(--tinta)"></i>Obras contratadas</span><span><i style="background:#C9BFB2"></i>Presupuestos enviados × ${fPct(k.tasa, 0)} que sueles cerrar</span><span><i style="border-left:2px solid var(--naranja);width:0;border-radius:0"></i>Lo que puede hacer tu equipo (${pl(k.obreros, "persona")}, ${fNum(k.cap, 0)} h/semana)</span></div>`,
    {completo:true, nota:"Horas de mano de obra que quedan en cada obra (según sus partidas y lo hecho) repartidas hasta su fecha de fin. La capacidad tiene en cuenta las horas que de verdad llegan a obra. Orientativo."});
}
