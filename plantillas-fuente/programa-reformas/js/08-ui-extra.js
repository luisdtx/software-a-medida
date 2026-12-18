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
  quitar(accion, id, etq = "Quitar"){ return `<button class="quitar" type="button" data-accion="${accion}" data-id="${id}" aria-label="${etq}">${ico("x")}</button>`; }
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
function nuevoCliente(){ const n = prompt("Nombre del cliente:"); if (!n || !n.trim()) return null; const c = {id:uid(), nombre:n.trim(), tipo:"particular", diasPago:30, nif:"", telefono:"", email:""}; D.clientes.push(c); return c; }
function nuevoProveedor(tipo = "mat"){ const n = prompt("Nombre del proveedor o subcontrata:"); if (!n || !n.trim()) return null; const p = {id:uid(), nombre:n.trim(), tipo, telefono:"", diasPago:60}; D.proveedores.push(p); return p; }
