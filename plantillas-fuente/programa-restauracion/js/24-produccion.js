/* ===== Producción y etiquetas: qué preparar cada día, lotes, caducidades y etiquetas ===== */
let prodDia = null, loteSel = null, prodCant = {};
const codigoLote = (e, f) => { const ini = String(e.nombre || "EL").split(/\s+/).filter(w => w.length > 2).slice(0, 2).map(w => w[0].toUpperCase()).join("") || "EL";
  const base = `${ini}-${f.slice(8, 10)}${f.slice(5, 7)}`, n = (D.lotes || []).filter(l => String(l.codigo).startsWith(base)).length; return n ? `${base}-${n + 1}` : base; };
const fCant = (q, e) => `${fNum(q, e.unidad === "ud" ? 0 : 2)} ${UNI[e.unidad].txt}`;
function etiquetaHTML(l){
  const e = elab(l.elab); if (!e) return "";
  const c = caducaLote(l), al = alergenosDe(e);
  return `<div class="etiqueta">
      <p class="et-nom">${esc(e.nombre)}</p>
      <p><span>Elaborado</span><strong>${fFecha(l.fecha)}</strong></p>
      <p><span>Consumir antes de</span><strong>${c ? fFecha(c) : "—"}</strong></p>
      <p><span>Lote</span><strong>${esc(l.codigo)}</strong></p>
      <p><span>Cantidad</span><strong>${fCant(num(l.cantidad), e)}</strong></p>
      <p class="et-al"><span>Alérgenos</span><strong>${al.length ? al.map(a => nombreAlergeno(a)).join(", ") : "Ninguno"}</strong></p>
      ${e.conservacion ? `<p class="et-cons">${esc(e.conservacion)}</p>` : ""}
      ${l.quien ? `<p class="et-quien">Hecho por ${esc(l.quien)}</p>` : ""}
    </div>`;
}
MOD.produccion = {
  render(){
    const hoyS = hoy(), f = prodDia || hoyS, man = sumaDias(hoyS, 1);
    const prod = produccion(f), rac = racionesPrevistas(f), pv = prevision(f);
    const grupos = (D.grupos || []).filter(g => g.fecha === f && g.estado === "confirmado");
    const aHacer = prod.filter(x => x.preparar > 0.001);
    const resp = !abierto(f) ? "Ese día tienes el local cerrado: no hay nada que preparar."
      : !(D.elaboraciones || []).length ? "Crea tus elaboraciones (salsas, masas, fondos) en Carta → Escandallos y úsalas en tus platos: aquí verás cada día cuánto preparar de cada una."
      : !rac.length ? "Todavía no hay ventas suficientes para calcular la previsión. En cuanto apuntes unos días de caja y lo que vendes de cada plato, aparece aquí."
      : aHacer.length ? `Para ${f === hoyS ? "hoy" : "mañana"} esperas unos <strong>${fNum(pv.comensales, 0)} comensales</strong>${grupos.length ? ` más ${grupos.map(g => `${esc(g.tipo.toLowerCase())} de ${fNum(num(g.personas), 0)}`).join(" y ")}` : ""}. Prepara ${aHacer.map(x => `<strong>${fCant(x.preparar, x.e)} de ${esc(x.e.nombre.toLowerCase())}</strong>`).join(", ")}.`
      : `Con lo que tienes preparado en cámara te llega para ${f === hoyS ? "hoy" : "mañana"}. No hace falta elaborar nada más.`;
    const chips = `<div class="subnav">${[[hoyS, "Hoy"], [man, "Mañana"]].map(([d, t]) => `<button type="button" class="subtab" aria-selected="${f === d}" data-accion="prod-dia" data-f="${d}">${t} · ${DIAS_C[diaSem(d)]} ${fFecha(d)}</button>`).join("")}</div>`;
    const filasP = prod.map(x => { const k = x.e.id, q = prodCant[k] ?? (x.preparar > 0 ? Math.ceil(x.preparar * 10) / 10 : num(x.e.rinde));
      return `<tr><td><strong>${esc(x.e.nombre)}</strong><span class="sub">${num(x.e.vida) ? `Dura ${ec(num(x.e.vida))} días` : "Sin vida útil: ponla abajo"}</span></td>
        <td class="dcha num">${fCant(x.necesita, x.e)}</td><td class="dcha num">${fCant(x.hay, x.e)}</td>
        <td class="dcha num">${x.preparar > 0.001 ? `<strong>${fCant(x.preparar, x.e)}</strong>` : UI.estado("ok", "Suficiente")}</td>
        <td class="dcha"><span class="fila-btns" style="justify-content:flex-end"><input class="campo campo-tabla dcha num" style="width:76px" data-prodq="${k}" value="${ec(q)}" inputmode="decimal" aria-label="Cantidad elaborada"> ${UI.btn("Apuntar y etiquetar", "prod-lote", {sec:true, extra:`data-id="${k}"`})}</span></td></tr>`; }).join("");
    const lotes = lotesActivos().sort((a, b) => String(caducaLote(a) || "9").localeCompare(String(caducaLote(b) || "9")));
    const filasL = lotes.map(l => { const e = elab(l.elab), c = caducaLote(l);
      const est = !c ? UI.estado("medio", "Sin fecha") : c < hoyS ? UI.estado("alto", "Caducado") : c === hoyS ? UI.estado("medio", "Caduca hoy") : c === man ? UI.estado("medio", "Caduca mañana") : UI.estado("ok", "En fecha");
      return [`<strong>${esc(e.nombre)}</strong><span class="sub">Lote ${esc(l.codigo)}</span>`, fFecha(l.fecha), c ? fFecha(c) : "—", est,
        `<input class="campo campo-tabla dcha num" style="width:76px" data-b="lotes:${l.id}:cantidad" data-t="num" value="${ec(l.cantidad)}" inputmode="decimal" aria-label="Cantidad que queda"> ${UNI[e.unidad].txt}`,
        `<span class="fila-btns"><button class="btn-sec btn-peq" type="button" data-accion="lote-ver" data-id="${l.id}">${ico("printer")}Etiqueta</button><button class="btn-sec btn-peq" type="button" data-accion="lote-gastado" data-id="${l.id}">Gastado</button><button class="btn-sec btn-peq" type="button" data-accion="lote-tirar" data-id="${l.id}">Tirar</button></span>`]; });
    const l = loteSel && porId(D.lotes || [], loteSel);
    const filasR = rac.slice(0, 12).map(r => [esc(r.plato.nombre), fNum(r.carta, 0), r.grupos ? fNum(r.grupos, 0) : "—", `<strong>${fNum(r.total, 0)}</strong>`]);
    const filasV = (D.elaboraciones || []).map(e => [esc(e.nombre),
      `<input class="campo campo-tabla dcha num" style="width:70px" data-b="elaboraciones:${e.id}:vida" data-t="num" value="${ec(e.vida)}" inputmode="numeric" aria-label="Días que dura"> días`,
      `<input class="campo campo-tabla" style="min-width:220px" data-b="elaboraciones:${e.id}:conservacion" data-t="txt" value="${esc(e.conservacion || "")}" placeholder="En cámara, entre 0 y 4 ºC">`,
      alergenosDe(e).map(a => nombreAlergeno(a)).join(", ") || "—"]);
    const caducados = lotes.filter(l => caducaLote(l) && caducaLote(l) < hoyS);
    return UI.cabecera("Producción y etiquetas", "Producción y etiquetas", "Qué preparar cada día según tu previsión y tus grupos, con su lote, su fecha de caducidad y su etiqueta.", "")
      + chips
      + UI.pregunta(`¿Qué tengo que preparar ${f === hoyS ? "hoy" : "mañana"}?`, resp)
      + `<div class="kpis">${UI.kpi({etq:"Comensales previstos", val:fNum(pv.comensales + sum(grupos, g => num(g.personas)), 0), per:grupos.length ? `Con ${grupos.length} ${grupos.length === 1 ? "grupo" : "grupos"}` : "Media de ese día de la semana"})}${UI.kpi({etq:"Elaboraciones que preparar", val:String(aHacer.length), per:`De ${(D.elaboraciones || []).length} que tienes`})}${UI.kpi({etq:"Lotes en cámara", val:String(lotes.length), per:"Elaboraciones en fecha o por revisar"})}${UI.kpi({etq:"Caducados", val:String(caducados.length), per:caducados.length ? "Retíralos hoy" : "Ninguno", mal:caducados.length > 0})}</div>`
      + `<div class="bloques">`
      + UI.caja(`Elaboraciones para ${f === hoyS ? "hoy" : "mañana"}`, (D.elaboraciones || []).length ? `<div class="scroll"><table class="tabla-demo"><thead><tr><th>Elaboración</th><th class="dcha">Necesitas</th><th class="dcha">Tienes en fecha</th><th class="dcha">Preparar</th><th class="dcha">Cuando lo hagas</th></tr></thead><tbody>${filasP}</tbody></table></div>` : `<p class="vacio-msg">Sin elaboraciones. Créalas en Carta → Escandallos.</p>`,
          {completo:true, nota:"Necesitas = raciones previstas de cada plato × lo que lleva de esa elaboración. Al apuntarlo se crea el lote con su fecha de caducidad y sale la etiqueta para imprimir."})
      + UI.caja("Lotes en cámara", UI.tabla([{t:"Elaboración"},{t:"Hecho"},{t:"Caduca"},{t:"Estado"},{t:"Queda"},{t:""}], filasL, {vacio:"Sin elaboraciones en cámara. Apunta lo que prepares y aparecerá aquí."}), {completo:true, nota:"«Tirar» lo apunta como merma, con su coste, para que lo veas en el módulo de mermas."})
      + (l && elab(l.elab) ? UI.caja(`Etiqueta del lote ${esc(l.codigo)}`, `<div id="etiquetas">${etiquetaHTML(l)}</div><div class="fila-btns" style="margin-top:12px">${UI.btn("Imprimir etiqueta", "lote-imprimir", {icono:"printer"})}</div>`, {nota:"Sirve cualquier impresora; con una de etiquetas adhesivas, mejor. Pégala en el recipiente."}) : "")
      + UI.caja(`Raciones previstas ${f === hoyS ? "hoy" : "mañana"}`, UI.tabla([{t:"Plato"},{t:"Carta", num:true},{t:"Grupos", num:true},{t:"Total", num:true}], filasR, {vacio:"Sin previsión todavía."}), {nota:"Según lo que vendes ese día de la semana y lo que se vende de cada plato. Las bebidas cuentan, pero no llevan elaboraciones."})
      + UI.caja("Cuánto dura cada elaboración", UI.tabla([{t:"Elaboración"},{t:"Vida útil", num:true},{t:"Conservación"},{t:"Alérgenos"}], filasV, {vacio:"Sin elaboraciones."}), {completo:true, nota:"Los días que dura cada elaboración los fija tu plan de autocontrol (APPCC). Si no los tienes claros, pregúntale a tu asesor de seguridad alimentaria."})
      + `</div>`;
  },
  acciones:{
    "prod-dia"(el){ prodDia = el.dataset.f === hoy() ? null : el.dataset.f; pintar(); },
    "prod-lote"(el){
      const e = elab(el.dataset.id); if (!e) return;
      const q = num(prodCant[e.id] ?? $(`[data-prodq="${e.id}"]`)?.value);
      if (!(q > 0)) return avisar("Pon cuánto has preparado.");
      const f = hoy(), lote = {id:uid(), elab:e.id, fecha:f, cantidad:q, quien:"", estado:"activo", codigo:codigoLote(e, f)};
      (D.lotes ||= []).push(lote); delete prodCant[e.id]; loteSel = lote.id; guardar(); pintar();
      $("#etiquetas")?.scrollIntoView({behavior:"smooth", block:"center"});
    },
    "lote-ver"(el){ loteSel = el.dataset.id; pintar(); $("#etiquetas")?.scrollIntoView({behavior:"smooth", block:"center"}); },
    "lote-imprimir"(){ imprimirSolo("#etiquetas"); },
    "lote-gastado"(el){ const l = porId(D.lotes, el.dataset.id); if (!l) return; l.estado = "gastado"; if (loteSel === l.id) loteSel = null; guardar(); pintar(); },
    async "lote-tirar"(el){
      const l = porId(D.lotes, el.dataset.id), e = l && elab(l.elab); if (!e) return;
      if (!await confirmar(`Se apuntará como merma: ${fCant(num(l.cantidad), e)} de ${e.nombre}. ¿Seguimos?`)) return;
      const c = caducaLote(l);
      D.mermas.push({id:uid(), fecha:hoy(), producto:e.nombre, cantidad:num(l.cantidad), unidad:e.unidad, coste:Math.round(costeBase(e.id) * 100) / 100, motivo:c && c < hoy() ? "Caducado" : "Otros"});
      l.estado = "tirado"; if (loteSel === l.id) loteSel = null; guardar(); pintar();
    }
  }
};
document.addEventListener("input", e => { const el = e.target; if (el.dataset?.prodq) prodCant[el.dataset.prodq] = el.value; });
