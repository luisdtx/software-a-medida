/* ===== Postventa y garantías ===== */
MOD.postventa = {
  render(){
    const h = hoy(), año = h.slice(0, 4);
    const enGar = D.obras.filter(o => ["terminada","cerrada"].includes(o.estado) && o.finReal && o.finReal >= sumaDias(h, -365));
    const ab = D.incidencias.filter(i => i.estado === "abierta"), delAño = D.incidencias.filter(i => i.fecha.startsWith(año));
    const filas = [...D.incidencias].sort((a, b) => (a.estado === "abierta" ? 0 : 1) - (b.estado === "abierta" ? 0 : 1) || b.fecha.localeCompare(a.fecha)).map(i => { const r = `incidencias:${i.id}`, d = Math.round((deIso(h) - deIso(i.fecha)) / 864e5);
      return [UI.fechaT(`${r}:fecha`, i.fecha), UI.sel(`${r}:obra`, i.obra, opObras(false), {clase:"campo campo-tabla", ancho:"200px"}), UI.txtT(`${r}:desc`, i.desc, {ancho:"240px"}), UI.numT(`${r}:coste`, i.coste, {re:true}),
        `${UI.sel(`${r}:estado`, i.estado, [["abierta","Abierta"],["resuelta","Resuelta"]], {clase:"campo campo-tabla"})}${i.estado === "abierta" ? `<br><span class="${d > 7 ? "t-baja" : ""}">Hace ${pl(d, "día")}</span>` : ""}`, UI.quitar("inc-quitar", i.id)]; });
    const porObra = {}; D.incidencias.forEach(i => { porObra[i.obra] = (porObra[i.obra] || 0) + num(i.coste); });
    return UI.cabecera("Postventa y garantías", "Postventa y garantías", "Lo que te piden los clientes después de entregar la obra, cuánto tardas en resolverlo y lo que te cuesta.", UI.btn("Nueva incidencia", "inc-nueva", {icono:"plus"}))
      + UI.pregunta("¿Cuánto me cuestan las garantías?", D.incidencias.length ? `Este año llevas <strong>${delAño.length}</strong> incidencias que te han costado <strong>${fEur0(sum(delAño, i => num(i.coste)))}</strong>. ${ab.length ? `Tienes <strong>${ab.length}</strong> sin resolver: un cliente contento es tu mejor publicidad.` : "No tienes ninguna abierta."}` : "Apunta aquí cada aviso de un cliente después de entregar la obra.")
      + `<div class="kpis">${UI.kpi({etq:"Incidencias abiertas", val:String(ab.length), per:"Sin resolver", mal:ab.some(i => i.fecha <= sumaDias(h, -7))})}${UI.kpi({etq:`Coste en ${año}`, val:fEur0(sum(delAño, i => num(i.coste))), per:`${delAño.length} incidencias`})}${UI.kpi({etq:"Obras en garantía", val:String(enGar.length), per:"Entregadas hace menos de un año"})}</div>`
      + `<div class="bloques">` + UI.caja("Incidencias", UI.tabla([{t:"Fecha"},{t:"Obra"},{t:"Qué pasa"},{t:"Coste (€)", num:true},{t:"Estado"},{t:""}], filas, {vacio:"Sin incidencias."}), {completo:true, nota:"El coste incluye las horas y el material para resolverla. Cuéntalo: es parte de lo que te deja cada obra."})
      + UI.caja("Lo que te ha costado cada obra después de entregarla", G.barrasH(Object.entries(porObra).sort((a, b) => b[1] - a[1]).map(([o, v]) => ({etq:corto(nomObra(o), 40), val:v}))), {completo:true})
      + `</div>`;
  },
  acciones:{
    "inc-nueva"(){ const o = D.obras.find(x => ["terminada","cerrada"].includes(x.estado)) || D.obras[0]; if (!o) return avisar("Primero crea una obra.");
      D.incidencias.push({id:uid(), obra:o.id, fecha:hoy(), desc:"", estado:"abierta", coste:"", nota:""}); guardar(); pintar(); },
    "inc-quitar"(el){ D.incidencias = D.incidencias.filter(i => i.id !== el.dataset.id); guardar(); pintar(); }
  }
};
