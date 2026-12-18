/* ===== Compras y pagos: lo que compras para cada obra y lo que tienes que pagar ===== */
let compra = null;
REINICIAR.push(() => { compra = null; });
const compraNueva = () => ({fecha:hoy(), obra:obrasActivas()[0]?.id || "", cap:"", tipo:"mat", proveedor:"", concepto:"", doc:"", importe:"", iva:"21", vence:"", pagada:false});
let compraMsg = "", compraUlt = null, verTodosPend = false;
REINICIAR.push(() => { compraMsg = ""; compraUlt = null; verTodosPend = false; });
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
      <div class="fcampo"><label>IVA</label><div class="fcampo-in"><select class="campo" data-cs="iva"${ro}>${IVAS.map(([v, t]) => `<option value="${v}"${String(compra.iva ?? 21) === v ? " selected" : ""}>${t}</option>`).join("")}</select></div></div>
      <div class="fcampo"><label>Vence el pago</label><div class="fcampo-in"><input class="campo" type="date" data-cs="vence" value="${compra.pagada ? "" : compra.vence}"${compra.pagada ? " disabled" : ""}${ro}></div></div>
      <div class="fcampo"><label>¿Está pagada?</label><div class="fcampo-in"><label class="chk" style="min-height:42px"><input type="checkbox" data-cs="pagada" ${compra.pagada ? "checked" : ""}${ro}> Ya está pagada</label></div></div></div>
      <p class="caja-nota" style="margin:8px 0 0">${compra.pagada ? "Se apuntará como pagada hoy: cuenta en el coste de la obra pero no en lo que tienes que pagar." : `Si no pones fecha, vencerá a los ${num(prov(compra.proveedor)?.diasPago) || 60} días${compra.proveedor ? `, lo habitual con ${esc(nomProv(compra.proveedor))}` : ""}.`}</p>
      <div class="fila-btns" style="margin-top:14px">${compraMsg ? `<p class="nota-ok" style="margin:0">${compraMsg}</p>` : "<span></span>"}${UI.btn("Apuntar compra", "compra-guardar", {icono:"check"})}</div>`;
    const marca = c => c.id === compraUlt ? ' <span class="estado e-info"><i></i>Recién apuntada</span>' : "";
    const filaPend = c => [fFecha(c.vence), esc(nomProv(c.proveedor)), esc(corto(c.concepto, 40)) + marca(c), esc(corto(nomObra(c.obra), 32)), fEur(conIva(c)),
      c.vence < h ? UI.estado("alto", "Vencido") : c.vence <= sumaDias(h, 7) ? UI.estado("medio", "Esta semana") : UI.estado("info", "Pendiente"), `<button class="btn-sec btn-peq" type="button" data-accion="compra-pagada" data-id="${c.id}">Marcar pagado</button>`];
    const pendVer = verTodosPend ? pend : pend.filter((c, i) => i < 25 || c.id === compraUlt);
    const filaUlt = c => [fFecha(c.fecha), esc(nomProv(c.proveedor)), UI.txtT(`costes:${c.id}:concepto`, c.concepto, {ancho:"200px"}) + marca(c), esc(corto(nomObra(c.obra), 30)), nombreTipoCoste(c.tipo), UI.numT(`costes:${c.id}:importe`, c.importe, {re:true}),
      c.pagado ? `${UI.estado("ok", "Pagada")} <button class="enlace-btn" type="button" data-accion="compra-no-pagada" data-id="${c.id}">Deshacer</button>` : `${UI.estado(c.vence < h ? "alto" : "info", `Vence ${fFecha(c.vence)}`)} <button class="enlace-btn" type="button" data-accion="compra-pagada" data-id="${c.id}">Marcar pagada</button>`, UI.quitar("compra-quitar", c.id)];
    const ult = [...D.costes].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 15);
    const año = h.slice(0, 4), porProv = {}; D.costes.filter(c => c.fecha.startsWith(año)).forEach(c => { porProv[c.proveedor] = (porProv[c.proveedor] || 0) + num(c.importe); });
    return UI.cabecera("Compras y pagos", "Compras y pagos", "Cada albarán y cada factura de proveedor, cargados a su obra. Y lo que tienes que pagar y cuándo.", UI.btn("Exportar", "exportar", {icono:"download", sec:true}))
      + UI.pregunta("¿Qué tengo que pagar este mes?", pend.length ? `Tienes <strong>${fEur0(sum(pend, c => conIva(c)))}</strong> pendientes de pagar a proveedores${venc.length ? `, de los que <strong>${fEur0(sum(venc, c => num(c.importe) * 1.21))}</strong> ya han vencido` : ""}. En los próximos 30 días vencen ${fEur0(sum(prox, c => num(c.importe) * 1.21))}.` : "No tienes nada pendiente de pagar.")
      + `<div class="kpis">${UI.kpi({etq:`Comprado en ${nombreMes(m).toLowerCase()}`, val:fEur0(sum(delMes, c => num(c.importe))), per:"Sin IVA, cargado a obras"})}${UI.kpi({etq:"Pendiente de pagar", val:fEur0(sum(pend, c => conIva(c))), per:"Con IVA"})}${UI.kpi({etq:"Vencido", val:fEur0(sum(venc, c => num(c.importe) * 1.21)), per:`${venc.length} ${venc.length === 1 ? "factura" : "facturas"}`, mal:venc.length > 0})}${UI.kpi({etq:"Vence en 30 días", val:fEur0(sum(prox, c => num(c.importe) * 1.21)), per:`${prox.length} ${prox.length === 1 ? "factura" : "facturas"}`})}</div>`
      + `<div class="bloques">`
      + UI.caja("Apuntar una compra", form, {completo:true, nota:"Carga cada compra a su obra (y a su capítulo si puedes): así sabes lo que cuesta de verdad cada obra. En tu programa a medida, el albarán se lee solo con una foto."})
      + UI.caja(`Pagos pendientes (${pend.length})`, UI.tabla([{t:"Vence"},{t:"Proveedor"},{t:"Concepto"},{t:"Obra"},{t:"Con IVA", num:true},{t:"Estado"},{t:""}], pendVer.map(filaPend), {vacio:"Nada pendiente de pagar."})
        + (pend.length > pendVer.length || verTodosPend ? `<div class="fila-btns"><span class="caja-nota">${verTodosPend ? "" : `Hay ${pl(pend.length - pendVer.length, "pago")} más que vencen después.`}</span><button class="btn-sec btn-peq" type="button" data-accion="pend-todos">${verTodosPend ? "Ver menos" : `Ver los ${pend.length} pendientes`}</button></div>` : ""),
        {completo:true, nota:"Con el IVA de cada compra. En subcontratas de obra con inversión del sujeto pasivo, el IVA es 0: lo declaras tú."})
      + UI.caja("Últimas compras", UI.tabla([{t:"Fecha"},{t:"Proveedor"},{t:"Concepto"},{t:"Obra"},{t:"Tipo"},{t:"Sin IVA (€)", num:true},{t:"Pago"},{t:""}], ult.map(filaUlt), {vacio:"Sin compras todavía."}), {completo:true})
      + UI.caja(`A quién compras (${año})`, G.barrasH(Object.entries(porProv).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([p, v]) => ({etq:nomProv(p), val:v}))), {nota:"Sin IVA. Los proveedores a los que más compras son los primeros a los que pedir mejor precio."})
      + `</div>`;
  },
  acciones:{
    async "prov-nuevo"(){ const p = await nuevoProveedor(compra.tipo === "sub" ? "sub" : compra.tipo === "maq" ? "maq" : "mat"); if (p) { compra.proveedor = p.id; guardar(); pintar(); } },
    "compra-guardar"(){
      const imp = num(compra.importe);
      if (!compra.obra) return avisar("Elige la obra."); if (!(imp > 0)) return avisar("Pon el importe.");
      const dp = num(prov(compra.proveedor)?.diasPago) || 60;
      const c = {id:uid(), fecha:compra.fecha || hoy(), obra:compra.obra, cap:compra.cap, tipo:compra.tipo, proveedor:compra.proveedor, concepto:compra.concepto || nombreTipoCoste(compra.tipo), doc:compra.doc, importe:imp, iva:num(compra.iva ?? 21), vence:compra.vence || sumaDias(compra.fecha || hoy(), dp), pagado:compra.pagada ? hoy() : false};
      D.costes.push(c); compraUlt = c.id;
      compraMsg = `Apuntada: ${fEur(imp)} sin IVA en ${esc(corto(nomObra(c.obra), 40))}. ${c.pagado ? "Ya pagada." : `Sale en pagos pendientes, vence el ${fFecha(c.vence)}.`}`;
      compra = {...compraNueva(), obra:compra.obra, tipo:compra.tipo, proveedor:compra.proveedor, fecha:compra.fecha}; guardar(); pintar();
    },
    "compra-pagada"(el){ const c = porId(D.costes, el.dataset.id); c.pagado = hoy(); compraMsg = ""; guardar(); pintar(); },
    "compra-no-pagada"(el){ const c = porId(D.costes, el.dataset.id); c.pagado = false; guardar(); pintar(); },
    "pend-todos"(){ verTodosPend = !verTodosPend; pintar(); },
    async "compra-quitar"(el){ if (!await confirmar("¿Quitar esta compra?")) return; D.costes = D.costes.filter(c => c.id !== el.dataset.id); guardar(); pintar(); }
  },
  exportar(){ csv([["Fecha","Obra","Capítulo","Tipo","Proveedor","Concepto","Documento","Importe sin IVA","IVA %","Vence","Pagado"], ...[...D.costes].sort((a, b) => a.fecha.localeCompare(b.fecha)).map(c => [fFecha(c.fecha), nomObra(c.obra), obraP(c.obra) ? capNombre(obraP(c.obra), c.cap) : "", nombreTipoCoste(c.tipo), nomProv(c.proveedor), c.concepto, c.doc, num(c.importe), ivaDe(c), fFecha(c.vence), c.pagado ? "Sí" : "No"])], "compras"); }
};
document.addEventListener("input", e => { const el = e.target; if (compra && el.dataset.cs && el.tagName !== "SELECT" && el.type !== "checkbox") { compra[el.dataset.cs] = el.value; compraMsg = ""; } });
document.addEventListener("change", e => { const el = e.target; if (!compra || !el.dataset.cs) return;
  compra[el.dataset.cs] = el.type === "checkbox" ? el.checked : el.value;
  if (el.dataset.cs === "obra") compra.cap = "";
  if (el.dataset.cs === "proveedor") { const pv = prov(el.value); if (pv?.iva !== undefined && pv.iva !== "") compra.iva = String(pv.iva); else if (pv?.tipo === "sub") compra.iva = compra.iva; }
  if (["obra","pagada","proveedor"].includes(el.dataset.cs)) repintar(); });
