/* ===== Carta, escandallos e ingeniería de menú ===== */
let cartaVista = "menu", platoSel = null, grupoMenu = "comida";
MOD.carta = {
  render(){
    const m = MES;
    const tabs = `<div class="subnav">${[["menu","Ingeniería de menú"],["escandallos","Escandallos"],["alergenos","Alérgenos"]].map(([k,t]) => `<button type="button" class="subtab" aria-selected="${cartaVista === k}" data-accion="carta-vista" data-v="${k}">${t}</button>`).join("")}</div>`;
    return UI.cabecera("Carta y menú", "Carta e ingeniería de menú", "Qué te deja cada plato y qué hacer con cada uno, como hacen las cadenas. Con sus escandallos y su carta de alérgenos.", `${cartaVista === "alergenos" ? `<button class="btn-sec btn-peq" type="button" data-accion="imprimir">${ico("printer")}Imprimir carta de alérgenos</button>` : UI.mesSelect(m)}`)
      + tabs + (cartaVista === "menu" ? this.menu(m) : cartaVista === "alergenos" ? this.alergenos() : this.escandallos());
  },
  menu(m){
    const res = ingenieriaMenu(m, grupoMenu), it = [...res.items].sort((a,b) => b.contrib - a.contrib);
    const de = k => it.filter(x => x.clase === k).map(x => x.p.nombre);
    const est = de("estrella"), perros = de("perro"), caballos = de("caballo"), puzles = de("puzle");
    const lista = a => a.length ? a.slice(0, 3).join(", ") + (a.length > 3 ? ` y ${a.length - 3} más` : "") : "ninguno";
    const resp = it.length ? `${grupoMenu === "Bebidas" ? "En bebidas, tus" : "En comida, tus"} estrellas son <strong>${lista(est)}</strong>: mantenlas. A los caballos de batalla (<strong>${lista(caballos)}</strong>) súbeles un poco el precio. Promociona los puzles (<strong>${lista(puzles)}</strong>) y plantéate cambiar los perros (<strong>${lista(perros)}</strong>).`
      : ["caja","datafono"].includes(D.ajustes.tpv) ? "Tu caja no guarda qué platos se venden. Apunta en la tabla de abajo cuántas raciones calculas de cada plato este mes (una estimación vale) y verás cuáles te hacen ganar dinero."
      : "Importa el informe de ventas por artículo de tu TPV (o apunta a mano cuántas raciones vendes de cada plato) para ver qué platos te hacen ganar dinero.";
    const contribDe = p => res.items.find(y => y.p.id === p.id)?.contrib || 0;
    const filas = [...D.platos].filter(p => enGrupo(p, grupoMenu)).sort((a,b) => contribDe(b) - contribDe(a)).map(p => { const x = res.items.find(y => y.p.id === p.id), c = calcPlato(p); return {celdas:[
      `<strong class="nom-plato">${esc(p.nombre)}</strong><small class="sub">${esc(p.categoria || "")}</small>`,
      `<input class="campo campo-tabla dcha num" data-b="platos:${p.id}:vendidas@${m}" data-t="num" data-r="1" inputmode="numeric" value="${ec(p.vendidas?.[m])}" aria-label="Unidades vendidas de ${esc(p.nombre)}">`,
      x ? fPct(x.pop) : "—", fEur(c.margen), x ? fEur0(x.contrib) : "—",
      x ? UI.estado(CLASES_MENU[x.clase].nivel, CLASES_MENU[x.clase].nombre) : "—",
      x ? `<span class="que">${CLASES_MENU[x.clase].que}</span>` : ""]}; });
    const totalContrib = sum(res.items, x => x.contrib);
    return UI.pregunta("¿Qué platos me hacen ganar dinero?", resp)
      + `<div class="kpis">${UI.kpi({etq:"Platos vendidos", val:fNum(res.totalU, 0), per:nombreMes(m)})}${UI.kpi({etq:"Margen total de la carta", val:fEur0(totalContrib), per:"Sin IVA, después de materia prima"})}${UI.kpi({etq:"Margen medio por plato", val:fEur(res.margenMedio), per:"Ponderado por lo que se vende"})}${UI.kpi({etq:"Coste de materia prima", val:fPct(materiaTeorica(`${m}-01`, `${m}-${diasDelMes(m)}`) / sinIva(sum(ventasMes(m), totalV))), per:`Según recetas; objetivo ${ec(num(D.objetivos.food))} %`})}</div>`
      + `<div class="bloques">`
      + UI.caja("Matriz de ingeniería de menú", G.menu(res), {completo:true, derecha:`<select class="campo campo-mes" data-ui="grupo">${[["comida","Comida"],["Bebidas","Bebidas"],...CATEGORIAS_PLATO.filter(c => c !== "Bebidas").map(c => [c,c])].map(([v,t]) => `<option value="${v}" ${v === grupoMenu ? "selected" : ""}>${t}</option>`).join("")}</select>`, nota:"Cada punto es un plato. Las líneas marcan el margen medio y la popularidad mínima esperada (70 % de la media). Comida y bebida se analizan por separado. Método Kasavana-Smith, el que usan las cadenas de restauración."})
      + UI.caja("Qué hacer con cada plato", UI.tabla([{t:"Plato"},{t:`Vendidos en ${nombreMes(m, true).toLowerCase()}`, num:true},{t:"Popularidad", num:true},{t:"Margen por unidad", num:true},{t:"Margen total", num:true},{t:"Clase"},{t:"Qué hacer"}], filas, {clase:"tabla-menu"}), {completo:true, derecha:`<button class="btn-sec btn-peq" type="button" data-ir="conectar">${ico("upload")}Importar del TPV</button>`, nota:["caja","datafono"].includes(D.ajustes.tpv) ? "Tu caja solo guarda importes: apunta aquí las raciones que calculas de cada plato al mes. Una estimación basta para ver qué platos te dejan más dinero." : "Las unidades vendidas salen del informe de ventas por artículo de tu TPV: impórtalo y se rellenan solas. También puedes cambiarlas a mano."})
      + `</div>`;
  },
  escandallos(){
    const E = D.elaboraciones || [];
    if (!porId(D.platos, platoSel) && !elab(platoSel)) platoSel = D.platos[0]?.id || E[0]?.id;
    const lista = CATEGORIAS_PLATO.map(cat => { const ps = D.platos.filter(p => (p.categoria || "Raciones") === cat); return ps.length ? `<p class="lista-cat">${cat}</p>` + ps.map(p => { const c = calcPlato(p); return `<button class="item-plato" type="button" data-accion="ver-plato" data-id="${p.id}" aria-current="${p.id === platoSel}"><span class="punto ${c.est === "medio" ? "justo" : c.est === "alto" ? "mal" : c.est}"></span><span class="nom">${esc(p.nombre) || "Sin nombre"}</span><span class="pct num">${c.coste && c.precio ? fPct(c.pct, 0) : ""}</span></button>`; }).join("") : ""; }).join("")
      + `<p class="lista-cat">Elaboraciones</p>` + E.map(e => `<button class="item-plato" type="button" data-accion="ver-plato" data-id="${e.id}" aria-current="${e.id === platoSel}"><span class="punto info"></span><span class="nom">${esc(e.nombre) || "Sin nombre"}</span><span class="pct num">${fEur(costeBase(e.id))}/${e.unidad}</span></button>`).join("")
      + `<button class="enlace-btn" type="button" data-accion="nueva-elab" style="margin:6px 0 4px 6px">${ico("plus")}Nueva elaboración</button>`;
    const p = porId(D.platos, platoSel), e = !p && elab(platoSel), x = p || e, col = p ? "platos" : "elaboraciones";
    let ficha = `<p class="vacio-msg">Añade tu primer plato.</p>`;
    if (x) {
      const ops = [...D.ingredientes.map(i => [i.id, i.nombre, "p"]), ...E.filter(y => y.id !== x.id).map(y => [y.id, y.nombre, "e"])];
      const opsHtml = sel => `<optgroup label="Productos">${ops.filter(o => o[2] === "p").map(([v,t]) => `<option value="${v}" ${v === sel ? "selected" : ""}>${esc(t)}</option>`).join("")}</optgroup>${E.length > (e ? 1 : 0) ? `<optgroup label="Elaboraciones">${ops.filter(o => o[2] === "e").map(([v,t]) => `<option value="${v}" ${v === sel ? "selected" : ""}>${esc(t)}</option>`).join("")}</optgroup>` : ""}`;
      const cab = p ? `<div class="ficha-cab3">${UI.campo("Plato", `platos:${p.id}:nombre`, p.nombre, {tipo:"txt"})}${UI.campo("Categoría", `platos:${p.id}:categoria`, p.categoria || "Raciones", {lista:CATEGORIAS_PLATO.map(c => [c,c])})}${UI.campo("Precio en carta, con IVA (€)", `platos:${p.id}:precio`, p.precio)}</div>`
        : `<div class="ficha-cab3">${UI.campo("Elaboración", `elaboraciones:${e.id}:nombre`, e.nombre, {tipo:"txt"})}${UI.campo("Se mide en", `elaboraciones:${e.id}:unidad`, e.unidad, {lista:Object.entries(UNI).map(([k,v]) => [k, v.txt]), re:true})}${UI.campo(`Cuánto sale de la receta (${e.unidad})`, `elaboraciones:${e.id}:rinde`, e.rinde)}</div>`;
      ficha = cab + `<div id="ficha-calc"></div>
        <p class="caja-tit" style="margin-top:18px">${p ? "Receta de una ración" : "Receta completa de una tanda"}</p>
        <div class="scroll"><table class="tabla-demo"><thead><tr><th>Ingrediente o elaboración</th><th class="dcha">Cantidad</th><th></th><th class="dcha">Coste</th><th></th></tr></thead><tbody>
        ${x.lineas.map(l => `<tr><td><select class="campo campo-tabla" data-b="${col}:${x.id}:lineas:${l.id}:ing" data-t="txt" data-r="1">${opsHtml(l.ing)}</select></td>
          <td class="dcha"><input class="campo campo-tabla dcha num" style="width:90px" data-b="${col}:${x.id}:lineas:${l.id}:cantidad" data-t="num" inputmode="decimal" value="${ec(l.cantidad)}"></td><td class="sub">${UNI[unidadDe(l.ing)].uso}</td>
          <td class="dcha num" data-coste-l="${l.id}">${fEur(costeLinea(l))}</td><td><button class="quitar" type="button" data-accion="quitar-linea" data-id="${l.id}" aria-label="Quitar">${ico("x")}</button></td></tr>`).join("")}
        </tbody></table></div>
        <div class="fila-btns"><button class="btn-sec btn-peq" type="button" data-accion="nueva-linea">${ico("plus")}Añadir ingrediente</button><button class="enlace-btn" type="button" data-accion="borrar-plato">${p ? "Borrar plato" : "Borrar elaboración"}</button></div>`;
    }
    return `<div class="platos-g"><div class="caja lista-platos">${lista}<button class="btn-sec btn-peq ancho" type="button" data-accion="nuevo-plato">${ico("plus")}Nuevo plato</button></div><div class="caja">${ficha}</div></div>`;
  },
  alergenos(){
    const marca = (lista, a) => lista.includes(a) ? `<span class="al-si" title="Contiene">●</span>` : "";
    const cab = `<tr><th>Plato</th>${ALERGENOS.map(a => `<th class="al-col" title="${a[1]}">${a[2]}</th>`).join("")}</tr>`;
    const filasP = CATEGORIAS_PLATO.flatMap(cat => D.platos.filter(p => (p.categoria || "Raciones") === cat).map(p => { const al = alergenosDe(p); return `<tr><td>${esc(p.nombre)}<span class="sub">${al.length ? al.map(a => ALERGENOS.find(x => x[0] === a)[1]).join(", ") : "Sin alérgenos marcados"}</span></td>${ALERGENOS.map(a => `<td class="al-col">${marca(al, a[0])}</td>`).join("")}</tr>`; })).join("");
    const filasI = D.ingredientes.map(i => `<tr><td>${esc(i.nombre)}</td>${ALERGENOS.map(a => `<td class="al-col"><input type="checkbox" data-alerg="${i.id}:${a[0]}" ${(i.alergenos || []).includes(a[0]) ? "checked" : ""} aria-label="${esc(i.nombre)}: ${a[1]}"></td>`).join("")}</tr>`).join("");
    const leyenda = `<p class="caja-nota">${ALERGENOS.map(a => `<strong>${a[2]}</strong> ${a[1]}`).join(" · ")}</p>`;
    const sinMarcar = D.ingredientes.filter(i => !(i.alergenos || []).length).length;
    return UI.pregunta("¿Qué alérgenos lleva cada plato?", `Marca una vez los alérgenos de cada producto que compras y el programa los pasa solo a cada plato, también a través de las elaboraciones. Si cambias una receta, la carta de alérgenos se actualiza sola.${sinMarcar ? ` Tienes <strong>${sinMarcar}</strong> productos sin ningún alérgeno marcado: compruébalos con su etiqueta.` : ""}`)
      + `<div class="bloques">`
      + UI.caja("Carta de alérgenos", `<div class="scroll"><table class="tabla-demo tabla-al">${cab}${filasP}</table></div>${leyenda}`, {completo:true, id:"carta-alergenos", nota:"Información obligatoria para tus clientes (Reglamento UE 1169/2011). Imprímela o ponla a su disposición en sala. Revisa siempre las etiquetas de tus proveedores: si un producto cambia de marca, puede cambiar de alérgenos."})
      + UI.caja("Alérgenos de cada producto que compras", `<div class="scroll"><table class="tabla-demo tabla-al"><tr><th>Producto</th>${ALERGENOS.map(a => `<th class="al-col" title="${a[1]}">${a[2]}</th>`).join("")}</tr>${filasI}</table></div>`, {completo:true, nota:"Marca lo que dice la etiqueta, incluidas las trazas («puede contener»)."})
      + `</div>`;
  },
  refrescar(){ if (cartaVista === "escandallos") this.calcFicha(); },
  ui(el){ if (el.dataset.ui === "grupo") { grupoMenu = el.value; pintar(); } },
  despues(){ if (cartaVista === "escandallos") this.calcFicha(); },
  calcFicha(){
    const e = elab(platoSel), box0 = $("#ficha-calc");
    if (e && box0) {
      e.lineas.forEach(l => { const td = $(`[data-coste-l="${l.id}"]`); if (td) td.textContent = fEur(costeLinea(l)); });
      const usos = D.platos.filter(p => p.lineas.some(l => l.ing === e.id)), al = alergenosDe(e);
      box0.innerHTML = `<p class="reparto-frase">La tanda cuesta <span class="num">${fEur(costeElab(e))}</span> y sale a <span class="num t-sube">${fEur(costeBase(e.id))} por ${e.unidad}</span>.</p>
        <p class="caja-nota sin-m">${usos.length ? `Se usa en ${usos.map(p => esc(p.nombre)).join(", ")}: si cambia su coste, cambia el de esos platos.` : "Aún no se usa en ningún plato."} ${al.length ? `Alérgenos: ${al.map(a => ALERGENOS.find(x => x[0] === a)[1]).join(", ")}.` : ""}</p>`;
      $$(".lista-platos .item-plato").forEach(b => { if (b.dataset.id === e.id) { b.querySelector(".nom").textContent = e.nombre || "Sin nombre"; b.querySelector(".pct").textContent = `${fEur(costeBase(e.id))}/${e.unidad}`; } });
      return;
    }
    const p = porId(D.platos, platoSel), box = $("#ficha-calc"); if (!p || !box) return;
    const c = calcPlato(p), w = v => Math.max(v, 0) / (c.precio || 1) * 100;
    p.lineas.forEach(l => { const td = $(`[data-coste-l="${l.id}"]`); if (td) td.textContent = fEur(costeLinea(l)); });
    box.innerHTML = c.precio > 0 ? `<p class="reparto-frase">${c.margen < 0 ? `Con este precio pierdes <span class="t-baja num">${fEur(-c.margen)}</span> por ración.` : `De cada <span class="num">${fEur(c.precio)}</span> te quedan <span class="t-sube num">${fEur(c.margen)}</span> tras la materia prima.`}</p>
      <div class="barra"><div style="flex-basis:${w(Math.min(c.coste, c.neto))}%;background:#B3261E"></div><div style="flex-basis:${w(c.precio - c.neto)}%;background:#D6CDBF"></div><div style="flex-basis:${w(c.margen)}%;background:#1D6B3A"></div></div>
      <div class="leyenda3 num"><div style="border-color:#B3261E"><span>Materia prima</span><strong>${fEur(c.coste)} (${fPct(c.pct)})</strong></div><div style="border-color:#D6CDBF"><span>IVA</span><strong>${fEur(c.precio - c.neto)}</strong></div><div style="border-color:#1D6B3A"><span>Margen</span><strong>${fEur(c.margen)}</strong></div></div>
      ${c.est === "ok" ? `<p class="nota-ok">Dentro de tu objetivo de materia prima (${ec(num(D.objetivos.food))} %).</p>` : c.est !== "vacio" ? `<p class="nota-mal">Por encima de tu objetivo (${ec(num(D.objetivos.food))} %). Para llegar, cóbralo a <strong>${fEur(c.recomendado)}</strong> o ajusta la ración.</p>` : ""}`
      : `<p class="vacio-msg">Pon el precio en carta para ver cuánto te deja.</p>`;
    const al = alergenosDe(p); box.innerHTML += `<p class="chips-al">${al.length ? al.map(a => `<span class="chip-al">${ALERGENOS.find(x => x[0] === a)[1]}</span>`).join("") : `<span class="caja-nota sin-m">Sin alérgenos marcados en sus ingredientes.</span>`}</p>`;
    $$(".lista-platos .item-plato").forEach(b => { if (b.dataset.id === p.id) { b.querySelector(".nom").textContent = p.nombre || "Sin nombre"; b.querySelector(".pct").textContent = c.coste && c.precio ? fPct(c.pct, 0) : ""; } });
  },
  acciones:{
    "carta-vista"(el){ cartaVista = el.dataset.v; pintar(); if (cartaVista === "escandallos") MOD.carta.calcFicha(); },
    "ver-plato"(el){ platoSel = el.dataset.id; pintar(); MOD.carta.calcFicha(); },
    "nuevo-plato"(){ const p = {id:uid(), nombre:"", categoria:"Raciones", precio:"", lineas: D.ingredientes[0] ? [{id:uid(), ing:D.ingredientes[0].id, cantidad:""}] : [], vendidas:{}}; D.platos.push(p); platoSel = p.id; guardar(); pintar(); MOD.carta.calcFicha(); },
    "nueva-linea"(){ const p = porId(D.platos, platoSel) || elab(platoSel); if (!D.ingredientes.length) return alert("Primero añade ingredientes en “Compras y proveedores”."); p.lineas.push({id:uid(), ing:D.ingredientes[0].id, cantidad:""}); guardar(); pintar(); MOD.carta.calcFicha(); },
    "quitar-linea"(el){ const p = porId(D.platos, platoSel) || elab(platoSel); p.lineas = p.lineas.filter(l => l.id !== el.dataset.id); guardar(); pintar(); MOD.carta.calcFicha(); },
    "nueva-elab"(){ const e = {id:uid(), nombre:"", unidad:"kg", rinde:1, lineas: D.ingredientes[0] ? [{id:uid(), ing:D.ingredientes[0].id, cantidad:""}] : []}; (D.elaboraciones ||= []).push(e); platoSel = e.id; guardar(); pintar(); MOD.carta.calcFicha(); },
    "borrar-plato"(){
      const p = porId(D.platos, platoSel);
      if (p) { if (borrarDe("platos", p.id, `¿Borrar “${p.nombre || "este plato"}”?`)) { platoSel = null; MOD.carta.calcFicha(); } return; }
      const e = elab(platoSel); if (!e) return;
      const u = [...D.platos, ...D.elaboraciones].filter(x => x.lineas.some(l => l.ing === e.id)).length;
      if (u) return alert(`Esta elaboración se usa en ${u} ${u === 1 ? "receta" : "recetas"}. Quítala antes de ellas.`);
      if (borrarDe("elaboraciones", e.id, `¿Borrar “${e.nombre || "esta elaboración"}”?`)) platoSel = null;
    }
  },
  exportar(){
    const m = MES, res = ingenieriaMenu(m);
    csv([["Plato","Categoría","Precio con IVA","Coste materia prima","Margen por unidad","Vendidos","Clase"], ...D.platos.map(p => { const c = calcPlato(p), x = res.items.find(y => y.p.id === p.id); return [p.nombre, p.categoria, c.precio, c.coste, c.margen, String(num(p.vendidas?.[m])), x ? CLASES_MENU[x.clase].nombre : ""]; })], "carta");
  }
};
/* Alérgenos de un producto: casillas */
document.addEventListener("change", e => {
  const el = e.target; if (!el.dataset?.alerg || !D || soloLectura) return;
  const [id, a] = el.dataset.alerg.split(":"), i = ing(id); if (!i) return;
  const s = new Set(i.alergenos || []); el.checked ? s.add(a) : s.delete(a); i.alergenos = ALERGENOS.map(x => x[0]).filter(x => s.has(x));
  guardar(); repintar();
});
