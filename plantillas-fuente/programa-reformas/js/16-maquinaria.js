/* ===== Maquinaria y vehículos ===== */
let uso = null;
REINICIAR.push(() => { uso = null; });
MOD.maquinaria = {
  render(){
    const h = hoy(); uso ||= {fecha:h, maquina:D.maquinas[0]?.id || "", obra:obrasActivas()[0]?.id || "", horas:""};
    const est = f => !f ? "—" : f < h ? UI.estado("alto", `Caducada ${fFecha(f)}`) : f <= sumaDias(h, 30) ? UI.estado("medio", fFecha(f)) : UI.estado("ok", fFecha(f));
    const desde = sumaDias(h, -90);
    const filas = D.maquinas.map(m => { const r = `maquinas:${m.id}`, us = D.usos.filter(u => u.maquina === m.id && u.fecha >= desde), hh = sum(us, u => num(u.horas));
      return [`${UI.txtT(`${r}:nombre`, m.nombre, {ancho:"180px"})}<div style="margin-top:4px">${UI.sel(`${r}:tipo`, m.tipo, [["propia","Máquina propia"],["vehiculo","Vehículo"],["alquilada","Alquilada"]], {clase:"campo campo-tabla"})}</div>`, UI.numT(`${r}:costeHora`, m.costeHora, {ancho:"70px", re:true}),
        `${est(m.itv)}<br>${UI.fechaT(`${r}:itv`, m.itv)}`, `${est(m.revision)}<br>${UI.fechaT(`${r}:revision`, m.revision)}`, `${est(m.seguro)}<br>${UI.fechaT(`${r}:seguro`, m.seguro)}`, `${fNum(hh, 0)} h · ${fEur0(hh * num(m.costeHora))}`, UI.quitar("maq-quitar", m.id)]; });
    const ult = [...D.usos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 10);
    const ro = soloLectura ? " disabled" : "";
    return UI.cabecera("Maquinaria y vehículos", "Maquinaria y vehículos", "Lo que cuesta cada máquina en cada obra y todo lo que les vence: ITV, revisiones y seguros.", UI.btn("Nueva máquina o vehículo", "maq-nueva", {icono:"plus"}))
      + UI.pregunta("¿Qué máquinas tienen algo pendiente?", (() => { const p = D.maquinas.filter(m => [m.itv, m.revision, m.seguro].some(f => f && f <= sumaDias(h, 30))); return p.length ? `<strong>${p.map(m => esc(m.nombre)).join(", ")}</strong> ${p.length === 1 ? "tiene" : "tienen"} la ITV, la revisión o el seguro caducado o a punto de caducar.` : "Ninguna: todas tienen la ITV, la revisión y el seguro al día."; })())
      + `<div class="bloques">`
      + UI.caja("Tus máquinas y vehículos", UI.tabla([{t:"Máquina o vehículo"},{t:"Coste por hora (€)", num:true},{t:"ITV"},{t:"Revisión"},{t:"Seguro"},{t:"Uso en 90 días", num:true},{t:""}], filas, {vacio:"Sin máquinas todavía."}),
          {completo:true, nota:"El coste por hora de una máquina propia incluye su amortización, su seguro y su mantenimiento: es lo que se carga a la obra cuando la usas. Los alquileres se apuntan en Compras."})
      + UI.caja("Apuntar uso en obra", `<div class="form-g form-parte">
          <div class="fcampo"><label>Día</label><div class="fcampo-in"><input class="campo" type="date" data-uso="fecha" value="${uso.fecha}"${ro}></div></div>
          <div class="fcampo ancho2"><label>Máquina</label><div class="fcampo-in"><select class="campo" data-uso="maquina"${ro}>${D.maquinas.map(m => `<option value="${m.id}" ${m.id === uso.maquina ? "selected" : ""}>${esc(m.nombre)}</option>`).join("")}</select></div></div>
          <div class="fcampo ancho2"><label>Obra</label><div class="fcampo-in"><select class="campo" data-uso="obra"${ro}>${opObras().map(([v, t]) => `<option value="${v}" ${v === uso.obra ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div></div>
          <div class="fcampo"><label>Horas</label><div class="fcampo-in"><input class="campo dcha num" data-uso="horas" inputmode="decimal" value="${esc(uso.horas)}"${ro}></div></div></div>
          <div class="fila-btns" style="margin-top:12px">${UI.btn("Apuntar", "uso-guardar", {icono:"check"})}</div>`, {completo:true})
      + UI.caja("Últimos usos", UI.tabla([{t:"Día"},{t:"Máquina"},{t:"Obra"},{t:"Horas", num:true},{t:"Coste", num:true},{t:""}], ult.map(u => [fFecha(u.fecha), esc(maq(u.maquina)?.nombre || "—"), esc(corto(nomObra(u.obra), 40)), fNum(num(u.horas), 1), fEur0(num(u.horas) * num(maq(u.maquina)?.costeHora)), UI.quitar("uso-quitar", u.id)]), {vacio:"Sin usos apuntados."}), {completo:true})
      + `</div>`;
  },
  acciones:{
    "maq-nueva"(){ D.maquinas.push({id:uid(), nombre:"", tipo:"propia", costeHora:"", itv:"", revision:"", seguro:"", nota:""}); guardar(); pintar(); },
    async "maq-quitar"(el){ if (D.usos.some(u => u.maquina === el.dataset.id) && !await confirmar("Esta máquina tiene usos apuntados en obras. ¿Quitarla igualmente?")) return; D.maquinas = D.maquinas.filter(m => m.id !== el.dataset.id); D.usos = D.usos.filter(u => u.maquina !== el.dataset.id); guardar(); pintar(); },
    "uso-guardar"(){ if (!uso.maquina || !uso.obra || !(num(uso.horas) > 0)) return avisar("Elige máquina y obra y pon las horas."); D.usos.push({id:uid(), fecha:uso.fecha, maquina:uso.maquina, obra:uso.obra, horas:num(uso.horas)}); uso.horas = ""; guardar(); pintar(); },
    "uso-quitar"(el){ D.usos = D.usos.filter(u => u.id !== el.dataset.id); guardar(); pintar(); }
  }
};
document.addEventListener("input", e => { const el = e.target; if (uso && el.dataset.uso && el.tagName !== "SELECT") uso[el.dataset.uso] = el.value; });
document.addEventListener("change", e => { const el = e.target; if (uso && el.dataset.uso) uso[el.dataset.uso] = el.value; });
