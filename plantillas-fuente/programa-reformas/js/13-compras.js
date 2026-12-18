/* ===== Compras y pagos: lo que compras para cada obra y lo que tienes que pagar ===== */
let compra = null;
REINICIAR.push(() => { compra = null; });
const compraNueva = () => ({fecha:hoy(), obra:obrasActivas()[0]?.id || "", cap:"", tipo:"mat", proveedor:"", concepto:"", doc:"", importe:"", vence:""});
MOD.compras = {
  render(){
    compra ||= compraNueva();
    const h = hoy(), m = mesActual(), o = obraP(compra.obra), ro = soloLectura ? " disabled" : "";
    const pend = D.costes.filter(c => !c.pagado).sort((a, b) => a.vence.localeCompare(b.vence)), venc = pend.filter(c => c.vence < h);
    const prox = pend.filter(c => c.vence >= h && c.vence <= sumaDias(h, 30));
    const delMes = D.costes.filter(c => mesDe(c.fecha) === m);
    const opT = TIPOS_COSTE.map(([v, t]) => `<option value="${v}" ${v === compra.tipo ? "selected" : ""}>${t}</option>`).join("");
    const form = `<div class="form-g form-compra">
      <div class="fcampo"><label>Fecha</label><div class="fcampo-in"><input class="campo" type="date" data-cs="fecha" value="${compra.fecha}"${ro}></div></div>
      <div class="fcampo ancho2"><label>Obra</label><div class="fcampo-in"><select class="campo" data-cs="obra"${ro}><option value="">Elige la obra…</option>${opObras(false).map(([v, t]) => `<option value="${v}" ${v === compra.obra ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div></div>
      <div class="fcampo"><label>Capítulo</label><div class="fcampo-in"><select class="campo" data-cs="cap"${ro}><option value="">General de la obra</option>${(o?.capitulos || []).map(c => `<option value="${c.id}" ${c.id === compra.cap ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></div></div>
      <div class="fcampo"><label>Tipo</label><div class="fcampo-in"><select class="campo" data-cs="tipo"${ro}>${opT}</select></div></div>
      <div class="fcampo ancho2"><label>Proveedor</label><div class="fcampo-in"><select class="campo" data-cs="proveedor"${ro}><option value="">Elige…</option>${opProv("todos").map(([v, t]) => `<option value="${v}" ${v === compra.proveedor ? "selected" : ""}>${esc(t)}</option>`).join("")}</select><button class="btn-sec btn-peq" type="button" data-accion="prov-nuevo">Nuevo</button></div></div>
      <div class="fcampo ancho2"><label>Concepto</label><div class="fcampo-in"><input class="campo" data-cs="concepto" value="${esc(compra.concepto)}" placeholder="Azulejo, cemento, certificación nº 2…"${ro}></div></div>
      <div class="fcampo"><label>Nº de albarán o factura</label><div class="fcampo-in"><input class="campo" data-cs="doc" value="${esc(compra.doc)}"${ro}></div></div>
      <div class="fcampo"><label>Importe sin IVA</label><div class="fcampo-in"><input class="campo dcha num" data-cs="importe" inputmode="decimal" value="${esc(compra.importe)}"${ro}><span class="sufijo">€</span></div></div>
      <div class="fcampo"><label>Vence el pago</label><div class="fcampo-in"><input class="campo" type="date" data-cs="vence" value="${compra.vence}"${ro}></div></div></div>
      <div class="fila-btns" style="margin-top:14px">${UI.btn("Apuntar compra", "compra-guardar", {icono:"check"})}</div>`;
    const filaPend = c => [fFecha(c.vence), esc(nomProv(c.proveedor)), esc(corto(c.concepto, 40)), esc(corto(nomObra(c.obra), 32)), fEur(num(c.importe) * 1.21),
      c.vence < h ? UI.estado("alto", "Vencido") : UI.estado("medio", "Pendiente"), `<button class="btn-sec btn-peq" type="button" data-accion="compra-pagada" data-id="${c.id}">Pagado</button>`];
    const ult = [...D.costes].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 15);
    const año = h.slice(0, 4), porProv = {}; D.costes.filter(c => c.fecha.startsWith(año)).forEach(c => { porProv[c.proveedor] = (porProv[c.proveedor] || 0) + num(c.importe); });
    return UI.cabecera("Compras y pagos", "Compras y pagos", "Cada albarán y cada factura de proveedor, cargados a su obra. Y lo que tienes que pagar y cuándo.", UI.btn("Exportar", "exportar", {icono:"download", sec:true}))
      + UI.pregunta("¿Qué tengo que pagar este mes?", pend.length ? `Tienes <strong>${fEur0(sum(pend, c => num(c.importe) * 1.21))}</strong> pendientes de pagar a proveedores${venc.length ? `, de los que <strong>${fEur0(sum(venc, c => num(c.importe) * 1.21))}</strong> ya han vencido` : ""}. En los próximos 30 días vencen ${fEur0(sum(prox, c => num(c.importe) * 1.21))}.` : "No tienes nada pendiente de pagar.")
      + `<div class="kpis">${UI.kpi({etq:`Comprado en ${nombreMes(m).toLowerCase()}`, val:fEur0(sum(delMes, c => num(c.importe))), per:"Sin IVA, cargado a obras"})}${UI.kpi({etq:"Pendiente de pagar", val:fEur0(sum(pend, c => num(c.importe) * 1.21)), per:"Con IVA"})}${UI.kpi({etq:"Vencido", val:fEur0(sum(venc, c => num(c.importe) * 1.21)), per:`${venc.length} facturas`, mal:venc.length > 0})}${UI.kpi({etq:"Vence en 30 días", val:fEur0(sum(prox, c => num(c.importe) * 1.21)), per:`${prox.length} facturas`})}</div>`
      + `<div class="bloques">`
      + UI.caja("Apuntar una compra", form, {completo:true, nota:"Carga cada compra a su obra (y a su capítulo si puedes): así sabes lo que cuesta de verdad cada obra. En tu programa a medida, el albarán se lee solo con una foto."})
      + UI.caja("Pagos pendientes", UI.tabla([{t:"Vence"},{t:"Proveedor"},{t:"Concepto"},{t:"Obra"},{t:"Con IVA", num:true},{t:"Estado"},{t:""}], pend.slice(0, 20).map(filaPend), {vacio:"Nada pendiente de pagar."}), {completo:true, nota:"Los importes con IVA son aproximados (21 %)."})
      + UI.caja("Últimas compras", UI.tabla([{t:"Fecha"},{t:"Proveedor"},{t:"Concepto"},{t:"Obra"},{t:"Tipo"},{t:"Importe", num:true},{t:""}], ult.map(c => [fFecha(c.fecha), esc(nomProv(c.proveedor)), UI.txtT(`costes:${c.id}:concepto`, c.concepto, {ancho:"200px"}), esc(corto(nomObra(c.obra), 30)), nombreTipoCoste(c.tipo), UI.numT(`costes:${c.id}:importe`, c.importe), UI.quitar("compra-quitar", c.id)]), {vacio:"Sin compras todavía."}), {completo:true})
      + UI.caja(`A quién compras (${año})`, G.barrasH(Object.entries(porProv).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([p, v]) => ({etq:nomProv(p), val:v}))), {nota:"Sin IVA. Los proveedores a los que más compras son los primeros a los que pedir mejor precio."})
      + `</div>`;
  },
  acciones:{
    async "prov-nuevo"(){ const p = await nuevoProveedor(compra.tipo === "sub" ? "sub" : compra.tipo === "maq" ? "maq" : "mat"); if (p) { compra.proveedor = p.id; guardar(); pintar(); } },
    "compra-guardar"(){
      const imp = num(compra.importe);
      if (!compra.obra) return avisar("Elige la obra."); if (!(imp > 0)) return avisar("Pon el importe.");
      const dp = num(prov(compra.proveedor)?.diasPago) || 60;
      D.costes.push({id:uid(), fecha:compra.fecha, obra:compra.obra, cap:compra.cap, tipo:compra.tipo, proveedor:compra.proveedor, concepto:compra.concepto || nombreTipoCoste(compra.tipo), doc:compra.doc, importe:imp, vence:compra.vence || sumaDias(compra.fecha, dp), pagado:false});
      compra = {...compraNueva(), obra:compra.obra, tipo:compra.tipo, proveedor:compra.proveedor, fecha:compra.fecha}; guardar(); pintar();
    },
    "compra-pagada"(el){ const c = porId(D.costes, el.dataset.id); c.pagado = true; guardar(); pintar(); },
    async "compra-quitar"(el){ if (!await confirmar("¿Quitar esta compra?")) return; D.costes = D.costes.filter(c => c.id !== el.dataset.id); guardar(); pintar(); }
  },
  exportar(){ csv([["Fecha","Obra","Capítulo","Tipo","Proveedor","Concepto","Documento","Importe sin IVA","Vence","Pagado"], ...[...D.costes].sort((a, b) => a.fecha.localeCompare(b.fecha)).map(c => [fFecha(c.fecha), nomObra(c.obra), obraP(c.obra) ? capNombre(obraP(c.obra), c.cap) : "", nombreTipoCoste(c.tipo), nomProv(c.proveedor), c.concepto, c.doc, num(c.importe), fFecha(c.vence), c.pagado ? "Sí" : "No"])], "compras"); }
};
document.addEventListener("input", e => { const el = e.target; if (compra && el.dataset.cs && el.tagName !== "SELECT") compra[el.dataset.cs] = el.value; });
document.addEventListener("change", e => { const el = e.target; if (!compra || !el.dataset.cs) return; compra[el.dataset.cs] = el.value; if (el.dataset.cs === "obra") { compra.cap = ""; repintar(); } });
