/* ===== Subcontratas: contratos, certificado, pagado, retenciones y documentación ===== */
let subSel = null, subCert = {fecha:"", doc:"", importe:"", iva:"0"};
REINICIAR.push(() => { subSel = null; });
document.addEventListener("input", e => { const el = e.target; if (el.dataset?.subcert) subCert[el.dataset.subcert] = el.value; });
document.addEventListener("change", e => { const el = e.target; if (el.dataset?.subcert) subCert[el.dataset.subcert] = el.value; });
MOD.subcontratas = {
  render(){
    const h = hoy();
    const xs = D.subcontratos.map(s => { const k = calcSub(s), cert = k.cert, pag = k.pag;
      const docs = [["rea", s.rea], ["seguro", s.seguro]].map(([k, f]) => !f ? "falta" : f < h ? "caducado" : f <= sumaDias(h, 30) ? "pronto" : "ok");
      const tcOk = s.tc && s.tc >= mesMas(mesActual(), -1);
      const mal = docs.includes("caducado") || docs.includes("falta") || !tcOk || !s.prl;
      return {s, k, cert, pag, ret:k.ret, docs, tcOk, mal, pct:k.pct}; });
    const estD = (st, f) => st === "ok" ? UI.estado("ok", fFecha(f)) : st === "pronto" ? UI.estado("medio", fFecha(f)) : st === "caducado" ? UI.estado("alto", `Caducado ${fFecha(f)}`) : UI.estado("alto", "Falta");
    const filas = xs.map(({s, k, cert, pag, ret, docs, tcOk, pct}) => { const r = `subcontratos:${s.id}`;
      return [`<span class="celda-sub">${UI.sel(`${r}:proveedor`, s.proveedor, opProv("sub"), {clase:"campo campo-tabla", ancho:"175px", vacio:"Elige la subcontrata…"})}<button class="enlace-btn" type="button" data-accion="sub-prov-nuevo" data-id="${s.id}">Nueva</button></span>${UI.sel(`${r}:obra`, s.obra, opObras(false), {clase:"campo campo-tabla", ancho:"175px"})}`, UI.txtT(`${r}:trabajo`, s.trabajo, {ancho:"170px"}) + `<br><button class="enlace-btn" type="button" data-accion="sub-abrir" data-id="${s.id}">${subSel === s.id ? "Abierto abajo" : "Abrir el contrato"}</button>`,
        (s.lineas?.length ? `<strong>${fEur0(k.base)}</strong><span class="sub">Por líneas</span>` : UI.numT(`${r}:importe`, s.importe, {re:true, ancho:"90px"})) + (k.amp ? `<span class="sub">+${fEur0(k.amp)} ampliado</span>` : ""),
        `${fEur0(cert)} ${UI.barra(pct, {mal:pct > 1})}`, isFinite(k.avance) ? `${fPct(k.avance, 0)} hecho<br>${k.exceso > 1 ? UI.estado("alto", "Pasa de lo contratado") : k.adelanto > Math.max(k.contratado * .1, 500) ? UI.estado("medio", `${fEur0(k.adelanto)} por delante`) : UI.estado("ok", "Va con la obra")}` : `<span class="sub">Elige su capítulo en el contrato</span>`,
        fEur0(pag), ret ? fEur0(ret) : "—"]; });
    const filasDoc = xs.map(({s, docs, tcOk}) => { const r = `subcontratos:${s.id}`;
      return [`<strong>${esc(s.proveedor ? nomProv(s.proveedor) : "Sin elegir")}</strong><span class="sub">${esc(corto(nomObra(s.obra), 36))}</span>`, `${estD(docs[0], s.rea)}<br>${UI.fechaT(`${r}:rea`, s.rea)}`, `${estD(docs[1], s.seguro)}<br>${UI.fechaT(`${r}:seguro`, s.seguro)}`,
        `${tcOk ? UI.estado("ok", s.tc ? mesAnio(s.tc) : "") : UI.estado("alto", s.tc ? `Último: ${mesAnio(s.tc)}` : "Falta")}<br><input class="campo campo-tabla" type="month" data-b="${r}:tc" data-t="txt" data-r="1" value="${esc(s.tc || "")}">`,
        `${UI.chk(`${r}:prl`, s.prl, "Entregada")}`, UI.quitar("sub-quitar", s.id)]; });
    const mal = xs.filter(x => x.mal);
    return UI.cabecera("Subcontratas", "Subcontratas", "Lo que has contratado con cada subcontrata, lo que te ha certificado, lo que le has pagado y si tiene los papeles en regla.", UI.btn("Nueva subcontrata", "sub-nueva", {icono:"plus"}))
      + UI.pregunta("¿Alguna subcontrata trabaja sin los papeles en regla?", !xs.length ? "Apunta aquí cada subcontrata con su obra y su documentación." : mal.length ? `Sí: <strong>${[...new Set(mal.map(x => nomProv(x.s.proveedor)))].map(esc).join(", ")}</strong>. Si hay un accidente o una inspección, la responsabilidad también puede ser tuya: pídeles los documentos antes de que sigan.` : "No: todas tienen la documentación al día.")
      + `<div class="kpis">${UI.kpi({etq:"Contratado", val:fEur0(sum(xs, x => num(x.s.importe))), per:`${xs.length} subcontratas`})}${UI.kpi({etq:"Certificado", val:fEur0(sum(xs, x => x.cert)), per:"Lo que te han facturado"})}${UI.kpi({etq:"Pendiente de pagar", val:fEur0(sum(xs, x => x.cert - x.pag)), per:"Sin IVA"})}${UI.kpi({etq:"Con papeles por revisar", val:String(mal.length), per:"REA, seguro, seguros sociales o PRL", mal:mal.length > 0})}</div>`
      + `<div class="bloques">`
      + UI.caja("Contratos", UI.tabla([{t:"Subcontrata"},{t:"Trabajo"},{t:"Contratado", num:true},{t:"Certificado"},{t:"Su parte de la obra"},{t:"Pagado", num:true},{t:"Retención", num:true}], filas, {vacio:"Sin subcontratas."}), {completo:true, nota:"Certificado y pagado salen de las compras de tipo «Subcontrata» de esa obra y esa empresa. «Su parte de la obra»: lo hecho en el capítulo que le has contratado, según el avance de tus partidas. Si certifica más de lo que lleva hecho, le estás pagando por adelantado."})
      + this.contrato()
      + UI.caja("Documentación", UI.tabla([{t:"Subcontrata"},{t:"REA"},{t:"Seguro de responsabilidad civil"},{t:"Seguros sociales (último mes)"},{t:"Formación y PRL"},{t:""}], filasDoc, {vacio:"Sin subcontratas."}),
          {completo:true, nota:"En obras de construcción, cada subcontrata debe estar inscrita en el Registro de Empresas Acreditadas (REA) y las subcontrataciones se anotan en el libro de subcontratación. Es orientativo: confírmalo con tu servicio de prevención."})
      + `</div>`;
  },
  contrato(){
    const s = subSel && porId(D.subcontratos, subSel); if (!s) return "";
    const k = calcSub(s), o = obraP(s.obra), r = `subcontratos:${s.id}`;
    const filasL = (s.lineas || []).map(l => { const q = `${r}:lineas:${l.id}`; return [UI.txtT(`${q}:desc`, l.desc, {ancho:"260px"}), `<input class="campo campo-tabla" style="width:54px" data-b="${q}:ud" data-t="txt" value="${esc(l.ud || "")}">`, UI.numT(`${q}:med`, l.med, {ancho:"80px", re:true}), UI.numT(`${q}:precio`, l.precio, {ancho:"80px", re:true}), fEur(num(l.med) * num(l.precio)), UI.quitar("sub-linea-quitar", l.id)]; });
    const filasA = (s.ampliaciones || []).map(a => { const q = `${r}:ampliaciones:${a.id}`; return [UI.fechaT(`${q}:fecha`, a.fecha), UI.txtT(`${q}:desc`, a.desc, {ancho:"280px"}), UI.numT(`${q}:importe`, a.importe, {ancho:"90px", re:true}), UI.quitar("sub-amp-quitar", a.id)]; });
    let acum = 0;
    const filasC = [...k.cs].sort((a, b) => a.fecha.localeCompare(b.fecha)).map(c => { acum += num(c.importe); return [fFecha(c.fecha), esc(c.doc || ""), esc(corto(c.concepto, 40)), fEur(num(c.importe)), `<strong>${fEur0(acum)}</strong> <span class="sub">${fPct(k.contratado > 0 ? acum / k.contratado : 0, 0)} de lo contratado</span>`, c.pagado ? UI.estado("ok", "Pagada") : UI.estado("medio", `Vence ${fFecha(c.vence)}`)]; }).reverse();
    const frase = !k.contratado ? "Pon el importe contratado o las líneas del contrato." : k.exceso > 1 ? `Te ha certificado <strong class="t-baja">${fEur0(k.exceso)} más de lo contratado</strong>. No lo pagues sin una ampliación firmada.`
      : isFinite(k.avance) ? `Lleva certificado el <strong>${fPct(k.pct, 0)}</strong> del contrato y su parte de la obra va al <strong>${fPct(k.avance, 0)}</strong>${k.adelanto > Math.max(k.contratado * .1, 500) ? `: te está certificando <strong class="t-baja">${fEur0(k.adelanto)} por delante</strong> de lo hecho.` : ". Va acompasado."}`
      : `Lleva certificado el <strong>${fPct(k.pct, 0)}</strong> del contrato. Elige su capítulo para comparar con lo que lleva hecho la obra.`;
    return `<div id="sub-contrato" class="completo-envoltorio">` + UI.caja(`Contrato: ${esc(nomProv(s.proveedor))} · ${esc(corto(nomObra(s.obra), 40))}`,
      `<p class="caja-frase">${frase}</p>
      <div class="form-g form-obra" style="margin-bottom:14px"><div class="fcampo ancho2"><label>Capítulo de la obra que hace</label><div class="fcampo-in">${UI.sel(`${r}:cap`, s.cap || "", (o?.capitulos || []).map(c => [c.id, c.nombre]), {vacio:"Sin capítulo (no se compara)", re:true})}</div></div>
        ${UI.campo("Retención de garantía", `${r}:retencion`, s.retencion, {sufijo:"%"})}</div>
      <dl class="resumen-g" style="margin-bottom:16px"><div><dt>Contrato${s.lineas?.length ? " (por líneas)" : ""}</dt><dd class="num">${fEur0(k.base)}</dd></div><div><dt>Ampliaciones aprobadas</dt><dd class="num">${fEur0(k.amp)}</dd></div>
        <div><dt><strong>Total contratado</strong></dt><dd class="num"><strong>${fEur0(k.contratado)}</strong></dd></div><div><dt>Certificado</dt><dd class="num">${fEur0(k.cert)}</dd></div>
        <div><dt>Debería llevar certificado según la obra</dt><dd class="num">${isFinite(k.debido) ? fEur0(k.debido) : "—"}</dd></div><div><dt>Le queda por certificar</dt><dd class="num">${fEur0(k.pend)}</dd></div></dl>
      <h4 class="h-sub">Líneas del contrato</h4>${UI.tabla([{t:"Trabajo"},{t:"Ud."},{t:"Medición", num:true},{t:"Precio", num:true},{t:"Importe", num:true},{t:""}], filasL, {vacio:"Contrato a precio cerrado. Añade líneas si lo contratas por unidades."})}
      <div class="fila-btns" style="margin:8px 0 16px">${UI.btn("Añadir línea", "sub-linea-nueva", {icono:"plus", sec:true})}</div>
      <h4 class="h-sub">Ampliaciones aprobadas</h4>${UI.tabla([{t:"Fecha"},{t:"Qué se amplía"},{t:"Importe", num:true},{t:""}], filasA, {vacio:"Sin ampliaciones."})}
      <div class="fila-btns" style="margin:8px 0 16px">${UI.btn("Añadir ampliación", "sub-amp-nueva", {icono:"plus", sec:true})}</div>
      <h4 class="h-sub">Certificaciones que te ha pasado</h4>${UI.tabla([{t:"Fecha"},{t:"Nº"},{t:"Concepto"},{t:"Importe", num:true},{t:"A origen", num:true},{t:"Pago"}], filasC, {vacio:"Todavía no te ha certificado nada."})}
      <div class="form-g form-compra" style="margin-top:12px"><div class="fcampo"><label>Fecha</label><div class="fcampo-in"><input class="campo" type="date" data-subcert="fecha" value="${subCert.fecha}"></div></div>
        <div class="fcampo"><label>Nº de certificación o factura</label><div class="fcampo-in"><input class="campo" data-subcert="doc" value="${esc(subCert.doc)}"></div></div>
        <div class="fcampo"><label>Importe sin IVA</label><div class="fcampo-in"><input class="campo dcha num" data-subcert="importe" inputmode="decimal" value="${esc(subCert.importe)}"><span class="sufijo">€</span></div></div>
        <div class="fcampo"><label>IVA</label><div class="fcampo-in"><select class="campo" data-subcert="iva">${IVAS.map(([v, t]) => `<option value="${v}"${String(subCert.iva) === v ? " selected" : ""}>${t}</option>`).join("")}</select></div></div></div>
      <div class="fila-btns" style="margin-top:12px">${UI.btn("Apuntar certificación", "sub-cert", {icono:"check"})}${UI.btn("Cerrar", "sub-cerrar", {sec:true})}</div>`,
      {completo:true, nota:"La certificación se apunta en Compras y pagos como subcontrata de esta obra, con su vencimiento. En obras de construcción entre empresas suele ir con inversión del sujeto pasivo (IVA 0): confírmalo con tu gestoría."}) + `</div>`;
  },
  acciones:{
    "sub-abrir"(el){ subSel = el.dataset.id; subCert = {fecha:hoy(), doc:"", importe:"", iva:"0"}; pintar(); requestAnimationFrame(() => $("#sub-contrato")?.scrollIntoView({behavior:"smooth", block:"start"})); },
    "sub-cerrar"(){ subSel = null; pintar(); },
    "sub-linea-nueva"(){ const s = porId(D.subcontratos, subSel); (s.lineas ||= []).push({id:uid(), desc:"", ud:"m²", med:"", precio:""}); guardar(); pintar(); },
    "sub-linea-quitar"(el){ const s = porId(D.subcontratos, subSel); s.lineas = s.lineas.filter(l => l.id !== el.dataset.id); guardar(); pintar(); },
    "sub-amp-nueva"(){ const s = porId(D.subcontratos, subSel); (s.ampliaciones ||= []).push({id:uid(), fecha:hoy(), desc:"", importe:""}); guardar(); pintar(); },
    "sub-amp-quitar"(el){ const s = porId(D.subcontratos, subSel); s.ampliaciones = s.ampliaciones.filter(a => a.id !== el.dataset.id); guardar(); pintar(); },
    async "sub-cert"(){ const s = porId(D.subcontratos, subSel), k = calcSub(s), imp = num(subCert.importe);
      if (!s.proveedor) return avisar("Elige primero la subcontrata en la tabla de contratos.");
      if (!imp) return avisar("Pon el importe de la certificación.");
      if (k.contratado > 0 && k.cert + imp > k.contratado + .5 && !await confirmar(`Con esta certificación te habría certificado ${fEur0(k.cert + imp)}, ${fEur0(k.cert + imp - k.contratado)} más de lo contratado. ¿La apuntas igualmente?`)) return;
      D.costes.push({id:uid(), fecha:subCert.fecha || hoy(), obra:s.obra, cap:s.cap || "", tipo:"sub", proveedor:s.proveedor, sub:s.id, concepto:`Certificación ${s.trabajo ? "de " + s.trabajo.toLowerCase() : ""}`.trim(), doc:subCert.doc, importe:imp, iva:num(subCert.iva), vence:sumaDias(subCert.fecha || hoy(), num(prov(s.proveedor)?.diasPago) || 60), pagado:""});
      subCert = {fecha:hoy(), doc:"", importe:"", iva:subCert.iva}; guardar(); pintar(); },
    "sub-nueva"(){ const o = obrasActivas()[0] || D.obras[0]; if (!o) return avisar("Primero crea una obra.");
      D.subcontratos.unshift({id:uid(), obra:o.id, proveedor:"", trabajo:"", importe:"", retencion:num(D.ajustes.retencion) || 5, rea:"", seguro:"", tc:"", prl:false, nota:""}); guardar(); pintar(); },
    async "sub-prov-nuevo"(el){ const p = await nuevoProveedor("sub"); if (!p) return; porId(D.subcontratos, el.dataset.id).proveedor = p.id; guardar(); pintar(); },
    async "sub-quitar"(el){ if (!await confirmar("¿Quitar esta subcontrata de la lista?")) return; D.subcontratos = D.subcontratos.filter(s => s.id !== el.dataset.id); guardar(); pintar(); }
  }
};
