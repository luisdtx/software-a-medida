/* ===== Grupos y eventos: comuniones, cenas de empresa, cumpleaños ===== */
let grupoSel = null;
MOD.grupos = {
  render(){
    const hoyS = hoy(), G = D.grupos || [];
    const prox = G.filter(g => g.fecha >= hoyS && g.estado !== "anulado").sort((a,b) => a.fecha.localeCompare(b.fecha));
    const conf = prox.filter(g => g.estado === "confirmado"), x30 = conf.filter(g => g.fecha <= sumaDias(hoyS, 30)).map(g => ({g, c:calcGrupo(g)}));
    const pasados = G.filter(g => g.fecha < hoyS || g.estado === "anulado").sort((a,b) => b.fecha.localeCompare(a.fecha)).slice(0, 10);
    const g = grupoSel && porId(G, grupoSel);
    const bajos = prox.map(g => ({g, c:calcGrupo(g)})).filter(o => o.c.coste > 0 && o.c.pct > num(D.objetivos.food) / 100 + .05);
    const resp = prox.length
      ? `Tienes <strong>${conf.length} ${conf.length === 1 ? "grupo confirmado" : "grupos confirmados"}</strong>${x30.length ? `; en los próximos 30 días suman <strong>${fEur0(sum(x30, o => o.c.totalNeto))}</strong> de venta sin IVA y te dejan <strong>${fEur0(sum(x30, o => o.c.margenTotal))}</strong> después de materia prima` : ""}.`
        + (bajos.length ? ` Ojo con <strong>${bajos.map(o => esc(o.g.cliente)).join(", ")}</strong>: el menú cuesta demasiado para el precio que has puesto.` : " Todos los menús están dentro de tu objetivo de materia prima.")
      : "Apunta aquí cada grupo que te pida presupuesto: el programa calcula lo que te cuesta el menú por persona, el precio que deberías cobrar y si hay algún alérgeno del grupo en los platos.";
    const fila = g => { const c = calcGrupo(g), est = ESTADOS_GRUPO.find(e => e[0] === g.estado)?.[1] || g.estado;
      return [`${DIAS_C[diaSem(g.fecha)]} ${fFecha(g.fecha)}<span class="sub">${g.turno === "comida" ? "Comida" : "Cena"}${g.hora ? ` · ${esc(g.hora)}` : ""}</span>`,
        `<strong>${esc(g.cliente) || "Sin nombre"}</strong><span class="sub">${esc(g.tipo)}</span>`, fNum(c.pax, 0), c.precio ? fEur(c.precio) : "—",
        c.coste > 0 && c.precio ? `<span class="${c.pct > num(D.objetivos.food) / 100 + .05 ? "t-baja" : ""}">${fEur(c.margen)}</span>` : "—",
        UI.estado(g.estado === "confirmado" ? "ok" : g.estado === "anulado" ? "alto" : g.estado === "celebrado" ? "ok" : "medio", est) + (c.conflictos.length ? " " + UI.estado("alto", "Alérgenos") : ""),
        `<button class="btn-sec btn-peq" type="button" data-accion="grupo-sel" data-id="${g.id}">${grupoSel === g.id ? "Abierto" : "Abrir"}</button>`]; };
    const cols = [{t:"Día"},{t:"Grupo"},{t:"Personas", num:true},{t:"Precio por persona", num:true},{t:"Margen por persona", num:true},{t:"Estado"},{t:""}];
    return UI.cabecera("Grupos y eventos", "Grupos y eventos", "Comuniones, cenas de empresa y cumpleaños: el presupuesto con su coste real, tu margen y los alérgenos del grupo.",
        `${g ? `<button class="btn-sec btn-peq" type="button" data-accion="grupo-imprimir">${ico("printer")}Imprimir presupuesto</button>` : ""}${UI.btn("Nuevo grupo", "grupo-nuevo", {icono:"plus"})}`)
      + UI.pregunta("¿Cuánto gano con los grupos que tengo?", resp)
      + `<div class="kpis">${UI.kpi({etq:"Grupos confirmados", val:String(conf.length), per:`${fNum(sum(conf, g => num(g.personas)), 0)} personas`})}${UI.kpi({etq:"Venta en 30 días", val:fEur0(sum(x30, o => o.c.totalNeto)), per:"Sin IVA, grupos confirmados"})}${UI.kpi({etq:"Margen en 30 días", val:fEur0(sum(x30, o => o.c.margenTotal)), per:"Después de materia prima"})}${UI.kpi({etq:"Presupuestos por cerrar", val:String(prox.filter(g => g.estado === "presupuesto").length), per:"Llama para confirmarlos"})}</div>`
      + `<div class="bloques">`
      + UI.caja("Próximos grupos", UI.tabla(cols, prox.map(fila), {vacio:"Sin grupos todavía. Pulsa «Nuevo grupo»."}), {completo:true, nota:"Los grupos confirmados entran solos en Reservas (ocupan sala) y en Producción (raciones que preparar ese día)."})
      + (g ? this.ficha(g) : "")
      + (pasados.length ? UI.caja("Celebrados y anulados", UI.tabla(cols, pasados.map(fila)), {completo:true}) : "")
      + `</div>`;
  },
  ficha(g){
    const c = calcGrupo(g), obj = num(D.objetivos.food) / 100, ro = soloLectura ? " disabled" : "";
    const opsPlato = sel => `<option value="">Elige un plato…</option>` + CATEGORIAS_PLATO.map(cat => { const ps = D.platos.filter(p => (p.categoria || "Raciones") === cat); return ps.length ? `<optgroup label="${cat}">${ps.map(p => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(p.nombre)}</option>`).join("")}</optgroup>` : ""; }).join("");
    const filasM = c.items.map(({x, p, coste, alerg}) => `<tr>
        <td><select class="campo campo-tabla" style="min-width:230px" data-b="grupos:${g.id}:menu:${x.id}:plato" data-t="txt"${ro}>${opsPlato(x.plato)}</select></td>
        <td class="dcha"><input class="campo campo-tabla dcha num" style="width:80px" data-b="grupos:${g.id}:menu:${x.id}:raciones" data-t="num" data-r="1" value="${ec(x.raciones)}" inputmode="decimal"${ro}></td>
        <td class="dcha num">${fEur(coste)}</td>
        <td>${alerg.length ? alerg.map(a => `<span class="alerg ${(g.alergias || []).includes(a) ? "alerg-mal" : ""}" title="${esc(nombreAlergeno(a))}">${esc(nombreAlergeno(a))}</span>`).join(" ") : `<span class="sub" style="display:inline">Sin alérgenos</span>`}</td>
        <td><button class="quitar" type="button" data-accion="grupo-quitar-plato" data-id="${x.id}" aria-label="Quitar">${ico("x")}</button></td></tr>`).join("");
    const datos = `<div class="form-g form-grupo">
        ${UI.campo("Cliente", `grupos:${g.id}:cliente`, g.cliente, {tipo:"txt", ph:"Familia García, Empresa…"})}
        ${UI.campo("Tipo", `grupos:${g.id}:tipo`, g.tipo, {tipo:"txt", lista:TIPOS_GRUPO.map(t => [t, t])})}
        <div class="fcampo"><label>Día</label><input class="campo" type="date" data-b="grupos:${g.id}:fecha" data-t="txt" data-r="1" value="${g.fecha}"${ro}></div>
        ${UI.campo("Turno", `grupos:${g.id}:turno`, g.turno, {tipo:"txt", lista:[["comida","Comida"],["cena","Cena"]]})}
        ${UI.campo("Hora", `grupos:${g.id}:hora`, g.hora, {tipo:"txt", ph:"14:30"})}
        ${UI.campo("Personas", `grupos:${g.id}:personas`, g.personas, {re:true})}
        ${UI.campo("Precio por persona (con IVA)", `grupos:${g.id}:precio`, g.precio, {re:true, sufijo:"€"})}
        ${UI.campo("Bebida y extras (tu coste)", `grupos:${g.id}:extra`, g.extra, {re:true, sufijo:"€"})}
        ${UI.campo("Señal", `grupos:${g.id}:senal`, g.senal, {re:true, sufijo:"€"})}
        <div class="fcampo"><label>¿Señal cobrada?</label><label class="chk" style="min-height:42px"><input type="checkbox" data-b="grupos:${g.id}:senalCobrada" data-t="bool" ${g.senalCobrada ? "checked" : ""}${ro}> Sí, cobrada</label></div>
        ${UI.campo("Estado", `grupos:${g.id}:estado`, g.estado, {tipo:"txt", lista:ESTADOS_GRUPO})}
        ${UI.campo("Teléfono", `grupos:${g.id}:telefono`, g.telefono || "", {tipo:"txt"})}
        <div class="fcampo ancho2"><label>Notas</label><input class="campo" data-b="grupos:${g.id}:nota" data-t="txt" value="${esc(g.nota || "")}" placeholder="Montaje, tarta, horarios…"${ro}></div>
      </div>`;
    const alergias = `<div class="chk-alerg">${ALERGENOS.map(([k, n]) => `<label class="chk"><input type="checkbox" data-galerg="${g.id}:${k}" ${(g.alergias || []).includes(k) ? "checked" : ""}${ro}> ${n}</label>`).join("")}</div>`
      + (c.conflictos.length ? `<p class="aviso-linea t-baja">${ico("triangle-alert")}<span><strong>Cuidado:</strong> ${[...new Set(c.conflictos.map(x => `${x.plato} lleva ${nombreAlergeno(x.alergeno).toLowerCase()}`))].join("; ")}. Prepara una alternativa para esa persona.</span></p>`
        : (g.alergias || []).length ? `<p class="aviso-linea t-sube">${ico("circle-check")}<span>Ningún plato del menú lleva los alérgenos del grupo.</span></p>` : "");
    const estado = !(c.coste > 0 && c.precio > 0) ? "" : c.pct <= obj ? UI.estado("ok", "Dentro de tu objetivo") : c.pct <= obj + .05 ? UI.estado("medio", "Algo justo") : UI.estado("alto", "Menú caro para ese precio");
    const numeros = `<dl class="resumen-g">
        <div><dt>Coste del menú por persona</dt><dd class="num">${fEur(c.coste)}</dd></div>
        <div><dt>Precio por persona sin IVA</dt><dd class="num">${fEur(c.neto)}</dd></div>
        <div><dt>Te queda por persona</dt><dd class="num"><strong>${fEur(c.margen)}</strong></dd></div>
        <div><dt>Materia prima sobre el precio</dt><dd class="num">${fPct(c.pct)} ${estado}</dd></div>
        <div><dt>Total del grupo (con IVA)</dt><dd class="num">${fEur(c.total)}</dd></div>
        <div><dt>Te deja en total</dt><dd class="num"><strong>${fEur0(c.margenTotal)}</strong></dd></div>
        <div><dt>Pendiente de cobrar</dt><dd class="num">${fEur(c.pendiente)}</dd></div>
        <div><dt>Precio para tu objetivo (${ec(num(D.objetivos.food))} %)</dt><dd class="num">${isFinite(c.recomendado) ? fEur(c.recomendado, 0) : "—"}</dd></div>
      </dl>`;
    const neg = esc(D.ajustes.negocio || "Nuestro restaurante");
    const presu = `<div class="presu">
        <p class="presu-neg">${neg}</p>
        <h3 class="presu-tit">Presupuesto · ${esc(g.tipo)}</h3>
        <p><strong>Para:</strong> ${esc(g.cliente) || "—"}<br><strong>Día:</strong> ${DIAS[diaSem(g.fecha)].toLowerCase()} ${fFechaLarga(g.fecha)}, ${g.turno === "comida" ? "comida" : "cena"}${g.hora ? ` a las ${esc(g.hora)}` : ""}<br><strong>Personas:</strong> ${fNum(c.pax, 0)}</p>
        <h4>Menú</h4>
        <ul class="presu-menu">${c.items.filter(i => i.p).map(i => `<li>${esc(i.p.nombre)}${num(i.x.raciones) < 1 ? " <em>(al centro, para compartir)</em>" : ""}${i.alerg.length ? ` <small>Alérgenos: ${i.alerg.map(a => nombreAlergeno(a).toLowerCase()).join(", ")}</small>` : ""}</li>`).join("") || "<li>Menú por definir</li>"}</ul>
        ${num(g.extra) > 0 ? "<p>Bebida incluida.</p>" : ""}
        <p class="presu-precio num"><strong>${fEur(c.precio)} por persona</strong>, IVA incluido · Total: ${fEur(c.total)}</p>
        ${num(g.senal) > 0 ? `<p>Para reservar la fecha: señal de ${fEur(num(g.senal))}, que se descuenta del total.</p>` : ""}
        <p class="presu-nota">Si alguien del grupo tiene alergias o intolerancias, avísanos y adaptamos su menú.</p>
      </div>`;
    return UI.caja(`Grupo: ${esc(g.cliente) || "sin nombre"}`, datos, {completo:true, derecha:`<button class="quitar" type="button" data-accion="grupo-borrar" data-id="${g.id}" aria-label="Borrar grupo">${ico("x")}</button>`})
      + UI.caja("Menú del grupo", `<div class="scroll"><table class="tabla-demo"><thead><tr><th>Plato</th><th class="dcha">Raciones por persona</th><th class="dcha">Coste por persona</th><th>Alérgenos</th><th></th></tr></thead><tbody>${filasM || `<tr><td colspan="5" class="vacio-msg">Añade los platos del menú.</td></tr>`}</tbody></table></div>`
        + `<button class="btn-sec btn-peq" type="button" data-accion="grupo-anadir-plato" style="margin-top:10px">${ico("plus")}Añadir plato</button>`, {completo:true, nota:"Pon 0,5 en los platos al centro (uno para cada dos personas) y 1 en los individuales. El coste sale de tus escandallos."})
      + UI.caja("Los números del grupo", numeros, {nota:"El coste no incluye el personal: un grupo grande puede necesitar un camarero más."})
      + UI.caja("Alergias e intolerancias del grupo", alergias)
      + UI.caja("Presupuesto para el cliente", presu, {completo:true, id:"presupuesto", nota:"Lo que ve el cliente: sin tus costes ni tus márgenes. Imprímelo o guárdalo en PDF."});
  },
  acciones:{
    "grupo-nuevo"(){
      const g = {id:uid(), fecha:sumaDias(hoy(), 14), turno:"comida", hora:"14:30", cliente:"", telefono:"", tipo:"Comunión", personas:20, estado:"presupuesto", precio:"", extra:"", senal:"", senalCobrada:false, alergias:[], nota:"", menu:[]};
      (D.grupos ||= []).push(g); grupoSel = g.id; guardar(); pintar();
    },
    "grupo-sel"(el){ grupoSel = grupoSel === el.dataset.id ? null : el.dataset.id; pintar(); },
    async "grupo-borrar"(el){ if (await borrarDe("grupos", el.dataset.id, "¿Borrar este grupo?")) { grupoSel = null; pintar(); } },
    "grupo-anadir-plato"(){ const g = porId(D.grupos, grupoSel); if (!g) return; g.menu.push({id:uid(), plato:"", raciones:1}); guardar(); pintar(); },
    "grupo-quitar-plato"(el){ const g = porId(D.grupos, grupoSel); if (!g) return; g.menu = g.menu.filter(x => x.id !== el.dataset.id); guardar(); pintar(); },
    "grupo-imprimir"(){ imprimirSolo("#presupuesto .presu"); }
  }
};
/* Imprime solo una caja de la pantalla (presupuesto, etiquetas…) */
function imprimirSolo(sel){
  const el = $(sel); if (!el) return window.print();
  el.classList.add("se-imprime"); document.body.classList.add("imprime-solo");
  const fin = () => { el.classList.remove("se-imprime"); document.body.classList.remove("imprime-solo"); window.removeEventListener("afterprint", fin); };
  window.addEventListener("afterprint", fin); window.print(); setTimeout(fin, 1000);
}
document.addEventListener("change", e => {
  const el = e.target; if (!D || soloLectura || !el.dataset.galerg) return;
  const [id, k] = el.dataset.galerg.split(":"), g = porId(D.grupos || [], id); if (!g) return;
  g.alergias = el.checked ? [...new Set([...(g.alergias || []), k])] : (g.alergias || []).filter(a => a !== k);
  guardar(); repintar();
});
