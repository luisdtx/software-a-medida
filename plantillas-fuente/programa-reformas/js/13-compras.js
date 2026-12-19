/* ===== Compras y pagos: lo que compras para cada obra y lo que tienes que pagar ===== */
let compra = null;
REINICIAR.push(() => { compra = null; });
const compraNueva = () => ({fecha:hoy(), obra:obrasActivas()[0]?.id || "", cap:"", tipo:"mat", proveedor:"", provNuevo:"", concepto:"", doc:"", importe:"", iva:"21", vence:"", pagada:false, pedido:"", lineas:null, leido:false});
/* Líneas leídas de un albarán: cada una con su capítulo y su IVA. Al apuntar, se junta una compra por capítulo e IVA. */
const totalLineas = ls => ({base:sum(ls, l => num(l.importe)), iva:sum(ls, l => num(l.importe) * num(l.iva) / 100)});
function tablaLineas(o, ro){
  const ls = compra.lineas || [], t = totalLineas(ls);
  const opCap = l => `<option value="">General de la obra</option>${(o?.capitulos || []).map(c => `<option value="${c.id}" ${c.id === l.cap ? "selected" : ""}>${esc(corto(c.nombre, 34))}</option>`).join("")}`;
  const filas = ls.map(l => `<div class="lin-fila">
      <div class="lin-desc"><span class="lin-etq">Línea</span><input class="campo" data-cl="${l.id}:desc" aria-label="Línea del albarán" value="${esc(l.desc)}"${ro}>${l.cant ? `<span class="sub">${esc(l.cant)}</span>` : ""}</div>
      <div class="lin-cap"><span class="lin-etq">Capítulo</span><select class="campo" data-cl="${l.id}:cap" aria-label="Capítulo"${ro}>${opCap(l)}</select></div>
      <div class="lin-imp"><span class="lin-etq">Sin IVA (€)</span><input class="campo dcha num" data-cl="${l.id}:importe" aria-label="Importe sin IVA" inputmode="decimal" value="${esc(ec(l.importe))}"${ro}></div>
      <div class="lin-iva"><span class="lin-etq">IVA</span><select class="campo" data-cl="${l.id}:iva" aria-label="IVA"${ro}>${IVAS.map(([v, x]) => `<option value="${v}"${String(l.iva) === v ? " selected" : ""}>${v === "0" ? "0 % (ISP)" : x.replace(" (reducido)", "")}</option>`).join("")}</select></div>
      <div class="lin-x">${UI.quitar("compra-linea-quitar", l.id, "Quitar línea")}</div></div>`).join("");
  return `<div class="lineas-alb"><div class="lin-cab"><span>Línea del albarán</span><span>Capítulo</span><span class="dcha">Sin IVA (€)</span><span>IVA</span><span></span></div>${filas || `<p class="vacio-msg">Sin líneas.</p>`}
    <div class="fila-btns" style="margin-top:10px">${UI.btn("Añadir línea", "compra-linea-nueva", {icono:"plus", sec:true})}<p class="lineas-tot num">Sin IVA <strong>${fEur(t.base)}</strong> · IVA ${fEur(t.iva)} · Total <strong>${fEur(t.base + t.iva)}</strong></p></div></div>`;
}
let compraMsg = "", compraUlt = null, verTodosPend = false;
REINICIAR.push(() => { compraMsg = ""; compraUlt = null; verTodosPend = false; });
MOD.compras = {
  render(){
    compra ||= compraNueva();
    const h = hoy(), m = mesActual(), o = obraP(compra.obra), ro = soloLectura ? " disabled" : "", conLineas = !!compra.lineas?.length;
    const peds = compra.proveedor && compra.proveedor !== "__nuevo" ? D.pedidos.filter(x => x.proveedor === compra.proveedor && (x.estado !== "facturado" || x.id === compra.pedido)) : [];
    const pend = D.costes.filter(c => !c.pagado).sort((a, b) => a.vence.localeCompare(b.vence)), venc = pend.filter(c => c.vence < h);
    const prox = pend.filter(c => c.vence >= h && c.vence <= sumaDias(h, 30));
    const delMes = D.costes.filter(c => mesDe(c.fecha) === m);
    const opT = TIPOS_COSTE.map(([v, t]) => `<option value="${v}" ${v === compra.tipo ? "selected" : ""}>${t}</option>`).join("");
    const form = `<div class="form-g form-compra">
      <div class="fcampo"><label>Fecha</label><div class="fcampo-in"><input class="campo" type="date" data-cs="fecha" value="${compra.fecha}"${ro}></div></div>
      <div class="fcampo ancho2"><label>Obra</label><div class="fcampo-in"><select class="campo" data-cs="obra"${ro}><option value="">Elige la obra…</option>${opObras(false).map(([v, t]) => `<option value="${v}" ${v === compra.obra ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div></div>
      ${conLineas ? "" : `<div class="fcampo"><label>Capítulo</label><div class="fcampo-in"><select class="campo" data-cs="cap"${ro}><option value="">General de la obra</option>${(o?.capitulos || []).map(c => `<option value="${c.id}" ${c.id === compra.cap ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></div></div>`}
      <div class="fcampo"><label>Tipo</label><div class="fcampo-in"><select class="campo" data-cs="tipo"${ro}>${opT}</select></div></div>
      <div class="fcampo ancho2"><label>Proveedor</label><div class="fcampo-in"><select class="campo" data-cs="proveedor"${ro}><option value="">Elige…</option>${compra.provNuevo ? `<option value="__nuevo" ${compra.proveedor === "__nuevo" ? "selected" : ""}>Nuevo: ${esc(compra.provNuevo)}</option>` : ""}${opProv("todos").map(([v, t]) => `<option value="${v}" ${v === compra.proveedor ? "selected" : ""}>${esc(t)}</option>`).join("")}</select><button class="btn-sec btn-peq" type="button" data-accion="prov-nuevo">Nuevo</button></div></div>
      <div class="fcampo ancho2"><label>Concepto</label><div class="fcampo-in"><input class="campo" data-cs="concepto" value="${esc(compra.concepto)}" placeholder="Azulejo, cemento, certificación nº 2…"${ro}></div></div>
      <div class="fcampo"><label>Nº de albarán o factura</label><div class="fcampo-in"><input class="campo" data-cs="doc" value="${esc(compra.doc)}"${ro}></div></div>
      ${conLineas ? "" : `<div class="fcampo"><label>Importe sin IVA</label><div class="fcampo-in"><input class="campo dcha num" data-cs="importe" inputmode="decimal" value="${esc(compra.importe)}"${ro}><span class="sufijo">€</span></div></div>
      <div class="fcampo"><label>IVA</label><div class="fcampo-in"><select class="campo" data-cs="iva"${ro}>${IVAS.map(([v, t]) => `<option value="${v}"${String(compra.iva ?? 21) === v ? " selected" : ""}>${t}</option>`).join("")}</select></div></div>`}
      ${esJefe() ? "" : `<div class="fcampo"><label>Vence el pago</label><div class="fcampo-in"><input class="campo" type="date" data-cs="vence" value="${compra.pagada ? "" : compra.vence}"${compra.pagada ? " disabled" : ""}${ro}></div></div>`}
      ${esJefe() ? "" : `<div class="fcampo"><label>¿Está pagada?</label><div class="fcampo-in"><label class="chk" style="min-height:42px"><input type="checkbox" data-cs="pagada" ${compra.pagada ? "checked" : ""}${ro}> Ya está pagada</label></div></div>`}
      ${peds.length ? `<div class="fcampo ancho2"><label>Es del pedido</label><div class="fcampo-in"><select class="campo" data-cs="pedido"${ro}><option value="">No es de un pedido</option>${peds.map(x => `<option value="${x.id}" ${x.id === compra.pedido ? "selected" : ""}>${esc(corto(x.desc, 40))} · ${fEur0(num(x.importe))}${x.obra !== compra.obra ? ` · ${esc(corto(nomObra(x.obra), 24))}` : ""}</option>`).join("")}</select></div></div>` : ""}</div>
      ${conLineas ? tablaLineas(o, ro) : ""}
      ${esJefe() ? "" : `<p class="caja-nota" style="margin:8px 0 0">${compra.pagada ? "Se apuntará como pagada hoy: cuenta en el coste de la obra pero no en lo que tienes que pagar." : `Si no pones fecha, vencerá a los ${num(prov(compra.proveedor)?.diasPago) || 60} días${compra.proveedor ? `, lo habitual con ${esc(nomProv(compra.proveedor))}` : ""}.`}</p>`}
      <div class="fila-btns" style="margin-top:14px">${compraMsg ? `<p class="nota-ok" style="margin:0">${compraMsg}</p>` : "<span></span>"}<span class="fila-btns" style="margin:0">${compra.leido ? UI.btn("Descartar", "compra-descartar", {sec:true}) : ""}${UI.btn("Apuntar compra", "compra-guardar", {icono:"check"})}</span></div>`;
    const marca = c => c.id === compraUlt ? ' <span class="estado e-info"><i></i>Recién apuntada</span>' : "";
    const filaPend = c => [fFecha(c.vence), esc(nomProv(c.proveedor)), esc(corto(c.concepto, 40)) + marca(c), esc(corto(nomObra(c.obra), 32)), fEur(conIva(c)),
      c.vence < h ? UI.estado("alto", "Vencido") : c.vence <= sumaDias(h, 7) ? UI.estado("medio", "Esta semana") : UI.estado("info", "Pendiente"), `<button class="btn-sec btn-peq" type="button" data-accion="compra-pagada" data-id="${c.id}">Marcar pagado</button>`];
    const pendVer = verTodosPend ? pend : pend.filter((c, i) => i < 25 || c.id === compraUlt);
    const filaUlt = c => [fFecha(c.fecha), esc(nomProv(c.proveedor)), UI.txtT(`costes:${c.id}:concepto`, c.concepto, {ancho:"200px"}) + marca(c), esc(corto(nomObra(c.obra), 30)), nombreTipoCoste(c.tipo), UI.numT(`costes:${c.id}:importe`, c.importe, {re:true}),
      ...(esJefe() ? [] : [c.pagado ? `${UI.estado("ok", "Pagada")} <button class="enlace-btn" type="button" data-accion="compra-no-pagada" data-id="${c.id}">Deshacer</button>` : `${UI.estado(c.vence < h ? "alto" : "info", `Vence ${fFecha(c.vence)}`)} <button class="enlace-btn" type="button" data-accion="compra-pagada" data-id="${c.id}">Marcar pagada</button>`]), UI.quitar("compra-quitar", c.id)];
    const ult = [...D.costes].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 15);
    const año = h.slice(0, 4), porProv = {}; D.costes.filter(c => c.fecha.startsWith(año)).forEach(c => { porProv[c.proveedor] = (porProv[c.proveedor] || 0) + num(c.importe); });
    return UI.cabecera("Compras y pagos", "Compras y pagos", (esJefe() ? "Cada albarán, cargado a su obra y a su capítulo. Los pagos los lleva la oficina." : "Cada albarán y cada factura de proveedor, cargados a su obra. Y lo que tienes que pagar y cuándo."), botonFoto("compra", "Albarán con foto") + UI.btn("Exportar", "exportar", {icono:"download", sec:true}))
      + (esJefe() ? "" : UI.pregunta("¿Qué tengo que pagar este mes?", pend.length ? `Tienes <strong>${fEur0(sum(pend, c => conIva(c)))}</strong> pendientes de pagar a proveedores${venc.length ? `, de los que <strong>${fEur0(sum(venc, c => num(c.importe) * 1.21))}</strong> ya han vencido` : ""}. En los próximos 30 días vencen ${fEur0(sum(prox, c => num(c.importe) * 1.21))}.` : "No tienes nada pendiente de pagar."))
      + (esJefe() ? "" : `<div class="kpis">${UI.kpi({etq:`Comprado en ${nombreMes(m).toLowerCase()}`, val:fEur0(sum(delMes, c => num(c.importe))), per:"Sin IVA, cargado a obras"})}${UI.kpi({etq:"Pendiente de pagar", val:fEur0(sum(pend, c => conIva(c))), per:"Con IVA"})}${UI.kpi({etq:"Vencido", val:fEur0(sum(venc, c => num(c.importe) * 1.21)), per:`${venc.length} ${venc.length === 1 ? "factura" : "facturas"}`, mal:venc.length > 0})}${UI.kpi({etq:"Vence en 30 días", val:fEur0(sum(prox, c => num(c.importe) * 1.21)), per:`${prox.length} ${prox.length === 1 ? "factura" : "facturas"}`})}</div>`)
      + `<div class="bloques">`
      + UI.caja("Apuntar una compra", panelLectura("compras") + form, {completo:true, id:"compra-form", derecha:botonFoto("compra", "Hacer foto", {sec:true}),
          nota:"Carga cada compra a su obra (y a su capítulo si puedes): así sabes lo que cuesta de verdad cada obra. Con «Albarán con foto» el programa lee el albarán o la factura y tú lo revisas antes de apuntarlo; la foto no se guarda."})
      + (esJefe() ? "" : UI.caja(`Pagos pendientes (${pend.length})`, UI.tabla([{t:"Vence"},{t:"Proveedor"},{t:"Concepto"},{t:"Obra"},{t:"Con IVA", num:true},{t:"Estado"},{t:""}], pendVer.map(filaPend), {vacio:"Nada pendiente de pagar."})
        + (pend.length > pendVer.length || verTodosPend ? `<div class="fila-btns"><span class="caja-nota">${verTodosPend ? "" : `Hay ${pl(pend.length - pendVer.length, "pago")} más que vencen después.`}</span><button class="btn-sec btn-peq" type="button" data-accion="pend-todos">${verTodosPend ? "Ver menos" : `Ver los ${pend.length} pendientes`}</button></div>` : ""),
        {completo:true, nota:`Con el IVA de cada compra. En subcontratas de obra con inversión del sujeto pasivo, el IVA es 0: lo declaras tú.${activo("tesoreria") && !soloLectura ? ` ¿Ya los has pagado? <a href="#" data-ir="tesoreria">Sube el extracto del banco en Tesorería</a> y se marcan de una vez.` : ""}`}))
      + UI.caja("Últimas compras", UI.tabla([{t:"Fecha"},{t:"Proveedor"},{t:"Concepto"},{t:"Obra"},{t:"Tipo"},{t:"Sin IVA (€)", num:true},...(esJefe() ? [] : [{t:"Pago"}]),{t:""}], ult.map(filaUlt), {vacio:"Sin compras todavía."}), {completo:true})
      + (esJefe() ? "" : UI.caja(`A quién compras (${año})`, G.barrasH(Object.entries(porProv).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([p, v]) => ({etq:nomProv(p), val:v}))), {nota:"Sin IVA. Los proveedores a los que más compras son los primeros a los que pedir mejor precio."}))
      + `</div>`;
  },
  acciones:{
    async "prov-nuevo"(){ const p = await nuevoProveedor(compra.tipo === "sub" ? "sub" : compra.tipo === "maq" ? "maq" : "mat"); if (p) { compra.proveedor = p.id; guardar(); pintar(); } },
    "compra-guardar"(){
      const ls = (compra.lineas || []).filter(l => num(l.importe) !== 0), imp = compra.lineas ? totalLineas(ls).base : num(compra.importe);
      if (!compra.obra) return avisar("Elige la obra."); if (!(imp > 0)) return avisar(compra.lineas ? "Pon el importe de las líneas." : "Pon el importe.");
      if (compra.proveedor === "__nuevo") { const p = {id:uid(), nombre:compra.provNuevo || "Proveedor nuevo", tipo:compra.tipo, telefono:"", diasPago:60}; D.proveedores.push(p); compra.proveedor = p.id; }
      const dp = num(prov(compra.proveedor)?.diasPago) || 60, fecha = compra.fecha || hoy(), vence = compra.vence || sumaDias(fecha, dp), pagado = compra.pagada ? hoy() : false;
      // Una compra por cada capítulo e IVA (un descuento que se queda solo se suma a la más grande)
      let grupos = [];
      if (compra.lineas) { const g = {}; ls.forEach(l => { const k = `${l.cap || ""}|${num(l.iva)}`; (g[k] ||= {cap:l.cap || "", iva:num(l.iva), importe:0, descs:[]}); g[k].importe += num(l.importe); if (l.desc) g[k].descs.push(l.desc); });
        grupos = Object.values(g).sort((a, b) => b.importe - a.importe);
        grupos.filter(x => x.importe <= 0).forEach(x => { grupos[0].importe += x.importe; }); grupos = grupos.filter(x => x.importe > 0); }
      else grupos = [{cap:compra.cap, iva:num(compra.iva ?? 21), importe:imp, descs:[]}];
      const ped = compra.pedido ? porId(D.pedidos, compra.pedido) : null, varios = grupos.length > 1, ids = [];
      grupos.forEach(x => { const concepto = (compra.concepto || (x.descs.length ? corto(x.descs[0], 50) + (x.descs.length > 1 ? ` y ${pl(x.descs.length - 1, "línea")} más` : "") : nombreTipoCoste(compra.tipo))) + (varios ? ` · ${capNombre(obraP(compra.obra), x.cap)}` : "");
        const c = {id:uid(), fecha, obra:compra.obra, cap:x.cap, tipo:compra.tipo, proveedor:compra.proveedor, concepto, doc:compra.doc, importe:redondea(x.importe), iva:x.iva, vence, pagado};
        if (ped) c.pedido = ped.id; D.costes.push(c); ids.push(c.id); });
      compraUlt = ids[0];
      let caro = "";
      if (ped) { ped.estado = "facturado"; ped.coste = ids[0]; if (imp > num(ped.importe) * 1.01) caro = ` Ojo: viene ${fEur(imp - num(ped.importe))} más cara que el pedido; reclámalo al proveedor si no estaba acordado.`; }
      compraMsg = `Apuntad${varios ? `as ${grupos.length} compras (una por capítulo e IVA)` : "a"}: ${fEur(imp)} sin IVA en ${esc(corto(nomObra(compra.obra), 40))}. ${esJefe() ? "La oficina la verá en sus pagos." : pagado ? "Ya pagada." : `Sale en pagos pendientes, vence el ${fFecha(vence)}.`}${ped ? " El pedido queda facturado." : ""}${caro}`;
      compra = {...compraNueva(), obra:compra.obra, tipo:compra.tipo, proveedor:compra.proveedor, fecha:compra.fecha}; lectura = null; guardar(); pintar();
    },
    "compra-descartar"(){ compra = compraNueva(); lectura = null; compraMsg = ""; pintar(); },
    "compra-linea-nueva"(){ (compra.lineas ||= []).push({id:uid(), desc:"", cant:"", importe:"", iva:compra.iva || "21", cap:""}); pintar(); },
    "compra-linea-quitar"(el){ compra.lineas = (compra.lineas || []).filter(l => l.id !== el.dataset.id); if (!compra.lineas.length) compra.lineas = null; pintar(); },
    "compra-pagada"(el){ const c = porId(D.costes, el.dataset.id); c.pagado = hoy(); compraMsg = ""; guardar(); pintar(); },
    "compra-no-pagada"(el){ const c = porId(D.costes, el.dataset.id); c.pagado = false; guardar(); pintar(); },
    "pend-todos"(){ verTodosPend = !verTodosPend; pintar(); },
    async "compra-quitar"(el){ if (!await confirmar("¿Quitar esta compra?")) return; D.costes = D.costes.filter(c => c.id !== el.dataset.id); guardar(); pintar(); }
  },
  exportar(){ const pagos = !esJefe(); csv([["Fecha","Obra","Capítulo","Tipo","Proveedor","Concepto","Documento","Importe sin IVA","IVA %", ...(pagos ? ["Vence","Pagado"] : [])], ...[...D.costes].sort((a, b) => a.fecha.localeCompare(b.fecha)).map(c => [fFecha(c.fecha), nomObra(c.obra), obraP(c.obra) ? capNombre(obraP(c.obra), c.cap) : "", nombreTipoCoste(c.tipo), nomProv(c.proveedor), c.concepto, c.doc, num(c.importe), ivaDe(c), ...(pagos ? [fFecha(c.vence), c.pagado ? "Sí" : "No"] : [])])], "compras"); }
};
document.addEventListener("input", e => { const el = e.target; if (compra && el.dataset.cs && el.tagName !== "SELECT" && el.type !== "checkbox") { compra[el.dataset.cs] = el.value; compraMsg = ""; } });
const lineaDe = el => { const [id, campo] = el.dataset.cl.split(":"); return [(compra?.lineas || []).find(l => l.id === id), campo]; };
document.addEventListener("input", e => { const el = e.target; if (!el.dataset?.cl || el.tagName === "SELECT") return; const [l, campo] = lineaDe(el); if (l) l[campo] = campo === "importe" ? vn(el.value) : el.value; });
document.addEventListener("change", e => { const el = e.target; if (!el.dataset?.cl) return; const [l, campo] = lineaDe(el); if (!l) return; l[campo] = campo === "importe" ? vn(el.value) : el.value; if (campo !== "desc") repintar(); });
document.addEventListener("change", e => { const el = e.target; if (!compra || !el.dataset.cs) return;
  compra[el.dataset.cs] = el.type === "checkbox" ? el.checked : el.value;
  if (el.dataset.cs === "obra") { compra.cap = ""; (compra.lineas || []).forEach(l => { l.cap = ""; }); }
  if (el.dataset.cs === "proveedor") { const pv = prov(el.value); if (pv?.iva !== undefined && pv.iva !== "") compra.iva = String(pv.iva); else if (pv?.tipo === "sub") compra.iva = compra.iva; }
  if (el.dataset.cs === "proveedor" && compra.pedido && porId(D.pedidos, compra.pedido)?.proveedor !== el.value) compra.pedido = "";
  if (["obra","pagada","proveedor","pedido"].includes(el.dataset.cs)) repintar(); });
