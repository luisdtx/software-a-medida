const NAV_ESTADO = {
  leer:() => ({actual, cartaVista, platoSel, comprasVista, grupoSel, personalVista}),
  poner:s => { cartaVista = s.cartaVista; platoSel = s.platoSel; comprasVista = s.comprasVista; grupoSel = s.grupoSel; personalVista = s.personalVista; },
  clave:s => [s.actual, s.actual === "carta" ? s.platoSel || "" : "", s.actual === "grupos" ? s.grupoSel || "" : ""].join("|"),
  nombre:s => s.actual === "carta" && s.platoSel ? ((D.platos || []).find(p => p.id === s.platoSel)?.nombre || "") : ""
};
const corto = (t, n = 40) => { t = String(t ?? ""); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const REINICIAR = [];
/* ===== Volver atrás: cuando un enlace te lleva a otra pantalla, puedes volver a donde estabas ===== */
let HIST = [];
REINICIAR.push(() => { HIST = []; });
const claveNav = s => NAV_ESTADO.clave(s);
function fotoNav(){ return {...NAV_ESTADO.leer(), scroll:window.scrollY}; }
function nombrePantalla(s){
  const propio = NAV_ESTADO.nombre?.(s); if (propio) return propio;
  const b = $(`#nav .pestana[data-ir="${s.actual}"]`); return (b?.textContent || "la pantalla anterior").trim();
}
function barraVolver(){
  if (!HIST.length) return "";
  const s = HIST.at(-1);
  return `<div class="volver-barra"><button class="btn-sec btn-peq btn-volver" type="button" data-accion="nav-atras">${ico("chevron-right")}Volver a ${esc(corto(nombrePantalla(s), 48))}</button></div>`;
}
function navAtras(){
  const s = HIST.pop(); if (!s) return;
  NAV_ESTADO.poner(s); actual = MOD[s.actual] ? s.actual : "panel";
  $$("#nav .pestana").forEach(b => b.setAttribute("aria-selected", b.dataset.ir === actual ? "true" : "false"));
  pintar(); try { history.replaceState(null, "", "#" + actual); } catch(e) {}
  requestAnimationFrame(() => window.scrollTo({top:s.scroll || 0}));
}
/* Antes de cada clic guardamos dónde estabas; si el clic te ha llevado a otra pantalla, lo apuntamos */
const VOLVER_NO = ["nav-atras"];
document.addEventListener("click", e => {
  if (!D || $("#app-shell")?.classList.contains("oculto")) return;
  if (e.target.closest("#nav")) { if (e.target.closest("[data-ir]")) HIST = []; return; }
  const t = e.target.closest("[data-ir], [data-accion], [data-ficha], [data-busc]"); if (!t || VOLVER_NO.includes(t.dataset.accion)) return;
  if (!t.closest("#contenido, #pop-avisos, #busc-res, .topbar")) return;
  const antes = fotoNav(), k = claveNav(antes);
  setTimeout(() => { const ahora = claveNav(NAV_ESTADO.leer()); if (ahora === k) return;
    if (HIST.length && claveNav(HIST.at(-1)) === ahora) HIST.pop(); else { HIST.push(antes); if (HIST.length > 20) HIST.shift(); }
    if (actual === NAV_ESTADO.leer().actual) { const c = $("#contenido"), v = c.querySelector(".volver-barra"); if (v) v.outerHTML = barraVolver(); else if (HIST.length) c.insertAdjacentHTML("afterbegin", barraVolver()); else {} }
    flotanteVolver(); }, 0);
}, true);
/* Botón flotante: aparece al bajar por la página, para no tener que subir a buscar el de arriba */
function flotanteVolver(){
  let f = $("#volver-flot"); if (!f) { document.body.insertAdjacentHTML("beforeend", `<button id="volver-flot" class="volver-flot oculto" type="button" data-accion="nav-atras"></button>`); f = $("#volver-flot"); }
  const ver = HIST.length && window.scrollY > 260 && !$("#app-shell")?.classList.contains("oculto");
  if (HIST.length) f.innerHTML = `${ico("chevron-right")}Volver a ${esc(corto(nombrePantalla(HIST.at(-1)), 32))}`;
  f.classList.toggle("oculto", !ver);
}
window.addEventListener("scroll", flotanteVolver, {passive:true});
