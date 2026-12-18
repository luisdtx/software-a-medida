/* ===== Presupuestos y banco de precios ===== */
let presuSel = null, presuVista = "lista", presuCap = "";
REINICIAR.push(() => { presuSel = null; presuVista = "lista"; presuCap = ""; });
MOD.presupuestos = {
  render(){
    const p = presuSel && porId(D.presupuestos, presuSel);
    if (p) return this.editor(p);
    const tabs = UI.tabs([["lista","Presupuestos"],["banco","Banco de precios"]], presuVista, "presu-vista");
    return UI.cabecera("Presupuestos", "Presupuestos", "Presupuestos por capítulos con su coste descompuesto: sabes lo que vas a ganar antes de enviarlo.", UI.btn("Nuevo presupuesto", "presu-nuevo", {icono:"plus"}))
      + tabs + (presuVista === "banco" ? this.banco() : this.lista());
  },
  lista(){
    const h = hoy(), desde = sumaDias(h, -180), dec = D.presupuestos.filter(p => ["aceptado","rechazado"].includes(p.estado) && p.fecha >= desde);
    const ac = dec.filter(p => p.estado === "aceptado"), env = D.presupuestos.filter(p => p.estado === "enviado");
    const motivos = D.presupuestos.filter(p => p.estado === "rechazado" && p.motivo).map(p => p.motivo.split(":")[0].trim());
    const cuenta = {}; motivos.forEach(m => cuenta[m] = (cuenta[m] || 0) + 1);
    const filas = [...D.presupuestos].sort((a, b) => b.fecha.localeCompare(a.fecha)).map(p => { const c = calcPresu(p), dias = Math.round((deIso(h) - deIso(p.fecha)) / 864e5);
      return [`<a href="#" data-accion="presu-abrir" data-id="${p.id}" class="enlace-fila"><strong>${esc(p.nombre || "Sin nombre")}</strong></a><span class="sub">${esc(p.codigo)} · ${esc(corto(nomCli(p.cliente), 32))}</span>`, fFecha(p.fecha),
        UI.estado(p.estado === "aceptado" ? "ok" : p.estado === "rechazado" ? "alto" : p.estado === "enviado" ? (dias > 14 ? "medio" : "info") : "info", (ESTADOS_PRESU.find(e => e[0] === p.estado) || [0, p.estado])[1] + (p.estado === "enviado" ? ` hace ${pl(dias, "día")}` : "")),
        fEur0(c.base), `<span class="${c.margenPct * 100 < num(D.ajustes.objetivoMargen) ? "t-baja" : ""}">${fPct(c.margenPct)}</span>`,
        ["enviado","borrador"].includes(p.estado) ? (p.proxima ? `<span class="${p.proxima <= h ? "t-baja" : ""}">${fFecha(p.proxima)}</span><span class="sub">${esc(corto(p.accion || "Seguimiento", 34))}</span>` : `<button class="enlace-btn" type="button" data-accion="presu-abrir" data-id="${p.id}">Poner fecha</button>`) : `<span class="sub">${esc(p.origen || "")}</span>`,
        p.obra ? `<a href="#" data-accion="abrir-obra" data-id="${p.obra}">Ver obra</a>` : ""]; });
    const porOrigen = {}; D.presupuestos.filter(p => p.fecha >= sumaDias(h, -365)).forEach(p => { const k = p.origen || "Sin indicar", x = porOrigen[k] ||= {n:0, dec:0, ac:0, imp:0};
      x.n++; if (["aceptado","rechazado"].includes(p.estado)) x.dec++; if (p.estado === "aceptado") { x.ac++; x.imp += calcPresu(p).base; } });
    const filasO = Object.entries(porOrigen).sort((a, b) => b[1].imp - a[1].imp).map(([k, x]) => [esc(k), x.n, x.dec ? fPct(x.ac / x.dec, 0) : "—", fEur0(x.imp)]);
    return UI.pregunta("¿Cuántos presupuestos cierro y por qué pierdo los demás?", dec.length ? `En los últimos 6 meses has cerrado <strong>${ac.length} de ${dec.length}</strong> (${fPct(sum(ac, p => calcPresu(p).base) / Math.max(sum(dec, p => calcPresu(p).base), 1), 0)} del importe). ${Object.keys(cuenta).length ? `El motivo más repetido al perderlos: <strong>${esc(Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0][0].toLowerCase())}</strong>.` : ""} Tienes <strong>${env.length}</strong> enviados esperando respuesta.` : "Cuando aceptes o pierdas presupuestos, aquí verás cuántos cierras y por qué pierdes los demás.")
      + `<div class="kpis">${UI.kpi({etq:"Esperando respuesta", val:fEur0(sum(env, p => calcPresu(p).base)), per:`${env.length} presupuestos enviados`})}${UI.kpi({etq:"Cerrados (6 meses)", val:dec.length ? fPct(ac.length / dec.length, 0) : "—", per:`${ac.length} de ${dec.length}`})}${UI.kpi({etq:"Contratado (6 meses)", val:fEur0(sum(ac, p => calcPresu(p).base)), per:"Sin IVA"})}${UI.kpi({etq:"Margen medio presupuestado", val:fPct(sum(D.presupuestos, p => calcPresu(p).margen) / Math.max(sum(D.presupuestos, p => calcPresu(p).base), 1)), per:`Tu objetivo: ${fNum(num(D.ajustes.objetivoMargen), 0)} %`})}</div>`
      + `<div class="bloques">` + UI.caja("", UI.tabla([{t:"Presupuesto"},{t:"Fecha"},{t:"Estado"},{t:"Importe", num:true},{t:"Margen", num:true},{t:"Próximo paso / origen"},{t:""}], filas, {vacio:"Sin presupuestos todavía."}), {completo:true, nota:"Importes sin IVA. Margen: lo que queda después del coste directo y los costes indirectos de la obra. Pon a cada presupuesto la fecha de la próxima llamada y te avisamos ese día."})
      + (filasO.length ? UI.caja("¿De dónde vienen los presupuestos que cierras?", UI.tabla([{t:"Origen"},{t:"Presupuestos", num:true},{t:"Cierras", num:true},{t:"Contratado", num:true}], filasO), {completo:true, nota:"Último año. Te dice dónde merece la pena invertir: arquitectos, administradores, web, clientes que repiten… Los orígenes los cambias en Ajustes → Listas y campos."}) : "") + `</div>`;
  },
  banco(){
    const filas = D.precios.map(x => { const r = `precios:${x.id}`, c = num(x.mo) + num(x.mat) + num(x.maq) + num(x.sub);
      return [`<input class="campo campo-tabla" style="width:80px" data-b="${r}:codigo" data-t="txt" value="${esc(x.codigo)}">`, UI.txtT(`${r}:desc`, x.desc, {ancho:"260px"}), `<input class="campo campo-tabla" style="width:50px" data-b="${r}:ud" data-t="txt" value="${esc(x.ud)}">`,
        UI.numT(`${r}:mo`, x.mo, {ancho:"70px", re:true}), UI.numT(`${r}:mat`, x.mat, {ancho:"70px", re:true}), UI.numT(`${r}:maq`, x.maq, {ancho:"64px", re:true}), UI.numT(`${r}:sub`, x.sub, {ancho:"70px", re:true}), fEur(c), UI.quitar("precio-quitar", x.id)]; });
    return `<div class="bloques">` + UI.caja("Tu banco de precios", UI.tabla([{t:"Código"},{t:"Descripción"},{t:"Ud."},{t:"Mano de obra", num:true},{t:"Material", num:true},{t:"Máquinas", num:true},{t:"Subcontrata", num:true},{t:"Coste", num:true},{t:""}], filas, {vacio:"Sin precios todavía."})
      + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir precio", "precio-nuevo", {icono:"plus", sec:true})}</div>`, {completo:true, nota:"Tus costes por unidad, sin IVA. Al hacer un presupuesto los añades con un clic y el precio de venta sale con tus porcentajes. Revísalos cuando suban los materiales o los sueldos."}) + `</div>`;
  },
  editor(p){
    const c = calcPresu(p), r = `presupuestos:${p.id}`, caps = [...new Set(p.lineas.map(l => l.cap))], ro = soloLectura ? " disabled" : "", obj = num(D.ajustes.objetivoMargen) / 100;
    const filasCap = caps.map(cap => { const ls = p.lineas.filter(l => l.cap === cap), imp = sum(ls, l => num(l.med) * precioUnit(p, l));
      return `<tbody><tr class="fila-cap"><td colspan="5"><strong>${esc(cap)}</strong></td><td class="dcha num"><strong>${fEur0(imp)}</strong></td><td colspan="6"></td></tr>${ls.map(l => { const q = `${r}:lineas:${l.id}`, cu = num(l.mo) + num(l.mat) + num(l.maq) + num(l.sub);
        return `<tr><td><input class="campo campo-tabla" style="width:84px" data-b="${q}:codigo" data-t="txt" value="${esc(l.codigo)}"${ro}></td><td>${UI.txtT(`${q}:desc`, l.desc, {ancho:"190px"})}</td><td><input class="campo campo-tabla" style="width:46px" data-b="${q}:ud" data-t="txt" value="${esc(l.ud)}"${ro}></td>
          <td class="dcha">${UI.numT(`${q}:med`, l.med, {ancho:"70px", re:true})}</td><td class="dcha num"><strong>${fEur(precioUnit(p, l))}</strong></td><td class="dcha num">${fEur0(num(l.med) * precioUnit(p, l))}</td><td class="dcha col-coste">${UI.numT(`${q}:mo`, l.mo, {ancho:"64px", re:true})}</td><td class="dcha">${UI.numT(`${q}:mat`, l.mat, {ancho:"64px", re:true})}</td><td class="dcha">${UI.numT(`${q}:maq`, l.maq, {ancho:"58px", re:true})}</td><td class="dcha">${UI.numT(`${q}:sub`, l.sub, {ancho:"64px", re:true})}</td>
          <td class="dcha num">${fEur(cu)}</td>
          <td><span class="fila-btns">${l.codigo || l.desc ? `<button class="btn-sec btn-peq" type="button" data-accion="linea-banco" data-id="${l.id}" title="Guardar en tu banco de precios">${ico("copy")}</button>` : ""}${UI.quitar("linea-quitar", l.id)}</span></td></tr>`; }).join("")}</tbody>`; }).join("");
    const opCaps = [...new Set([...caps, ...lista("capitulos")])].map(n => `<option ${n === (presuCap || caps[0]) ? "selected" : ""}>${esc(n)}</option>`).join("");
    const conObj = c.cd > 0 && obj < 1 ? (c.cd + c.ci) / (1 - obj) : NaN;
    const resumen = `<dl class="resumen-g">
        <div><dt>Coste directo</dt><dd class="num">${fEur(c.cd)}</dd></div>
        <div><dt>Costes indirectos (${ec(num(p.ci))} %)</dt><dd class="num">${fEur(c.ci)}</dd></div>
        <div><dt>Presupuesto de ejecución material</dt><dd class="num">${fEur(c.pem)}</dd></div>
        <div><dt>Gastos generales (${ec(num(p.gg))} %)</dt><dd class="num">${fEur(c.gg)}</dd></div>
        <div><dt>Beneficio industrial (${ec(num(p.bi))} %)</dt><dd class="num">${fEur(c.bi)}</dd></div>
        <div><dt><strong>Total sin IVA</strong></dt><dd class="num"><strong>${fEur(c.base)}</strong></dd></div>
        <div><dt>IVA (${ec(num(p.iva))} %)</dt><dd class="num">${fEur(c.iva)}</dd></div>
        <div><dt><strong>Total con IVA</strong></dt><dd class="num"><strong>${fEur(c.total)}</strong></dd></div>
        <div><dt>Te queda (sobre coste de obra)</dt><dd class="num">${fEur0(c.margen)} · <span class="${c.margenPct < obj ? "t-baja" : "t-sube"}">${fPct(c.margenPct)}</span></dd></div></dl>
      ${isFinite(conObj) && c.margenPct < obj ? `<p class="aviso-linea t-baja">${ico("triangle-alert")}<span>Para ganar tu ${fNum(obj * 100, 0)} % tendría que salir por <strong>${fEur0(conObj)}</strong> sin IVA. Sube los gastos generales o el beneficio, o revisa los costes.</span></p>` : ""}`;
    const cl = cli(p.cliente);
    const isp = num(p.iva) === 0 && p.iva !== "" ;
    const imprimible = `<div class="presu" id="presu-cliente">${cabDoc(`Presupuesto ${esc(p.codigo)}`)}
        <p><strong>Para:</strong> ${esc(cl?.nombre || "")}<br><strong>Obra:</strong> ${esc(p.nombre)}<br><strong>Fecha:</strong> ${fFechaLarga(p.fecha)} de ${p.fecha.slice(0, 4)} · válido ${ec(num(p.validez))} días</p>
        <table class="presu-tabla"><thead><tr><th>Partida</th><th>Ud.</th><th class="dcha">Medición</th><th class="dcha">Precio</th><th class="dcha">Importe</th></tr></thead>
        ${caps.map(cap => `<tbody><tr class="fila-cap"><td colspan="5"><strong>${esc(cap)}</strong></td></tr>${p.lineas.filter(l => l.cap === cap).map(l => `<tr><td>${esc(l.desc)}</td><td>${esc(l.ud)}</td><td class="dcha num">${fNum(num(l.med), 2)}</td><td class="dcha num">${fEur(precioUnit(p, l))}</td><td class="dcha num">${fEur(num(l.med) * precioUnit(p, l))}</td></tr>`).join("")}</tbody>`).join("")}</table>
        <p class="presu-precio num">Total sin IVA: <strong>${fEur(c.base)}</strong> · ${isp ? "IVA: inversión del sujeto pasivo" : `IVA (${ec(num(p.iva))} %): ${fEur(c.iva)}`} · <strong>Total: ${fEur(c.total)}</strong></p>
        ${isp ? `<p class="presu-nota">Operación con inversión del sujeto pasivo (art. 84.Uno.2º.f de la Ley 37/1992 del IVA): el IVA lo declara el destinatario.</p>` : ""}
        <p class="presu-nota">Los trabajos no incluidos en este presupuesto se presupuestarán aparte y se harán solo con la conformidad firmada del cliente.</p><div class="firmas"><p>Conforme, el cliente</p><p>La empresa</p></div>${pieDoc()}</div>`;
    return UI.cabecera("Presupuestos", esc(p.nombre || "Presupuesto sin nombre"), `${esc(p.codigo)} · ${esc(nomCli(p.cliente))} · ${(ESTADOS_PRESU.find(e => e[0] === p.estado) || [0, ""])[1]}`,
        `<button class="btn-sec btn-peq" type="button" data-accion="presu-volver">${ico("chevron-right")}Todos los presupuestos</button>`)
      + `<div class="bloques">`
      + UI.caja("Datos", `<div class="form-g form-obra">${UI.texto("Código", `${r}:codigo`, p.codigo)}${UI.texto("Obra", `${r}:nombre`, p.nombre, {ancho2:true})}
          <div class="fcampo"><label>Cliente</label><div class="fcampo-in">${UI.sel(`${r}:cliente`, p.cliente, opCli(), {vacio:"Elige…"})}<button class="btn-sec btn-peq" type="button" data-accion="presu-cliente-nuevo">Nuevo</button></div></div>
          <div class="fcampo"><label>Tipo</label><div class="fcampo-in">${UI.sel(`${r}:tipo`, p.tipo, [...new Set([...lista("tiposObra"), p.tipo].filter(Boolean))].map(t => [t, t]))}</div></div>
          <div class="fcampo"><label>¿Cómo te llegó?</label><div class="fcampo-in">${UI.sel(`${r}:origen`, p.origen, [...new Set([...lista("origenes"), p.origen].filter(Boolean))].map(t => [t, t]), {vacio:"Sin indicar"})}</div></div>
          ${UI.fecha("Fecha", `${r}:fecha`, p.fecha)}<div class="fcampo"><label>Estado</label><div class="fcampo-in">${UI.sel(`${r}:estado`, p.estado, ESTADOS_PRESU)}</div></div>
          ${UI.campo("Validez", `${r}:validez`, p.validez, {sufijo:"días"})}${UI.campo("Costes indirectos", `${r}:ci`, p.ci, {sufijo:"%", re:true})}${UI.campo("Gastos generales", `${r}:gg`, p.gg, {sufijo:"%", re:true})}${UI.campo("Beneficio industrial", `${r}:bi`, p.bi, {sufijo:"%", re:true})}<div class="fcampo"><label>IVA</label><div class="fcampo-in">${UI.sel(`${r}:iva`, String(num(p.iva)), IVAS, {re:true})}</div></div>
          ${["enviado","borrador"].includes(p.estado) ? UI.fecha("Próxima llamada o visita", `${r}:proxima`, p.proxima, {re:true}) + UI.texto("Qué tienes que hacer", `${r}:accion`, p.accion, {ph:"Llamar para resolver dudas, enviar muestras…"}) : ""}
          ${p.estado === "rechazado" ? `<div class="fcampo"><label>¿Por qué lo perdiste?</label><div class="fcampo-in">${UI.sel(`${r}:motivo`, (p.motivo || "").split(":")[0].trim(), [...new Set([...lista("motivos"), (p.motivo || "").split(":")[0].trim()].filter(Boolean))].map(t => [t, t]), {vacio:"Elige…"})}</div></div>` + UI.texto("Detalle", `${r}:motivoNota`, p.motivoNota, {ph:"Con quién se fue, a qué precio…"}) : ""}
          ${camposPropios("presupuestos", p, r)}</div>`,
          {completo:true, derecha:`<span class="fila-btns">${p.estado === "aceptado" && !p.obra ? UI.btn("Convertir en obra", "presu-obra", {icono:"hard-hat"}) : p.obra ? `<a href="#" data-accion="abrir-obra" data-id="${p.obra}">Ver la obra</a>` : ""}${UI.btn("Duplicar", "presu-duplicar", {sec:true, icono:"copy"})}<button class="btn-sec btn-peq peligro" type="button" data-accion="presu-borrar">Borrar</button></span>`})
      + UI.caja("Partidas", `<div class="scroll"><table class="tabla-demo tabla-partidas"><thead><tr class="th-grupo"><th colspan="6">Para el cliente</th><th colspan="5" class="col-coste">Tu coste por unidad</th><th></th></tr><tr><th>Código</th><th>Descripción</th><th>Ud.</th><th class="dcha">Medición</th><th class="dcha">Precio</th><th class="dcha">Importe</th><th class="dcha col-coste">Mano de obra</th><th class="dcha">Material</th><th class="dcha">Máquinas</th><th class="dcha">Subcontrata</th><th class="dcha">Total coste</th><th></th></tr></thead>${filasCap || `<tbody><tr><td colspan="12" class="vacio-msg">Añade la primera partida.</td></tr></tbody>`}</table></div>
          <div class="fila-btns" style="margin-top:12px"><select class="campo" data-ui="presu-cap" aria-label="Capítulo">${opCaps}</select>${UI.btn("Partida nueva", "linea-nueva", {icono:"plus", sec:true})}
          <select class="campo" data-ui="presu-banco" aria-label="Añadir desde el banco de precios"><option value="">Añadir desde tu banco de precios…</option>${D.precios.map(x => `<option value="${x.id}">${esc(x.codigo)} · ${esc(corto(x.desc, 50))}</option>`).join("")}</select></div>`,
          {completo:true, nota:"Costes por unidad, sin IVA. El precio de cada partida sale del coste más tus porcentajes de indirectos, gastos generales y beneficio."})
      + UI.caja("Lo que vas a ganar", resumen)
      + UI.caja("Presupuesto para el cliente", imprimible + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Imprimir o guardar en PDF", "presu-imprimir", {icono:"printer"})}</div>`, {nota:"Lo que ve el cliente: sin tus costes ni tus márgenes."})
      + `</div>`;
  },
  acciones:{
    "presu-vista"(el){ presuVista = el.dataset.v; pintar(); },
    "presu-abrir"(el){ presuSel = el.dataset.id; presuCap = ""; pintar(); },
    "presu-volver"(){ presuSel = null; pintar(); },
    "presu-nuevo"(){ const n = D.presupuestos.length + 1, a = D.ajustes;
      const p = {id:uid(), codigo:`P-${hoy().slice(2,4)}-${String(n + 30).padStart(3, "0")}`, cliente:"", nombre:"", fecha:hoy(), tipo:"Reforma integral", estado:"borrador", ci:num(a.ci), gg:num(a.gg), bi:num(a.bi), iva:num(a.iva), validez:30, motivo:"", obra:"", lineas:[], nota:""};
      D.presupuestos.push(p); presuSel = p.id; guardar(); pintar(); },
    async "presu-cliente-nuevo"(){ const c = await nuevoCliente(); if (!c) return; porId(D.presupuestos, presuSel).cliente = c.id; guardar(); pintar(); },
    async "presu-borrar"(){ if (!await confirmar("¿Borrar este presupuesto?")) return; D.presupuestos = D.presupuestos.filter(p => p.id !== presuSel); presuSel = null; guardar(); pintar(); },
    "presu-duplicar"(){ const p = porId(D.presupuestos, presuSel), n = JSON.parse(JSON.stringify(p)); n.id = uid(); n.codigo = p.codigo + "-B"; n.estado = "borrador"; n.fecha = hoy(); n.obra = ""; n.motivo = ""; n.lineas.forEach(l => l.id = uid()); D.presupuestos.push(n); presuSel = n.id; guardar(); pintar(); },
    "linea-nueva"(){ const p = porId(D.presupuestos, presuSel); p.lineas.push({id:uid(), cap:presuCap || [...new Set(p.lineas.map(l => l.cap))][0] || lista("capitulos")[0], codigo:"", desc:"", ud:"ud", med:1, mo:"", mat:"", maq:"", sub:""}); guardar(); pintar(); },
    "linea-quitar"(el){ const p = porId(D.presupuestos, presuSel); p.lineas = p.lineas.filter(l => l.id !== el.dataset.id); guardar(); pintar(); },
    "linea-banco"(el){ const p = porId(D.presupuestos, presuSel), l = porId(p.lineas, el.dataset.id), ya = D.precios.find(x => x.codigo && x.codigo === l.codigo);
      const x = ya || {id:uid()}; Object.assign(x, {codigo:l.codigo, desc:l.desc, ud:l.ud, mo:l.mo, mat:l.mat, maq:l.maq, sub:l.sub}); if (!ya) D.precios.push(x); guardar(); avisar(ya ? "Precio actualizado en tu banco." : "Guardado en tu banco de precios."); },
    "presu-imprimir"(){ imprimirSolo("#presu-cliente"); },
    "presu-obra"(){
      const p = porId(D.presupuestos, presuSel), caps = {}, n = D.obras.length + 1;
      const o = {id:uid(), codigo:`O-${hoy().slice(2,4)}-${String(n + 20).padStart(3, "0")}`, nombre:p.nombre, cliente:p.cliente, direccion:"", tipo:p.tipo, estado:"preparacion", inicio:hoy(), fin:sumaDias(hoy(), 90), finReal:"",
        cobro:p.tipo === "Obra pública" ? "certificaciones" : "hitos", retencion:p.tipo === "Obra pública" ? num(D.ajustes.retencion) : 0, jefe:"", equipo:[], fases:[], docs:{}, iva:num(p.iva), extra:{}, nota:`Desde el presupuesto ${p.codigo}`, capitulos:[], partidas:[]};
      p.lineas.forEach(l => { if (!caps[l.cap]) { caps[l.cap] = {id:uid(), nombre:l.cap}; o.capitulos.push(caps[l.cap]); }
        o.partidas.push({id:uid(), cap:caps[l.cap].id, codigo:l.codigo, desc:l.desc, ud:l.ud, med:num(l.med), pv:Math.round(precioUnit(p, l) * 100) / 100, mo:num(l.mo), mat:num(l.mat), maq:num(l.maq), sub:num(l.sub), av:0}); });
      D.obras.push(o); p.obra = o.id; guardar(); obraSel = o.id; obraTab = "datos"; ir("obras");
    },
    "precio-nuevo"(){ D.precios.push({id:uid(), codigo:"", desc:"", ud:"ud", mo:"", mat:"", maq:"", sub:""}); guardar(); pintar(); },
    "precio-quitar"(el){ D.precios = D.precios.filter(x => x.id !== el.dataset.id); guardar(); pintar(); }
  },
  ui(el){
    if (el.dataset.ui === "presu-cap") presuCap = el.value;
    if (el.dataset.ui === "presu-banco" && el.value) { const p = porId(D.presupuestos, presuSel), x = porId(D.precios, el.value);
      p.lineas.push({id:uid(), cap:presuCap || [...new Set(p.lineas.map(l => l.cap))][0] || lista("capitulos")[0], codigo:x.codigo, desc:x.desc, ud:x.ud, med:1, mo:x.mo, mat:x.mat, maq:x.maq, sub:x.sub}); guardar(); pintar(); }
  }
};
