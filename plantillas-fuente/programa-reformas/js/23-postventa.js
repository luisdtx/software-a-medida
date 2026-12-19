/* ===== Calidad y garantías: repasos, acta de recepción, garantías e incidencias ===== */
let actaObra = "", calTab = "repasos";
REINICIAR.push(() => { actaObra = ""; calTab = "repasos"; });
MOD.postventa = {
  render(){
    const tabs = UI.tabs([["repasos","Repasos y entrega"],["garantias","Garantías e incidencias"]], calTab, "cal-tab");
    return (calTab === "garantias" ? this.garantias() : this.repasos(tabs)).replace("<!--TABS-->", tabs);
  },
  repasos(){
    const h = hoy(), pend = D.repasos.filter(r => r.estado !== "hecho");
    const obs = D.obras.filter(o => ACTIVAS.includes(o.estado) || D.repasos.some(r => r.obra === o.id && r.estado !== "hecho"));
    const bloques = obs.map(o => { const rs = D.repasos.filter(r => r.obra === o.id).sort((a, b) => (a.estado === "hecho") - (b.estado === "hecho") || a.fecha.localeCompare(b.fecha)), np = rs.filter(r => r.estado !== "hecho").length, c = calcObra(o);
      const filas = rs.map(r => { const q = `repasos:${r.id}`; return [`<label class="chk"><input type="checkbox" data-repaso="${r.id}" ${r.estado === "hecho" ? "checked" : ""} aria-label="Hecho"></label>`, UI.txtT(`${q}:desc`, r.desc, {ancho:"360px"}), UI.txtT(`${q}:quien`, r.quien, {ancho:"170px", ph:"Quién lo hace"}), fFecha(r.fecha), celdaFotos(o.id, "repaso", r.id), UI.quitar("rep-quitar", r.id)]; });
      return UI.caja(`${esc(o.nombre)}`, UI.tabla([{t:"Hecho"},{t:"Qué hay que repasar"},{t:"Quién"},{t:"Apuntado"},{t:"Fotos"},{t:""}], filas, {vacio:"Sin repasos apuntados."})
        + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir repaso", "rep-nuevo", {icono:"plus", sec:true, extra:`data-id="${o.id}"`})}${UI.btn(o.recepcion ? "Ver el acta de recepción" : "Preparar el acta de recepción", "acta-ver", {icono:"file-text", sec:!(!np && c.avance > .9), extra:`data-id="${o.id}"`})}</div>`,
        {completo:true, derecha:`${np ? UI.estado(np > 3 ? "medio" : "info", pl(np, "repaso") + " sin hacer") : UI.estado("ok", "Sin repasos pendientes")} <span class="sub">${fPct(c.avance, 0)} hecho</span>`}); }).join("");
    return UI.cabecera("Calidad y garantías", "Calidad y garantías", "Los repasos antes de entregar, el acta de recepción, las garantías de cada obra y lo que te cuestan las incidencias.")
      + "<!--TABS-->"
      + UI.pregunta("¿Qué me falta para entregar?", pend.length ? `Tienes <strong>${pl(pend.length, "repaso")}</strong> sin hacer en ${pl(new Set(pend.map(r => r.obra)).size, "obra")}. Entregar sin repasos pendientes es lo que evita volver tres veces y cobrar tarde la última parte.` : "No tienes repasos pendientes. Cuando una obra esté terminada, prepara el acta de recepción: desde ese día cuentan las garantías.")
      + `<div class="bloques">${bloques || UI.caja("", `<p class="vacio-msg">Sin obras en marcha.</p>`, {completo:true})}${this.acta()}</div>`
      + (bloques && !soloLectura ? `<p class="caja-nota">Con el botón de la cámara añades fotos a cada repaso${esJefe() ? "" : ": salen en el acta de recepción"}. ${AVISO_PERSONAS}</p>` : "");
  },
  acta(){
    const o = actaObra && obraP(actaObra); if (!o) return "";
    const c = calcObra(o), cl = cli(o.cliente), pend = D.repasos.filter(r => r.obra === o.id && r.estado !== "hecho"), f = o.recepcion || hoy();
    const doc = `<div class="presu" id="acta-doc">${cabDoc("Acta de recepción de la obra", `Obra: ${esc(o.nombre)}${o.codigo ? ` (${esc(o.codigo)})` : ""}`)}
      <p>En ${esc(o.direccion || "la obra")}, a ${fFechaLarga(f)} de ${f.slice(0, 4)}, se reúnen <strong>${esc(cl?.nombre || "el cliente")}</strong>${cl?.nif ? ` (NIF ${esc(cl.nif)})` : ""}, como promotor, y <strong>${esc(D.ajustes.negocio || "la empresa")}</strong>${D.ajustes.cif ? ` (CIF ${esc(D.ajustes.cif)})` : ""}, como constructor, para la recepción de la obra.</p>
      <p>${pend.length ? "La obra se recibe <strong>con las siguientes reservas</strong>, que el constructor se compromete a subsanar:" : "La obra se recibe <strong>sin reservas</strong>."}</p>
      ${pend.length ? `<ol>${pend.map(r => { const fs = fotosDe("repaso", r.id); return `<li>${esc(r.desc)}${fs.length ? `<span class="acta-fotos">${fs.map(f => `<img class="acta-foto" data-fid="${esc(f.id)}" alt="Foto del repaso: ${esc(r.desc)}">`).join("")}</span>` : ""}</li>`; }).join("")}</ol><p>Plazo para subsanarlas: ______ días.</p>` : ""}
      <p>Desde la fecha de esta acta empiezan a contar los plazos de garantía de la Ley de Ordenación de la Edificación (art. 17): un año para defectos de acabado, tres años para defectos que afecten a la habitabilidad y diez años para los que afecten a la estructura.</p>
      <p>Importe final de la obra (sin IVA): <strong>${fEur(c.ventaTot)}</strong>${c.retPend ? ` · Retención de garantía pendiente de devolver: ${fEur(c.retPend)}` : ""}.</p>
      <div class="firmas"><p>El promotor</p><p>El constructor</p>${o.jefe ? "<p>La dirección facultativa</p>" : ""}</div>${pieDoc()}</div>`;
    return UI.caja("Acta de recepción", doc + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Imprimir o guardar en PDF", "acta-imprimir", {icono:"printer"})}${o.recepcion ? "" : UI.btn("Dar la obra por recibida hoy", "acta-firmar", {icono:"check", sec:true})}${UI.btn("Cerrar", "acta-cerrar", {sec:true})}</div>`,
      {completo:true, id:"acta-caja", nota:o.recepcion ? `Recibida el ${fFecha(o.recepcion)}.` : "Al darla por recibida, la obra pasa a «Terminada» con la fecha de hoy y empiezan a contar las garantías. Es un modelo orientativo: revísalo con tu asesor si la obra tiene dirección facultativa o es obra pública."});
  },
  garantias(){
    const h = hoy(), año = h.slice(0, 4);
    const enGar = D.obras.filter(o => ["terminada","cerrada"].includes(o.estado) && o.finReal && o.finReal >= sumaDias(h, -365));
    const ab = D.incidencias.filter(i => i.estado === "abierta"), delAño = D.incidencias.filter(i => i.fecha.startsWith(año));
    const filas = [...D.incidencias].sort((a, b) => (a.estado === "abierta" ? 0 : 1) - (b.estado === "abierta" ? 0 : 1) || b.fecha.localeCompare(a.fecha)).map(i => { const r = `incidencias:${i.id}`, d = Math.round((deIso(h) - deIso(i.fecha)) / 864e5);
      return [UI.fechaT(`${r}:fecha`, i.fecha), UI.sel(`${r}:obra`, i.obra, opObras(false), {clase:"campo campo-tabla", ancho:"200px"}), UI.txtT(`${r}:desc`, i.desc, {ancho:"240px"}), ...(verDinero() ? [UI.numT(`${r}:coste`, i.coste, {re:true})] : []),
        `${UI.sel(`${r}:estado`, i.estado, [["abierta","Abierta"],["resuelta","Resuelta"]], {clase:"campo campo-tabla"})}${i.estado === "abierta" ? `<br><span class="${d > 7 ? "t-baja" : ""}">Hace ${pl(d, "día")}</span>` : ""}`, celdaFotos(i.obra, "incidencia", i.id), UI.quitar("inc-quitar", i.id)]; });
    const porObra = {}; D.incidencias.forEach(i => { porObra[i.obra] = (porObra[i.obra] || 0) + num(i.coste); });
    const gar = D.obras.filter(o => ["terminada","cerrada"].includes(o.estado) && (o.recepcion || o.finReal)).map(o => { const f = o.recepcion || o.finReal, a1 = sumaDias(f, 365), a3 = sumaDias(f, 365 * 3), c = calcObra(o);
      return [`<a href="#" data-accion="abrir-obra" data-id="${o.id}"><strong>${esc(corto(o.nombre, 40))}</strong></a><span class="sub">${esc(nomCli(o.cliente))}</span>`, fFecha(f), a1 >= h ? UI.estado("medio", `Hasta ${fFecha(a1)}`) : UI.estado("ok", "Terminada"), a3 >= h ? `Hasta ${fFecha(a3)}` : "Terminada", c.retPend ? `${fEur0(c.retPend)}<span class="sub">${o.estado === "cerrada" ? "" : "Pídela al acabar la garantía"}</span>` : "—"]; });
    return UI.cabecera("Calidad y garantías", "Calidad y garantías", "Los repasos antes de entregar, el acta de recepción, las garantías de cada obra y lo que te cuestan las incidencias.", UI.btn("Nueva incidencia", "inc-nueva", {icono:"plus"}))
      + "<!--TABS-->"
      + (esJefe() ? "" : UI.pregunta("¿Cuánto me cuestan las garantías?", D.incidencias.length ? `Este año llevas <strong>${delAño.length}</strong> incidencias que te han costado <strong>${fEur0(sum(delAño, i => num(i.coste)))}</strong>. ${ab.length ? `Tienes <strong>${ab.length}</strong> sin resolver: un cliente contento es tu mejor publicidad.` : "No tienes ninguna abierta."}` : "Apunta aquí cada aviso de un cliente después de entregar la obra.")
      + `<div class="kpis">${UI.kpi({etq:"Incidencias abiertas", val:String(ab.length), per:"Sin resolver", mal:ab.some(i => i.fecha <= sumaDias(h, -7))})}${UI.kpi({etq:`Coste en ${año}`, val:fEur0(sum(delAño, i => num(i.coste))), per:`${delAño.length} incidencias`})}${UI.kpi({etq:"Obras en garantía", val:String(enGar.length), per:"Entregadas hace menos de un año"})}</div>`)
      + `<div class="bloques">` + UI.caja("Incidencias", UI.tabla([{t:"Fecha"},{t:"Obra"},{t:"Qué pasa"},...(verDinero() ? [{t:"Coste (€)", num:true}] : []),{t:"Estado"},{t:"Fotos"},{t:""}], filas, {vacio:"Sin incidencias."}), {completo:true, nota:`${esJefe() ? "" : "El coste incluye las horas y el material para resolverla. Cuéntalo: es parte de lo que te deja cada obra. "}Con el botón de la cámara añades fotos de cada incidencia. ${AVISO_PERSONAS}`})
      + (esJefe() ? "" : UI.caja("Garantías de cada obra", UI.tabla([{t:"Obra"},{t:"Recibida"},{t:"Acabados (1 año)"},{t:"Habitabilidad (3 años)"},{t:"Retención por devolver", num:true}], gar, {vacio:"Todavía no has entregado obras."}), {completo:true, nota:"Plazos de la Ley de Ordenación de la Edificación desde la recepción. La garantía de estructura es de 10 años. Orientativo."})
      + UI.caja("Lo que te ha costado cada obra después de entregarla", G.barrasH(Object.entries(porObra).sort((a, b) => b[1] - a[1]).map(([o, v]) => ({etq:corto(nomObra(o), 40), val:v}))), {completo:true}))
      + `</div>`;
  },
  acciones:{
    "cal-tab"(el){ calTab = el.dataset.v; pintar(); },
    "rep-nuevo"(el){ D.repasos.push({id:uid(), obra:el.dataset.id, desc:"", quien:"", estado:"pendiente", fecha:hoy()}); guardar(); pintar(); requestAnimationFrame(() => { const xs = $$(`#contenido [data-b^="repasos:"][data-b$=":desc"]`); xs.find(x => !x.value)?.focus(); }); },
    async "rep-quitar"(el){ const id = el.dataset.id, n = fotosDe("repaso", id).filter(f => f.quitar).length;
      if (n && !await confirmar(`El repaso tiene ${n === 1 ? "1 foto" : `${n} fotos`}. ¿Lo quitamos con ${n === 1 ? "ella" : "ellas"}?`)) return;
      await quitarFotos(f => f.donde === "repaso" && f.ref === id); D.repasos = D.repasos.filter(r => r.id !== id); guardar(); pintar(); },
    "acta-ver"(el){ actaObra = el.dataset.id; pintar(); requestAnimationFrame(() => $("#acta-caja")?.scrollIntoView({behavior:"smooth", block:"start"})); },
    "acta-cerrar"(){ actaObra = ""; pintar(); },
    "acta-imprimir"(){ imprimirSolo("#acta-doc"); },
    async "acta-firmar"(){ const o = obraP(actaObra), pend = D.repasos.filter(r => r.obra === o.id && r.estado !== "hecho").length;
      if (!await confirmar(`La obra «${o.nombre}» pasará a terminada con fecha de hoy${pend ? ` y con ${pl(pend, "reserva")}` : ""}. Desde hoy cuentan las garantías. ¿Seguimos?`)) return;
      o.recepcion = hoy(); o.finReal = o.finReal || hoy(); o.estado = "terminada"; guardar(); pintar(); },
    "inc-nueva"(){ const o = D.obras.find(x => ["terminada","cerrada"].includes(x.estado)) || D.obras[0]; if (!o) return avisar("Primero crea una obra.");
      D.incidencias.push({id:uid(), obra:o.id, fecha:hoy(), desc:"", estado:"abierta", coste:"", nota:""}); guardar(); pintar(); },
    async "inc-quitar"(el){ const id = el.dataset.id, n = fotosDe("incidencia", id).filter(f => f.quitar).length;
      if (n && !await confirmar(`La incidencia tiene ${n === 1 ? "1 foto" : `${n} fotos`}. ¿La quitamos con ${n === 1 ? "ella" : "ellas"}?`)) return;
      await quitarFotos(f => f.donde === "incidencia" && f.ref === id); D.incidencias = D.incidencias.filter(i => i.id !== id); guardar(); pintar(); }
  }
};

document.addEventListener("change", e => { const el = e.target; if (!D || soloLectura || !el.dataset.repaso) return;
  const r = porId(D.repasos, el.dataset.repaso); if (!r) return; r.estado = el.checked ? "hecho" : "pendiente"; guardar(); repintar(); });
