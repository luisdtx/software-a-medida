const NAV_ESTADO = {
  leer:() => ({actual, obraSel, obraTab, presuSel, presuVista, fichaTipo, fichaId, fichaVolver, ajTab}),
  poner:s => { obraSel = s.obraSel; obraTab = s.obraTab; presuSel = s.presuSel; presuVista = s.presuVista; fichaTipo = s.fichaTipo; fichaId = s.fichaId; fichaVolver = s.fichaVolver; ajTab = s.ajTab; },
  clave:s => [s.actual, s.actual === "obras" ? s.obraSel : "", s.actual === "presupuestos" ? s.presuSel : "", s.actual === "ficha" ? s.fichaTipo + s.fichaId : ""].join("|"),
  nombre:s => s.actual === "obras" && s.obraSel ? (obraP(s.obraSel)?.nombre || "la obra")
    : s.actual === "presupuestos" && s.presuSel ? (porId(D.presupuestos, s.presuSel)?.nombre || "el presupuesto")
    : s.actual === "ficha" ? (s.fichaTipo === "proveedor" ? nomProv(s.fichaId) : nomCli(s.fichaId)) : ""
};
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
const VOLVER_NO = ["nav-atras","ficha-volver"];
document.addEventListener("click", e => {
  if (!D || $("#app-shell")?.classList.contains("oculto")) return;
  if (e.target.closest("#nav")) { if (e.target.closest("[data-ir]")) HIST = []; return; }
  const t = e.target.closest("[data-ir], [data-accion], [data-ficha], [data-busc]"); if (!t || VOLVER_NO.includes(t.dataset.accion)) return;
  if (!t.closest("#contenido, #pop-avisos, #busc-res, .topbar")) return;
  const antes = fotoNav(), k = claveNav(antes);
  setTimeout(() => { const ahora = claveNav(NAV_ESTADO.leer()); if (ahora === k) return;
    if (HIST.length && claveNav(HIST.at(-1)) === ahora) HIST.pop(); else { HIST.push(antes); if (HIST.length > 20) HIST.shift(); }
    if (actual === NAV_ESTADO.leer().actual) { const c = $("#contenido"), v = c.querySelector(".volver-barra"), ej = c.querySelector(":scope > .aviso-ejemplo");
      if (v) v.outerHTML = barraVolver(); else if (HIST.length) (ej ? ej.insertAdjacentHTML("afterend", barraVolver()) : c.insertAdjacentHTML("afterbegin", barraVolver())); }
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
