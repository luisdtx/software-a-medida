/* ===== Higiene y APPCC: temperaturas, limpieza y recepción de mercancía ===== */
let appccDia = null;
const registroDe = (f, eq) => (D.appcc?.registros || []).find(r => r.fecha === f && r.equipo === eq);
MOD.appcc = {
  render(){
    const A = D.appcc, hoyS = hoy(), f = appccDia || hoyS;
    // Solo cuentan los días desde que empezaste a llevar los registros en el programa
    const desde = [...A.registros, ...A.limpiezas].reduce((m, x) => x.fecha < m ? x.fecha : m, hoyS);
    const dias30 = []; for (let k = 29; k >= 0; k--) { const g = sumaDias(hoyS, -k); if (abierto(g) && g >= desde) dias30.push(g); }
    const completo = g => A.equipos.every(q => registroDe(g, q.id)) && tareasDelDia(g).every(t => A.limpiezas.some(l => l.fecha === g && l.tarea === t.id));
    const pasados = dias30.filter(g => g < hoyS), diasOk = pasados.filter(completo).length;
    const incid = A.registros.filter(r => r.fecha >= sumaDias(hoyS, -30) && fueraDeRango(r));
    const tempsHoy = A.equipos.filter(q => registroDe(f, q.id)).length, tareasHoy = tareasDelDia(f), limpHoy = tareasHoy.filter(t => A.limpiezas.some(l => l.fecha === f && l.tarea === t.id)).length;
    const resp = pasados.length ? `En los últimos 30 días tienes <strong>${diasOk} de ${pasados.length}</strong> días con todos los registros hechos${incid.length ? ` y <strong>${incid.length}</strong> ${incid.length === 1 ? "temperatura fuera de rango" : "temperaturas fuera de rango"}, ${incid.every(r => String(r.accion || "").trim()) ? "todas con su medida anotada" : '<span class="t-baja">alguna sin anotar qué se hizo</span>'}` : ", sin temperaturas fuera de rango"}. ${f === hoyS ? `Hoy llevas ${tempsHoy} de ${A.equipos.length} temperaturas y ${limpHoy} de ${tareasHoy.length} limpiezas.` : ""}`
      : "Apunta cada día la temperatura de tus cámaras y las limpiezas hechas. En dos minutos tienes los registros que te pide Sanidad.";
    const ro = soloLectura ? " disabled" : "";
    const filasT = A.equipos.map(q => { const r = registroDe(f, q.id), fuera = r && fueraDeRango(r);
      return `<tr><td>${esc(q.nombre)}<span class="sub">Entre ${ec(num(q.min))} y ${ec(num(q.max))} ºC</span></td>
        <td class="dcha"><input class="campo campo-tabla dcha num ${fuera ? "error" : ""}" style="width:84px" data-apt="${q.id}" value="${r ? ec(r.temp) : ""}" inputmode="decimal" placeholder="ºC" aria-label="Temperatura de ${esc(q.nombre)}"${ro}></td>
        <td>${r ? (fuera ? UI.estado("alto", "Fuera de rango") : UI.estado("ok", `Correcta · ${r.hora}`)) : UI.estado("medio", "Pendiente")}</td>
        <td>${fuera || r?.accion ? `<input class="campo campo-tabla" style="min-width:220px" data-apa="${q.id}" value="${esc(r?.accion || "")}" placeholder="¿Qué se ha hecho?"${ro}>` : ""}</td></tr>`; }).join("");
    const filasL = tareasHoy.map(t => { const l = A.limpiezas.find(x => x.fecha === f && x.tarea === t.id);
      return `<li><label class="chk"><input type="checkbox" data-apl="${t.id}" ${l ? "checked" : ""}${ro}> ${esc(t.nombre)}</label>${l ? `<span class="sub" style="display:inline;margin-left:8px">Hecho${l.quien ? ` por ${esc(l.quien)}` : ""}</span>` : ""}</li>`; }).join("");
    const recep = D.compras.filter(c => c.fecha === f && c.recepcion);
    const diaSel = `<input class="campo campo-mes" type="date" data-ui="appcc-dia" value="${f}" max="${hoyS}">`;
    const hist = [...dias30].reverse().map(g => { const ls = tareasDelDia(g), hechas = ls.filter(t => A.limpiezas.some(l => l.fecha === g && l.tarea === t.id)).length, inc = A.registros.filter(r => r.fecha === g && fueraDeRango(r));
      return [`${DIAS_C[diaSem(g)]} ${fFecha(g)}`, ...A.equipos.map(q => { const r = registroDe(g, q.id); return r ? `<span class="${fueraDeRango(r) ? "t-baja" : ""}">${ec(r.temp)} ºC</span>` : (g < hoyS ? `<span class="t-baja">—</span>` : "—"); }),
        `${hechas}/${ls.length}`, inc.length ? inc.map(r => esc(r.accion || "Sin anotar")).join(" ") : ""]; });
    const filasEq = A.equipos.map(q => [`<input class="campo campo-tabla" style="min-width:170px" data-b="appcc.equipos:${q.id}:nombre" data-t="txt" value="${esc(q.nombre)}">`,
      `<select class="campo campo-tabla" data-b="appcc.equipos:${q.id}:tipo" data-t="txt">${[["frio","Refrigeración"],["congelador","Congelación"],["caliente","Mantenimiento en caliente"]].map(([v,t]) => `<option value="${v}" ${v === q.tipo ? "selected" : ""}>${t}</option>`).join("")}</select>`,
      `<input class="campo campo-tabla dcha num" style="width:70px" data-b="appcc.equipos:${q.id}:min" data-t="num" value="${ec(q.min)}">`, `<input class="campo campo-tabla dcha num" style="width:70px" data-b="appcc.equipos:${q.id}:max" data-t="num" value="${ec(q.max)}">`,
      `<button class="quitar" type="button" data-accion="eq-borrar" data-id="${q.id}" aria-label="Quitar">${ico("x")}</button>`]);
    const filasTa = A.tareas.map(t => [`<input class="campo campo-tabla" style="min-width:200px" data-b="appcc.tareas:${t.id}:nombre" data-t="txt" value="${esc(t.nombre)}">`,
      `<select class="campo campo-tabla" data-b="appcc.tareas:${t.id}:frecuencia" data-t="txt" data-r="1"><option value="diaria" ${t.frecuencia === "diaria" ? "selected" : ""}>Cada día</option><option value="semanal" ${t.frecuencia === "semanal" ? "selected" : ""}>Una vez a la semana</option></select>`,
      t.frecuencia === "semanal" ? `<select class="campo campo-tabla" data-b="appcc.tareas:${t.id}:dia" data-t="num">${DIAS.map((d, i) => `<option value="${i}" ${i === num(t.dia) ? "selected" : ""}>${d}</option>`).join("")}</select>` : "",
      `<button class="quitar" type="button" data-accion="ta-borrar" data-id="${t.id}" aria-label="Quitar">${ico("x")}</button>`]);
    const docs = A.documentos ||= [];
    const filasDoc = docs.map(x => { const p = proximaRevision(x), est = !p ? (x.ultima ? UI.estado("ok", "Sin fecha fija") : UI.estado("medio", "Sin apuntar")) : p < hoyS ? UI.estado("alto", "Caducado") : p <= sumaDias(hoyS, 30) ? UI.estado("medio", "Vence pronto") : UI.estado("ok", "Al día");
      return [`<input class="campo campo-tabla" style="min-width:230px" data-b="appcc.documentos:${x.id}:nombre" data-t="txt" value="${esc(x.nombre)}">`,
        `<input class="campo campo-tabla" type="date" data-b="appcc.documentos:${x.id}:ultima" data-t="txt" data-r="1" value="${esc(x.ultima || "")}" max="${hoyS}" aria-label="Última vez">`,
        `<input class="campo campo-tabla dcha num" style="width:60px" data-b="appcc.documentos:${x.id}:cada" data-t="num" data-r="1" value="${ec(x.cada)}" inputmode="numeric" aria-label="Cada cuántos meses"> meses`,
        p ? fFecha(p) : "—", est,
        `<input class="campo campo-tabla" style="min-width:180px" data-b="appcc.documentos:${x.id}:nota" data-t="txt" value="${esc(x.nota || "")}" placeholder="Empresa, teléfono, nº de certificado…">`,
        `<button class="quitar" type="button" data-accion="doc-borrar" data-id="${x.id}" aria-label="Quitar">${ico("x")}</button>`]; });
    const docMal = docs.filter(x => { const p = proximaRevision(x); return p && p < hoyS; });
    return UI.cabecera("Higiene y APPCC", "Higiene y APPCC", "Los registros diarios que te pide Sanidad: temperaturas, limpiezas y recepción de mercancía. Dos minutos al día desde el móvil.", `${diaSel}<button class="btn-sec btn-peq" type="button" data-accion="imprimir">${ico("printer")}Imprimir registros</button>`)
      + UI.pregunta("¿Tengo los registros de higiene al día?", resp)
      + `<div class="kpis">${UI.kpi({etq:f === hoyS ? "Temperaturas de hoy" : `Temperaturas del ${fFecha(f)}`, val:`${tempsHoy} de ${A.equipos.length}`, per:!abierto(f) ? "Día de cierre" : tempsHoy < A.equipos.length ? "Pendientes" : "Hechas", mal:tempsHoy < A.equipos.length && abierto(f)})}${UI.kpi({etq:"Limpiezas", val:`${limpHoy} de ${tareasHoy.length}`, per:f === hoyS ? "Hoy" : fFecha(f)})}${UI.kpi({etq:"Días completos", val:`${diaOk(diasOk, pasados.length)}`, per:"Últimos 30 días abiertos"})}${UI.kpi({etq:"Fuera de rango", val:String(incid.length), per:"Últimos 30 días", mal:incid.some(r => !String(r.accion || "").trim())})}</div>`
      + `<div class="bloques">`
      + UI.caja(f === hoyS ? "Temperaturas de hoy" : `Temperaturas del ${fFecha(f)}`, `<div class="scroll"><table class="tabla-demo"><thead><tr><th>Equipo</th><th class="dcha">Temperatura</th><th>Estado</th><th>Medida tomada</th></tr></thead><tbody>${filasT || `<tr><td colspan="4" class="vacio-msg">Añade tus cámaras abajo.</td></tr>`}</tbody></table></div>`, {completo:true, nota:"Una lectura al abrir es lo habitual. Si una cámara está fuera de rango, anota qué se hizo: es lo primero que mira el inspector."})
      + UI.caja(f === hoyS ? "Limpiezas de hoy" : `Limpiezas del ${fFecha(f)}`, tareasHoy.length ? `<ul class="lista-chk">${filasL}</ul>` : `<p class="vacio-msg">Hoy no toca ninguna limpieza del plan.</p>`)
      + UI.caja("Mercancía recibida", recep.length ? UI.tabla([{t:"Proveedor"},{t:"Albarán"},{t:"Temperatura", num:true},{t:"Estado"}], recep.map(c => [esc(prov(c.proveedor)?.nombre || "—"), esc(c.numero), c.recepcion.temp !== "" ? `${ec(c.recepcion.temp)} ºC` : "—", c.recepcion.estado === "ok" ? UI.estado("ok", "Correcta") : UI.estado("alto", c.recepcion.estado === "rechazado" ? "Rechazada" : "Con incidencias")])) : `<p class="vacio-msg">Sin mercancía recibida ${f === hoyS ? "hoy" : "ese día"}. Se apunta al guardar el albarán.</p>`)
      + UI.caja("Registros de los últimos 30 días", UI.tabla([{t:"Día"}, ...A.equipos.map(q => ({t:esc(q.nombre), num:true})), {t:"Limpiezas", num:true}, {t:"Incidencias"}], hist), {completo:true, nota:"Imprímelo o descárgalo para la inspección de Sanidad."})
      + UI.caja("Revisiones y documentos", UI.tabla([{t:"Qué"},{t:"Última vez"},{t:"Cada cuánto", num:true},{t:"Próxima", num:true},{t:"Estado"},{t:"Notas"},{t:""}], filasDoc, {vacio:"Añade las revisiones que tienes que pasar."}) + `<button class="btn-sec btn-peq" type="button" data-accion="doc-nuevo" style="margin-top:10px">${ico("plus")}Añadir revisión o documento</button>`,
          {completo:true, nota:`Control de plagas, extintores, campana, formación del personal, seguro… El programa te avisa un mes antes de que venza.${docMal.length ? ` <strong class="t-baja">Tienes ${docMal.length} ${docMal.length === 1 ? "caducado" : "caducados"}.</strong>` : ""}`})
      + UI.caja("Tus equipos de frío", UI.tabla([{t:"Equipo"},{t:"Tipo"},{t:"Mínimo (ºC)", num:true},{t:"Máximo (ºC)", num:true},{t:""}], filasEq, {vacio:"Añade tus cámaras, congeladores y botelleros."}) + `<button class="btn-sec btn-peq" type="button" data-accion="eq-nuevo" style="margin-top:10px">${ico("plus")}Añadir equipo</button>`)
      + UI.caja("Tu plan de limpieza", UI.tabla([{t:"Qué se limpia"},{t:"Cada cuánto"},{t:"Qué día"},{t:""}], filasTa, {vacio:"Añade las tareas de limpieza."}) + `<button class="btn-sec btn-peq" type="button" data-accion="ta-nuevo" style="margin-top:10px">${ico("plus")}Añadir tarea</button>`)
      + `</div><p class="caja-nota">Estos son los registros de tu plan de autocontrol (APPCC, artículo 5 del Reglamento CE 852/2004). Qué controlar y cómo depende de lo que cocinas: si no tienes el plan por escrito, pídeselo a tu asesor de seguridad alimentaria.</p>`;
  },
  ui(el){ if (el.dataset.ui === "appcc-dia") { appccDia = el.value && el.value < hoy() ? el.value : null; pintar(); } },
  acciones:{
    "eq-nuevo"(){ D.appcc.equipos.push({id:uid(), nombre:"", tipo:"frio", min:0, max:4}); guardar(); pintar(); },
    async "eq-borrar"(el){ if (!await confirmar("¿Quitar este equipo? Sus registros anteriores se conservan.")) return; D.appcc.equipos = D.appcc.equipos.filter(x => x.id !== el.dataset.id); guardar(); pintar(); },
    "ta-nuevo"(){ D.appcc.tareas.push({id:uid(), nombre:"", frecuencia:"diaria", dia:""}); guardar(); pintar(); },
    "doc-nuevo"(){ (D.appcc.documentos ||= []).push({id:uid(), nombre:"", cada:12, ultima:"", nota:""}); guardar(); pintar(); },
    async "doc-borrar"(el){ if (!await confirmar("¿Quitar esta revisión?")) return; D.appcc.documentos = D.appcc.documentos.filter(x => x.id !== el.dataset.id); guardar(); pintar(); },
    "ta-borrar"(el){ D.appcc.tareas = D.appcc.tareas.filter(x => x.id !== el.dataset.id); guardar(); pintar(); }
  }
};
const diaOk = (a, b) => b ? `${a} de ${b}` : "—";
document.addEventListener("change", e => {
  const el = e.target; if (!D?.appcc || soloLectura) return;
  const f = appccDia || hoy();
  if (el.dataset.apt) {
    let r = registroDe(f, el.dataset.apt);
    if (String(el.value).trim() === "") { if (r) D.appcc.registros = D.appcc.registros.filter(x => x !== r); }
    else { if (!r) { r = {id:uid(), fecha:f, hora:f === hoy() ? ahoraHM() : "", equipo:el.dataset.apt, temp:"", accion:"", quien:""}; D.appcc.registros.push(r); } r.temp = num(el.value); }
    guardar(); repintar();
  }
  if (el.dataset.apa) { const r = registroDe(f, el.dataset.apa); if (r) { r.accion = el.value; guardar(); repintar(); } }
  if (el.dataset.apl) {
    const ex = D.appcc.limpiezas.find(l => l.fecha === f && l.tarea === el.dataset.apl);
    if (el.checked && !ex) D.appcc.limpiezas.push({id:uid(), fecha:f, tarea:el.dataset.apl, quien:""});
    if (!el.checked && ex) D.appcc.limpiezas = D.appcc.limpiezas.filter(l => l !== ex);
    guardar(); repintar();
  }
});
