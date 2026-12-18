from comun import pagina, venta, guardar

VISTAS = r"""
  <section class="vista" data-vista="obras">
    <div class="platos">
      <nav class="lista" aria-label="Lista de obras">
        <h2>Tus obras</h2>
        <ul id="lista-obras"></ul>
        <button class="btn-linea" id="nueva-obra" type="button">+ Añadir obra</button>
      </nav>
      <article class="ficha" id="ficha"></article>
    </div>
  </section>

  <section class="vista" data-vista="resumen" hidden>
    <div class="bloque">
      <h2>Resumen de obras</h2>
      <p class="intro">Lo que ibas a ganar con cada obra frente a lo que has ganado de verdad. Las que más dinero se han comido aparecen primero. Toca una para abrirla.</p>
      <div class="cifras" id="cifras-res"></div>
      <div class="scroll"><table class="tabla tabla-res" style="min-width:820px">
        <thead><tr><th>Obra</th><th>Estado</th><th class="dcha">Cobras</th><th class="dcha">Ibas a ganar</th><th class="dcha">Ganas de verdad*</th><th class="dcha">Diferencia</th><th class="dcha">Margen real</th></tr></thead>
        <tbody id="cuerpo-res"></tbody>
      </table></div>
      <p class="nota" style="margin:8px 0 0">* En las obras en curso: lo que ganarás si lo que falta se gasta como estaba presupuestado.</p>
      <h3 class="sub">Dónde se te va el dinero en todas las obras</h3>
      <div class="barras" id="desvios"></div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> lo gastado lo tienes que sumar tú de facturas y partes, y cuando te das cuenta de que una obra se ha desviado ya suele estar terminada. En tu programa a medida cada factura y cada parte de horas va a su obra al momento, y te avisa en cuanto una partida pasa de lo presupuestado. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>
"""

JS = r"""
const PARTIDAS = [["mano","Mano de obra"],["mat","Materiales"],["sub","Subcontratas (fontanero, electricista…)"],["maq","Maquinaria, contenedores y alquileres"],["otros","Otros (desplazamientos, licencias…)"]];
const COLORES = {mano:"#2D6FB0", mat:"#E0A100", sub:"#7A5AD9", maq:"#00A383", otros:"#8A8174"};
const vacias = () => Object.fromEntries(PARTIDAS.map(([k]) => [k, {p:"", r:""}]));
const T = {
  vistas: ["obras","resumen"],
  vistaImprimir: "resumen",
  ejemplo(){
    const O = (nombre, cliente, estado, precio, v) => ({id:uid(), nombre, cliente, estado, precio,
      partidas:Object.fromEntries(PARTIDAS.map(([k],i) => [k, {p:v[i][0], r:v[i][1]}]))});
    return {ejemplo:true, objetivo:20, obras:[
      O("Reforma de local comercial","Panadería Sol","terminada",22000,[[6000,7400],[7500,8300],[3000,3600],[800,950],[300,300]]),
      O("Reforma de baño, calle Mayor 12","Familia López","terminada",8500,[[2400,3100],[2600,2950],[900,900],[300,420],[100,180]]),
      O("Cocina completa, avenida Goya","Sr. Martínez","curso",14000,[[3800,2900],[5200,4100],[1500,1500],[400,250],[200,90]]),
      O("Pintura de piso de 90 m²","Ana Ruiz","terminada",3200,[[1500,1350],[600,580],[0,0],[0,0],[50,40]])
    ]};
  },
  vacio(){ return {ejemplo:false, objetivo:20, obras:[]}; },
  valido: d => d && Array.isArray(d.obras),
  pintar: {},
};
let obraActual = null;

function calcObra(o){
  let p = 0, r = 0, proy = 0; const dif = {};
  PARTIDAS.forEach(([k]) => { const x = o.partidas[k] || {p:"",r:""}; p += num(x.p); r += num(x.r); proy += Math.max(num(x.p), num(x.r)); dif[k] = num(x.r) - num(x.p); });
  const precio = num(o.precio);
  const curso = o.estado !== "terminada";
  // En una obra en curso, lo que falta por gastar se supone igual a lo presupuestado
  const mP = precio - p, mR = precio - (curso ? proy : r), pendiente = curso ? proy - r : 0;
  const pctR = precio > 0 ? mR / precio : NaN, pctP = precio > 0 ? mP / precio : NaN;
  const obj = num(D.objetivo)/100;
  let estado = "vacio";
  if (precio > 0 && r > 0) estado = pctR >= obj ? "ok" : pctR >= obj - 0.05 ? "justo" : "mal";
  return {precio, p, r, mP, mR, pctP, pctR, dif, estado, pendiente, curso, gastadoPct: p > 0 ? r / p : NaN};
}

function pintarLista(){
  $("#lista-obras").innerHTML = D.obras.map(o => { const c = calcObra(o); return `<li><button class="item-plato" type="button" data-obra="${o.id}" aria-current="${o.id === obraActual}">
    <span class="punto ${c.estado}" aria-hidden="true"></span><span class="nom">${esc(o.nombre) || "Obra sin nombre"}</span>
    <span class="pct num">${isFinite(c.pctR) && c.r > 0 ? fPct(c.pctR) : ""}</span></button></li>`; }).join("")
    || `<li style="padding:8px;color:var(--gris)">Aún no hay obras.</li>`;
}

function barraObra(etq, c, real){
  const base = Math.max(c.precio, real ? c.r : c.p, 1);
  const o = D.obras.find(x => x.id === obraActual);
  const segs = PARTIDAS.map(([k]) => { const v = num(o.partidas[k][real ? "r" : "p"]); return v > 0 ? `<div style="flex-basis:${v/base*100}%;background:${COLORES[k]}" title="${esc(PARTIDAS.find(x=>x[0]===k)[1])}: ${fEur0(v)}"></div>` : ""; }).join("");
  const m = real ? c.mR : c.mP;
  const pend = real && c.pendiente > 0 ? `<div class="b-pendiente" style="flex-basis:${c.pendiente/base*100}%" title="Pendiente de gastar: ${fEur0(c.pendiente)}"></div>` : "";
  const mseg = m > 0 ? `<div class="b-margen" style="flex-basis:${m/base*100}%"></div>` : "";
  return `<div class="comp-fila"><span>${etq}</span><div class="barra">${segs}${pend}${mseg}</div><strong class="num" style="color:${m < 0 ? "var(--coste)" : "var(--margen)"}">${fEur0(m)}</strong></div>`;
}

T.pintar.obras = function(){
  if (!D.obras.find(o => o.id === obraActual)) obraActual = D.obras[0]?.id ?? null;
  pintarLista();
  const f = $("#ficha"), o = D.obras.find(x => x.id === obraActual);
  if (!o) { f.innerHTML = `<p style="margin:0 0 12px;font-size:1.15rem;font-weight:650">Añade tu primera obra.</p><p class="nota" style="margin:0 0 16px">Pon lo que presupuestaste en cada partida y, según avanza la obra, lo que vas gastando de verdad.</p><button class="btn" type="button" data-accion="nueva-obra">Añadir obra</button>`; return; }
  f.innerHTML = `
    <div class="ficha-cab ficha-obra">
      <div><label for="o-nombre">Obra</label><input class="campo nombre" id="o-nombre" value="${esc(o.nombre)}" placeholder="Ej. Reforma de baño, calle Mayor 12"></div>
      <div><label for="o-precio">Lo que cobras, sin IVA (€)</label><input class="campo precio dcha num" id="o-precio" inputmode="decimal" value="${enCampo(o.precio)}" placeholder="0"></div>
      <div><label for="o-cliente">Cliente</label><input class="campo" id="o-cliente" value="${esc(o.cliente)}" placeholder="Nombre del cliente" style="width:100%"></div>
      <div><label for="o-estado">Estado</label><select class="campo" id="o-estado" style="width:100%"><option value="curso" ${o.estado==="curso"?"selected":""}>En curso</option><option value="terminada" ${o.estado==="terminada"?"selected":""}>Terminada</option></select></div>
    </div>
    <div class="reparto" id="hero-obra" aria-live="polite"></div>
    <div class="lineas">
      <h3>Partidas</h3>
      <div class="scroll"><table class="tabla-lineas">
        <thead><tr><th>Partida</th><th class="dcha">Presupuestado (€)</th><th class="dcha">Gastado de verdad (€)</th><th class="dcha">Diferencia</th></tr></thead>
        <tbody>${PARTIDAS.map(([k,n]) => `<tr data-partida="${k}">
          <td><span class="muestra" style="background:${COLORES[k]}"></span>${n}</td>
          <td class="dcha"><input class="campo cant dcha num" data-pr="p" inputmode="decimal" placeholder="Presupuestado" value="${enCampo(o.partidas[k].p)}" aria-label="${n} presupuestado"></td>
          <td class="dcha"><input class="campo cant dcha num" data-pr="r" inputmode="decimal" placeholder="Gastado" value="${enCampo(o.partidas[k].r)}" aria-label="${n} gastado"></td>
          <td class="dcha" data-dif></td></tr>`).join("")}</tbody>
        <tfoot><tr><td>Total coste</td><td class="dcha num" id="tot-p"></td><td class="dcha num" id="tot-r"></td><td class="dcha" id="tot-d"></td></tr></tfoot>
      </table></div>
      <p class="nota">Si la obra sigue en curso, pon lo gastado hasta hoy. Cuando la termines, cámbiala a “Terminada”.</p>
    </div>
    <div class="ficha-pie"><button class="btn-borrar" type="button" data-accion="borrar-obra">Borrar esta obra</button></div>`;
  actualizarObra();
};

function chipDif(d){
  if (Math.abs(d) < 0.5) return `<span class="chip ok">Clavado</span>`;
  return d > 0 ? `<span class="chip mal num">+${fEur0(d)}</span>` : `<span class="chip ok num">−${fEur0(-d)}</span>`;
}

function chipGan(d){
  if (Math.abs(d) < 0.5) return `<span class="chip ok">Igual</span>`;
  return d < 0 ? `<span class="chip mal num">−${fEur0(-d)}</span>` : `<span class="chip ok num">+${fEur0(d)}</span>`;
}

function actualizarObra(){
  const o = D.obras.find(x => x.id === obraActual); if (!o) return;
  const c = calcObra(o), h = $("#hero-obra"); if (!h) return;
  const terminada = o.estado === "terminada";
  if (!(c.precio > 0)) { h.innerHTML = `<p class="reparto-frase">Pon lo que cobras por la obra para ver cuánto ganas.</p>`; }
  else {
    const peor = PARTIDAS.map(([k,n]) => [n, c.dif[k]]).sort((a,b) => b[1]-a[1])[0];
    const frase = terminada
      ? (c.mR < 0 ? `Con esta obra has <span class="q num" style="color:var(--coste)">perdido ${fEur0(-c.mR)}</span>.` : `Ibas a ganar <span class="num">${fEur0(c.mP)}</span> y has ganado <span class="q num" style="color:${c.mR < c.mP ? "var(--coste)" : "var(--margen)"}">${fEur0(c.mR)}</span>.`)
      : `Llevas gastado el <span class="num">${isFinite(c.gastadoPct) ? fPct(c.gastadoPct) : "—"}</span> de lo presupuestado. Si no te pasas más, ganarás <span class="q num" style="color:${c.mR < c.mP ? "var(--coste)" : "var(--margen)"}">${fEur0(c.mR)}</span>.`;
    let ver = "";
    if (terminada && c.r > 0) {
      ver = peor[1] > 0.5 ? `<div class="veredicto ${c.estado}"><p><strong>${peor[0]}</strong> es lo que más se ha desviado: <strong class="num">${fEur0(peor[1])}</strong> más de lo previsto. Tenlo en cuenta en el próximo presupuesto.</p></div>`
        : `<div class="veredicto ok"><p><strong>Bien.</strong> Ninguna partida ha pasado de lo presupuestado.</p></div>`;
    } else if (!terminada) {
      const pasadas = PARTIDAS.filter(([k]) => c.dif[k] > 0.5).map(([,n]) => n);
      ver = pasadas.length ? `<div class="veredicto mal"><p><strong>Cuidado:</strong> ya te has pasado en ${pasadas.join(", ").toLowerCase()}.</p></div>` : `<div class="veredicto ok"><p>De momento ninguna partida ha pasado de lo presupuestado.</p></div>`;
    }
    h.innerHTML = `<p class="reparto-frase">${frase}</p>
      ${barraObra("Presupuesto", c, false)}${barraObra(terminada ? "Real" : "Hasta hoy", c, true)}
      <p class="nota" style="margin:6px 0 0">Cada color es una partida${terminada ? "" : ", lo rayado es lo que falta por gastar"} y el verde es lo que te queda. Margen previsto: ${fPct(c.pctP)}. Margen ${terminada ? "real" : "si no te pasas más"}: ${fPct(c.pctR)}.</p>
      ${ver}`;
  }
  PARTIDAS.forEach(([k]) => { const td = $(`tr[data-partida="${k}"] [data-dif]`); if (td) td.innerHTML = (num(o.partidas[k].p) || num(o.partidas[k].r)) ? chipDif(c.dif[k]) : ""; });
  $("#tot-p").textContent = fEur0(c.p); $("#tot-r").textContent = fEur0(c.r); $("#tot-d").innerHTML = chipDif(c.r - c.p);
  pintarLista();
}

T.pintar.resumen = function(){
  const filas = D.obras.map(o => ({o, c:calcObra(o)})).filter(x => x.c.precio > 0);
  const tP = filas.reduce((s,x) => s + x.c.mP, 0), tR = filas.reduce((s,x) => s + x.c.mR, 0);
  const desvio = {}; PARTIDAS.forEach(([k]) => desvio[k] = 0);
  filas.forEach(({c}) => PARTIDAS.forEach(([k]) => { if (c.dif[k] > 0) desvio[k] += c.dif[k]; }));
  const perdido = Object.values(desvio).reduce((s,v) => s + v, 0);
  $("#cifras-res").innerHTML = `
    <div><span>Ibas a ganar en total</span><strong class="num">${fEur0(tP)}</strong></div>
    <div><span>Ganas de verdad</span><strong class="num" style="color:${tR < tP ? "var(--coste)" : "inherit"}">${fEur0(tR)}</strong></div>
    <div><span>Perdido por pasarte de presupuesto</span><strong class="num" style="color:${perdido > 0 ? "var(--coste)" : "inherit"}">${fEur0(perdido)}</strong></div>
    <div><span>Obras</span><strong class="num">${filas.length}</strong></div>`;
  filas.sort((a,b) => (a.c.mR - a.c.mP) - (b.c.mR - b.c.mP));
  $("#cuerpo-res").innerHTML = filas.map(({o,c}) => `<tr data-abrir="${o.id}" tabindex="0">
    <td><span class="nomc"><span class="punto ${c.estado}" aria-hidden="true"></span><span>${esc(o.nombre)}<small style="display:block;color:var(--gris);font-weight:400">${esc(o.cliente)}</small></span></span></td>
    <td>${o.estado === "terminada" ? "Terminada" : "En curso"}</td>
    <td class="dcha num">${fEur0(c.precio)}</td><td class="dcha num">${fEur0(c.mP)}</td>
    <td class="dcha num" style="font-weight:650;color:${c.mR < 0 ? "var(--coste)" : "inherit"}">${fEur0(c.mR)}</td>
    <td class="dcha">${chipGan(c.mR - c.mP)}</td><td class="dcha num">${fPct(c.pctR)}</td></tr>`).join("")
    || `<tr><td colspan="7" class="vacio-msg">Cuando tengas obras con precio, aparecerán aquí.</td></tr>`;
  const pares = PARTIDAS.map(([k,n]) => [n, desvio[k]]).filter(p => p[1] > 0).sort((a,b) => b[1]-a[1]);
  const max = Math.max(...pares.map(p => p[1]), 1);
  $("#desvios").innerHTML = pares.length ? pares.map(([n,v]) => `<div class="fila"><span class="nom">${esc(n)}</span><div class="pista"><div class="relleno" style="width:${v/max*100}%"></div></div><span class="val num">+${fEur0(v)}</span></div>`).join("")
    : `<p class="vacio-msg">Ninguna partida se ha pasado de lo presupuestado. Así da gusto.</p>`;
};

T.init = function(){
  document.addEventListener("click", async e => {
    const t = e.target.closest("button, tr[data-abrir]"); if (!t) return;
    if (t.dataset.obra) { obraActual = t.dataset.obra; return T.pintar.obras(); }
    if (t.dataset.abrir) { obraActual = t.dataset.abrir; return irA("obras"); }
    if (t.id === "nueva-obra" || t.dataset.accion === "nueva-obra") {
      const o = {id:uid(), nombre:"", cliente:"", estado:"curso", precio:"", partidas:vacias()};
      D.obras.push(o); obraActual = o.id; guardar(); T.pintar.obras(); $("#o-nombre")?.focus(); return;
    }
    if (t.dataset.accion === "borrar-obra") {
      const o = D.obras.find(x => x.id === obraActual);
      if (!(await confirmar(`¿Borrar “${o.nombre || "esta obra"}”? No se puede deshacer.`))) return;
      D.obras = D.obras.filter(x => x.id !== obraActual); obraActual = null; guardar(); T.pintar.obras();
    }
  });
  document.addEventListener("keydown", e => { const tr = e.target.closest?.("tr[data-abrir]"); if (tr && e.key === "Enter") { obraActual = tr.dataset.abrir; irA("obras"); } });
  document.addEventListener("input", e => {
    const el = e.target, o = D.obras.find(x => x.id === obraActual); if (!o) return;
    if (el.id === "o-nombre") { o.nombre = el.value; guardar(); return pintarLista(); }
    if (el.id === "o-cliente") { o.cliente = el.value; guardar(); return; }
    if (el.id === "o-precio") { o.precio = vacioONum(el.value); guardar(); return actualizarObra(); }
    const tr = el.closest("tr[data-partida]");
    if (tr && el.dataset.pr) { o.partidas[tr.dataset.partida][el.dataset.pr] = vacioONum(el.value); guardar(); return actualizarObra(); }
  });
  document.addEventListener("change", e => { if (e.target.id === "o-estado") { D.obras.find(x => x.id === obraActual).estado = e.target.value; guardar(); actualizarObra(); } });
};

T.exportarCSV = function(){
  const f = [["Obra","Cliente","Estado","Cobras sin IVA", ...PARTIDAS.flatMap(([,n]) => [n + " presupuestado", n + " real"]), "Margen previsto","Margen real"],
    ...D.obras.map(o => { const c = calcObra(o); return [o.nombre, o.cliente, o.estado === "terminada" ? "Terminada" : "En curso", c.precio, ...PARTIDAS.flatMap(([k]) => [num(o.partidas[k].p), num(o.partidas[k].r)]), c.mP, c.mR]; })];
  csv(f, CONFIG.archivo);
};
"""

CSS = """
.platos{grid-template-columns:260px minmax(0,1fr)}
@media (max-width:820px){.platos{grid-template-columns:minmax(0,1fr)}}
.ficha-obra{grid-template-columns:1fr 200px}
.comp-fila{display:grid;grid-template-columns:92px 1fr 96px;gap:12px;align-items:center;margin:10px 0}
.comp-fila span{color:var(--gris);font-size:.9rem}
.comp-fila strong{text-align:right;font-size:1.05rem}
.comp-fila .barra{height:30px}
.b-pendiente{background:repeating-linear-gradient(45deg,#D6CDBF 0 6px,#EFE9E0 6px 12px)}
.muestra{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:8px;vertical-align:baseline}
.tabla-lineas .cant{width:110px}
.tabla-res .nomc{display:flex;gap:10px;align-items:center;font-weight:600}
.tabla-res tbody tr{cursor:pointer}
.tabla-res tbody tr:hover{background:var(--loza)}
#cifras-res{margin-bottom:24px}
@media (max-width:520px){
  .tabla-lineas tbody tr{grid-template-columns:1fr 1fr auto !important}
  .tabla-lineas tbody td .cant{width:100% !important}
  .tabla-lineas tfoot tr{flex-wrap:wrap;gap:4px 12px}
}
@media (max-width:520px){.ficha-obra{grid-template-columns:1fr}.comp-fila{grid-template-columns:70px 1fr 74px}.tabla-lineas .cant{width:84px}}
"""

html = pagina(
    archivo="presupuesto-vs-real", app="ref-presupuesto", clave="sam-ref-presupuesto-v1", nombre_corto="Presupuesto frente a coste real",
    titulo="Presupuesto frente a coste real",
    descripcion="Compara lo que presupuestaste en cada obra con lo que has gastado de verdad y descubre qué partidas se comen tu margen. Plantilla gratuita de Software a Medida.",
    sector="construcción y reformas", slug_sector="reformas",
    pestanas=[("obras","Mis obras"),("resumen","Resumen de obras")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida te avisa mientras la obra aún tiene arreglo",
        "La plantilla te dice, al final, cuánto has ganado. Tu programa te lo dice cada día: cada factura y cada parte de horas van a su obra en el momento, y sabes si te estás pasando cuando todavía puedes hacer algo.",
        ["Lo gastado lo tienes que sumar tú de facturas y partes.",
         "Te enteras de la desviación cuando la obra ya ha terminado.",
         "Cinco partidas fijas, iguales para todas las obras.",
         "Sin histórico para presupuestar mejor la próxima vez."],
        ["Cada factura de proveedor y cada parte de horas va a su obra al momento.",
         "Aviso en cuanto una partida pasa de lo presupuestado.",
         "Tus partidas, tus capítulos y tu forma de presupuestar.",
         "Histórico de obras para saber cuánto cuesta de verdad un baño, una cocina o un metro de fachada."],
        "certificaciones, control de subcontratas, cobros por obra, fotos de la obra…"),
)
guardar("reformas", "presupuesto-vs-real", html)
