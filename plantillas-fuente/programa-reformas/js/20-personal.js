/* ===== Personal: coste por hora, productividad y horas sin imputar ===== */
let enlaceNuevo = null;   // {nombre, url, tel}: el enlace recién creado (solo se enseña una vez)
REINICIAR.push(() => { enlaceNuevo = null; });
const waUrl = (tel, texto) => { let n = String(tel || "").replace(/\D/g, "").replace(/^00/, ""); if (n.length === 9) n = "34" + n; return `https://wa.me/${n.length >= 11 ? n : ""}?text=${encodeURIComponent(texto)}`; };
/* El enlace recién creado (en Personal o en Ajustes → Usuarios): se enseña una sola vez, para mandarlo */
function panelEnlace(donde){
  const e = enlaceNuevo; if (!e || e.donde !== donde) return "";
  return `<div class="enlace-nuevo" id="enlace-nuevo">
      <p><strong>Enlace de ${esc(e.nombre)}.</strong> ${esc(e.intro)}</p>
      <input class="campo" id="enlace-url" readonly value="${esc(e.url)}" aria-label="Enlace de ${esc(e.nombre)}">
      <div class="fila-btns"><a class="btn" href="${esc(waUrl(e.tel, e.texto))}" target="_blank" rel="noopener">${ico("whatsapp")}Enviar por WhatsApp</a>${UI.btn("Copiar enlace", "acc-copiar", {icono:"copy", sec:true})}${UI.btn("Hecho", "acc-cerrar", {sec:true})}<span class="nota-ok" id="enlace-msg" aria-live="polite"></span></div>
      <p class="sub">Por seguridad, el enlace solo se ve ahora. Si se pierde, crea uno nuevo: el anterior deja de funcionar.</p></div>`;
}
function cajaMovil(){
  if (!activo("partes")) return "";
  if (!esDueno()) return UI.caja("Partes desde el móvil", `<p class="caja-frase">Tu equipo puede apuntar sus horas desde el móvil y llegan solas a <a href="#" data-ir="partes">Partes de horas</a>. Los enlaces los da el dueño del programa.</p>`, {completo:true, id:"movil"});
  const nota = "Con su enlace, cada uno solo ve sus partes y los nombres de las obras y sus capítulos: nada de precios, costes ni datos de los demás. No guarda la ubicación y no es el registro de jornada. Puedes quitar un enlace cuando quieras: deja de funcionar al momento.";
  if (ACCESOS === null) return UI.caja("Partes desde el móvil", `<p class="vacio-msg">Cargando los enlaces de tu equipo…</p>`, {completo:true, id:"movil", nota});
  const gente = D.trabajadores.filter(t => t.activo !== false && t.enObra !== false);
  const ultimo = id => D.partes.filter(p => p.movil && p.trabajador === id).reduce((m, p) => p.fecha > m ? p.fecha : m, "");
  const filas = gente.map(t => {
    const a = ACCESOS.find(x => x.rol === "trabajador" && x.trabajador === t.id), u = ultimo(t.id), id = `data-id="${t.id}"`;
    const btns = soloLectura ? "" : a ? `<span class="fila-btns">${UI.btn("Enlace nuevo", "acc-crear", {sec:true, extra:id})}${UI.btn("Quitar acceso", "acc-quitar", {sec:true, extra:`data-id="${a.id}"`})}</span>` : UI.btn("Crear enlace", "acc-crear", {icono:"send", sec:true, extra:id});
    return [`<strong>${esc(t.nombre || "Sin nombre")}</strong><span class="sub">${esc(t.puesto || "")}</span>`, a ? UI.estado("ok", `Activo desde el ${fFecha(String(a.creado).slice(0, 10))}`) : `<span class="sub">Sin enlace</span>`, u ? fFecha(u) : "—", btns];
  });
  const nuevo = panelEnlace("personal");
  return UI.caja("Partes desde el móvil", `<p class="caja-frase">Da a cada persona de tu equipo su enlace. Lo abre en su móvil, ve la obra que le toca hoy según el cuadrante y apunta sus horas, el capítulo y una nota. Sus partes llegan solos a <a href="#" data-ir="partes">Partes de horas</a>.</p>${nuevo}`
    + UI.tabla([{t:"Persona"},{t:"Enlace"},{t:"Último parte desde el móvil"},{t:""}], filas, {vacio:"Añade a tu equipo arriba y márcalo «En obra»."}), {completo:true, id:"movil", nota});
}
MOD.personal = {
  render(){
    const h = hoy(), desde = sumaDias(h, -30), hasta = sumaDias(h, -1);
    const act = D.trabajadores.filter(t => t.activo !== false);
    const datos = D.trabajadores.map(t => { const ps = D.partes.filter(p => p.trabajador === t.id && p.fecha >= desde && p.fecha <= hasta), hh = sum(ps, p => num(p.horas)), disp = t.activo !== false && t.enObra !== false ? horasDisponibles(t, desde, hasta) : 0;
      return {t, hh, disp, pct:disp > 0 ? hh / disp : NaN, obras:new Set(ps.map(p => p.obra)).size}; });
    const tot = sum(datos, x => x.hh), disp = sum(datos, x => x.disp), sinImp = Math.max(disp - tot, 0), obraAct = act.filter(t => t.enObra !== false), costeMedio = obraAct.length ? sum(obraAct, t => num(t.costeHora)) / obraAct.length : 0;
    const filas = datos.map(({t, hh, disp, pct, obras}) => { const r = `trabajadores:${t.id}`;
      return [UI.txtT(`${r}:nombre`, t.nombre, {ancho:"170px"}), UI.txtT(`${r}:puesto`, t.puesto, {ancho:"150px"}), UI.numT(`${r}:costeHora`, t.costeHora, {ancho:"70px", re:true}),
        t.enObra === false ? `<span class="sub">No imputa horas</span>` : `${fNum(hh, 0)} h de ${fNum(disp, 0)}`, isFinite(pct) ? `${UI.barra(pct, {mal:pct < .85})} <span class="num">${fPct(pct, 0)}</span>` : "—", obras, `${UI.chk(`${r}:enObra`, t.enObra !== false, "En obra")}<br>${UI.chk(`${r}:activo`, t.activo !== false, "Activo")}`, UI.quitar("trab-quitar", t.id)]; });
    return UI.cabecera("Personal", "Personal", "Lo que te cuesta cada persona por hora y cuántas de sus horas acaban cargadas a una obra.", UI.btn("Nueva persona", "trab-nuevo", {icono:"plus"}))
      + UI.pregunta("¿Cuántas horas pago que no van a ninguna obra?", disp ? `En los últimos 30 días tu equipo tenía <strong>${fNum(disp, 0)} horas</strong> de trabajo y se han cargado a obras <strong>${fNum(tot, 0)}</strong> (${fPct(tot / disp, 0)}). Las <strong>${fNum(sinImp, 0)} horas</strong> que faltan son unos <strong>${fEur0(sinImp * costeMedio)}</strong> que pagas y no salen en el coste de ninguna obra: partes sin apuntar, desplazamientos, esperas o días de lluvia.` : "Añade a tu equipo con su coste por hora.")
      + `<div class="kpis">${UI.kpi({etq:"Personas en obra", val:String(act.filter(t => t.enObra !== false).length), per:`Coste medio ${fEur(costeMedio)}/h`})}${UI.kpi({etq:"Horas en obras (30 días)", val:fNum(tot, 0), per:fEur0(sum(D.partes.filter(p => p.fecha >= desde && p.fecha <= hasta), p => num(p.horas) * costeH(p.trabajador)))})}${UI.kpi({etq:"Horas sin imputar", val:fNum(sinImp, 0), per:fEur0(sinImp * costeMedio), mal:disp > 0 && sinImp / disp > .15})}${UI.kpi({etq:"Nóminas al mes (aprox.)", val:fEur0(nominasMes()), per:`${fNum(num(D.ajustes.horasMes), 0)} h por persona`})}</div>`
      + `<div class="bloques">` + UI.caja("Tu equipo", UI.tabla([{t:"Nombre"},{t:"Puesto"},{t:"Coste por hora (€)", num:true},{t:"Horas en obras (30 días)"},{t:"Cargado a obras"},{t:"Obras", num:true},{t:""},{t:""}], filas, {vacio:"Sin personas todavía."}),
          {completo:true, nota:"Desmarca «En obra» a quien no trabaja en las obras (oficina, encargado general): su coste va a la estructura y no cuenta en las horas sin imputar. El coste por hora es lo que te cuesta cada persona de verdad: sueldo bruto, Seguridad Social de empresa, pagas extra, vacaciones y ropa, dividido entre las horas que trabaja al año. Pregúntaselo a tu gestoría si no lo tienes."}) + cajaMovil() + cajaCosteHora() + `</div>`;
  },
  despues(){ if (ACCESOS === null && activo("partes") && esDueno()) cargarAccesos().then(() => { if (actual === "personal") pintarSinMolestar(); }); },
  acciones:{
    async "acc-crear"(el){
      const t = trab(el.dataset.id); if (!t) return;
      if (!String(t.nombre || "").trim()) return avisar("Ponle nombre a esta persona antes de crear su enlace.");
      const ya = (ACCESOS || []).find(a => a.rol === "trabajador" && a.trabajador === t.id);
      if (ya && !await confirmar(`Se crea un enlace nuevo para ${t.nombre} y el que tiene ahora deja de funcionar. ¿Seguimos?`)) return;
      el.disabled = true; el.textContent = "Creando…";
      const r = await crearAcceso({rol:"trabajador", trabajador:t.id});
      if (r.error) { pintar(); return avisar(ERROR_ACCESO[r.error] || "No se ha podido crear el enlace. Inténtalo de nuevo."); }
      const url = enlaceParte(r.token);
      enlaceNuevo = {donde:"personal", nombre:t.nombre, url, tel:t.telefono || "", intro:"Mándaselo y que lo abra en su móvil.",
        texto:`Hola, ${t.nombre.split(" ")[0]}. Este es tu enlace para apuntar tus horas de obra desde el móvil:\n${url}\nGuárdalo o añádelo a la pantalla de inicio. Es personal: no lo compartas.`};
      pintar(); requestAnimationFrame(() => $("#enlace-nuevo")?.scrollIntoView({block:"center"}));
    },
    async "acc-quitar"(el){
      const a = (ACCESOS || []).find(x => x.id === el.dataset.id); if (!a) return;
      if (!await confirmar(`¿Quitar el acceso de ${a.nombre}? Su enlace deja de funcionar al momento. Los partes que ya ha enviado se quedan.`)) return;
      if (!await quitarAcceso(a.id)) return avisar("No se ha podido quitar. Revisa tu conexión y vuelve a intentarlo.");
      enlaceNuevo = null; pintar();
    },
    async "acc-copiar"(){
      const inp = $("#enlace-url"); if (!inp) return;
      let ok = false;
      try { await navigator.clipboard.writeText(inp.value); ok = true; } catch(e) { inp.select(); try { ok = document.execCommand("copy"); } catch(e2) {} }
      const m = $("#enlace-msg"); if (m) m.textContent = ok ? "Copiado. Pégalo donde quieras." : "Selecciónalo y cópialo a mano.";
    },
    "acc-cerrar"(){ enlaceNuevo = null; pintar(); },
    "trab-nuevo"(){ D.trabajadores.push({id:uid(), nombre:"", puesto:"Oficial 1ª", costeHora:"", activo:true, prl:"", reconocimiento:"", epis:"", telefono:""}); guardar(); pintar(); },
    "trab-quitar"(el){ if (D.partes.some(p => p.trabajador === el.dataset.id)) return avisar("Tiene partes de horas: márcalo como no activo en lugar de borrarlo, así no pierdes el coste de las obras.");
      D.trabajadores = D.trabajadores.filter(t => t.id !== el.dataset.id); guardar(); pintar(); }
  }
};

/* ===== PRL y documentación ===== */
MOD.prl = {
  render(){
    const h = hoy(), est = f => !f ? UI.estado("alto", "Falta") : f < h ? UI.estado("alto", `Caducado ${fFecha(f)}`) : f <= sumaDias(h, 30) ? UI.estado("medio", fFecha(f)) : UI.estado("ok", fFecha(f));
    const act = D.trabajadores.filter(t => t.activo !== false);
    const filasT = act.map(t => { const r = `trabajadores:${t.id}`, epiViejo = !t.epis || t.epis < sumaDias(h, -180);
      return [`<strong>${esc(t.nombre)}</strong><span class="sub">${esc(t.puesto)}</span>`, `${est(t.prl)}<br>${UI.fechaT(`${r}:prl`, t.prl)}`, `${est(t.reconocimiento)}<br>${UI.fechaT(`${r}:reconocimiento`, t.reconocimiento)}`,
        `${epiViejo ? UI.estado("medio", t.epis ? `Hace más de 6 meses` : "Sin apuntar") : UI.estado("ok", fFecha(t.epis))}<br>${UI.fechaT(`${r}:epis`, t.epis)}`]; });
    const filasD = D.documentos.map(d => { const r = `documentos:${d.id}`; return [UI.txtT(`${r}:nombre`, d.nombre, {ancho:"300px"}), `${d.vence ? est(d.vence) : UI.estado("medio", "Sin fecha")}<br>${UI.fechaT(`${r}:vence`, d.vence)}`, UI.txtT(`${r}:nota`, d.nota, {ancho:"220px", ph:"Notas"}), UI.quitar("doc-quitar", d.id)]; });
    const DOCS_OBRA = lista("docsObra").filter(d => ["plan","apertura","libro","acta"].includes(d.k)).map(d => [d.k, d.nombre]);
    const obs = obrasActivas();
    const filasO = obs.map(o => [`<strong>${esc(corto(o.nombre, 34))}</strong><span class="sub">${estadoObra(o.estado)}</span>`, ...DOCS_OBRA.map(([k]) => { const e = docEst(o, k); return `<label class="chk"><input type="checkbox" data-docobra="${o.id}:${k}:ok" ${e.ok ? "checked" : ""}> ${e.ok ? "Sí" : "No"}</label>${e.vence ? `<span class="sub">Caduca ${fFecha(e.vence)}</span>` : ""}`; })]);
    const malT = act.filter(t => !t.prl || t.prl < h || !t.reconocimiento || t.reconocimiento < h), malD = D.documentos.filter(d => d.vence && d.vence < h);
    const malO = obs.filter(o => o.estado === "curso" && (!docEst(o, "plan").ok || !docEst(o, "apertura").ok));
    return UI.cabecera("PRL y documentación", "PRL y documentación", "La formación, los reconocimientos y los EPIs de tu equipo, los documentos de la empresa y los de cada obra, con aviso antes de que caduquen.")
      + UI.pregunta("¿Pasaría una inspección hoy?", (malT.length || malD.length || malO.length) ? `Hoy tendrías problemas con: ${[malT.length ? `<strong>${malT.length} ${malT.length === 1 ? "trabajador" : "trabajadores"}</strong> con formación o reconocimiento caducado` : "", malD.length ? `<strong>${malD.map(d => esc(d.nombre.toLowerCase())).join(", ")}</strong>` : "", malO.length ? `<strong>${malO.length} ${malO.length === 1 ? "obra" : "obras"}</strong> sin plan de seguridad o sin comunicación de apertura` : ""].filter(Boolean).join("; ")}.` : "Todo al día: formación, reconocimientos, documentos de la empresa y de las obras.")
      + `<div class="bloques">`
      + UI.caja("Tu equipo", UI.tabla([{t:"Trabajador"},{t:"Formación de PRL (renovar)"},{t:"Reconocimiento médico"},{t:"Última entrega de EPIs"}], filasT, {vacio:"Añade a tu equipo en Personal."}), {completo:true, nota:"Pon la fecha en la que caduca cada cosa. Los plazos dependen de tu convenio y de tu servicio de prevención: es orientativo."})
      + UI.caja("Documentos de la empresa", UI.tabla([{t:"Documento"},{t:"Caduca"},{t:"Notas"},{t:""}], filasD) + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir documento", "doc-nuevo", {icono:"plus", sec:true})}</div>`, {completo:true, nota:"Son los que te piden las constructoras y la Administración para trabajar con ellas."})
      + UI.caja("Documentos de cada obra", UI.tabla([{t:"Obra"}, ...DOCS_OBRA.map(([, n]) => ({t:n}))], filasO, {vacio:"Sin obras en marcha."}), {completo:true, nota:"Lo que se suele pedir antes de empezar una obra con trabajadores. Confírmalo con tu coordinador de seguridad. Las fechas de caducidad y el resto de papeles de la obra están en Obras → la obra → Datos."})
      + `</div>`;
  },
  acciones:{
    "doc-nuevo"(){ D.documentos.push({id:uid(), nombre:"", vence:"", nota:""}); guardar(); pintar(); },
    "doc-quitar"(el){ D.documentos = D.documentos.filter(d => d.id !== el.dataset.id); guardar(); pintar(); }
  }
};
/* Coste real de la hora: lo que cuesta tu equipo entre las horas que de verdad llegan a las obras */
function cajaCosteHora(){
  const c = costeHoraEmpresa(), ps = D.presupuestos.filter(p => p.fecha >= sumaDias(hoy(), -365) && p.lineas?.length);
  const usado = D.trabajadores.filter(t => t.activo !== false && t.enObra !== false), medio = usado.length ? sum(usado, t => num(t.costeHora)) / usado.length : 0;
  if (!c.horasObra) return UI.caja("¿Cuánto te cuesta de verdad la hora?", `<p class="vacio-msg">Cuando apuntes partes de horas durante unas semanas, aquí verás lo que te cuesta de verdad cada hora que llega a una obra.</p>`, {completo:true});
  const dif = c.conEstructura - medio;
  return UI.caja("¿Cuánto te cuesta de verdad la hora?", `<p class="caja-frase">Cada hora que llega a una obra te cuesta <strong>${fEur(c.real)}</strong> de mano de obra y <strong>${fEur(c.conEstructura)}</strong> si le sumas la parte de oficina, nave y vehículos que le toca. En tus presupuestos y partes usas una media de <strong>${fEur(medio)}</strong>${dif > 1 ? `: <strong class="t-baja">te faltan ${fEur(dif)} en cada hora</strong>` : "."}</p>
    <dl class="resumen-g">
      <div><dt>Horas pagadas al equipo de obra (${c.dias} días)</dt><dd class="num">${fNum(c.horasPagadas, 0)} h</dd></div>
      <div><dt>Horas que llegan a obras</dt><dd class="num">${fNum(c.horasObra, 0)} h · ${fPct(c.pct, 0)}</dd></div>
      <div><dt>Lo que te cuesta el equipo de obra</dt><dd class="num">${fEur0(c.costeEquipo)}</dd></div>
      <div><dt>Coste por hora sobre el papel</dt><dd class="num">${fEur(c.teorico)}</dd></div>
      <div><dt>Coste por hora que llega a la obra</dt><dd class="num"><strong>${fEur(c.real)}</strong></dd></div>
      <div><dt>Con su parte de estructura (${fPct(c.pesoMO, 0)} de ${fEur0(c.estructura)})</dt><dd class="num"><strong>${fEur(c.conEstructura)}</strong></dd></div></dl>`,
    {completo:true, nota:`Últimos ${c.dias} días. La estructura se reparte según lo que pesa la mano de obra en el coste de tus obras. ${ps.length ? "Revisa el precio de la mano de obra de tus presupuestos con este dato." : ""} Es un cálculo orientativo para decidir precios, no un dato contable.`});
}
