/* ===== Partes de horas: quién ha trabajado, dónde y en qué ===== */
let parte = null, semanaPartes = null;
REINICIAR.push(() => { parte = null; semanaPartes = null; });
const lunesDe = f => sumaDias(f, -diaSem(f));
function parteNuevo(){
  const o = obrasActivas()[0];
  return {fecha:hoy(), obra:o?.id || "", cap:"", horas:8, nota:"", sel:new Set(o?.equipo || [])};
}
MOD.partes = {
  render(){
    parte ||= parteNuevo(); semanaPartes ||= lunesDe(hoy());
    const o = obraP(parte.obra), ini = semanaPartes, dias = [0,1,2,3,4,5].map(i => sumaDias(ini, i)), finS = dias[5];
    const ps = D.partes.filter(p => p.fecha >= ini && p.fecha <= finS), h = hoy();
    const suyos = esJefe() ? new Set([...D.obras.flatMap(x => x.equipo || []), ...ps.map(p => p.trabajador)]) : null;
    const gente = D.trabajadores.filter(t => t.activo !== false && t.enObra !== false && (!suyos || suyos.has(t.id)));
    const filas = gente.map(t => {
      const celdas = dias.map(d => { const xs = ps.filter(p => p.trabajador === t.id && p.fecha === d), hh = sum(xs, p => num(p.horas));
        if (!xs.length) return d < h && diaSem(d) < 5 ? `<span class="hueco" title="Sin parte">—</span>` : "";
        return `<span class="celda-parte${hh > 9 ? " mucho" : ""}" title="${esc([...new Set(xs.map(p => nomObra(p.obra)))].join(", "))}">${fNum(hh, 1)} h<small>${esc([...new Set(xs.map(p => obraP(p.obra)?.codigo || "?"))].join(" · "))}</small></span>`; });
      const tot = sum(ps.filter(p => p.trabajador === t.id), p => num(p.horas));
      return [`<strong>${esc(t.nombre)}</strong><span class="sub">${esc(t.puesto)}</span>`, ...celdas, `<strong class="num">${fNum(tot, 1)} h</strong>`];
    });
    const huecos = esJefe() ? 0 : gente.reduce((n, t) => n + dias.filter(d => d < h && diaSem(d) < 5 && !ps.some(p => p.trabajador === t.id && p.fecha === d)).length, 0);
    const m = mesActual(), pm = D.partes.filter(p => mesDe(p.fecha) === m), horasM = sum(pm, p => num(p.horas));
    const porObra = {}; pm.forEach(p => { porObra[p.obra] = (porObra[p.obra] || 0) + num(p.horas); });
    const top = Object.entries(porObra).sort((a, b) => b[1] - a[1]);
    const ult = [...D.partes].sort((a, b) => b.fecha.localeCompare(a.fecha) || nomObra(a.obra).localeCompare(nomObra(b.obra))).slice(0, 12);
    const ro = soloLectura ? " disabled" : "";
    const form = `<div class="form-g form-parte">
        <div class="fcampo"><label>Día</label><div class="fcampo-in"><input class="campo" type="date" data-pt="fecha" value="${parte.fecha}"${ro}></div></div>
        <div class="fcampo ancho2"><label>Obra</label><div class="fcampo-in"><select class="campo" data-pt="obra"${ro}><option value="">Elige la obra…</option>${opObras().map(([v, t]) => `<option value="${v}" ${v === parte.obra ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div></div>
        <div class="fcampo"><label>Capítulo</label><div class="fcampo-in"><select class="campo" data-pt="cap"${ro}><option value="">Sin capítulo (general)</option>${(o?.capitulos || []).map(c => `<option value="${c.id}" ${c.id === parte.cap ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></div></div>
        <div class="fcampo"><label>Horas de cada uno</label><div class="fcampo-in"><input class="campo dcha num" data-pt="horas" inputmode="decimal" value="${ec(parte.horas)}"${ro}></div></div>
        <div class="fcampo ancho2"><label>Nota</label><div class="fcampo-in"><input class="campo" data-pt="nota" value="${esc(parte.nota)}" placeholder="Opcional: qué se ha hecho"${ro}></div></div></div>
      <p class="lat-tit" style="margin:16px 0 8px">¿Quién ha trabajado?</p>
      <div class="chk-lista">${D.trabajadores.filter(t => t.activo !== false).map(t => `<label class="chk"><input type="checkbox" data-ptt="${t.id}" ${parte.sel.has(t.id) ? "checked" : ""}${ro}> ${esc(t.nombre)}</label>`).join("") || `<span class="vacio-msg">Añade a tu equipo en Personal.</span>`}</div>
      <div class="fila-btns" style="margin-top:14px">${UI.btn("Apuntar parte", "parte-guardar", {icono:"check"})}<span class="nota-ok" id="parte-msg"></span></div>`;
    return UI.cabecera("Partes de horas", "Partes de horas", "Las horas de cada persona, en su obra y su capítulo. Es lo que más pesa en el coste de una obra.", UI.btn("Exportar", "exportar", {icono:"download", sec:true}))
      + UI.pregunta("¿A qué obras se van las horas este mes?", horasM ? `Llevas <strong>${fNum(horasM, 0)} horas</strong> en ${nombreMes(m).toLowerCase()}${verDinero() ? ` (${fEur0(sum(pm, p => num(p.horas) * costeH(p.trabajador)))})` : ""}. ${top.slice(0, 3).map(([oid, hh]) => `<strong>${esc(corto(nomObra(oid), 40))}</strong>: ${fPct(hh / horasM, 0)}`).join(", ")}.` : "Todavía no hay partes este mes.")
      + `<div class="bloques">`
      + UI.caja("Apuntar un parte", form, {completo:true, nota:`Un parte por obra y día: marca a los que han estado y sus horas. Si alguien ha estado en dos obras, apunta un parte en cada una.${activo("personal") ? ` Tu equipo también puede apuntar sus horas desde el móvil: dale su enlace en <a href="#" data-ir="personal">Personal</a>.` : ""}`})
      + UI.caja(`Semana del ${fFecha(ini)}`, UI.tabla([{t:"Trabajador"}, ...dias.map(d => ({t:`${DIAS_C[diaSem(d)]} ${d.slice(8)}`})), {t:"Total", num:true}], filas, {vacio:"Añade a tu equipo en Personal."}),
          {completo:true, derecha:`<span class="fila-btns"><button class="btn-sec btn-peq" type="button" data-accion="semana" data-n="-7">Anterior</button><button class="btn-sec btn-peq" type="button" data-accion="semana" data-n="7">Siguiente</button></span>`,
           nota:esJefe() ? "Solo salen los partes de tus obras." : huecos ? `<strong class="t-baja">${pl(huecos, "día")} sin parte</strong> esta semana: horas que se pagan y no se cargan a ninguna obra.` : "Todos los días laborables tienen su parte."})
      + UI.caja("Últimos partes", UI.tabla([{t:"Día"},{t:"Trabajador"},{t:"Obra"},{t:"Capítulo"},{t:"Horas", num:true}, ...(verDinero() ? [{t:"Coste", num:true}] : []),{t:""}],
          ult.map(p => [fFecha(p.fecha), esc(trab(p.trabajador)?.nombre || "—") + (p.movil ? `<span class="sub">Desde su móvil</span>` : ""), esc(corto(nomObra(p.obra), 40)), esc(obraP(p.obra) ? capNombre(obraP(p.obra), p.cap) : ""), fNum(num(p.horas), 1), ...(verDinero() ? [fEur0(num(p.horas) * costeH(p.trabajador))] : []), UI.quitar("parte-quitar", p.id)]), {vacio:"Sin partes todavía."}), {completo:true})
      + `</div>`;
  },
  acciones:{
    "parte-guardar"(){
      const o = obraP(parte.obra), hh = num(parte.horas);
      if (!o) return avisar("Elige la obra."); if (!parte.sel.size) return avisar("Marca quién ha trabajado."); if (!(hh > 0)) return avisar("Pon las horas.");
      parte.sel.forEach(t => { const ya = D.partes.find(p => p.fecha === parte.fecha && p.trabajador === t && p.obra === o.id && (p.cap || "") === (parte.cap || ""));
        if (ya) ya.horas = hh; else D.partes.push({id:uid(), fecha:parte.fecha, trabajador:t, obra:o.id, cap:parte.cap, horas:hh, nota:parte.nota}); });
      const n = parte.sel.size; guardar(); parte.nota = ""; pintar();
      const m = $("#parte-msg"); if (m) m.textContent = `Apuntado: ${n} ${n === 1 ? "persona" : "personas"} en ${corto(o.nombre, 40)}.`;
    },
    "parte-quitar"(el){ D.partes = D.partes.filter(p => p.id !== el.dataset.id); guardar(); pintar(); },
    "semana"(el){ semanaPartes = sumaDias(semanaPartes, +el.dataset.n); pintar(); }
  },
  exportar(){ const d = verDinero(); csv([["Fecha","Trabajador","Obra","Capítulo","Horas", ...(d ? ["Coste"] : [])], ...[...D.partes].sort((a, b) => a.fecha.localeCompare(b.fecha)).map(p => [fFecha(p.fecha), trab(p.trabajador)?.nombre || "", nomObra(p.obra), obraP(p.obra) ? capNombre(obraP(p.obra), p.cap) : "", num(p.horas), ...(d ? [num(p.horas) * costeH(p.trabajador)] : [])])], "partes-de-horas"); }
};
document.addEventListener("input", e => { const el = e.target; if (!parte || !el.dataset.pt || el.tagName === "SELECT") return; parte[el.dataset.pt] = el.dataset.pt === "horas" ? el.value : el.value; });
document.addEventListener("change", e => {
  const el = e.target; if (!parte) return;
  if (el.dataset.pt) { parte[el.dataset.pt] = el.value; if (el.dataset.pt === "obra") { parte.cap = ""; parte.sel = new Set(obraP(el.value)?.equipo || []); repintar(); } }
  if (el.dataset.ptt) { el.checked ? parte.sel.add(el.dataset.ptt) : parte.sel.delete(el.dataset.ptt); }
});
