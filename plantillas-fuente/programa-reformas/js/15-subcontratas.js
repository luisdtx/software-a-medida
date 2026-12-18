/* ===== Subcontratas: contratos, certificado, pagado, retenciones y documentación ===== */
MOD.subcontratas = {
  render(){
    const h = hoy();
    const xs = D.subcontratos.map(s => { const cs = D.costes.filter(c => c.obra === s.obra && c.proveedor === s.proveedor && c.tipo === "sub");
      const cert = sum(cs, c => num(c.importe)), pag = sum(cs.filter(c => c.pagado), c => num(c.importe));
      const docs = [["rea", s.rea], ["seguro", s.seguro]].map(([k, f]) => !f ? "falta" : f < h ? "caducado" : f <= sumaDias(h, 30) ? "pronto" : "ok");
      const tcOk = s.tc && s.tc >= mesMas(mesActual(), -1);
      const mal = docs.includes("caducado") || docs.includes("falta") || !tcOk || !s.prl;
      return {s, cert, pag, ret:cert * num(s.retencion) / 100, docs, tcOk, mal, pct: num(s.importe) > 0 ? cert / num(s.importe) : 0}; });
    const estD = (st, f) => st === "ok" ? UI.estado("ok", fFecha(f)) : st === "pronto" ? UI.estado("medio", fFecha(f)) : st === "caducado" ? UI.estado("alto", `Caducado ${fFecha(f)}`) : UI.estado("alto", "Falta");
    const filas = xs.map(({s, cert, pag, ret, docs, tcOk, pct}) => { const r = `subcontratos:${s.id}`;
      return [`<span class="celda-sub">${UI.sel(`${r}:proveedor`, s.proveedor, opProv("sub"), {clase:"campo campo-tabla", ancho:"200px", vacio:"Elige la subcontrata…"})}<button class="enlace-btn" type="button" data-accion="sub-prov-nuevo" data-id="${s.id}">Nueva</button></span>${UI.sel(`${r}:obra`, s.obra, opObras(false), {clase:"campo campo-tabla", ancho:"200px"})}`, UI.txtT(`${r}:trabajo`, s.trabajo, {ancho:"200px"}), UI.numT(`${r}:importe`, s.importe, {re:true, ancho:"90px"}),
        `${fEur0(cert)} ${UI.barra(pct, {mal:pct > 1})}`, fEur0(pag), ret ? fEur0(ret) : "—"]; });
    const filasDoc = xs.map(({s, docs, tcOk}) => { const r = `subcontratos:${s.id}`;
      return [`<strong>${esc(s.proveedor ? nomProv(s.proveedor) : "Sin elegir")}</strong><span class="sub">${esc(corto(nomObra(s.obra), 36))}</span>`, `${estD(docs[0], s.rea)}<br>${UI.fechaT(`${r}:rea`, s.rea)}`, `${estD(docs[1], s.seguro)}<br>${UI.fechaT(`${r}:seguro`, s.seguro)}`,
        `${tcOk ? UI.estado("ok", s.tc ? mesAnio(s.tc) : "") : UI.estado("alto", s.tc ? `Último: ${mesAnio(s.tc)}` : "Falta")}<br><input class="campo campo-tabla" type="month" data-b="${r}:tc" data-t="txt" data-r="1" value="${esc(s.tc || "")}">`,
        `${UI.chk(`${r}:prl`, s.prl, "Entregada")}`, UI.quitar("sub-quitar", s.id)]; });
    const mal = xs.filter(x => x.mal);
    return UI.cabecera("Subcontratas", "Subcontratas", "Lo que has contratado con cada subcontrata, lo que te ha certificado, lo que le has pagado y si tiene los papeles en regla.", UI.btn("Nueva subcontrata", "sub-nueva", {icono:"plus"}))
      + UI.pregunta("¿Alguna subcontrata trabaja sin los papeles en regla?", !xs.length ? "Apunta aquí cada subcontrata con su obra y su documentación." : mal.length ? `Sí: <strong>${[...new Set(mal.map(x => nomProv(x.s.proveedor)))].map(esc).join(", ")}</strong>. Si hay un accidente o una inspección, la responsabilidad también puede ser tuya: pídeles los documentos antes de que sigan.` : "No: todas tienen la documentación al día.")
      + `<div class="kpis">${UI.kpi({etq:"Contratado", val:fEur0(sum(xs, x => num(x.s.importe))), per:`${xs.length} subcontratas`})}${UI.kpi({etq:"Certificado", val:fEur0(sum(xs, x => x.cert)), per:"Lo que te han facturado"})}${UI.kpi({etq:"Pendiente de pagar", val:fEur0(sum(xs, x => x.cert - x.pag)), per:"Sin IVA"})}${UI.kpi({etq:"Con papeles por revisar", val:String(mal.length), per:"REA, seguro, seguros sociales o PRL", mal:mal.length > 0})}</div>`
      + `<div class="bloques">`
      + UI.caja("Contratos", UI.tabla([{t:"Subcontrata"},{t:"Trabajo"},{t:"Contratado", num:true},{t:"Certificado"},{t:"Pagado", num:true},{t:"Retención", num:true}], filas, {vacio:"Sin subcontratas."}), {completo:true, nota:"Certificado y pagado salen de las compras de tipo «Subcontrata» de esa obra y esa empresa. Una barra roja: te ha certificado más de lo contratado."})
      + UI.caja("Documentación", UI.tabla([{t:"Subcontrata"},{t:"REA"},{t:"Seguro de responsabilidad civil"},{t:"Seguros sociales (último mes)"},{t:"Formación y PRL"},{t:""}], filasDoc, {vacio:"Sin subcontratas."}),
          {completo:true, nota:"En obras de construcción, cada subcontrata debe estar inscrita en el Registro de Empresas Acreditadas (REA) y las subcontrataciones se anotan en el libro de subcontratación. Es orientativo: confírmalo con tu servicio de prevención."})
      + `</div>`;
  },
  acciones:{
    "sub-nueva"(){ const o = obrasActivas()[0] || D.obras[0]; if (!o) return avisar("Primero crea una obra.");
      D.subcontratos.unshift({id:uid(), obra:o.id, proveedor:"", trabajo:"", importe:"", retencion:num(D.ajustes.retencion) || 5, rea:"", seguro:"", tc:"", prl:false, nota:""}); guardar(); pintar(); },
    async "sub-prov-nuevo"(el){ const p = await nuevoProveedor("sub"); if (!p) return; porId(D.subcontratos, el.dataset.id).proveedor = p.id; guardar(); pintar(); },
    async "sub-quitar"(el){ if (!await confirmar("¿Quitar esta subcontrata de la lista?")) return; D.subcontratos = D.subcontratos.filter(s => s.id !== el.dataset.id); guardar(); pintar(); }
  }
};
