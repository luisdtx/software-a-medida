/* ===== Ficha de cliente y de proveedor ===== */
let cartaVer = false;
REINICIAR.push(() => { cartaVer = false; });
MOD.ficha = {
  render(){
    if (fichaTipo === "proveedor") return this.proveedor(prov(fichaId));
    return this.cliente(cli(fichaId));
  },
  volver(){ return `<button class="btn-sec btn-peq" type="button" data-accion="ficha-volver">${ico("chevron-right")}Volver</button>`; },
  cliente(c){
    if (!c) return UI.cabecera("Clientes", "Cliente no encontrado", "", this.volver());
    const r = riesgoCliente(c.id), h = hoy(), tipo = (TIPOS_CLIENTE.find(t => t[0] === c.tipo) || [0, ""])[1];
    const ps = D.presupuestos.filter(p => p.cliente === c.id), dec = ps.filter(p => ["aceptado","rechazado"].includes(p.estado)), ac = dec.filter(p => p.estado === "aceptado");
    const ids = new Set(r.obras.map(o => o.id)), pend = D.facturas.filter(f => ids.has(f.obra) && !f.cobrado).sort((a, b) => a.vence.localeCompare(b.vence));
    const dp = num(c.diasPago) || 30, tarde = isFinite(r.diasReales) && r.diasReales > dp + 10;
    const frase = !r.obras.length && !ps.length ? "Todavía no hay obras ni presupuestos con este cliente."
      : `Ahora mismo tienes <strong>${fEur0(r.exposicion)}</strong> en juego con este cliente: ${fEur0(r.debe)} facturados sin cobrar${r.vencido ? ` (<strong class="t-baja">${fEur0(r.vencido)} vencidos</strong>)` : ""} y ${fEur0(r.sinFacturar)} de obra hecha sin facturar.`
        + (isFinite(r.diasReales) ? ` Te paga de media a los <strong>${fNum(r.diasReales, 0)} días</strong>${tarde ? `, no a los ${dp} que acordasteis` : ""}.` : "");
    const filasO = r.obras.map(o => { const k = calcObra(o); return [`<a href="#" data-accion="abrir-obra" data-id="${o.id}"><strong>${esc(corto(o.nombre, 44))}</strong></a><span class="sub">${esc(o.codigo || "")}</span>`, estadoObra(o.estado), fEur0(k.ventaTot), fPct(k.margenFinPct), fEur0(k.pendienteCobro)]; });
    const filasP = pend.map(f => [esc(nomObra(f.obra)), esc(f.concepto), fFecha(f.fecha), fFecha(f.vence), fEur(tFac(f).total), f.vence < h ? UI.estado("alto", `Vencida hace ${pl(Math.round((deIso(h) - deIso(f.vence)) / 864e5), "día")}`) : UI.estado("info", "Pendiente")]);
    const filasPr = ps.sort((a, b) => b.fecha.localeCompare(a.fecha)).map(p => [`<a href="#" data-accion="ficha-presu" data-id="${p.id}">${esc(corto(p.nombre || p.codigo, 44))}</a>`, fFecha(p.fecha), (ESTADOS_PRESU.find(e => e[0] === p.estado) || [0, p.estado])[1], fEur0(calcPresu(p).base)]);
    const q = `clientes:${c.id}`;
    return UI.cabecera("Clientes", esc(c.nombre || "Cliente sin nombre"), `${tipo}${c.nif ? ` · NIF ${esc(c.nif)}` : ""}${c.telefono ? ` · ${esc(c.telefono)}` : ""}`, this.volver())
      + UI.pregunta("¿Cuánto me juego con este cliente?", frase)
      + `<div class="kpis">${UI.kpi({etq:"En juego ahora", val:fEur0(r.exposicion), per:"Sin cobrar + hecho sin facturar", mal:r.vencido > 0})}${UI.kpi({etq:"Te paga a", val:isFinite(r.diasReales) ? `${fNum(r.diasReales, 0)} días` : "—", per:`Acordado: ${dp} días`, mal:tarde})}${UI.kpi({etq:"Margen de sus obras", val:fPct(r.margenPct), per:`${pl(r.obras.length, "obra")} · ${fEur0(r.venta)}`})}${UI.kpi({etq:"Presupuestos que te acepta", val:dec.length ? fPct(ac.length / dec.length, 0) : "—", per:`${ac.length} de ${dec.length}`})}</div>`
      + `<div class="bloques">`
      + UI.caja("Facturas sin cobrar", UI.tabla([{t:"Obra"},{t:"Concepto"},{t:"Fecha"},{t:"Vence"},{t:"Con IVA", num:true},{t:"Estado"}], filasP, {vacio:"No te debe nada."})
          + (r.vencido ? `<div class="fila-btns" style="margin-top:12px">${UI.btn("Preparar carta de reclamación", "carta-ver", {icono:"file-text"})}</div>` : ""), {completo:true})
      + (cartaVer && r.vencido ? this.carta(c, pend.filter(f => f.vence < h)) : "")
      + UI.caja("Sus obras", UI.tabla([{t:"Obra"},{t:"Estado"},{t:"Importe", num:true},{t:"Margen al terminar", num:true},{t:"Pendiente de cobro", num:true}], filasO, {vacio:"Sin obras."}), {completo:true})
      + UI.caja("Sus presupuestos", UI.tabla([{t:"Presupuesto"},{t:"Fecha"},{t:"Estado"},{t:"Importe", num:true}], filasPr, {vacio:"Sin presupuestos."}), {completo:true})
      + UI.caja("Datos del cliente", `<div class="form-g form-obra">${UI.texto("Nombre", `${q}:nombre`, c.nombre, {ancho2:true})}${UI.texto("NIF", `${q}:nif`, c.nif)}${UI.texto("Teléfono", `${q}:telefono`, c.telefono)}${UI.texto("Email", `${q}:email`, c.email)}${UI.texto("Dirección", `${q}:direccion`, c.direccion, {ancho2:true})}${UI.campo("Paga a", `${q}:diasPago`, c.diasPago, {sufijo:"días"})}${camposPropios("clientes", c, q)}</div>`, {completo:true})
      + `</div>`;
  },
  carta(c, vencidas){
    const tot = sum(vencidas, f => tFac(f).total), a = D.ajustes, empresa = !["particular"].includes(c.tipo);
    const doc = `<div class="presu" id="carta-doc">${cabDoc("Reclamación de facturas pendientes", `${fFechaLarga(hoy())} de ${hoy().slice(0, 4)}`)}
      <p><strong>${esc(c.nombre)}</strong>${c.nif ? `<br>NIF ${esc(c.nif)}` : ""}${c.direccion ? `<br>${esc(c.direccion)}` : ""}</p>
      <p>Estimado cliente:</p>
      <p>Según nuestros registros, a fecha de hoy están pendientes de pago las siguientes facturas, ya vencidas:</p>
      <table class="presu-tabla"><thead><tr><th>Obra</th><th>Concepto</th><th>Fecha</th><th>Vencimiento</th><th class="dcha">Importe</th></tr></thead><tbody>
        ${vencidas.map(f => `<tr><td>${esc(nomObra(f.obra))}</td><td>${esc(f.concepto)}</td><td>${fFecha(f.fecha)}</td><td>${fFecha(f.vence)}</td><td class="dcha num">${fEur(tFac(f).total)}</td></tr>`).join("")}
        <tr><td colspan="4"><strong>Total pendiente</strong></td><td class="dcha num"><strong>${fEur(tot)}</strong></td></tr></tbody></table>
      <p>Le rogamos que realice el pago en un plazo de 10 días desde la recepción de esta carta. Si ya lo ha hecho, le pedimos disculpas y le agradeceríamos que nos envíe el justificante.</p>
      ${empresa ? `<p>Le recordamos que, en operaciones entre empresas, la Ley 3/2004 de lucha contra la morosidad permite reclamar intereses de demora y una compensación por los costes de cobro.</p>` : ""}
      <p>Quedamos a su disposición para cualquier aclaración${a.telefono ? ` en el ${esc(a.telefono)}` : ""}${a.email ? ` o en ${esc(a.email)}` : ""}.</p>
      <p>Atentamente,</p><p style="margin-top:40px">${esc(a.negocio || "La empresa")}</p>${pieDoc()}</div>`;
    return UI.caja("Carta de reclamación", doc + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Imprimir o guardar en PDF", "carta-imprimir", {icono:"printer"})}${UI.btn("Cerrar", "carta-cerrar", {sec:true})}</div>`,
      {completo:true, id:"carta-caja", nota:"Modelo orientativo. Para una reclamación formal (burofax, monitorio), consulta con tu abogado o gestoría."});
  },
  proveedor(p){
    if (!p) return UI.cabecera("Proveedores", "Proveedor no encontrado", "", this.volver());
    const h = hoy(), año = h.slice(0, 4), cs = D.costes.filter(c => c.proveedor === p.id), pend = cs.filter(c => !c.pagado).sort((a, b) => (a.vence || "").localeCompare(b.vence || ""));
    const delAño = cs.filter(c => c.fecha.startsWith(año)), subs = D.subcontratos.filter(s => s.proveedor === p.id);
    const porObra = {}; cs.forEach(c => { porObra[c.obra] = (porObra[c.obra] || 0) + num(c.importe); });
    const tipo = (TIPOS_COSTE.find(t => t[0] === p.tipo) || [0, ""])[1], q = `proveedores:${p.id}`;
    const filasP = pend.map(c => [fFecha(c.fecha), esc(corto(c.concepto, 40)), esc(corto(nomObra(c.obra), 34)), fFecha(c.vence), fEur(conIva(c)), c.vence && c.vence < h ? UI.estado("alto", "Vencido") : UI.estado("info", "Pendiente")]);
    return UI.cabecera("Proveedores", esc(p.nombre || "Proveedor sin nombre"), `${tipo}${p.telefono ? ` · ${esc(p.telefono)}` : ""}`, this.volver())
      + UI.pregunta("¿Cuánto le compro y cuánto le debo?", cs.length ? `Este año le has comprado <strong>${fEur0(sum(delAño, c => num(c.importe)))}</strong> sin IVA en ${pl(new Set(delAño.map(c => c.obra)).size, "obra")}. Le debes <strong>${fEur0(sum(pend, conIva))}</strong>${pend.some(c => c.vence && c.vence < h) ? `, de los que <strong class="t-baja">${fEur0(sum(pend.filter(c => c.vence && c.vence < h), conIva))}</strong> ya han vencido` : ""}.` : "Todavía no le has comprado nada.")
      + `<div class="kpis">${UI.kpi({etq:`Comprado en ${año}`, val:fEur0(sum(delAño, c => num(c.importe))), per:"Sin IVA"})}${UI.kpi({etq:"Le debes", val:fEur0(sum(pend, conIva)), per:pl(pend.length, "factura"), mal:pend.some(c => c.vence && c.vence < h)})}${UI.kpi({etq:"Contratos de subcontrata", val:String(subs.length), per:fEur0(sum(subs, s => num(s.importe)))})}${UI.kpi({etq:"Le pagas a", val:`${num(p.diasPago) || 0} días`, per:"Lo acordado"})}</div>`
      + `<div class="bloques">`
      + UI.caja("Pendiente de pagarle", UI.tabla([{t:"Fecha"},{t:"Concepto"},{t:"Obra"},{t:"Vence"},{t:"Con IVA", num:true},{t:"Estado"}], filasP, {vacio:"No le debes nada."}), {completo:true})
      + UI.caja("Lo que le compras por obra", G.barrasH(Object.entries(porObra).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([o, v]) => ({etq:corto(nomObra(o), 40), val:v}))), {completo:true})
      + UI.caja("Datos del proveedor", `<div class="form-g form-obra">${UI.texto("Nombre", `${q}:nombre`, p.nombre, {ancho2:true})}${UI.texto("Teléfono", `${q}:telefono`, p.telefono)}${UI.campo("Les pagas a", `${q}:diasPago`, p.diasPago, {sufijo:"días"})}
          <div class="fcampo"><label>IVA habitual</label><div class="fcampo-in">${UI.sel(`${q}:iva`, String(p.iva ?? 21), IVAS)}</div></div></div>`, {completo:true, nota:"El IVA habitual se pone solo al apuntar una compra de este proveedor. Con subcontratas de obra suele ser inversión del sujeto pasivo."})
      + `</div>`;
  },
  acciones:{
    "ficha-volver"(){ if (HIST.length) return navAtras(); fichaTipo = fichaId = null; cartaVer = false; ir(fichaVolver && fichaVolver !== "ficha" ? fichaVolver : "panel"); },
    "ficha-presu"(el){ presuSel = el.dataset.id; ir("presupuestos"); },
    "carta-ver"(){ cartaVer = true; pintar(); requestAnimationFrame(() => $("#carta-caja")?.scrollIntoView({behavior:"smooth", block:"start"})); },
    "carta-cerrar"(){ cartaVer = false; pintar(); },
    "carta-imprimir"(){ imprimirSolo("#carta-doc"); }
  }
};

/* ===== Buscador de la barra superior ===== */
function buscarTodo(q){
  q = q.trim().toLowerCase(); if (q.length < 2) return [];
  const t = s => String(s || "").toLowerCase().includes(q), R = [];
  D.obras.filter(o => t(o.nombre) || t(o.codigo) || t(o.direccion) || t(nomCli(o.cliente))).slice(0, 6).forEach(o => R.push(["Obras", o.nombre, `${o.codigo || ""} · ${nomCli(o.cliente)}`, `obra:${o.id}`]));
  D.clientes.filter(c => t(c.nombre) || t(c.nif) || t(c.telefono)).slice(0, 5).forEach(c => R.push(["Clientes", c.nombre, c.telefono || c.nif || "", `cliente:${c.id}`]));
  D.proveedores.filter(p => t(p.nombre) || t(p.telefono)).slice(0, 5).forEach(p => R.push(["Proveedores", p.nombre, p.telefono || "", `proveedor:${p.id}`]));
  D.presupuestos.filter(p => t(p.nombre) || t(p.codigo)).slice(0, 5).forEach(p => R.push(["Presupuestos", p.nombre || p.codigo, `${p.codigo} · ${nomCli(p.cliente)}`, `presu:${p.id}`]));
  D.costes.filter(c => t(c.concepto) || t(c.doc)).slice(0, 5).forEach(c => R.push(["Compras", c.concepto, `${fFecha(c.fecha)} · ${nomProv(c.proveedor)} · ${fEur(num(c.importe))}`, `compra:${c.obra}`]));
  return R;
}
function pintarBusqueda(){
  const box = $("#busc-res"), inp = $("#buscar-global"); if (!box || !inp || !D) return;
  const R = buscarTodo(inp.value);
  if (inp.value.trim().length < 2) { box.classList.add("oculto"); box.innerHTML = ""; return; }
  let gr = "", html = "";
  R.forEach(([g, tit, sub, k]) => { if (g !== gr) { html += `<p class="busc-gr">${g}</p>`; gr = g; } html += `<button type="button" data-busc="${esc(k)}">${esc(tit || "Sin nombre")}${sub ? `<small>${esc(sub)}</small>` : ""}</button>`; });
  box.innerHTML = html || `<p class="busc-gr">No hay nada con «${esc(inp.value.trim())}»</p>`; box.classList.remove("oculto");
}
function cerrarBusqueda(){ const b = $("#busc-res"); b?.classList.add("oculto"); }
document.addEventListener("input", e => { if (e.target.id === "buscar-global") pintarBusqueda(); });
document.addEventListener("focusin", e => { if (e.target.id === "buscar-global") pintarBusqueda(); });
document.addEventListener("keydown", e => {
  if (e.target.id === "buscar-global" && e.key === "Enter") { e.preventDefault(); $("#busc-res [data-busc]")?.click(); }
  if (e.key === "Escape") cerrarBusqueda();
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-busc]");
  if (!b) { if (!e.target.closest(".buscador")) cerrarBusqueda(); return; }
  const [tipo, id] = b.dataset.busc.split(":"); cerrarBusqueda(); $("#buscar-global").value = "";
  if (tipo === "obra") { obraSel = id; obraTab = "resumen"; ir("obras"); }
  else if (tipo === "cliente" || tipo === "proveedor") abrirFicha(tipo, id);
  else if (tipo === "presu") { presuSel = id; ir("presupuestos"); }
  else if (tipo === "compra") { obraSel = id; obraTab = "costes"; ir("obras"); }
});
