/* ===== Mermas ===== */
let merma = {fecha:hoy(), producto:"", cantidad:"", unidad:"ud", coste:"", motivo:MOTIVOS[0]};
MOD.mermas = {
  render(){
    const m = MES, ls = D.mermas.filter(x => mesDe(x.fecha) === m).sort((a,b) => b.fecha.localeCompare(a.fecha));
    const imp = x => num(x.cantidad) * num(x.coste), tot = sum(ls, imp), ventasN = sinIva(sum(ventasMes(m), totalV));
    const agrupa = k => { const mm = new Map(); ls.forEach(x => mm.set(x[k], (mm.get(x[k]) || 0) + imp(x))); return [...mm.entries()].sort((a,b) => b[1]-a[1]).map(([etq,val], i) => ({etq, val, color: i === 0 ? "#B3261E" : "#D6CDBF"})); };
    const dias = m === mesActual() ? Math.max(+hoy().slice(8,10) - 1, 1) : diasDelMes(m);
    const prods = [...new Set(D.mermas.map(x => x.producto))];
    const form = `<div class="form-g form-merma">
      <div class="fcampo"><label>Fecha</label><input class="campo" type="date" data-mer="fecha" value="${merma.fecha}"></div>
      <div class="fcampo"><label>Producto</label><input class="campo" data-mer="producto" list="lista-mer" value="${esc(merma.producto)}" placeholder="Ej. Pan de bocadillo"><datalist id="lista-mer">${prods.map(p => `<option value="${esc(p)}">`).join("")}</datalist></div>
      <div class="fcampo"><label>Cantidad</label><input class="campo dcha num" data-mer="cantidad" value="${ec(merma.cantidad)}" inputmode="decimal"></div>
      <div class="fcampo"><label>Unidad</label><select class="campo" data-mer="unidad">${[["ud","unidades"],["kg","kg"],["l","litros"],["rac","raciones"]].map(([v,t]) => `<option value="${v}" ${v === merma.unidad ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      <div class="fcampo"><label>Coste por unidad (€)</label><input class="campo dcha num" data-mer="coste" value="${ec(merma.coste)}" inputmode="decimal"></div>
      <div class="fcampo"><label>Motivo</label><select class="campo" data-mer="motivo">${MOTIVOS.map(x => `<option ${x === merma.motivo ? "selected" : ""}>${x}</option>`).join("")}</select></div>
    </div><div class="form-pie"><p id="mer-calc" class="num"></p>${UI.btn("Apuntar merma", "mer-guardar")}</div>`;
    return UI.cabecera("Mermas", "Mermas", "Lo que se tira, en euros. Apúntalo en el momento: diez segundos desde el móvil de la cocina.", `${UI.mesSelect(m)}<button class="btn-sec btn-peq" type="button" data-accion="exportar">${ico("download")}Exportar</button>`)
      + `<div class="kpis">${UI.kpi({etq:"Tirado este mes", val:fEur0(tot), per:`${ls.length} apuntes`, mal:tot > 0})}${UI.kpi({etq:"A este ritmo, al año", val:fEur0(tot / dias * 365), per:"Proyección"})}${UI.kpi({etq:"Sobre las ventas", val:fPct(ventasN ? tot / ventasN : NaN), per:"Sin IVA"})}${UI.kpi({etq:"Motivo principal", val:esc(agrupa("motivo")[0]?.etq || "—"), per:"El que más dinero cuesta"})}</div>`
      + `<div class="bloques">`
      + UI.caja("Apuntar una merma", form, {completo:true})
      + UI.caja("Por motivo", ls.length ? G.barrasH(agrupa("motivo"), {fmt:v => fEur(v)}) : `<p class="vacio-msg">Sin mermas este mes.</p>`)
      + UI.caja("Por producto", ls.length ? G.barrasH(agrupa("producto").slice(0, 7), {fmt:v => fEur(v)}) : `<p class="vacio-msg">Sin mermas este mes.</p>`)
      + UI.caja(`Mermas de ${nombreMes(m).toLowerCase()}`, UI.tabla([{t:"Fecha"},{t:"Producto"},{t:"Cantidad", num:true},{t:"Motivo"},{t:"Perdido", num:true},{t:""}],
          ls.map(x => [fFecha(x.fecha), esc(x.producto), `${fNum(num(x.cantidad), 2)} ${x.unidad}`, esc(x.motivo), `<strong>${fEur(imp(x))}</strong>`, `<button class="quitar" type="button" data-accion="mer-borrar" data-id="${x.id}" aria-label="Borrar">${ico("x")}</button>`]), {vacio:"Sin mermas apuntadas este mes."}), {completo:true})
      + `</div>`;
  },
  acciones:{
    "mer-guardar"(){
      if (!merma.producto.trim() || !(num(merma.cantidad) > 0)) { $("#mer-calc").textContent = "Pon el producto y la cantidad."; return; }
      D.mermas.push({id:uid(), fecha:merma.fecha || hoy(), producto:merma.producto.trim(), cantidad:num(merma.cantidad), unidad:merma.unidad, coste:num(merma.coste), motivo:merma.motivo});
      guardar(); MES = mesDe(merma.fecha); merma = {...merma, producto:"", cantidad:"", coste:""}; pintar();
    },
    "mer-borrar"(el){ borrarDe("mermas", el.dataset.id); }
  },
  exportar(){ csv([["Fecha","Producto","Cantidad","Unidad","Coste unidad","Perdido","Motivo"], ...[...D.mermas].sort((a,b) => a.fecha.localeCompare(b.fecha)).map(x => [fFecha(x.fecha), x.producto, num(x.cantidad), x.unidad, num(x.coste), num(x.cantidad) * num(x.coste), x.motivo])], "mermas"); }
};
document.addEventListener("input", e => {
  const el = e.target; if (!el.dataset.mer) return;
  merma[el.dataset.mer] = el.value;
  const v = num(merma.cantidad) * num(merma.coste); const c = $("#mer-calc"); if (c) c.textContent = v > 0 ? `Esto son ${fEur(v)} a la basura.` : "";
});
document.addEventListener("change", e => {
  const el = e.target; if (!el.dataset.mer) return;
  merma[el.dataset.mer] = el.value;
  if (el.dataset.mer === "producto") { const prev = [...D.mermas].reverse().find(x => x.producto.toLowerCase() === el.value.trim().toLowerCase()); if (prev) { merma.unidad = prev.unidad; merma.coste = prev.coste; const u = $('[data-mer="unidad"]'), c = $('[data-mer="coste"]'); if (u) u.value = prev.unidad; if (c && !num(c.value)) c.value = ec(prev.coste); else if (c) merma.coste = c.value; } }
});
