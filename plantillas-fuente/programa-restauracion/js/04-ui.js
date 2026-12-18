/* ===== Componentes de interfaz (mismo estilo que la demo de la web) ===== */
const UI = {
  cabecera(modulo, titulo, meta, acciones = ""){
    return `<div class="vista-cab"><div><p class="miga">Restauración${ico("chevron-right")}${modulo}</p><h1 class="vista-tit">${titulo}</h1><p class="vista-meta">${meta}</p></div>${acciones ? `<div class="vista-acc">${acciones}</div>` : ""}</div>`;
  },
  pregunta(p, r, extra = ""){
    return `<div class="pregunta"><p class="preg-etq">${ico("message-square-text")}Tu pregunta</p><p class="preg-tit">${p}</p><p class="preg-resp"><span class="neg">Respuesta del programa: </span>${r}</p>${extra}</div>`;
  },
  kpi({etq, val, delta, bueno = true, per = "", serie, mal = false}){
    let spark = "";
    if (serie && serie.length > 1) {
      const W = 60, H = 22, M = 3, mn = Math.min(...serie), mx = Math.max(...serie);
      const xy = serie.map((v, i) => [M + i / (serie.length - 1) * (W - 2*M), H - M - (v - mn) / (mx - mn || 1) * (H - 2*M)]);
      spark = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="spark" aria-hidden="true"><polyline points="${xy.map(([x,y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}" fill="none" stroke="#D6CDBF" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${xy.at(-1)[0]}" cy="${xy.at(-1)[1]}" r="2.5" fill="#F2540D" stroke="#fff"/></svg>`;
    }
    const d = delta ? `<p class="kpi-per"><span class="delta ${bueno ? "sube" : "baja"}">${ico(delta.startsWith("−") || delta.startsWith("-") ? "trending-down" : "trending-up")}${delta}</span> ${per}</p>` : `<p class="kpi-per">${per}</p>`;
    return `<div class="kpi"><p class="kpi-etq" title="${esc(etq)}">${etq}</p><div class="kpi-fila"><p class="kpi-val num"${mal ? ' style="color:var(--coste)"' : ""}>${val}</p>${spark}</div>${d}</div>`;
  },
  caja(titulo, cuerpo, {completo = false, derecha = "", nota = "", id = ""} = {}){
    return `<div class="caja${completo ? " completo" : ""}"${id ? ` id="${id}"` : ""}>${titulo ? `<div class="caja-cab"><p class="caja-tit">${titulo}</p>${derecha ? `<div class="caja-der">${derecha}</div>` : ""}</div>` : ""}${cuerpo}${nota ? `<p class="caja-nota">${nota}</p>` : ""}</div>`;
  },
  estado(nivel, texto){ return `<span class="estado e-${nivel}"><i></i>${texto}</span>`; },
  avisos(lista, max = 99){
    const est = {alto:["av-alto","triangle-alert","Importante"], medio:["av-medio","circle-alert","Atención"], ok:["av-ok","circle-check","Bien"], info:["av-info","info","Para revisar"]};
    if (!lista.length) return `<ul class="avisos-lista"><li><span class="av-ico av-ok">${ico("circle-check")}</span><div><p class="av-tit">Todo en orden</p><p class="av-det">Nada se sale de tus objetivos.</p></div></li></ul>`;
    return `<ul class="avisos-lista">${lista.slice(0, max).map(a => `<li><span class="av-ico ${est[a.nivel][0]}">${ico(est[a.nivel][1])}<span class="sr-only">${est[a.nivel][2]}:</span></span>
      <div><p class="av-tit">${esc(a.titulo)}${a.modulo ? ` <a href="#" data-ir="${a.modulo}">Ver</a>` : ""}</p><p class="av-det">${esc(a.detalle)}</p></div></li>`).join("")}</ul>`;
  },
  tabla(cols, filas, {pie = "", clase = "", vacio = "Sin datos todavía."} = {}){
    if (!filas.length) return `<p class="vacio-msg">${vacio}</p>`;
    return `<div class="scroll"><table class="tabla-demo ${clase}"><thead><tr>${cols.map(c => `<th${c.num ? ' class="dcha"' : ""}>${c.t}</th>`).join("")}</tr></thead>
      <tbody>${filas.map(f => `<tr${f.attrs ? " " + f.attrs : ""}>${(f.celdas || f).map((v, j) => `<td class="${cols[j]?.num ? "dcha num" : ""}">${v ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${pie ? `<p class="caja-nota">${pie}</p>` : ""}`;
  },
  campo(etq, ruta, valor, {tipo = "num", ancho = "", sufijo = "", ph = "", re = false, lista = null} = {}){
    const attrs = `data-b="${ruta}" data-t="${tipo}"${re ? ' data-r="1"' : ""}`;
    const input = lista ? `<select class="campo" ${attrs}>${lista.map(([v,t]) => `<option value="${esc(v)}" ${String(v) === String(valor) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`
      : `<input class="campo${tipo === "num" ? " dcha num" : ""}" ${attrs} value="${esc(tipo === "num" ? ec(valor) : valor)}"${tipo === "num" ? ' inputmode="decimal"' : ""}${ph ? ` placeholder="${esc(ph)}"` : ""}${ancho ? ` style="width:${ancho}"` : ""}>`;
    return `<div class="fcampo"><label>${etq}</label><div class="fcampo-in">${input}${sufijo ? `<span class="sufijo">${sufijo}</span>` : ""}</div></div>`;
  },
  btn(texto, accion, {icono = "", sec = false, extra = ""} = {}){ return `<button class="${sec ? "btn-sec" : "btn"}" type="button" data-accion="${accion}" ${extra}>${icono ? ico(icono) : ""}${texto}</button>`; },
  mesSelect(m){ return `<select class="campo campo-mes" data-mes>${mesesDisponibles().map(x => `<option value="${x}" ${x === m ? "selected" : ""}>${mesAnio(x)}</option>`).join("")}</select>`; }
};
function mesesDisponibles(){
  const ms = new Set([mesActual(), ...D.ventas.map(v => mesDe(v.fecha))]);
  return [...ms].sort().reverse();
}

/* ===== Gráficos SVG ===== */
const G = {
  columnas({etq, vals, colores, ref = null, refTxt = "", fmt = fEur0, alto = 200, cadaEtq = 1, marca = null}){
    const W = 680, H = alto, L = 50, R = 10, T = 14, B = 24, n = vals.length, mx = (Math.max(...vals, ref || 0) || 100) * 1.1;
    const bw = (W - L - R) / n, Y = v => T + (1 - v / mx) * (H - T - B);
    let s = `<line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="#E5DDD1"/>`;
    [0, .5, 1].forEach(k => { const v = mx / 1.1 * k; s += `<text x="${L-8}" y="${Y(v)+4}" text-anchor="end">${fmt(v)}</text>${k ? `<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#EDE7DD"/>` : ""}`; });
    vals.forEach((v, i) => {
      const x = L + i * bw;
      if (v > 0) s += `<rect x="${x + bw*.15}" y="${Y(v)}" width="${bw*.7}" height="${H - B - Y(v)}" rx="3" fill="${colores?.[i] || "#D6CDBF"}"><title>${esc(etq[i])}: ${fmt(v)}</title></rect>`;
      if (marca?.[i]) s += `<rect x="${x + bw*.15}" y="${Y(marca[i])}" width="${bw*.7}" height="${H - B - Y(marca[i])}" rx="3" fill="none" stroke="#8A8174" stroke-dasharray="3 3"><title>${esc(etq[i])} (previsión): ${fmt(marca[i])}</title></rect>`;
      if (i % cadaEtq === 0) s += `<text x="${x + bw/2}" y="${H-7}" text-anchor="middle">${esc(etq[i])}</text>`;
    });
    if (ref) s += `<line x1="${L}" x2="${W-R}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="#17140F" stroke-dasharray="5 4" stroke-width="1.2"/><text x="${W-R}" y="${Y(ref)-5}" text-anchor="end" class="g-ref">${refTxt}</text>`;
    return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img">${s}</svg>`;
  },
  linea({etq, series, ref = null, refTxt = "", fmt = fEur0, alto = 200, cadaEtq = 1, cero = false}){
    const W = 680, H = alto, L = 58, R = 12, T = 14, B = 24, todos = series.flatMap(s => s.vals).filter(isFinite);
    let mn = Math.min(...todos, ref ?? Infinity, cero ? 0 : Infinity), mx = Math.max(...todos, ref ?? -Infinity);
    if (mn === mx) { const d = Math.max(Math.abs(mn) * .1, 100); mn -= d; mx += d; } const pad = (mx - mn) * .1; mn -= pad; mx += pad;
    const n = etq.length, X = i => L + (n > 1 ? i / (n - 1) : .5) * (W - L - R), Y = v => T + (1 - (v - mn) / (mx - mn)) * (H - T - B);
    let s = "";
    [0, .5, 1].forEach(k => { const v = mn + pad + (mx - mn - 2*pad) * k; s += `<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#EDE7DD"/><text x="${L-8}" y="${Y(v)+4}" text-anchor="end">${fmt(v)}</text>`; });
    if (mn < 0 && mx > 0) s += `<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#B3261E" stroke-width="1"/>`;
    etq.forEach((e, i) => { if (i % cadaEtq === 0) s += `<text x="${X(i)}" y="${H-7}" text-anchor="middle">${esc(e)}</text>`; });
    if (ref != null) s += `<line x1="${L}" x2="${W-R}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="#17140F" stroke-dasharray="5 4"/><text x="${W-R}" y="${Y(ref)-5}" text-anchor="end" class="g-ref">${refTxt}</text>`;
    series.forEach(se => {
      const pts = se.vals.map((v, i) => isFinite(v) ? `${X(i).toFixed(1)},${Y(v).toFixed(1)}` : null).filter(Boolean).join(" ");
      if (se.area) s += `<polygon points="${X(0)},${Y(Math.max(mn,0))} ${pts} ${X(se.vals.length-1)},${Y(Math.max(mn,0))}" fill="${se.color}" opacity=".08"/>`;
      s += `<polyline points="${pts}" fill="none" stroke="${se.color}" stroke-width="2.2" ${se.disc ? 'stroke-dasharray="5 4"' : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
      const u = se.vals.length - 1; if (se.punto !== false && isFinite(se.vals[u])) s += `<circle cx="${X(u)}" cy="${Y(se.vals[u])}" r="3.5" fill="${se.color}" stroke="#fff"/>`;
    });
    const ley = series.filter(x => x.nombre).map(x => `<span><i style="background:${x.color}"></i>${x.nombre}</span>`).join("");
    return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img">${s}</svg>${ley ? `<div class="g-ley">${ley}</div>` : ""}`;
  },
  barrasH(datos, {fmt = fEur0, ref = null, refTxt = ""} = {}){
    const mx = Math.max(...datos.map(d => d.val), ref || 0, .0001);
    return `<ol class="bh">${datos.map(d => `<li><span class="bh-etq" title="${esc(d.etq)}">${esc(d.etq)}</span><span class="bh-pista"><span class="bh-barra" style="width:${Math.max(d.val / mx * 100, .5)}%;background:${d.color || "#D6CDBF"}"></span>${ref != null ? `<span class="bh-ref" style="left:${ref / mx * 100}%"></span>` : ""}</span><span class="bh-val num ${d.mal ? "mal" : ""}">${fmt(d.val)}</span></li>`).join("")}</ol>${ref != null ? `<p class="caja-nota"><span class="ref-muestra"></span>${refTxt}</p>` : ""}`;
  },
  menu(res){
    const W = 680, H = 340, L = 56, R = 14, T = 16, B = 40, it = res.items; if (!it.length) return `<p class="vacio-msg">Apunta las unidades vendidas de cada plato para ver la matriz.</p>`;
    const mxP = Math.max(...it.map(x => x.pop), res.umbral) * 1.12, mnM = Math.min(...it.map(x => x.c.margen), 0), mxM = Math.max(...it.map(x => x.c.margen), res.margenMedio) * 1.12;
    const X = v => L + v / mxP * (W - L - R), Y = v => T + (1 - (v - mnM) / (mxM - mnM)) * (H - T - B);
    const col = {estrella:"#1D6B3A", caballo:"#C98A00", puzle:"#2D6FB0", perro:"#B3261E"};
    let s = `<rect x="${X(res.umbral)}" y="${T}" width="${W-R-X(res.umbral)}" height="${Y(res.margenMedio)-T}" fill="#E6F2EA" opacity=".55"/>
      <rect x="${L}" y="${Y(res.margenMedio)}" width="${X(res.umbral)-L}" height="${H-B-Y(res.margenMedio)}" fill="#FBEAE8" opacity=".55"/>
      <line x1="${X(res.umbral)}" x2="${X(res.umbral)}" y1="${T}" y2="${H-B}" stroke="#8A8174" stroke-dasharray="4 4"/>
      <line x1="${L}" x2="${W-R}" y1="${Y(res.margenMedio)}" y2="${Y(res.margenMedio)}" stroke="#8A8174" stroke-dasharray="4 4"/>
      <text x="${W-R-6}" y="${T+14}" text-anchor="end" class="g-cuad" style="fill:#1D6B3A">Estrellas</text><text x="${L+6}" y="${T+14}" class="g-cuad" style="fill:#2D6FB0">Puzles</text>
      <text x="${W-R-6}" y="${H-B-8}" text-anchor="end" class="g-cuad" style="fill:#8A5300">Caballos de batalla</text><text x="${L+6}" y="${H-B-8}" class="g-cuad" style="fill:#B3261E">Perros</text>
      <text x="${(L+W-R)/2}" y="${H-8}" text-anchor="middle">Popularidad (parte de lo que se vende) →</text>
      <text x="14" y="${(T+H-B)/2}" text-anchor="middle" transform="rotate(-90 14 ${(T+H-B)/2})">Margen por unidad →</text>`;
    it.forEach(x => { s += `<circle cx="${X(x.pop)}" cy="${Y(x.c.margen)}" r="7" fill="${col[x.clase]}" stroke="#fff" stroke-width="2"><title>${esc(x.p.nombre)}: ${fPct(x.pop)} de las ventas, ${fEur(x.c.margen)} de margen</title></circle>
      <text x="${X(x.pop)+10}" y="${Y(x.c.margen)+4}" class="g-pto">${esc(x.p.nombre.length > 22 ? x.p.nombre.slice(0, 21) + "…" : x.p.nombre)}</text>`; });
    return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Matriz de ingeniería de menú">${s}</svg>`;
  }
};

/* ===== Avisos y preguntas propios (no usan las ventanas del navegador, que algunos visores bloquean) ===== */
function dialogo({texto, campo = false, valor = "", si = "Aceptar", no = "Cancelar"}){
  return new Promise(res => {
    const fondo = document.createElement("div"); fondo.className = "dlg-fondo";
    fondo.innerHTML = `<div class="dlg" role="dialog" aria-modal="true"><p class="dlg-txt"></p>${campo ? `<input class="campo dlg-in">` : ""}<div class="dlg-btns">${no ? `<button type="button" class="btn-sec" data-dlg="no">${no}</button>` : ""}<button type="button" class="btn" data-dlg="si">${si}</button></div></div>`;
    fondo.querySelector(".dlg-txt").textContent = texto;
    const inp = fondo.querySelector(".dlg-in"); if (inp) inp.value = valor;
    const fin = v => { fondo.remove(); document.removeEventListener("keydown", tecla, true); res(v); };
    const tecla = e => { if (e.key === "Escape") { e.preventDefault(); fin(campo ? null : false); } if (e.key === "Enter") { e.preventDefault(); fin(campo ? inp.value : true); } };
    fondo.addEventListener("click", e => { const b = e.target.closest("[data-dlg]"); if (!b) return; e.stopPropagation(); fin(b.dataset.dlg === "si" ? (campo ? inp.value : true) : (campo ? null : false)); });
    document.addEventListener("keydown", tecla, true);
    document.body.appendChild(fondo); (inp || fondo.querySelector('[data-dlg="si"]')).focus();
  });
}
const confirmar = texto => dialogo({texto, si:"Sí, seguir"});
const pedir = (texto, valor = "") => dialogo({texto, campo:true, valor, si:"Aceptar"});
const avisar = texto => dialogo({texto, no:"", si:"Entendido"});
