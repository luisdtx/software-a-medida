/* ===== Piezas de interfaz propias de este programa ===== */
Object.assign(UI, {
  tabs(lista, actual, accion){
    return `<div class="subnav">${lista.map(([k, t]) => `<button type="button" class="subtab" aria-selected="${k === actual}" data-accion="${accion}" data-v="${k}">${t}</button>`).join("")}</div>`;
  },
  fecha(etq, ruta, valor, {re = true} = {}){
    return `<div class="fcampo"><label>${etq}</label><div class="fcampo-in"><input class="campo" type="date" data-b="${ruta}" data-t="txt"${re ? ' data-r="1"' : ""} value="${esc(valor || "")}"></div></div>`;
  },
  texto(etq, ruta, valor, {ph = "", ancho2 = false} = {}){
    return `<div class="fcampo${ancho2 ? " ancho2" : ""}"><label>${etq}</label><div class="fcampo-in"><input class="campo" data-b="${ruta}" data-t="txt" value="${esc(valor || "")}"${ph ? ` placeholder="${esc(ph)}"` : ""}></div></div>`;
  },
  sel(ruta, valor, opciones, {vacio = "", ancho = "", re = true, clase = "campo"} = {}){
    return `<select class="${clase}" data-b="${ruta}" data-t="txt"${re ? ' data-r="1"' : ""}${ancho ? ` style="min-width:${ancho}"` : ""}>${vacio ? `<option value="">${esc(vacio)}</option>` : ""}${opciones.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(valor ?? "") ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  },
  numT(ruta, valor, {ancho = "84px", re = false, ph = ""} = {}){
    return `<input class="campo campo-tabla dcha num" style="width:${ancho}" data-b="${ruta}" data-t="num"${re ? ' data-r="1"' : ""} inputmode="decimal" value="${ec(valor)}"${ph ? ` placeholder="${esc(ph)}"` : ""}>`;
  },
  txtT(ruta, valor, {ancho = "100%", ph = "", re = false} = {}){
    return `<input class="campo campo-tabla" style="min-width:${ancho === "100%" ? "180px" : ancho};width:${ancho}" data-b="${ruta}" data-t="txt"${re ? ' data-r="1"' : ""} value="${esc(valor || "")}"${ph ? ` placeholder="${esc(ph)}"` : ""}>`;
  },
  fechaT(ruta, valor, {re = true} = {}){
    return `<input class="campo campo-tabla" type="date" data-b="${ruta}" data-t="txt"${re ? ' data-r="1"' : ""} value="${esc(valor || "")}">`;
  },
  chk(ruta, valor, etq = ""){
    return `<label class="chk"><input type="checkbox" data-b="${ruta}" data-t="bool" ${valor ? "checked" : ""}>${etq ? " " + etq : ""}</label>`;
  },
  barra(pct, {mal = false, ok = false} = {}){
    const p = Math.max(0, Math.min(1, pct || 0));
    return `<span class="barra-av"><span style="width:${(p * 100).toFixed(1)}%" class="${mal ? "mal" : ok ? "ok" : ""}"></span></span>`;
  },
  desvio(pct, base){
    if (!(base > 0)) return "—";
    const lim = num(D.ajustes.avisoDesvio) / 100;
    return pct > lim ? UI.estado("alto", `+${fPct(pct)}`) : pct > 0.005 ? UI.estado("medio", `+${fPct(pct)}`) : UI.estado("ok", pct < -0.005 ? fPct(pct) : "En lo previsto");
  },
  quitar(accion, id, etq = "Quitar"){ if (prohibida(accion)) return ""; return `<button class="quitar" type="button" data-accion="${accion}" data-id="${id}" aria-label="${etq}">${ico("x")}</button>`; }
});
const opObras = (soloActivas = true) => (soloActivas ? obrasActivas() : D.obras).map(o => [o.id, `${o.codigo ? o.codigo + " · " : ""}${corto(o.nombre, 46)}`]);
const opTrab = () => D.trabajadores.filter(t => t.activo !== false).map(t => [t.id, t.nombre]);
const opProv = tipo => D.proveedores.filter(p => !tipo || p.tipo === tipo || tipo === "todos").map(p => [p.id, p.nombre]);
const opCli = () => D.clientes.map(c => [c.id, c.nombre]);
const nombreNat = k => (NATURALEZAS.find(n => n[0] === k) || [k, k])[1];
const nombreTipoCoste = k => (TIPOS_COSTE.find(n => n[0] === k) || [k, k])[1];
const estadoObra = k => (ESTADOS_OBRA.find(e => e[0] === k) || [k, k])[1];

/* Imprime solo una parte de la pantalla (hoja de un extra para firmar, un presupuesto…) */
function imprimirSolo(sel){
  const el = $(sel); if (!el) return window.print();
  el.classList.add("se-imprime"); document.body.classList.add("imprime-solo");
  const fin = () => { el.classList.remove("se-imprime"); document.body.classList.remove("imprime-solo"); window.removeEventListener("afterprint", fin); };
  window.addEventListener("afterprint", fin); window.print(); setTimeout(fin, 1000);
}
/* Añadir un cliente o un proveedor desde cualquier pantalla */
async function nuevoCliente(){ const n = await pedir("Nombre del cliente:"); if (!n || !n.trim()) return null; const c = {id:uid(), nombre:n.trim(), tipo:"particular", diasPago:30, nif:"", telefono:"", email:""}; D.clientes.push(c); return c; }
async function nuevoProveedor(tipo = "mat"){ const n = await pedir("Nombre del proveedor o subcontrata:"); if (!n || !n.trim()) return null; const p = {id:uid(), nombre:n.trim(), tipo, telefono:"", diasPago:60}; D.proveedores.push(p); return p; }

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

/* ===== Documentos para imprimir: cabecera con el logo y los datos de la empresa ===== */
function cabDoc(titulo, sub = ""){
  const a = D.ajustes, datos = [a.cif && `CIF ${esc(a.cif)}`, a.direccion && esc(a.direccion), a.telefono && esc(a.telefono), a.email && esc(a.email)].filter(Boolean).join(" · ");
  return `<div class="doc-cab">${a.logo ? `<img class="doc-logo" src="${a.logo}" alt="">` : ""}<div><p class="presu-neg">${esc(a.negocio || "Tu empresa")}</p>${datos ? `<p class="doc-datos">${datos}</p>` : ""}</div></div>
    <h3 class="presu-tit">${titulo}</h3>${sub ? `<p class="doc-sub">${sub}</p>` : ""}`;
}
const pieDoc = () => D.ajustes.pieDoc ? `<p class="presu-nota doc-pie">${esc(D.ajustes.pieDoc)}</p>` : "";

/* ===== Campos propios: los que cada cliente añade a obras, clientes o presupuestos ===== */
function camposPropios(tipo, obj, ruta){
  const cs = D.campos?.[tipo] || []; if (!cs.length) return "";
  return cs.map(c => UI.texto(esc(c.nombre), `${ruta}:extra@${c.id}`, obj.extra?.[c.id] || "")).join("");
}
const valorCampos = (tipo, obj) => (D.campos?.[tipo] || []).map(c => obj.extra?.[c.id] || "");
const nombresCampos = tipo => (D.campos?.[tipo] || []).map(c => c.nombre);

/* ===== Ficha de cliente o proveedor: se abre desde cualquier nombre ===== */
let fichaTipo = null, fichaId = null, fichaVolver = "panel";
REINICIAR.push(() => { fichaTipo = fichaId = null; });
function abrirFicha(tipo, id){ fichaVolver = actual === "ficha" ? fichaVolver : actual; fichaTipo = tipo; fichaId = id; ir("ficha"); }
const enlaceCli = id => id ? `<a href="#" class="enlace-ficha" data-ficha="cliente:${id}">${esc(nomCli(id))}</a>` : "Sin cliente";
const enlaceProv = id => id ? `<a href="#" class="enlace-ficha" data-ficha="proveedor:${id}">${esc(nomProv(id))}</a>` : "Sin proveedor";
document.addEventListener("click", e => {
  const a = e.target.closest("[data-ficha]"); if (!a || !D) return;
  e.preventDefault(); const [t, id] = a.dataset.ficha.split(":"); abrirFicha(t, id);
});

/* ===== Mediciones detalladas (módulo «mediciones»): unidades × largo × ancho × alto ===== */
let medSel = null;   // {col, id, linea}
REINICIAR.push(() => { medSel = null; });
const lineasDe = (col, id) => col === "presupuestos" ? porId(D.presupuestos, id)?.lineas : obraP(id)?.partidas;
const lineaMed = () => medSel && (lineasDe(medSel.col, medSel.id) || []).find(l => l.id === medSel.linea);
/* Celda de medición: con mediciones detalladas el total sale de ellas */
function celdaMed(col, id, l, ruta, ancho){
  if (!activo("mediciones")) return UI.numT(`${ruta}:med`, l.med, {ancho, re:true});
  const n = (l.mediciones || []).length, sel = medSel && medSel.linea === l.id;
  return `<span class="celda-med">${n ? `<strong class="num">${fNum(num(l.med), 2)}</strong>` : UI.numT(`${ruta}:med`, l.med, {ancho, re:true})}<button class="enlace-btn${sel ? " activo" : ""}" type="button" data-accion="med-abrir" data-id="${col}|${id}|${l.id}" title="Mediciones detalladas">${n ? `Medido (${n})` : "Medir"}</button></span>`;
}
function editorMed(col, id){
  const l = lineaMed(); if (!l || medSel.col !== col || medSel.id !== id) return "";
  const xs = l.mediciones || [], cel = (m, k, w, ph = "") => `<input class="campo campo-tabla dcha num" style="width:${w}" data-med="${m.id}:${k}" value="${esc(m[k] === "" || m[k] == null ? "" : String(m[k]).replace(".", ","))}" inputmode="decimal" placeholder="${ph}">`;
  const filas = xs.map(m => [`<input class="campo campo-tabla" style="width:220px" data-med="${m.id}:desc" value="${esc(m.desc || "")}" placeholder="Salón, fachada norte…">`, cel(m, "uds", "64px", "1"), cel(m, "l", "74px"), cel(m, "a", "74px"), cel(m, "h", "74px"), `<strong class="num">${fNum(parcialMed(m), 2)}</strong>`, UI.quitar("med-quitar", m.id)]);
  return `<div id="med-editor" class="completo-envoltorio">` + UI.caja(`Mediciones de «${esc(corto(l.desc || "partida", 60))}»`, UI.tabla([{t:"Dónde"},{t:"Uds.", num:true},{t:"Largo", num:true},{t:"Ancho", num:true},{t:"Alto", num:true},{t:`Parcial (${esc(l.ud || "")})`, num:true},{t:""}], filas, {vacio:"Sin líneas de medición."})
    + `<p class="caja-frase" style="margin-top:10px">Total: <strong>${fNum(totalMed(l), 2)} ${esc(l.ud || "")}</strong></p>`
    + `<div class="fila-btns" style="margin-top:8px">${UI.btn("Añadir línea", "med-nueva", {icono:"plus", sec:true})}${xs.length ? UI.btn("Quitar el detalle y escribir el total a mano", "med-borrar", {sec:true}) : ""}${UI.btn("Listo", "med-cerrar", {icono:"check"})}</div>`,
    {completo:true, nota:"Cada línea multiplica unidades × largo × ancho × alto; lo que dejes vacío cuenta como 1. Para restar un hueco (una puerta, una ventana), pon las unidades en negativo."}) + `</div>`;
}
document.addEventListener("click", async e => {
  const t = e.target.closest('[data-accion^="med-"]'); if (!t || !D) return;
  const a = t.dataset.accion; e.preventDefault(); e.stopPropagation();
  if (a === "med-abrir") { const [col, id, linea] = t.dataset.id.split("|"); medSel = medSel?.linea === linea ? null : {col, id, linea}; pintar(); if (medSel) requestAnimationFrame(() => $("#med-editor")?.scrollIntoView({behavior:"smooth", block:"start"})); return; }
  if (a === "med-cerrar") { medSel = null; return pintar(); }
  if (soloLectura) return;
  const l = lineaMed(); if (!l) return;
  if (a === "med-nueva") { (l.mediciones ||= []).push({id:uid(), desc:"", uds:"", l:"", a:"", h:""}); if (l.mediciones.length === 1 && num(l.med)) { l.mediciones[0].uds = num(l.med); } l.med = totalMed(l); guardar(); pintar(); requestAnimationFrame(() => [...document.querySelectorAll('#med-editor [data-med$=":desc"]')].pop()?.focus()); }
  if (a === "med-quitar") { l.mediciones = l.mediciones.filter(m => m.id !== t.dataset.id); if (l.mediciones.length) l.med = totalMed(l); guardar(); pintar(); }
  if (a === "med-borrar") { if (!await confirmar("Se quitan las líneas de medición y te queda el total para cambiarlo a mano. ¿Seguimos?")) return; delete l.mediciones; guardar(); pintar(); }
}, true);
document.addEventListener("change", e => {
  const el = e.target; if (!D || soloLectura || !el.dataset.med) return;
  const l = lineaMed(); if (!l) return; const [mid, k] = el.dataset.med.split(":"), m = (l.mediciones || []).find(x => x.id === mid); if (!m) return;
  m[k] = k === "desc" ? el.value : (el.value.trim() === "" ? "" : num(el.value)); l.med = totalMed(l); guardar(); repintar();
});
