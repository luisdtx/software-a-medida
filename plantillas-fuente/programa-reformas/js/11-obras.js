/* ===== Obras: presupuesto frente a coste real, avance, extras y cobros ===== */
let obraSel = null, obraTab = "resumen", obraFiltro = "activas";
REINICIAR.push(() => { obraSel = null; obraTab = "resumen"; obraFiltro = "activas"; });

MOD.obras = {
  render(){
    const o = obraSel && obraP(obraSel);
    return o ? this.ficha(o) : this.lista();
  },
  lista(){
    if (esJefe()) return this.listaJefe();
    const fil = {activas:o => ACTIVAS.includes(o.estado), terminadas:o => !ACTIVAS.includes(o.estado), todas:() => true}[obraFiltro];
    const xs = D.obras.filter(fil).map(o => ({o, c:calcObra(o)})).sort((a, b) => (b.o.inicio || "").localeCompare(a.o.inicio || ""));
    const filas = xs.map(({o, c}) => [
      `<a href="#" data-accion="abrir-obra" data-id="${o.id}" class="enlace-fila"><strong>${esc(o.nombre || "Obra sin nombre")}</strong></a><span class="sub">${esc(o.codigo || "")} · ${esc(o.tipo)} · ${esc(corto(nomCli(o.cliente), 30))}</span>`,
      UI.estado(o.estado === "curso" ? "ok" : o.estado === "parada" ? "alto" : o.estado === "preparacion" ? "info" : "medio", estadoObra(o.estado)),
      `${UI.barra(c.avance)} <span class="num">${fPct(c.avance, 0)}</span>`, fEur0(c.ventaTot), fEur0(c.costeReal), UI.desvio(c.desvioPct, c.costeEj),
      `<span class="${c.margenFinPct * 100 < num(D.ajustes.objetivoMargen) ? "t-baja" : ""}">${fEur0(c.margenFin)} · ${fPct(c.margenFinPct)}</span>`]);
    const act = D.obras.filter(o => ACTIVAS.includes(o.estado)).map(calcObra);
    return UI.cabecera("Obras", "Obras", "Cada obra con su presupuesto, lo que llevas gastado, lo que te va a dejar y lo que te deben.", `<span class="fila-btns" style="margin:0">${UI.btn("Exportar", "exportar", {icono:"download", sec:true})}${UI.btn("Nueva obra", "obra-nueva", {icono:"plus"})}</span>`)
      + `<div class="kpis">${UI.kpi({etq:"Obras en marcha", val:String(act.length), per:`${fEur0(sum(act, c => c.ventaTot))} contratados`})}${UI.kpi({etq:"Hecho hasta hoy", val:fEur0(sum(act, c => c.produccion)), per:"Producción de las obras en marcha"})}${UI.kpi({etq:"Gastado de más", val:fEur0(sum(act.filter(c => c.desvio > 0), c => c.desvio)), per:"Sobre lo previsto de lo hecho", mal:sum(act, c => c.desvio) > 0})}${UI.kpi({etq:"Margen previsto al terminar", val:fPct(sum(act, c => c.ventaTot) > 0 ? sum(act, c => c.margenFin) / sum(act, c => c.ventaTot) : NaN), per:`Tu objetivo: ${fNum(num(D.ajustes.objetivoMargen), 0)} %`})}</div>`
      + UI.tabs([["activas","En marcha"],["terminadas","Terminadas"],["todas","Todas"]], obraFiltro, "obras-filtro")
      + `<div class="bloques">` + UI.caja("", UI.tabla([{t:"Obra"},{t:"Estado"},{t:"Avance"},{t:"Importe", num:true},{t:"Gastado", num:true},{t:"Coste frente a lo previsto"},{t:"Te deja al terminar", num:true}], filas, {vacio:"No hay obras aquí. Crea una o convierte un presupuesto aceptado en obra."}), {completo:true}) + `</div>`;
  },
  /* El jefe de obra: solo sus obras, sin importes ni márgenes salvo que tenga «ver precios» */
  listaJefe(){
    const fil = {activas:o => ACTIVAS.includes(o.estado), terminadas:o => !ACTIVAS.includes(o.estado), todas:() => true}[obraFiltro], dinero = verDinero();
    const xs = D.obras.filter(fil).map(o => ({o, c:calcObra(o)})).sort((a, b) => (b.o.inicio || "").localeCompare(a.o.inicio || ""));
    const filas = xs.map(({o, c}) => [
      `<a href="#" data-accion="abrir-obra" data-id="${o.id}" class="enlace-fila"><strong>${esc(o.nombre || "Obra sin nombre")}</strong></a><span class="sub">${esc(o.codigo || "")} · ${esc(corto(o.direccion || nomCli(o.cliente), 40))}</span>`,
      UI.estado(o.estado === "curso" ? "ok" : o.estado === "parada" ? "alto" : o.estado === "preparacion" ? "info" : "medio", estadoObra(o.estado)),
      `${UI.barra(c.avance)} <span class="num">${fPct(c.avance, 0)}</span>`, o.fin ? fFecha(o.fin) : "—",
      ...(dinero ? [fEur0(c.costeReal), UI.desvio(c.desvioPct, c.costeEj)] : [])]);
    const h = hoy(), lunes = sumaDias(h, -diaSem(h)), act = D.obras.filter(o => ACTIVAS.includes(o.estado));
    return UI.cabecera("Obras", "Tus obras", "Las obras de las que eres jefe de obra. Apunta lo hecho cada semana, los partes de horas y las compras de cada una.")
      + `<div class="kpis">${UI.kpi({etq:"Obras en marcha", val:String(act.length), per:"De las que eres jefe de obra"})}${UI.kpi({etq:"Horas esta semana", val:fNum(sum(D.partes.filter(p => p.fecha >= lunes && p.fecha <= h), p => num(p.horas)), 0), per:"En tus obras"})}${UI.kpi({etq:"Repasos sin hacer", val:String(D.repasos.filter(r => r.estado !== "hecho").length), per:"Antes de entregar"})}</div>`
      + UI.tabs([["activas","En marcha"],["terminadas","Terminadas"],["todas","Todas"]], obraFiltro, "obras-filtro")
      + `<div class="bloques">` + UI.caja("", UI.tabla([{t:"Obra"},{t:"Estado"},{t:"Hecho"},{t:"Fin previsto"}, ...(dinero ? [{t:"Gastado", num:true},{t:"Coste frente a lo previsto"}] : [])], filas,
          {vacio:D.obras.length ? "No hay obras aquí." : "Todavía no tienes obras asignadas. Pide al dueño del programa que te ponga como jefe de obra en las tuyas."}), {completo:true}) + `</div>`;
  },
  fichaJefe(o, c){
    const nf = fotosObra(o.id).length, tf = ["fotos", `Fotos${nf ? ` (${nf})` : ""}`];
    const tabs = verDinero() ? [["avance","Avance"],tf,["resumen","Cómo va"],["costes","Costes"]] : [["avance","Avance"],tf];
    if (!tabs.some(t => t[0] === obraTab)) obraTab = "avance";
    const cl = cli(o.cliente), sub = [o.codigo, cl ? cl.nombre + (cl.telefono ? ` (${cl.telefono})` : "") : "", o.direccion, o.fin ? `fin previsto ${fFecha(o.fin)}` : ""].filter(Boolean).map(esc).join(" · ");
    const cab = UI.cabecera("Obras", esc(o.nombre || "Obra sin nombre"), `${sub}${sub ? " · " : ""}${estadoObra(o.estado)}`,
      `<span class="fila-btns" style="margin:0"><button class="btn-sec btn-peq" type="button" data-accion="obra-volver">${ico("chevron-right")}Tus obras</button></span>`);
    const cuerpo = obraTab === "resumen" ? this.resumen(o, c) : obraTab === "costes" ? this.costes(o, c) : obraTab === "fotos" ? `<div class="bloques">${cajaFotosObra(o)}</div>` : this.avance(o, c);
    return cab + UI.tabs(tabs, obraTab, "obra-tab") + cuerpo;
  },
  /* Avance para el jefe de obra: el % hecho de cada partida, sin precios (salvo con «ver precios») */
  avance(o, c){
    const dinero = verDinero(), col = dinero ? 4 : 3;
    const grupos = o.capitulos.map(cap => { const ps = o.partidas.filter(p => p.cap === cap.id); if (!ps.length) return "";
      const filas = ps.map(p => `<tr><td>${p.codigo ? `<strong class="av-cod">${esc(p.codigo)}</strong> ` : ""}${esc(p.desc || "")}</td><td class="dcha num">${fNum(num(p.med), 2)} ${esc(p.ud || "")}</td>${dinero ? `<td class="dcha num">${fEur0(num(p.med) * num(p.pv))}</td>` : ""}
          <td class="dcha"><span class="av-in">${UI.numT(`obras:${o.id}:partidas:${p.id}:av`, p.av, {ancho:"56px", re:true})}<span>%</span></span></td></tr>`).join("");
      const quedan = !soloLectura && ps.some(p => num(p.av) < 100);
      return `<tbody><tr class="fila-cap"><td colspan="${col - 1}"><strong>${esc(cap.nombre)}</strong>${quedan ? ` <button class="btn-sec btn-peq" type="button" data-accion="cap-100" data-id="${cap.id}">${ico("check")}Capítulo terminado</button>` : ""}</td><td class="dcha num"><strong>${fPct(avanceDe(ps), 0)}</strong></td></tr>${filas}</tbody>`; }).join("");
    const tabla = grupos ? `<div class="scroll"><table class="tabla-demo tabla-avance"><thead><tr><th>Partida</th><th class="dcha">Medición</th>${dinero ? `<th class="dcha">Importe</th>` : ""}<th class="dcha">Hecho</th></tr></thead>${grupos}
        <tfoot><tr><td colspan="${col - 1}"><strong>Toda la obra</strong></td><td class="dcha num"><strong>${fPct(c.avance, 0)}</strong></td></tr></tfoot></table></div>
        ${soloLectura ? "" : `<div class="fila-btns" style="margin-top:12px"><button class="btn" type="button" data-accion="avance-guardar">${ico("check")}Guardar el avance de hoy</button></div>`}`
      : `<p class="vacio-msg">Esta obra todavía no tiene partidas. Las pone la oficina o el dueño del programa.</p>`;
    return `<div class="bloques">` + UI.caja("¿Cuánto está hecho?", tabla, {completo:true,
        nota:"Pon el porcentaje hecho de cada partida, por ejemplo cada viernes, y pulsa «Guardar el avance de hoy». La oficina lo ve al momento y lo usa para facturar."})
      + historialAvance(o) + `</div>`;
  },
  ficha(o){
    if (esJefe()) return this.fichaJefe(o, calcObra(o));
    const nf = fotosObra(o.id).length, c = calcObra(o), tabs = [["resumen","Resumen"],["partidas","Partidas y avance"],["costes","Costes"],["extras",`Extras${c.extrasPend.length ? ` (${c.extrasPend.length})` : ""}`],["cobros","Cobros"],["fotos",`Fotos${nf ? ` (${nf})` : ""}`],["datos","Datos de la obra"]];
    const cab = UI.cabecera("Obras", esc(o.nombre || "Obra sin nombre"), `${esc(o.codigo || "")} · ${esc(nomCli(o.cliente))} · ${estadoObra(o.estado)}${o.fin ? ` · fin previsto ${fFecha(o.fin)}` : ""}`,
      `<span class="fila-btns" style="margin:0"><button class="btn-sec btn-peq" type="button" data-accion="obra-informe">${ico("printer")}Informe de la obra</button><button class="btn-sec btn-peq" type="button" data-accion="obra-volver">${ico("chevron-right")}Todas las obras</button></span>`);
    const cuerpo = {resumen:() => this.resumen(o, c), partidas:() => this.partidas(o, c), costes:() => this.costes(o, c), extras:() => this.extras(o, c), cobros:() => this.cobros(o, c), fotos:() => `<div class="bloques">${cajaFotosObra(o)}</div>`, datos:() => this.datos(o)}[obraTab] || (() => this.resumen(o, c));
    return cab + UI.tabs(tabs, obraTab, "obra-tab") + cuerpo() + `<div class="bloques">${informeObra(o, c)}</div>`;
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
      + (esJefe() ? "" : UI.caja("Caja de la obra: ¿quién la está financiando?", (() => { const cj = cajaObra(o); return `<p class="caja-frase ${cj.saldo < 0 ? "t-baja" : "t-sube"}">${cj.saldo < 0 ? `La estás financiando tú con <strong>${fEur0(-cj.saldo)}</strong>` : `El cliente va por delante: la obra te ha dado <strong>${fEur0(cj.saldo)}</strong>`}</p>
          <dl class="resumen-g">
          <div><dt>Has cobrado (sin IVA ni retención)</dt><dd class="num">${fEur0(cj.cobrado)}</dd></div>
          <div><dt>Has pagado en compras y subcontratas</dt><dd class="num">−${fEur0(cj.compras)}</dd></div>
          <div><dt>Mano de obra y máquinas propias</dt><dd class="num">−${fEur0(cj.mo + cj.maq)}</dd></div>
          <div><dt>Hecho sin facturar</dt><dd class="num">${fEur0(c.sinFacturar)}</dd></div>
          <div><dt>Facturado y pendiente de cobro (con IVA)</dt><dd class="num"><strong>${fEur0(c.pendienteCobro)}</strong></dd></div>
          <div><dt>Retenciones de garantía</dt><dd class="num">${fEur0(c.retPend)}</dd></div></dl>`; })(),
          {nota:"Sin IVA. Si la obra va en negativo, la estás pagando con tu dinero o con tu póliza: factura lo hecho, pide un anticipo o ajusta los hitos de cobro."}))
      + (activo("pedidos") ? (() => { const k = comprometidoObra(o); return UI.caja("Lo que ya tienes comprometido", `<p class="caja-frase">${k.total > k.previsto * 1.02 ? `<span class="t-baja">Ya tienes comprometidos <strong>${fEur0(k.total)}</strong>, ${fEur0(k.total - k.previsto)} más que el coste previsto.</span>` : `Tienes comprometido el <strong>${fPct(k.pct, 0)}</strong> del coste previsto: te quedan <strong>${fEur0(k.libre)}</strong> por comprometer.`}</p>
          <dl class="resumen-g"><div><dt>Gastado</dt><dd class="num">${fEur0(k.real)}</dd></div><div><dt>Pedidos sin facturar (${k.nPed})</dt><dd class="num">${fEur0(k.pedidos)}</dd></div><div><dt>Subcontratas por certificar</dt><dd class="num">${fEur0(k.subs)}</dd></div>
          <div><dt><strong>Comprometido</strong></dt><dd class="num"><strong>${fEur0(k.total)}</strong></dd></div><div><dt>Coste previsto de la obra</dt><dd class="num">${fEur0(k.previsto)}</dd></div></dl>`,
          {derecha:`<a href="#" data-ir="pedidos">Ver pedidos</a>`, nota:"Lo comprometido es lo que la obra va a costar seguro aunque aún no haya llegado la factura."}); })() : "")
      + `</div>`;
  },
  partidas(o, c){
    const ro = soloLectura ? " disabled" : "";
    const grupos = o.capitulos.map(cap => { const ps = o.partidas.filter(p => p.cap === cap.id);
      const filas = ps.map(p => { const cu = num(p.mo) + num(p.mat) + num(p.maq) + num(p.sub), r = `obras:${o.id}:partidas:${p.id}`;
        return `<tr><td><input class="campo campo-tabla" style="width:64px" data-b="${r}:codigo" data-t="txt" value="${esc(p.codigo)}"${ro}></td>
          <td>${UI.txtT(`${r}:desc`, p.desc, {ancho:"220px"})}</td><td><input class="campo campo-tabla" style="width:48px" data-b="${r}:ud" data-t="txt" value="${esc(p.ud)}"${ro}></td>
          <td class="dcha">${celdaMed("obras", o.id, p, r, "74px")}</td><td class="dcha">${UI.numT(`${r}:pv`, p.pv, {ancho:"80px", re:true})}</td>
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
        <div class="fila-btns" style="margin-top:12px"><select class="campo" style="max-width:320px" data-ui="cap-nuevo"><option value="">Añadir capítulo…</option>${lista("capitulos").filter(n => !o.capitulos.some(c => c.nombre === n)).map(n => `<option>${esc(n)}</option>`).join("")}<option value="__otro">Otro nombre…</option></select>
        <button class="btn-sec" type="button" data-accion="avance-guardar">${ico("check")}Guardar el avance de hoy</button></div>`,
      {completo:true, nota:"Precio y costes son por unidad (sin IVA). «Hecho» es el porcentaje ejecutado de cada partida: actualízalo cada semana o cada certificación y el programa calcula lo que debería haber costado. Las partidas importadas de Presto o Arquímedes traen su coste descompuesto."}) + editorMed("obras", o.id) + historialAvance(o) + `</div>`;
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
      + (filasU.length ? UI.caja("Máquinas propias", UI.tabla([{t:"Fecha"},{t:"Máquina"},{t:"Horas", num:true},{t:"Coste", num:true}], filasU), {derecha:activo("maquinaria") ? `<a href="#" data-ir="maquinaria">Ver maquinaria</a>` : ""}) : "")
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
      UI.fechaT(`${r}:vence`, f.vence) + (/^Certificaci/i.test(f.concepto) ? `<br><button class="enlace-btn" type="button" data-accion="rv-ver" data-id="${f.id}">Relación valorada</button>` : ""), f.cobrado ? `${UI.estado("ok", "Cobrado el")}<br>${UI.fechaT(`${r}:cobrado`, f.cobrado)}` : `${f.vence < h ? UI.estado("alto", "Vencido") : UI.estado("medio", "Pendiente")}<br><button class="btn-sec btn-peq" type="button" data-accion="fac-cobrar" data-id="${f.id}">Cobrado hoy</button>`,
      UI.quitar("fac-quitar", f.id)]; });
    const cert = o.cobro === "certificaciones";
    return UI.pregunta("¿Qué me falta por facturar y cobrar?", `Has hecho <strong>${fEur0(c.produccion)}</strong> y facturado <strong>${fEur0(c.facturado)}</strong>${c.sinFacturar > 1 ? `: te faltan <strong>${fEur0(c.sinFacturar)}</strong> por facturar` : ""}. Te deben <strong>${fEur0(c.pendienteCobro)}</strong>${c.retPend ? ` y tienes <strong>${fEur0(c.retPend)}</strong> retenidos como garantía` : ""}.`)
      + `<div class="bloques">` + UI.caja(cert ? "Certificaciones y cobros" : "Hitos de cobro", UI.tabla([{t:"Fecha"},{t:"Concepto"},{t:"Base", num:true},{t:"IVA y retención", num:true},{t:"A cobrar", num:true},{t:"Vence"},{t:"Estado"},{t:""}], filas, {vacio:"Sin cobros todavía."})
          + `<div class="fila-btns" style="margin-top:12px">${cert ? UI.btn(`Preparar certificación de lo hecho (${fEur0(c.sinFacturar)})`, "fac-certificar", {icono:"file-text"}) : ""}${UI.btn("Relación valorada de lo hecho hasta hoy", "rv-hoy", {icono:"file-text", sec:true})}${UI.btn("Añadir hito o cobro", "fac-nueva", {icono:"plus", sec:true})}</div>`,
          {completo:true, nota:`${cert ? `Cada certificación recoge lo hecho desde la anterior y retiene un ${fNum(num(o.retencion), 1)} % como garantía. ` : ""}Es el seguimiento interno de tus cobros: las facturas oficiales las sigues haciendo con tu programa de facturación.`}) + relacionValorada(o) + `</div>`;
  },
  datos(o){
    const r = `obras:${o.id}`;
    return `<div class="bloques">` + UI.caja("Datos de la obra", `<div class="form-g form-obra">
        ${UI.texto("Código", `${r}:codigo`, o.codigo, {ph:"O-26-030"})}${UI.texto("Nombre de la obra", `${r}:nombre`, o.nombre, {ancho2:true})}
        <div class="fcampo"><label>Cliente</label><div class="fcampo-in">${UI.sel(`${r}:cliente`, o.cliente, opCli(), {vacio:"Elige…"})}<button class="btn-sec btn-peq" type="button" data-accion="obra-cliente-nuevo">Nuevo</button></div></div>
        ${UI.texto("Dirección", `${r}:direccion`, o.direccion, {ancho2:true})}
        <div class="fcampo"><label>Tipo</label><div class="fcampo-in">${UI.sel(`${r}:tipo`, o.tipo, [...new Set([...lista("tiposObra"), o.tipo].filter(Boolean))].map(t => [t, t]))}</div></div>
        <div class="fcampo"><label>Estado</label><div class="fcampo-in">${UI.sel(`${r}:estado`, o.estado, ESTADOS_OBRA)}</div></div>
        ${UI.fecha("Inicio", `${r}:inicio`, o.inicio)}${UI.fecha("Fin previsto", `${r}:fin`, o.fin)}${UI.fecha("Fin real", `${r}:finReal`, o.finReal)}
        <div class="fcampo"><label>Cómo se cobra</label><div class="fcampo-in">${UI.sel(`${r}:cobro`, o.cobro, [["hitos","Por hitos (anticipo, a mitad, final…)"],["certificaciones","Por certificaciones mensuales"]])}</div></div>
        ${UI.campo("Retención de garantía", `${r}:retencion`, o.retencion, {sufijo:"%"})}
        <div class="fcampo"><label>IVA con el que facturas esta obra</label><div class="fcampo-in">${UI.sel(`${r}:iva`, String(o.iva ?? ivaObra(o)), IVAS)}</div></div>
        <div class="fcampo"><label>Jefe de obra</label><div class="fcampo-in">${UI.sel(`${r}:jefe`, o.jefe, opTrab(), {vacio:"Sin asignar"})}</div></div>
        ${camposPropios("obras", o, r)}${UI.texto("Notas", `${r}:nota`, o.nota, {ancho2:true})}</div>
        <p class="lat-tit" style="margin:18px 0 8px">Equipo habitual</p><div class="chk-lista">${D.trabajadores.filter(t => t.activo !== false).map(t => `<label class="chk"><input type="checkbox" data-equipo="${o.id}:${t.id}" ${o.equipo?.includes(t.id) ? "checked" : ""}> ${esc(t.nombre)}</label>`).join("")}</div>`,
        {completo:true, derecha:esDueno() ? `<button class="btn-sec btn-peq peligro" type="button" data-accion="obra-borrar">Borrar obra</button>` : ""})
      + UI.caja("Documentos de la obra", UI.tabla([{t:"Documento"},{t:"¿Lo tienes?"},{t:"Caduca"},{t:"Notas"}], lista("docsObra").map(d => { const e = docEst(o, d.k), h = hoy();
          return [`<strong>${esc(d.nombre)}</strong><br>${!e.ok ? UI.estado("alto", "Falta") : e.vence && e.vence < h ? UI.estado("alto", "Caducado") : e.vence && e.vence <= sumaDias(h, 30) ? UI.estado("medio", "Vence pronto") : UI.estado("ok", "En regla")}`,
            `<label class="chk"><input type="checkbox" data-docobra="${o.id}:${d.k}:ok" ${e.ok ? "checked" : ""}> Sí</label>`, `<input class="campo campo-tabla" type="date" data-docobra="${o.id}:${d.k}:vence" value="${esc(e.vence)}">`,
            `<input class="campo campo-tabla" style="min-width:160px" data-docobra="${o.id}:${d.k}:nota" value="${esc(e.nota)}" placeholder="Nº, organismo…">`]; })),
          {completo:true, nota:"La lista de documentos la cambias en Ajustes → Listas y campos. Te avisamos de lo que falta y de lo que caduca en los próximos 30 días."}) + `</div>`;
  },
  exportar(){ csv([["Código","Obra","Cliente","Tipo","Estado","Inicio","Fin previsto","Importe","Hecho %","Coste real","Margen al terminar","Facturado","Pendiente de cobro","Caja de la obra", ...nombresCampos("obras")],
    ...D.obras.map(o => { const c = calcObra(o); return [o.codigo, o.nombre, nomCli(o.cliente), o.tipo, estadoObra(o.estado), fFecha(o.inicio), fFecha(o.fin), Math.round(c.ventaTot), Math.round(c.avance * 100), Math.round(c.costeReal), Math.round(c.margenFin), Math.round(c.facturado), Math.round(c.pendienteCobro), Math.round(cajaObra(o).saldo), ...valorCampos("obras", o)]; })], "obras"); },
  acciones:{
    "obras-filtro"(el){ obraFiltro = el.dataset.v; pintar(); },
    "obra-tab"(el){ obraTab = el.dataset.v; extraImp = null; pintar(); },
    "obra-volver"(){ obraSel = null; rvSel = null; pintar(); },
    "obra-informe"(){ imprimirSolo("#informe-obra"); },
    "avance-guardar"(){ guardarAvance(obraP(obraSel), "Avance guardado"); guardar(); pintar(); avisar(esJefe() ? "Guardado el avance de hoy. Lo verás en el historial y la oficina ya lo tiene." : "Guardado el avance de hoy. Lo verás en el historial y en la producción de cada mes."); },
    "avance-quitar"(el){ const o = obraP(obraSel); o.avances = (o.avances || []).filter(a => a.id !== el.dataset.id); guardar(); pintar(); },
    "rv-ver"(el){ rvSel = el.dataset.id; pintar(); requestAnimationFrame(() => $("#rv-caja")?.scrollIntoView({behavior:"smooth", block:"start"})); },
    "rv-hoy"(){ rvSel = "hoy"; pintar(); requestAnimationFrame(() => $("#rv-caja")?.scrollIntoView({behavior:"smooth", block:"start"})); },
    "rv-cerrar"(){ rvSel = null; pintar(); },
    "rv-imprimir"(){ imprimirSolo("#rv-doc"); },
    "obra-nueva"(){
      const n = D.obras.length + 1, o = {id:uid(), codigo:`O-${hoy().slice(2,4)}-${String(n).padStart(3, "0")}`, nombre:"", cliente:"", direccion:"", tipo:"Reforma integral", estado:"preparacion", inicio:hoy(), fin:sumaDias(hoy(), 60), finReal:"",
        cobro:"hitos", retencion:0, jefe:"", equipo:[], fases:[], docs:{}, nota:"", capitulos:[], partidas:[]};
      D.obras.push(o); obraSel = o.id; obraTab = "datos"; guardar(); pintar();
    },
    async "obra-cliente-nuevo"(){ const c = await nuevoCliente(); if (!c) return; obraP(obraSel).cliente = c.id; guardar(); pintar(); },
    async "obra-borrar"(){ const o = obraP(obraSel); if (!o || !await confirmar(`Se borrará «${o.nombre || "la obra"}» con sus partes, compras, extras, cobros y fotos. ¿Seguimos?`)) return;
      await quitarFotos(f => f.obra === o.id);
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
    "fac-nueva"(){ const o = obraP(obraSel); D.facturas.push({id:uid(), obra:o.id, concepto:"Nuevo hito", fecha:hoy(), importe:"", iva:ivaObra(o), retencion:num(o.retencion), vence:sumaDias(hoy(), num(cli(o.cliente)?.diasPago)), cobrado:"", devuelta:""}); guardar(); pintar(); },
    "fac-certificar"(){ const o = obraP(obraSel), c = calcObra(o); if (c.sinFacturar < 1) return avisar("No hay obra hecha pendiente de certificar. Actualiza antes el avance de las partidas.");
      const n = D.facturas.filter(f => f.obra === o.id && /^Certificación/.test(f.concepto)).length + 1;
      const f = {id:uid(), obra:o.id, concepto:`Certificación nº ${n}`, fecha:hoy(), importe:Math.round(c.sinFacturar * 100) / 100, iva:ivaObra(o), retencion:num(o.retencion), vence:sumaDias(hoy(), num(cli(o.cliente)?.diasPago) || 30), cobrado:"", devuelta:"", avance:fotoAvance(o)};
      D.facturas.push(f); guardarAvance(o, `Certificación nº ${n}`); rvSel = f.id; guardar(); pintar(); requestAnimationFrame(() => $("#rv-caja")?.scrollIntoView({behavior:"smooth", block:"start"})); },
    "fac-cobrar"(el){ const f = porId(D.facturas, el.dataset.id); f.cobrado = hoy(); guardar(); pintar(); },
    async "fac-quitar"(el){ if (!await confirmar("¿Quitar este cobro?")) return; D.facturas = D.facturas.filter(f => f.id !== el.dataset.id); guardar(); pintar(); }
  },
  async ui(el){
    if (el.dataset.ui === "cap-nuevo" && el.value) { const o = obraP(obraSel); let n = el.value; if (n === "__otro") { n = await pedir("Nombre del capítulo:"); if (!n) return pintar(); }
      const cap = {id:uid(), nombre:n.trim()}; o.capitulos.push(cap); o.partidas.push({id:uid(), cap:cap.id, codigo:"", desc:"", ud:"ud", med:1, pv:"", mo:"", mat:"", maq:"", sub:"", av:0}); guardar(); pintar(); }
  }
};
let extraImp = null, rvSel = null;
REINICIAR.push(() => { extraImp = null; rvSel = null; });
/* Documentos de la obra */
document.addEventListener("change", e => {
  const el = e.target; if (!D || soloLectura || !el.dataset.docobra) return;
  const [oid, k, campo] = el.dataset.docobra.split(":"), o = obraP(oid); if (!o) return;
  const d = docEst(o, k); d[campo] = el.type === "checkbox" ? el.checked : el.value; (o.docs ||= {})[k] = d; guardar(); repintar();
});

/* Historial del avance: una foto por fecha */
function historialSinPrecios(o){
  const xs = [...(o.avances || [])].sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!xs.length) return UI.caja("Historial del avance", `<p class="vacio-msg">Cada vez que pulses «Guardar el avance de hoy», queda guardado aquí con su fecha.</p>`, {completo:true});
  let prev = 0;
  const filas = xs.map(a => { const p = avanceDe(o.partidas, a.valores), d = p - prev; prev = p;
    return [fFecha(a.fecha), esc(a.nota || ""), `${UI.barra(p)} <span class="num">${fPct(p, 0)}</span>`, `<strong>${d >= 0 ? "+" : ""}${fNum(d * 100, 0)} puntos</strong>`, UI.quitar("avance-quitar", a.id)]; }).reverse();
  return UI.caja("Historial del avance", UI.tabla([{t:"Fecha"},{t:"Nota"},{t:"Hecho"},{t:"Avance desde la vez anterior"},{t:""}], filas), {completo:true});
}
function historialAvance(o){
  if (!verDinero()) return historialSinPrecios(o);
  const xs = [...(o.avances || [])].sort((a, b) => a.fecha.localeCompare(b.fecha)), v = calcObra(o).venta;
  if (!xs.length) return UI.caja("Historial del avance", `<p class="vacio-msg">Cada vez que pulses «Guardar el avance de hoy» o prepares una certificación, queda guardado aquí con su fecha. Así sabes lo que produces cada mes.</p>`, {completo:true});
  let prev = 0;
  const filas = xs.map(a => { const p = prodDe(o, a.valores), d = p - prev; prev = p;
    return [fFecha(a.fecha), esc(a.nota || ""), `${UI.barra(v > 0 ? p / v : 0)} <span class="num">${fPct(v > 0 ? p / v : 0, 0)}</span>`, fEur0(p), `<strong>${d >= 0 ? "+" : ""}${fEur0(d)}</strong>`, UI.quitar("avance-quitar", a.id)]; }).reverse();
  return UI.caja("Historial del avance", UI.tabla([{t:"Fecha"},{t:"Nota"},{t:"Hecho"},{t:"Producción a origen", num:true},{t:"Producido en el periodo", num:true},{t:""}], filas), {completo:true, nota:"Producción: lo hecho valorado a precio de venta, sin IVA. La certificación de cada periodo es lo producido desde la anterior."});
}

/* Relación valorada a origen: por partida, lo hecho hasta hoy, lo ya certificado y lo de esta certificación */
function relacionValorada(o){
  if (!rvSel) return "";
  const certs = certsDe(o), f = rvSel === "hoy" ? null : porId(D.facturas, rvSel);
  if (rvSel !== "hoy" && !f) return "";
  const actual = f ? avanceEnCert(o, f) : fotoAvance(o);
  const ant = f ? certs.filter(x => x.fecha < f.fecha || (x.fecha === f.fecha && certs.indexOf(x) < certs.indexOf(f))).at(-1) : certs.at(-1);
  const previo = ant ? avanceEnCert(o, ant) : f ? {} : avanceFacturado(o, hoy());
  const filas = [], porCap = {};
  o.capitulos.forEach(cap => { const ps = o.partidas.filter(p => p.cap === cap.id); if (!ps.length) return;
    filas.push(`<tr class="fila-cap"><td colspan="8"><strong>${esc(cap.nombre)}</strong></td></tr>`);
    ps.forEach(p => { const m = num(p.med), pv = num(p.pv), a = num(actual[p.id] ?? 0), b = num(previo[p.id] ?? 0), io = m * pv * a / 100, ia = m * pv * b / 100;
      porCap[cap.id] = (porCap[cap.id] || 0) + io - ia;
      filas.push(`<tr><td>${esc(p.codigo || "")}</td><td>${esc(p.desc)}</td><td>${esc(p.ud)}</td><td class="dcha num">${fNum(m, 2)}</td><td class="dcha num">${fEur(pv)}</td><td class="dcha num">${fNum(m * a / 100, 2)} <span class="sub">${fNum(a, 0)} %</span></td><td class="dcha num">${fEur(io)}</td><td class="dcha num"><strong>${fEur(io - ia)}</strong></td></tr>`); }); });
  const origen = prodDe(o, actual), anterior = prodDe(o, previo), esta = origen - anterior;
  const ret = esta * num(f?.retencion ?? o.retencion) / 100, iva = esta * num(f?.iva ?? ivaObra(o)) / 100, cl = cli(o.cliente);
  const titulo = f ? `Relación valorada · ${esc(f.concepto)}` : "Relación valorada de lo hecho hasta hoy";
  const doc = `<div class="presu ancho" id="rv-doc">${cabDoc(titulo, `Obra: ${esc(o.nombre)}${o.codigo ? ` (${esc(o.codigo)})` : ""} · Cliente: ${esc(cl?.nombre || "")} · Fecha: ${fFecha(f?.fecha || hoy())}`)}
    <div class="scroll"><table class="presu-tabla rv-tabla"><thead><tr><th>Código</th><th>Partida</th><th>Ud.</th><th class="dcha">Medición</th><th class="dcha">Precio</th><th class="dcha">Hecho a origen</th><th class="dcha">Importe a origen</th><th class="dcha">Esta certificación</th></tr></thead><tbody>${filas.join("")}</tbody></table></div>
    <dl class="resumen-g" style="max-width:420px;margin-left:auto">
      <div><dt>Ejecutado a origen</dt><dd class="num">${fEur(origen)}</dd></div>
      <div><dt>${ant || f ? "Certificado anteriormente" : "Facturado anteriormente"}</dt><dd class="num">−${fEur(anterior)}</dd></div>
      <div><dt><strong>Importe de esta certificación</strong></dt><dd class="num"><strong>${fEur(esta)}</strong></dd></div>
      ${ret ? `<div><dt>Retención de garantía (${fNum(num(f?.retencion ?? o.retencion), 1)} %)</dt><dd class="num">−${fEur(ret)}</dd></div>` : ""}
      <div><dt>IVA: ${esc(nombreIva(f?.iva ?? ivaObra(o)))}</dt><dd class="num">${fEur(iva)}</dd></div>
      <div><dt><strong>Líquido a percibir</strong></dt><dd class="num"><strong>${fEur(esta - ret + iva)}</strong></dd></div></dl>
    <p class="presu-nota">Documento de seguimiento de obra. No es una factura.</p><div class="firmas"><p>La dirección facultativa o el cliente</p><p>La empresa</p></div>${pieDoc()}</div>`;
  return UI.caja(titulo, doc + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Imprimir o guardar en PDF", "rv-imprimir", {icono:"printer"})}${UI.btn("Cerrar", "rv-cerrar", {sec:true})}</div>`,
    {completo:true, id:"rv-caja", nota:f && !f.avance ? "Esta certificación es anterior al historial de avance: el avance de cada partida se ha estimado a partir de lo certificado." : ""});
}

/* Informe de la obra para imprimir (socio, banco o cliente) */
function informeObra(o, c){
  const pc = porCapitulo(o), cj = cajaObra(o);
  return `<div class="solo-imp" id="informe-obra"><div class="presu ancho">${cabDoc(`Informe de obra: ${esc(o.nombre)}`, `${esc(o.codigo || "")} · ${esc(nomCli(o.cliente))} · ${estadoObra(o.estado)} · a ${fFecha(hoy())}`)}
    <table class="presu-tabla"><tbody>
      <tr><td>Importe de la obra (con extras)</td><td class="dcha num">${fEur0(c.ventaTot)}</td><td>Hecho</td><td class="dcha num">${fPct(c.avance, 0)} · ${fEur0(c.produccion)}</td></tr>
      <tr><td>Coste previsto de lo hecho</td><td class="dcha num">${fEur0(c.costeEj)}</td><td>Coste real hasta hoy</td><td class="dcha num">${fEur0(c.costeReal)}</td></tr>
      <tr><td>Margen previsto al terminar</td><td class="dcha num">${fEur0(c.margenFin)} · ${fPct(c.margenFinPct)}</td><td>Margen presupuestado</td><td class="dcha num">${fEur0(c.margenIni)} · ${fPct(c.margenIniPct)}</td></tr>
      <tr><td>Facturado</td><td class="dcha num">${fEur0(c.facturado)}</td><td>Pendiente de cobro</td><td class="dcha num">${fEur0(c.pendienteCobro)}</td></tr>
      <tr><td>Caja de la obra</td><td class="dcha num">${fEur0(cj.saldo)}</td><td>Extras pendientes de firmar</td><td class="dcha num">${fEur0(sum(c.extrasPend, e => num(e.venta)))}</td></tr></tbody></table>
    <table class="presu-tabla"><thead><tr><th>Capítulo</th><th class="dcha">Importe</th><th class="dcha">Hecho</th><th class="dcha">Debería costar lo hecho</th><th class="dcha">Ha costado</th></tr></thead><tbody>
      ${pc.filas.map(f => `<tr><td>${esc(f.cap.nombre)}</td><td class="dcha num">${fEur0(f.venta)}</td><td class="dcha num">${fPct(f.avance, 0)}</td><td class="dcha num">${fEur0(f.costeEj)}</td><td class="dcha num">${fEur0(f.costeReal)}</td></tr>`).join("")}</tbody></table>
    <p class="presu-nota">Importes sin IVA. Datos de gestión interna, orientativos.</p>${pieDoc()}</div></div>`;
}
document.addEventListener("change", e => {
  const el = e.target; if (!D || soloLectura || !el.dataset.equipo) return;
  const [oid, tid] = el.dataset.equipo.split(":"), o = obraP(oid); if (!o) return;
  o.equipo = el.checked ? [...new Set([...(o.equipo || []), tid])] : (o.equipo || []).filter(x => x !== tid); guardar();
});
