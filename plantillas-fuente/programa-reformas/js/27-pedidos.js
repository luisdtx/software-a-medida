/* ===== Pedidos y comparativos: lo que pides antes de comprar, lo que ya tienes comprometido en cada obra y qué oferta conviene ===== */
let pedTab = "pedidos", pedNuevo = null, pedImprimir = null;
const pedidoVacio = () => ({fecha:hoy(), obra:obrasActivas()[0]?.id || "", cap:"", tipo:"mat", proveedor:"", desc:"", importe:"", entrega:sumaDias(hoy(), 7)});
REINICIAR.push(() => { pedTab = "pedidos"; pedNuevo = null; pedImprimir = null; });
const ESTADOS_PED = [["pedido","Pedido"],["recibido","Recibido, sin factura"],["facturado","Facturado"]];

MOD.pedidos = {
  render(){
    pedNuevo ||= pedidoVacio();
    const tabs = UI.tabs([["pedidos","Pedidos"],["comparativos","Comparativos de ofertas"],["comprometido","Comprometido por obra"]], pedTab, "ped-tab");
    return UI.cabecera("Pedidos y comparativos", "Pedidos y comparativos", "Lo que has pedido y aún no te han facturado, el coste que ya tienes comprometido en cada obra y la comparación de ofertas antes de comprar o subcontratar.")
      + tabs + (pedTab === "comparativos" ? this.comparativos() : pedTab === "comprometido" ? this.comprometido() : this.pedidos());
  },
  pedidos(){
    const h = hoy(), pend = D.pedidos.filter(p => p.estado !== "facturado"), tarde = pend.filter(p => p.estado === "pedido" && p.entrega && p.entrega < h), o = obraP(pedNuevo.obra);
    const ro = soloLectura ? " disabled" : "";
    const form = `<div class="form-g form-compra">
      <div class="fcampo"><label>Fecha</label><div class="fcampo-in"><input class="campo" type="date" data-pn="fecha" value="${pedNuevo.fecha}"${ro}></div></div>
      <div class="fcampo ancho2"><label>Obra</label><div class="fcampo-in"><select class="campo" data-pn="obra"${ro}><option value="">Elige la obra…</option>${opObras(false).map(([v, t]) => `<option value="${v}" ${v === pedNuevo.obra ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div></div>
      <div class="fcampo"><label>Capítulo</label><div class="fcampo-in"><select class="campo" data-pn="cap"${ro}><option value="">General de la obra</option>${(o?.capitulos || []).map(c => `<option value="${c.id}" ${c.id === pedNuevo.cap ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></div></div>
      <div class="fcampo"><label>Tipo</label><div class="fcampo-in"><select class="campo" data-pn="tipo"${ro}>${TIPOS_COSTE.filter(t => t[0] !== "sub").map(([v, t]) => `<option value="${v}" ${v === pedNuevo.tipo ? "selected" : ""}>${t}</option>`).join("")}</select></div></div>
      <div class="fcampo ancho2"><label>Proveedor</label><div class="fcampo-in"><select class="campo" data-pn="proveedor"${ro}><option value="">Elige…</option>${opProv("todos").map(([v, t]) => `<option value="${v}" ${v === pedNuevo.proveedor ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div></div>
      <div class="fcampo ancho2"><label>Qué pides</label><div class="fcampo-in"><input class="campo" data-pn="desc" value="${esc(pedNuevo.desc)}" placeholder="Hormigón HA-25, 12 m³ para la losa…"${ro}></div></div>
      <div class="fcampo"><label>Importe sin IVA</label><div class="fcampo-in"><input class="campo dcha num" data-pn="importe" inputmode="decimal" value="${esc(pedNuevo.importe)}"${ro}><span class="sufijo">€</span></div></div>
      <div class="fcampo"><label>Entrega prevista</label><div class="fcampo-in"><input class="campo" type="date" data-pn="entrega" value="${pedNuevo.entrega}"${ro}></div></div></div>
      <div class="fila-btns" style="margin-top:14px">${UI.btn("Apuntar pedido", "ped-guardar", {icono:"check"})}</div>`;
    const xs = [...D.pedidos].sort((a, b) => (a.estado === "facturado") - (b.estado === "facturado") || (a.entrega || "").localeCompare(b.entrega || ""));
    const filas = xs.slice(0, 60).map(p => { const r = `pedidos:${p.id}`, t = p.estado === "pedido" && p.entrega && p.entrega < h;
      return [fFecha(p.fecha), `<strong>${esc(corto(p.desc, 46))}</strong><span class="sub">${esc(nombreTipoCoste(p.tipo))}${p.cap ? ` · ${esc(capNombre(obraP(p.obra), p.cap))}` : ""}</span>`, esc(corto(nomObra(p.obra), 30)), esc(nomProv(p.proveedor)),
        fEur0(num(p.importe)), `${t ? UI.estado("alto", "Tarde") + "<br>" : ""}${fFecha(p.entrega)}`,
        p.estado === "facturado" ? UI.estado("ok", "Facturado") : UI.sel(`${r}:estado`, p.estado, ESTADOS_PED.filter(e => e[0] !== "facturado"), {clase:"campo campo-tabla", re:true}),
        `<span class="fila-btns" style="margin:0;flex-wrap:nowrap">${p.estado !== "facturado" ? `<button class="btn-sec btn-peq" type="button" data-accion="ped-factura" data-id="${p.id}">Llegó la factura</button>${botonFoto("pedido:" + p.id, "", {sec:true, peq:true, titulo:"Llegó la factura: hazle una foto"})}` : ""}<button class="btn-sec btn-peq" type="button" data-accion="ped-imprimir" data-id="${p.id}" title="Hoja de pedido para el proveedor">${ico("printer")}</button>${UI.quitar("ped-quitar", p.id)}</span>`]; });
    const resp = !D.pedidos.length ? "Apunta aquí lo que pides antes de que llegue la factura: así sabes cuánto tienes comprometido en cada obra antes de que se convierta en gasto."
      : `Tienes <strong>${pl(pend.length, "pedido")}</strong> sin facturar por <strong>${fEur0(sum(pend, p => num(p.importe)))}</strong>. ${tarde.length ? `<strong class="t-baja">${pl(tarde.length, "pedido")} ${tarde.length === 1 ? "llega" : "llegan"} tarde</strong>: llama al proveedor antes de que pare la obra.` : "Ninguno llega tarde."}`;
    return UI.pregunta("¿Qué tengo pedido y todavía sin facturar?", resp)
      + `<div class="bloques">` + UI.caja("Nuevo pedido", form, {completo:true})
      + UI.caja("Tus pedidos", panelLectura("pedidos") + UI.tabla([{t:"Fecha"},{t:"Qué"},{t:"Obra"},{t:"Proveedor"},{t:"Importe", num:true},{t:"Entrega"},{t:"Estado"},{t:""}], filas, {vacio:"Sin pedidos."}),
          {completo:true, nota:`Cuando llegue la factura, pulsa «Llegó la factura»: se apunta en Compras y pagos con su vencimiento y te avisa si viene más cara que el pedido.${soloLectura ? "" : " Con el botón de la cámara, el programa lee la factura y tú la revisas antes de apuntarla."}`})
      + this.hojaPedido() + `</div>`;
  },
  hojaPedido(){
    const p = pedImprimir && porId(D.pedidos, pedImprimir); if (!p) return "";
    const o = obraP(p.obra), pv = prov(p.proveedor);
    return `<div class="solo-imp se-imprime-hoja" id="hoja-pedido"><div class="presu">${cabDoc(`Pedido a ${esc(pv?.nombre || "proveedor")}`, `Fecha: ${fFecha(p.fecha)}`)}
      <p><strong>Obra:</strong> ${esc(o?.nombre || "")}${o?.direccion ? `<br><strong>Entregar en:</strong> ${esc(o.direccion)}` : ""}<br><strong>Entrega:</strong> ${p.entrega ? fFechaLarga(p.entrega) + " de " + p.entrega.slice(0, 4) : "a convenir"}</p>
      <table class="presu-tabla"><thead><tr><th>Concepto</th><th class="dcha">Importe sin IVA</th></tr></thead><tbody><tr><td>${esc(p.desc)}</td><td class="dcha num">${fEur(num(p.importe))}</td></tr></tbody></table>
      <p class="presu-nota">Indicad este pedido en el albarán y en la factura. Cualquier cambio de precio o de plazo, confirmadlo antes de servir.</p><div class="firmas"><p>Conforme, el proveedor</p><p>La empresa</p></div>${pieDoc()}</div></div>`;
  },
  comparativos(){
    const cs = [...D.comparativos].sort((a, b) => (a.estado === "adjudicado") - (b.estado === "adjudicado") || b.fecha.localeCompare(a.fecha));
    const ahorro = sum(D.comparativos.filter(c => c.estado === "adjudicado"), c => { const os = c.ofertas.filter(x => num(x.importe) > 0).map(x => num(x.importe)); const el = porId(c.ofertas, c.elegida); return os.length > 1 && el ? Math.max(...os) - num(el.importe) : 0; });
    const cajas = cs.map(c => { const r = `comparativos:${c.id}`, o = obraP(c.obra), pres = presupuestadoCap(c.obra, c.cap, c.tipo), validas = c.ofertas.filter(x => num(x.importe) > 0), barata = validas.sort((a, b) => num(a.importe) - num(b.importe))[0];
      const filas = c.ofertas.map(x => { const q = `${r}:ofertas:${x.id}`, d = isFinite(pres) && pres > 0 ? num(x.importe) - pres : NaN, el = c.elegida === x.id;
        return [`${UI.sel(`${q}:proveedor`, x.proveedor, opProv(c.tipo === "sub" ? "sub" : "todos"), {clase:"campo campo-tabla", ancho:"200px", vacio:"Elige…"})}${el ? `<br>${UI.estado("ok", "Elegida")}` : x === barata && validas.length > 1 ? `<br>${UI.estado("info", "La más barata")}` : ""}`,
          UI.numT(`${q}:importe`, x.importe, {ancho:"90px", re:true}), isFinite(d) && num(x.importe) ? `<span class="${d > 0 ? "t-baja" : "t-sube"}">${d > 0 ? "+" : ""}${fEur0(d)}</span>` : "—",
          UI.txtT(`${q}:plazo`, x.plazo, {ancho:"110px"}), UI.txtT(`${q}:nota`, x.nota, {ancho:"200px"}),
          `<span class="fila-btns" style="margin:0;flex-wrap:nowrap">${c.estado !== "adjudicado" && x.proveedor && num(x.importe) ? `<button class="btn-sec btn-peq" type="button" data-accion="comp-adjudicar" data-id="${c.id}:${x.id}">Elegir</button>` : ""}${c.estado !== "adjudicado" ? UI.quitar("comp-oferta-quitar", `${c.id}:${x.id}`) : ""}</span>`]; });
      const resumen = !validas.length ? "Añade las ofertas que te han pasado." : isFinite(pres) && pres > 0
        ? `Tenías presupuestados <strong>${fEur0(pres)}</strong>. La más barata, ${esc(nomProv(barata.proveedor))}, sale por <strong>${fEur0(num(barata.importe))}</strong>: ${num(barata.importe) <= pres ? `<span class="t-sube">${fEur0(pres - num(barata.importe))} por debajo</span>` : `<span class="t-baja">${fEur0(num(barata.importe) - pres)} por encima de lo presupuestado</span>`}.`
        : `La más barata es ${esc(nomProv(barata.proveedor))}, con <strong>${fEur0(num(barata.importe))}</strong>. Elige un capítulo para compararla con lo presupuestado.`;
      return UI.caja(`${esc(c.desc || "Comparativo sin nombre")}`, `<div class="form-g form-obra" style="margin-bottom:12px">${UI.texto("Qué se compra o se contrata", `${r}:desc`, c.desc, {ancho2:true})}
          <div class="fcampo"><label>Obra</label><div class="fcampo-in">${UI.sel(`${r}:obra`, c.obra, opObras(false), {re:true})}</div></div>
          <div class="fcampo"><label>Capítulo</label><div class="fcampo-in">${UI.sel(`${r}:cap`, c.cap || "", (o?.capitulos || []).map(k => [k.id, k.nombre]), {vacio:"Sin capítulo", re:true})}</div></div>
          <div class="fcampo"><label>Es</label><div class="fcampo-in">${UI.sel(`${r}:tipo`, c.tipo, [["mat","Material (se hará un pedido)"],["sub","Subcontrata (se hará un contrato)"],["maq","Alquiler de maquinaria"]], {re:true})}</div></div></div>
        <p class="caja-frase">${resumen}</p>
        ${UI.tabla([{t:"Proveedor"},{t:"Oferta sin IVA", num:true},{t:"Frente a lo presupuestado", num:true},{t:"Plazo"},{t:"Notas"},{t:""}], filas, {vacio:"Sin ofertas."})}
        <div class="fila-btns" style="margin-top:10px">${c.estado !== "adjudicado" ? UI.btn("Añadir oferta", "comp-oferta-nueva", {icono:"plus", sec:true, extra:`data-id="${c.id}"`}) : ""}${UI.btn("Quitar comparativo", "comp-quitar", {sec:true, extra:`data-id="${c.id}"`})}</div>`,
        {completo:true, derecha:c.estado === "adjudicado" ? UI.estado("ok", `Elegida: ${esc(nomProv(porId(c.ofertas, c.elegida)?.proveedor))}`) : UI.estado("medio", `${pl(validas.length, "oferta")}`)}); }).join("");
    return UI.pregunta("¿A quién le compro?", !D.comparativos.length ? "Antes de comprar algo grande o de contratar una subcontrata, apunta aquí las ofertas: verás cuál sale mejor y cuánto se separa de lo que presupuestaste." : `Llevas <strong>${pl(D.comparativos.filter(c => c.estado === "adjudicado").length, "compra")}</strong> decididas con comparativo. Frente a la oferta más cara, te has ahorrado <strong>${fEur0(ahorro)}</strong>.`)
      + `<div class="fila-btns" style="justify-content:flex-start;margin:0 0 14px">${UI.btn("Nuevo comparativo", "comp-nuevo", {icono:"plus"})}</div>`
      + `<div class="bloques">${cajas || UI.caja("", `<p class="vacio-msg">Sin comparativos todavía.</p>`, {completo:true})}</div>`;
  },
  comprometido(){
    const obs = obrasActivas().map(o => ({o, k:comprometidoObra(o)})).sort((a, b) => b.k.pct - a.k.pct);
    const filas = obs.map(({o, k}) => [`<a href="#" data-accion="abrir-obra" data-id="${o.id}"><strong>${esc(corto(o.nombre, 40))}</strong></a>`, fEur0(k.previsto), fEur0(k.real), fEur0(k.pedidos), fEur0(k.subs),
      `<strong>${fEur0(k.total)}</strong> ${UI.barra(k.pct, {mal:k.pct > 1})}`, k.libre >= 0 ? fEur0(k.libre) : `<span class="t-baja">−${fEur0(-k.libre)}</span>`]);
    const pasadas = obs.filter(x => x.k.pct > 1.02);
    return UI.pregunta("¿En qué obra ya he comprometido más de lo que presupuesté?", !obs.length ? "Sin obras en marcha." : pasadas.length ? `En <strong>${pasadas.map(x => esc(corto(x.o.nombre, 34))).join(", ")}</strong>: entre lo gastado, lo pedido y lo contratado ya pasas del coste previsto. Lo sabes ahora, no cuando lleguen las facturas.` : "En ninguna: todas tienen margen por comprometer.")
      + `<div class="bloques">` + UI.caja("Comprometido por obra", UI.tabla([{t:"Obra"},{t:"Coste previsto", num:true},{t:"Gastado", num:true},{t:"Pedidos sin facturar", num:true},{t:"Contratos sin certificar", num:true},{t:"Comprometido"},{t:"Te queda por comprometer", num:true}], filas, {vacio:"Sin obras en marcha."}),
        {completo:true, nota:"Sin IVA. Comprometido = lo que ya has gastado + lo que has pedido y aún no te han facturado + lo que te queda por certificar de cada subcontrata. Es lo que va a costar la obra seguro, aunque todavía no haya llegado la factura."}) + `</div>`;
  },
  acciones:{
    "ped-tab"(el){ pedTab = el.dataset.v; pintar(); },
    "ped-guardar"(){ const p = pedNuevo;
      if (!p.obra || !num(p.importe) || !p.desc.trim()) return avisar("Pon la obra, qué pides y el importe.");
      D.pedidos.unshift({id:uid(), ...p, desc:p.desc.trim(), importe:num(p.importe), estado:"pedido"}); pedNuevo = {...pedidoVacio(), obra:p.obra, proveedor:p.proveedor}; guardar(); pintar(); },
    async "ped-factura"(el){ const p = porId(D.pedidos, el.dataset.id);
      const r = await pedir(`Importe de la factura sin IVA (el pedido era de ${fEur(num(p.importe))}):`, String(p.importe).replace(".", ",")); if (r === null) return;
      const imp = num(r); if (!imp) return avisar("Pon el importe de la factura.");
      const c = {id:uid(), fecha:hoy(), obra:p.obra, cap:p.cap || "", tipo:p.tipo || "mat", proveedor:p.proveedor, concepto:p.desc, doc:"", importe:imp, iva:num(prov(p.proveedor)?.iva ?? 21), vence:sumaDias(hoy(), num(prov(p.proveedor)?.diasPago) || 60), pagado:"", pedido:p.id};
      D.costes.push(c); p.estado = "facturado"; p.coste = c.id; guardar(); pintar();
      if (imp > num(p.importe) * 1.01) avisar(`Ojo: la factura viene ${fEur(imp - num(p.importe))} más cara que el pedido. Reclámalo al proveedor si no estaba acordado.`); },
    "ped-imprimir"(el){ pedImprimir = el.dataset.id; pintar(); requestAnimationFrame(() => imprimirSolo("#hoja-pedido")); },
    async "ped-quitar"(el){ if (!await confirmar("¿Quitar este pedido?")) return; D.pedidos = D.pedidos.filter(p => p.id !== el.dataset.id); guardar(); pintar(); },
    "comp-nuevo"(){ const o = obrasActivas()[0]; D.comparativos.unshift({id:uid(), obra:o?.id || "", cap:"", tipo:"mat", desc:"", fecha:hoy(), estado:"abierto", elegida:"", ofertas:[{id:uid(), proveedor:"", importe:"", plazo:"", nota:""}, {id:uid(), proveedor:"", importe:"", plazo:"", nota:""}]}); guardar(); pintar(); },
    "comp-oferta-nueva"(el){ porId(D.comparativos, el.dataset.id).ofertas.push({id:uid(), proveedor:"", importe:"", plazo:"", nota:""}); guardar(); pintar(); },
    "comp-oferta-quitar"(el){ const [c, x] = el.dataset.id.split(":"), k = porId(D.comparativos, c); k.ofertas = k.ofertas.filter(o => o.id !== x); guardar(); pintar(); },
    async "comp-quitar"(el){ if (!await confirmar("¿Quitar este comparativo?")) return; D.comparativos = D.comparativos.filter(c => c.id !== el.dataset.id); guardar(); pintar(); },
    async "comp-adjudicar"(el){ const [cid, xid] = el.dataset.id.split(":"), c = porId(D.comparativos, cid), x = porId(c.ofertas, xid);
      const que = c.tipo === "sub" ? "Se creará el contrato con esta subcontrata en Subcontratas." : "Se creará el pedido en Pedidos.";
      if (!await confirmar(`Elegir a ${nomProv(x.proveedor)} por ${fEur0(num(x.importe))}. ${que} ¿Seguimos?`)) return;
      c.estado = "adjudicado"; c.elegida = x.id;
      if (c.tipo === "sub") D.subcontratos.unshift({id:uid(), obra:c.obra, proveedor:x.proveedor, trabajo:c.desc, importe:num(x.importe), cap:c.cap || "", retencion:num(D.ajustes.retencion) || 5, rea:"", seguro:"", tc:"", prl:false, nota:`Del comparativo del ${fFecha(c.fecha)}`});
      else D.pedidos.unshift({id:uid(), fecha:hoy(), obra:c.obra, cap:c.cap || "", tipo:c.tipo === "maq" ? "maq" : "mat", proveedor:x.proveedor, desc:c.desc, importe:num(x.importe), entrega:sumaDias(hoy(), 7), estado:"pedido"});
      guardar(); pintar(); }
  }
};
document.addEventListener("input", e => { const el = e.target; if (D && el.dataset?.pn && el.type !== "date" && el.tagName !== "SELECT") pedNuevo[el.dataset.pn] = el.value; });
document.addEventListener("change", e => { const el = e.target; if (!D || !el.dataset?.pn) return; pedNuevo[el.dataset.pn] = el.value;
  if (el.dataset.pn === "obra") { pedNuevo.cap = ""; pintar(); }
  if (el.dataset.pn === "proveedor") { const pv = prov(el.value); if (pv && ["mat","maq","otros"].includes(pv.tipo)) { pedNuevo.tipo = pv.tipo; pintar(); } } });
