/* ===== Obras: presupuesto frente a coste real, avance, extras y cobros ===== */
let obraSel = null, obraTab = "resumen", obraFiltro = "activas";
REINICIAR.push(() => { obraSel = null; obraTab = "resumen"; obraFiltro = "activas"; });

MOD.obras = {
  render(){
    const o = obraSel && obraP(obraSel);
    return o ? this.ficha(o) : this.lista();
  },
  lista(){
    const fil = {activas:o => ACTIVAS.includes(o.estado), terminadas:o => !ACTIVAS.includes(o.estado), todas:() => true}[obraFiltro];
    const xs = D.obras.filter(fil).map(o => ({o, c:calcObra(o)})).sort((a, b) => (b.o.inicio || "").localeCompare(a.o.inicio || ""));
    const filas = xs.map(({o, c}) => [
      `<a href="#" data-accion="abrir-obra" data-id="${o.id}" class="enlace-fila"><strong>${esc(o.nombre || "Obra sin nombre")}</strong></a><span class="sub">${esc(o.codigo || "")} · ${esc(o.tipo)} · ${esc(corto(nomCli(o.cliente), 30))}</span>`,
      UI.estado(o.estado === "curso" ? "ok" : o.estado === "parada" ? "alto" : o.estado === "preparacion" ? "info" : "medio", estadoObra(o.estado)),
      `${UI.barra(c.avance)} <span class="num">${fPct(c.avance, 0)}</span>`, fEur0(c.ventaTot), fEur0(c.costeReal), UI.desvio(c.desvioPct, c.costeEj),
      `<span class="${c.margenFinPct * 100 < num(D.ajustes.objetivoMargen) ? "t-baja" : ""}">${fEur0(c.margenFin)} · ${fPct(c.margenFinPct)}</span>`]);
    const act = D.obras.filter(o => ACTIVAS.includes(o.estado)).map(calcObra);
    return UI.cabecera("Obras", "Obras", "Cada obra con su presupuesto, lo que llevas gastado, lo que te va a dejar y lo que te deben.", UI.btn("Nueva obra", "obra-nueva", {icono:"plus"}))
      + `<div class="kpis">${UI.kpi({etq:"Obras en marcha", val:String(act.length), per:`${fEur0(sum(act, c => c.ventaTot))} contratados`})}${UI.kpi({etq:"Hecho hasta hoy", val:fEur0(sum(act, c => c.produccion)), per:"Producción de las obras en marcha"})}${UI.kpi({etq:"Gastado de más", val:fEur0(sum(act.filter(c => c.desvio > 0), c => c.desvio)), per:"Sobre lo previsto de lo hecho", mal:sum(act, c => c.desvio) > 0})}${UI.kpi({etq:"Margen previsto al terminar", val:fPct(sum(act, c => c.ventaTot) > 0 ? sum(act, c => c.margenFin) / sum(act, c => c.ventaTot) : NaN), per:`Tu objetivo: ${fNum(num(D.ajustes.objetivoMargen), 0)} %`})}</div>`
      + UI.tabs([["activas","En marcha"],["terminadas","Terminadas"],["todas","Todas"]], obraFiltro, "obras-filtro")
      + `<div class="bloques">` + UI.caja("", UI.tabla([{t:"Obra"},{t:"Estado"},{t:"Avance"},{t:"Importe", num:true},{t:"Gastado", num:true},{t:"Coste frente a lo previsto"},{t:"Te deja al terminar", num:true}], filas, {vacio:"No hay obras aquí. Crea una o convierte un presupuesto aceptado en obra."}), {completo:true}) + `</div>`;
  },
  ficha(o){
    const c = calcObra(o), tabs = [["resumen","Resumen"],["partidas","Partidas y avance"],["costes","Costes"],["extras",`Extras${c.extrasPend.length ? ` (${c.extrasPend.length})` : ""}`],["cobros","Cobros"],["datos","Datos de la obra"]];
    const cab = UI.cabecera("Obras", esc(o.nombre || "Obra sin nombre"), `${esc(o.codigo || "")} · ${esc(nomCli(o.cliente))} · ${estadoObra(o.estado)}${o.fin ? ` · fin previsto ${fFecha(o.fin)}` : ""}`,
      `<button class="btn-sec btn-peq" type="button" data-accion="obra-volver">${ico("chevron-right")}Todas las obras</button>`);
    const cuerpo = {resumen:() => this.resumen(o, c), partidas:() => this.partidas(o, c), costes:() => this.costes(o, c), extras:() => this.extras(o, c), cobros:() => this.cobros(o, c), datos:() => this.datos(o)}[obraTab] || (() => this.resumen(o, c));
    return cab + UI.tabs(tabs, obraTab, "obra-tab") + cuerpo();
  },
  resumen(o, c){
    const pc = porCapitulo(o), obj = num(D.ajustes.objetivoMargen) / 100;
    const peor = pc.filas.filter(f => f.desvio > 0).sort((a, b) => b.desvio - a.desvio)[0];
    const resp = !o.partidas.length ? "Añade las partidas del presupuesto (o impórtalas de Presto o Arquímedes) para seguir la obra."
      : c.costeEj <= 0 ? `La obra todavía no ha empezado a ejecutarse. Presupuestada para dejar <strong>${fEur0(c.margenIni)}</strong> (${fPct(c.margenIniPct)}).`
      : `Llevas hecho el <strong>${fPct(c.avance, 0)}</strong> y gastados <strong>${fEur0(c.costeReal)}</strong>; lo hecho debería haber costado ${fEur0(c.costeEj)}. `
        + (c.desvio > 0 ? `Vas <strong>${fEur0(c.desvio)} por encima</strong>${peor ? `, sobre todo en ${esc(peor.cap.nombre.toLowerCase())}` : ""}. ` : "Vas por debajo de lo previsto. ")
        + `Si sigue igual, la obra te dejará <strong>${fEur0(c.margenFin)}</strong> (${fPct(c.margenFinPct)})${c.margenIni ? `, frente a los ${fEur0(c.margenIni)} que presupuestaste` : ""}.`;
    const filasCap = pc.filas.map(f => [esc(f.cap.nombre), fEur0(f.venta), `${UI.barra(f.avance)} <span class="num">${fPct(f.avance, 0)}</span>`, fEur0(f.costeEj), fEur0(f.costeReal), UI.desvio(f.costeEj > 0 ? f.desvio / f.costeEj : (f.costeReal > 0 ? 1 : 0), f.costeEj || f.costeReal)]);
    if (pc.resto > 0) filasCap.push(["Gastos generales de obra (sin capítulo)", "—", "—", "—", fEur0(pc.resto), "—"]);
    const filasNat = NATURALEZAS.map(([k, n]) => [n, fEur0(c.prev[k]), fEur0(c.ej[k]), fEur0(c.real[k]), c.ej[k] > 0 || c.real[k] > 0 ? `<span class="${c.real[k] - c.ej[k] > 0 ? "t-baja" : "t-sube"}">${c.real[k] - c.ej[k] > 0 ? "+" : ""}${fEur0(c.real[k] - c.ej[k])}</span>` : "—"]);
    return UI.pregunta("¿Cómo va esta obra?", resp)
      + `<div class="kpis">${UI.kpi({etq:"Importe de la obra", val:fEur0(c.ventaTot), per:c.vEx ? `Con ${fEur0(c.vEx)} de extras` : "Sin IVA"})}${UI.kpi({etq:"Hecho", val:fPct(c.avance, 0), per:`${fEur0(c.produccion)} de producción`})}${UI.kpi({etq:"Gastado hasta hoy", val:fEur0(c.costeReal), per:c.costeEj > 0 ? `${c.desvio >= 0 ? "+" : ""}${fEur0(c.desvio)} sobre lo previsto` : "Sin coste previsto ejecutado", mal:c.desvio > 0 && c.desvioPct * 100 > num(D.ajustes.avisoDesvio)})}${UI.kpi({etq:"Te dejará al terminar", val:fEur0(c.margenFin), per:`${fPct(c.margenFinPct)} · presupuestado ${fPct(c.margenIniPct)}`, mal:c.margenFinPct < obj})}</div>`
      + `<div class="bloques">`
      + UI.caja("Por capítulo", UI.tabla([{t:"Capítulo"},{t:"Importe", num:true},{t:"Hecho"},{t:"Debería costar lo hecho", num:true},{t:"Ha costado", num:true},{t:"Diferencia"}], filasCap, {vacio:"Sin partidas."}), {completo:true, nota:"«Debería costar lo hecho» sale del coste previsto de cada partida por su avance. Las horas y los gastos que no se cargan a un capítulo salen aparte."})
      + UI.caja("Por tipo de coste", UI.tabla([{t:"Tipo"},{t:"Previsto total", num:true},{t:"Previsto de lo hecho", num:true},{t:"Real", num:true},{t:"Diferencia", num:true}], filasNat), {completo:true, nota:`${fNum(c.horas, 0)} horas de mano de obra imputadas. Las horas se valoran al coste de cada trabajador.`})
      + UI.caja("Dinero de la obra", `<dl class="resumen-g">
          <div><dt>Facturado (sin IVA)</dt><dd class="num">${fEur0(c.facturado)}</dd></div>
          <div><dt>Hecho sin facturar</dt><dd class="num">${fEur0(c.sinFacturar)}</dd></div>
          <div><dt>Cobrado (con IVA)</dt><dd class="num">${fEur0(c.cobrado)}</dd></div>
          <div><dt>Pendiente de cobro</dt><dd class="num"><strong>${fEur0(c.pendienteCobro)}</strong></dd></div>
          <div><dt>Retenciones de garantía</dt><dd class="num">${fEur0(c.retPend)}</dd></div>
          <div><dt>Margen de lo hecho hasta hoy</dt><dd class="num">${fEur0(c.margenHoy)}</dd></div></dl>`)
      + `</div>`;
  },
  partidas(o, c){
    const ro = soloLectura ? " disabled" : "";
    const grupos = o.capitulos.map(cap => { const ps = o.partidas.filter(p => p.cap === cap.id);
      const filas = ps.map(p => { const cu = num(p.mo) + num(p.mat) + num(p.maq) + num(p.sub), r = `obras:${o.id}:partidas:${p.id}`;
        return `<tr><td><input class="campo campo-tabla" style="width:64px" data-b="${r}:codigo" data-t="txt" value="${esc(p.codigo)}"${ro}></td>
          <td>${UI.txtT(`${r}:desc`, p.desc, {ancho:"220px"})}</td><td><input class="campo campo-tabla" style="width:48px" data-b="${r}:ud" data-t="txt" value="${esc(p.ud)}"${ro}></td>
          <td class="dcha">${UI.numT(`${r}:med`, p.med, {ancho:"74px", re:true})}</td><td class="dcha">${UI.numT(`${r}:pv`, p.pv, {ancho:"80px", re:true})}</td>
          <td class="dcha num">${fEur0(num(p.med) * num(p.pv))}</td>
          <td class="dcha"><span class="av-in">${UI.numT(`${r}:av`, p.av, {ancho:"56px", re:true})}<span>%</span></span></td>
          <td class="dcha col-coste">${UI.numT(`${r}:mo`, p.mo, {ancho:"66px", re:true})}</td><td class="dcha">${UI.numT(`${r}:mat`, p.mat, {ancho:"66px", re:true})}</td>
          <td class="dcha">${UI.numT(`${r}:maq`, p.maq, {ancho:"60px", re:true})}</td><td class="dcha">${UI.numT(`${r}:sub`, p.sub, {ancho:"66px", re:true})}</td>
          <td class="dcha num">${num(p.pv) > 0 ? `<span class="${(num(p.pv) - cu) / num(p.pv) < num(D.ajustes.objetivoMargen) / 100 ? "t-baja" : ""}">${fPct((num(p.pv) - cu) / num(p.pv), 0)}</span>` : "—"}</td>
          <td>${UI.quitar("partida-quitar", p.id, "Quitar partida")}</td></tr>`; }).join("");
      const v = sum(ps, p => num(p.med) * num(p.pv));
      return `<tbody><tr class="fila-cap"><td colspan="5"><input class="campo campo-tabla campo-cap" data-b="obras:${o.id}:capitulos:${cap.id}:nombre" data-t="txt" value="${esc(cap.nombre)}"${ro}></td><td class="dcha num"><strong>${fEur0(v)}</strong></td><td class="dcha num">${v > 0 ? fPct(sum(ps, p => num(p.med) * num(p.pv) * num(p.av) / 100) / v, 0) : ""}</td><td colspan="5"></td><td>${UI.quitar("cap-quitar", cap.id, "Quitar capítulo")}</td></tr>${filas}
        <tr><td colspan="13"><span class="fila-btns" style="justify-content:flex-start;margin:0"><button class="btn-sec btn-peq" type="button" data-accion="partida-nueva" data-id="${cap.id}">${ico("plus")}Partida en ${esc(corto(cap.nombre, 30))}</button>${ps.length && ps.some(p => num(p.av) < 100) ? `<button class="btn-sec btn-peq" type="button" data-accion="cap-100" data-id="${cap.id}">${ico("check")}Capítulo terminado (todo al 100 %)</button>` : ""}</span></td></tr></tbody>`; }).join("");
    return `<div class="bloques">` + UI.caja("Partidas del presupuesto y su avance", `<div class="scroll"><table class="tabla-demo tabla-partidas"><thead><tr class="th-grupo"><th colspan="7">Presupuesto y avance</th><th colspan="5" class="col-coste">Coste por unidad</th><th></th></tr><tr><th>Código</th><th>Descripción</th><th>Ud.</th><th class="dcha">Medición</th><th class="dcha">Precio</th><th class="dcha">Importe</th><th class="dcha">Hecho</th><th class="dcha col-coste">Mano de obra</th><th class="dcha">Material</th><th class="dcha">Máquinas</th><th class="dcha">Subcontrata</th><th class="dcha">Margen</th><th></th></tr></thead>${grupos}
        <tfoot><tr><td colspan="5"><strong>Total presupuesto (sin extras)</strong></td><td class="dcha num"><strong>${fEur0(c.venta)}</strong></td><td class="dcha num"><strong>${fPct(c.avance, 0)}</strong></td><td colspan="6"></td></tr></tfoot></table></div>
        <div class="fila-btns" style="margin-top:12px"><select class="campo" style="max-width:320px" data-ui="cap-nuevo"><option value="">Añadir capítulo…</option>${CAPITULOS_BASE.filter(n => !o.capitulos.some(c => c.nombre === n)).map(n => `<option>${n}</option>`).join("")}<option value="__otro">Otro nombre…</option></select>
</div>`,
      {completo:true, nota:"Precio y costes son por unidad (sin IVA). «Hecho» es el porcentaje ejecutado de cada partida: actualízalo cada semana o cada certificación y el programa calcula lo que debería haber costado. Las partidas importadas de Presto o Arquímedes traen su coste descompuesto."}) + `</div>`;
  },
  costes(o, c){
    const ps = D.partes.filter(p => p.obra === o.id), porT = {};
    ps.forEach(p => { (porT[p.trabajador] ||= {h:0, e:0}); porT[p.trabajador].h += num(p.horas); porT[p.trabajador].e += num(p.horas) * costeH(p.trabajador); });
    const filasT = Object.entries(porT).sort((a, b) => b[1].e - a[1].e).map(([t, x]) => [esc(trab(t)?.nombre || "—"), esc(trab(t)?.puesto || ""), fNum(x.h, 1), fEur0(x.e)]);
    const cs = D.costes.filter(x => x.obra === o.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const filasC = cs.map(x => [fFecha(x.fecha), nombreTipoCoste(x.tipo), esc(nomProv(x.proveedor)), esc(x.concepto), esc(capNombre(o, x.cap)), fEur(num(x.importe))]);
    const us = D.usos.filter(u => u.obra === o.id);
    const filasU = us.map(u => [fFecha(u.fecha), esc(maq(u.maquina)?.nombre || "—"), fNum(num(u.horas), 1), fEur0(num(u.horas) * num(maq(u.maquina)?.costeHora))]);
    return `<div class="bloques">`
      + UI.caja("Mano de obra", UI.tabla([{t:"Trabajador"},{t:"Puesto"},{t:"Horas", num:true},{t:"Coste", num:true}], filasT, {vacio:"Sin partes de horas en esta obra."}), {derecha:`<a href="#" data-ir="partes">Apuntar partes</a>`, nota:`${fNum(c.horas, 0)} horas · ${fEur0(c.real.mo)}`})
      + (filasU.length ? UI.caja("Máquinas propias", UI.tabla([{t:"Fecha"},{t:"Máquina"},{t:"Horas", num:true},{t:"Coste", num:true}], filasU), {derecha:`<a href="#" data-ir="maquinaria">Ver maquinaria</a>`}) : "")
      + UI.caja("Materiales, subcontratas y alquileres", UI.tabla([{t:"Fecha"},{t:"Tipo"},{t:"Proveedor"},{t:"Concepto"},{t:"Capítulo"},{t:"Importe", num:true}], filasC, {vacio:"Sin compras cargadas a esta obra."}), {completo:true, derecha:`<a href="#" data-ir="compras">Apuntar compras</a>`, nota:"Importes sin IVA."})
      + `</div>`;
  },
  extras(o, c){
    const ex = D.extras.filter(e => e.obra === o.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const filas = ex.map(e => { const r = `extras:${e.id}`; return [UI.fechaT(`${r}:fecha`, e.fecha), UI.txtT(`${r}:desc`, e.desc, {ancho:"170px"}), UI.numT(`${r}:venta`, e.venta, {re:true}), UI.numT(`${r}:coste`, e.coste, {re:true}),
      UI.sel(`${r}:estado`, e.estado, ESTADOS_EXTRA, {clase:"campo campo-tabla"}), UI.chk(`${r}:firmado`, e.firmado, "Firmado"),
      `<span class="fila-btns"><button class="btn-sec btn-peq" type="button" data-accion="extra-imprimir" data-id="${e.id}">${ico("printer")}Para firmar</button>${UI.quitar("extra-quitar", e.id)}</span>`]; });
    const sel = extraImp && porId(D.extras, extraImp), cl = cli(o.cliente);
    const hoja = sel ? `<div class="presu" id="hoja-extra"><p class="presu-neg">${esc(D.ajustes.negocio || "Tu empresa")}</p><h3 class="presu-tit">Trabajo adicional · conformidad del cliente</h3>
        <p><strong>Obra:</strong> ${esc(o.nombre)}<br><strong>Cliente:</strong> ${esc(cl?.nombre || "")}<br><strong>Fecha:</strong> ${fFechaLarga(sel.fecha)} de ${sel.fecha.slice(0, 4)}</p>
        <p><strong>Trabajo:</strong> ${esc(sel.desc)}</p><p class="presu-precio num"><strong>Importe: ${fEur(num(sel.venta))}</strong> más IVA</p>
        <p class="presu-nota">Este trabajo no estaba en el presupuesto inicial. Con su firma, el cliente lo encarga y acepta su importe, que se facturará junto con la obra.</p>
        <div class="firmas"><p>Firma del cliente</p><p>Firma de la empresa</p></div></div>` : "";
    return UI.pregunta("¿Qué estoy haciendo que no cobro?", ex.length ? `Esta obra tiene <strong>${fEur0(sum(ex.filter(e => e.estado !== "rechazado"), e => num(e.venta)))}</strong> en trabajos fuera de presupuesto. ${c.extrasPend.length ? `<strong>${fEur0(sum(c.extrasPend, e => num(e.venta)))}</strong> están sin aprobar: que el cliente los firme antes de hacerlos.` : "Todos están aprobados."}` : "Apunta aquí cada trabajo que el cliente pide y no estaba en el presupuesto. Imprímelo para que lo firme y no se quede sin cobrar.")
      + `<div class="bloques">` + UI.caja("Extras y modificaciones", UI.tabla([{t:"Fecha"},{t:"Trabajo"},{t:"Precio", num:true},{t:"Coste", num:true},{t:"Estado"},{t:"Firma"},{t:""}], filas, {vacio:"Sin extras en esta obra."}) + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Nuevo extra", "extra-nuevo", {icono:"plus", sec:true})}</div>`,
          {completo:true, nota:"Los extras aprobados suman al importe de la obra y a su coste previsto. «Facturado» indica que ya lo has incluido en un cobro."})
      + (hoja ? UI.caja("Hoja para que la firme el cliente", hoja + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Imprimir", "extra-imprimir-ya", {icono:"printer"})}</div>`, {completo:true}) : "") + `</div>`;
  },
  cobros(o, c){
    const fs = D.facturas.filter(f => f.obra === o.id).sort((a, b) => a.fecha.localeCompare(b.fecha)), h = hoy();
    const filas = fs.map(f => { const t = tFac(f), r = `facturas:${f.id}`; return [UI.fechaT(`${r}:fecha`, f.fecha), UI.txtT(`${r}:concepto`, f.concepto, {ancho:"150px"}), UI.numT(`${r}:importe`, f.importe, {re:true}), `+${fEur(t.iva)}${t.ret ? `<span class="sub">−${fEur(t.ret)} retenido</span>` : ""}`, `<strong>${fEur(t.total)}</strong>`,
      UI.fechaT(`${r}:vence`, f.vence), f.cobrado ? `${UI.estado("ok", "Cobrado el")}<br>${UI.fechaT(`${r}:cobrado`, f.cobrado)}` : `${f.vence < h ? UI.estado("alto", "Vencido") : UI.estado("medio", "Pendiente")}<br><button class="btn-sec btn-peq" type="button" data-accion="fac-cobrar" data-id="${f.id}">Cobrado hoy</button>`,
      UI.quitar("fac-quitar", f.id)]; });
    const cert = o.cobro === "certificaciones";
    return UI.pregunta("¿Qué me falta por facturar y cobrar?", `Has hecho <strong>${fEur0(c.produccion)}</strong> y facturado <strong>${fEur0(c.facturado)}</strong>${c.sinFacturar > 1 ? `: te faltan <strong>${fEur0(c.sinFacturar)}</strong> por facturar` : ""}. Te deben <strong>${fEur0(c.pendienteCobro)}</strong>${c.retPend ? ` y tienes <strong>${fEur0(c.retPend)}</strong> retenidos como garantía` : ""}.`)
      + `<div class="bloques">` + UI.caja(cert ? "Certificaciones y cobros" : "Hitos de cobro", UI.tabla([{t:"Fecha"},{t:"Concepto"},{t:"Base", num:true},{t:"IVA y retención", num:true},{t:"A cobrar", num:true},{t:"Vence"},{t:"Estado"},{t:""}], filas, {vacio:"Sin cobros todavía."})
          + `<div class="fila-btns" style="margin-top:12px">${cert ? UI.btn(`Preparar certificación de lo hecho (${fEur0(c.sinFacturar)})`, "fac-certificar", {icono:"file-text"}) : ""}${UI.btn("Añadir hito o cobro", "fac-nueva", {icono:"plus", sec:true})}</div>`,
          {completo:true, nota:`${cert ? `Cada certificación recoge lo hecho desde la anterior y retiene un ${fNum(num(o.retencion), 1)} % como garantía. ` : ""}Es el seguimiento interno de tus cobros: las facturas oficiales las sigues haciendo con tu programa de facturación.`}) + `</div>`;
  },
  datos(o){
    const r = `obras:${o.id}`;
    return `<div class="bloques">` + UI.caja("Datos de la obra", `<div class="form-g form-obra">
        ${UI.texto("Código", `${r}:codigo`, o.codigo, {ph:"O-26-030"})}${UI.texto("Nombre de la obra", `${r}:nombre`, o.nombre, {ancho2:true})}
        <div class="fcampo"><label>Cliente</label><div class="fcampo-in">${UI.sel(`${r}:cliente`, o.cliente, opCli(), {vacio:"Elige…"})}<button class="btn-sec btn-peq" type="button" data-accion="obra-cliente-nuevo">Nuevo</button></div></div>
        ${UI.texto("Dirección", `${r}:direccion`, o.direccion, {ancho2:true})}
        <div class="fcampo"><label>Tipo</label><div class="fcampo-in">${UI.sel(`${r}:tipo`, o.tipo, TIPOS_OBRA.map(t => [t, t]))}</div></div>
        <div class="fcampo"><label>Estado</label><div class="fcampo-in">${UI.sel(`${r}:estado`, o.estado, ESTADOS_OBRA)}</div></div>
        ${UI.fecha("Inicio", `${r}:inicio`, o.inicio)}${UI.fecha("Fin previsto", `${r}:fin`, o.fin)}${UI.fecha("Fin real", `${r}:finReal`, o.finReal)}
        <div class="fcampo"><label>Cómo se cobra</label><div class="fcampo-in">${UI.sel(`${r}:cobro`, o.cobro, [["hitos","Por hitos (anticipo, a mitad, final…)"],["certificaciones","Por certificaciones mensuales"]])}</div></div>
        ${UI.campo("Retención de garantía", `${r}:retencion`, o.retencion, {sufijo:"%"})}
        <div class="fcampo"><label>Jefe de obra</label><div class="fcampo-in">${UI.sel(`${r}:jefe`, o.jefe, opTrab(), {vacio:"Sin asignar"})}</div></div>
        ${UI.texto("Notas", `${r}:nota`, o.nota, {ancho2:true})}</div>
        <p class="lat-tit" style="margin:18px 0 8px">Equipo habitual</p><div class="chk-lista">${D.trabajadores.filter(t => t.activo !== false).map(t => `<label class="chk"><input type="checkbox" data-equipo="${o.id}:${t.id}" ${o.equipo?.includes(t.id) ? "checked" : ""}> ${esc(t.nombre)}</label>`).join("")}</div>`,
        {completo:true, derecha:`<button class="btn-sec btn-peq peligro" type="button" data-accion="obra-borrar">Borrar obra</button>`}) + `</div>`;
  },
  acciones:{
    "obras-filtro"(el){ obraFiltro = el.dataset.v; pintar(); },
    "obra-tab"(el){ obraTab = el.dataset.v; extraImp = null; pintar(); },
    "obra-volver"(){ obraSel = null; pintar(); },
    "obra-nueva"(){
      const n = D.obras.length + 1, o = {id:uid(), codigo:`O-${hoy().slice(2,4)}-${String(n).padStart(3, "0")}`, nombre:"", cliente:"", direccion:"", tipo:"Reforma integral", estado:"preparacion", inicio:hoy(), fin:sumaDias(hoy(), 60), finReal:"",
        cobro:"hitos", retencion:0, jefe:"", equipo:[], fases:[], docs:{}, nota:"", capitulos:[], partidas:[]};
      D.obras.push(o); obraSel = o.id; obraTab = "datos"; guardar(); pintar();
    },
    async "obra-cliente-nuevo"(){ const c = await nuevoCliente(); if (!c) return; obraP(obraSel).cliente = c.id; guardar(); pintar(); },
    async "obra-borrar"(){ const o = obraP(obraSel); if (!o || !await confirmar(`Se borrará «${o.nombre || "la obra"}» con sus partes, compras, extras y cobros. ¿Seguimos?`)) return;
      ["partes","costes","usos","extras","facturas","incidencias","subcontratos"].forEach(k => { D[k] = D[k].filter(x => x.obra !== o.id); });
      D.obras = D.obras.filter(x => x.id !== o.id); obraSel = null; guardar(); pintar(); },
    "partida-nueva"(el){ const o = obraP(obraSel); o.partidas.push({id:uid(), cap:el.dataset.id, codigo:"", desc:"", ud:"ud", med:1, pv:"", mo:"", mat:"", maq:"", sub:"", av:0}); guardar(); pintar(); },
    "partida-quitar"(el){ const o = obraP(obraSel); o.partidas = o.partidas.filter(p => p.id !== el.dataset.id); guardar(); pintar(); },
    async "cap-quitar"(el){ const o = obraP(obraSel), n = o.partidas.filter(p => p.cap === el.dataset.id).length;
      if (n && !await confirmar(`El capítulo tiene ${n === 1 ? "1 partida" : `${n} partidas`}. ¿Lo quitamos con ${n === 1 ? "ella" : "ellas"}?`)) return;
      o.capitulos = o.capitulos.filter(c => c.id !== el.dataset.id); o.partidas = o.partidas.filter(p => p.cap !== el.dataset.id); guardar(); pintar(); },
    "cap-100"(el){ const o = obraP(obraSel), cap = o.capitulos.find(c => c.id === el.dataset.id); if (!cap) return;
      o.partidas.filter(p => p.cap === cap.id).forEach(p => p.av = 100); guardar(); pintar(); },
    "extra-nuevo"(){ D.extras.push({id:uid(), obra:obraSel, fecha:hoy(), desc:"", venta:"", coste:"", estado:"pendiente", firmado:false}); guardar(); pintar(); },
    "extra-quitar"(el){ D.extras = D.extras.filter(e => e.id !== el.dataset.id); if (extraImp === el.dataset.id) extraImp = null; guardar(); pintar(); },
    "extra-imprimir"(el){ extraImp = el.dataset.id; pintar(); $("#hoja-extra")?.scrollIntoView({behavior:"smooth", block:"center"}); },
    "extra-imprimir-ya"(){ imprimirSolo("#hoja-extra"); },
    "fac-nueva"(){ const o = obraP(obraSel); D.facturas.push({id:uid(), obra:o.id, concepto:"Nuevo hito", fecha:hoy(), importe:"", iva:num(D.ajustes.iva), retencion:num(o.retencion), vence:sumaDias(hoy(), num(cli(o.cliente)?.diasPago)), cobrado:"", devuelta:""}); guardar(); pintar(); },
    "fac-certificar"(){ const o = obraP(obraSel), c = calcObra(o); if (c.sinFacturar < 1) return avisar("No hay obra hecha pendiente de certificar. Actualiza antes el avance de las partidas.");
      const n = D.facturas.filter(f => f.obra === o.id && /^Certificación/.test(f.concepto)).length + 1;
      D.facturas.push({id:uid(), obra:o.id, concepto:`Certificación nº ${n}`, fecha:hoy(), importe:Math.round(c.sinFacturar * 100) / 100, iva:num(D.ajustes.iva), retencion:num(o.retencion), vence:sumaDias(hoy(), num(cli(o.cliente)?.diasPago) || 30), cobrado:"", devuelta:""}); guardar(); pintar(); },
    "fac-cobrar"(el){ const f = porId(D.facturas, el.dataset.id); f.cobrado = hoy(); guardar(); pintar(); },
    async "fac-quitar"(el){ if (!await confirmar("¿Quitar este cobro?")) return; D.facturas = D.facturas.filter(f => f.id !== el.dataset.id); guardar(); pintar(); }
  },
  async ui(el){
    if (el.dataset.ui === "cap-nuevo" && el.value) { const o = obraP(obraSel); let n = el.value; if (n === "__otro") { n = await pedir("Nombre del capítulo:"); if (!n) return pintar(); }
      const cap = {id:uid(), nombre:n.trim()}; o.capitulos.push(cap); o.partidas.push({id:uid(), cap:cap.id, codigo:"", desc:"", ud:"ud", med:1, pv:"", mo:"", mat:"", maq:"", sub:"", av:0}); guardar(); pintar(); }
  }
};
let extraImp = null;
REINICIAR.push(() => { extraImp = null; });
document.addEventListener("change", e => {
  const el = e.target; if (!D || soloLectura || !el.dataset.equipo) return;
  const [oid, tid] = el.dataset.equipo.split(":"), o = obraP(oid); if (!o) return;
  o.equipo = el.checked ? [...new Set([...(o.equipo || []), tid])] : (o.equipo || []).filter(x => x !== tid); guardar();
});
