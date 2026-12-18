"""Generador común de plantillas de Software a Medida (diseño Cocina)."""
from pathlib import Path

BASE = Path(__file__).parent
PUBLIC = BASE.parent / "public" / "plantillas"


def guardar(sector, id_plantilla, html):
    """Escribe la plantilla en public/plantillas/<sector>/<id>/index.html (enlace: /plantillas/<sector>/<id>/)."""
    d = PUBLIC / sector / id_plantilla
    d.mkdir(parents=True, exist_ok=True)
    (d / "index.html").write_text(html)
    print("ok", d / "index.html")
BASE_CSS = (BASE / "base.css").read_text()

EXTRA_CSS = r"""
/* ===== Componentes comunes de las plantillas generadas ===== */
.tabla{width:100%;border-collapse:collapse}
.tabla th{font-size:.82rem;color:var(--gris);font-weight:560;text-align:left;padding:0 6px 6px;vertical-align:bottom}
.tabla td{padding:5px 6px;border-top:1px solid var(--linea-suave);vertical-align:middle}
.tabla .dcha{text-align:right}
.tabla input.n{width:96px}
.tabla input.s{width:70px}
.tabla input.w{width:100%;min-width:140px}
.tabla tfoot td{border-top:2px solid var(--linea);font-weight:700;padding-top:10px}
.grid-campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px 14px}
.grid-campos > div{display:flex;flex-direction:column;justify-content:flex-end}
.grid-campos label{font-size:.84rem;color:var(--gris);margin-bottom:4px}
.grid-campos input,.grid-campos select{width:100%}
.dos-col{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start}
.sub{font-size:1.05rem;margin:26px 0 10px}
.sub:first-child{margin-top:0}
.bloque + .bloque{margin-top:20px}
.frase{font-size:clamp(1.25rem,2.6vw,1.7rem);font-weight:700;line-height:1.2;margin:0 0 6px;font-stretch:92%;max-width:34ch}
.frase .ok{color:var(--margen)}
.frase .mal{color:var(--coste)}
.frase-sub{color:var(--gris);margin:0 0 18px;max-width:70ch}
.destacado{border-top:2px solid var(--tinta);padding-top:16px;margin-bottom:22px}
.barras .fila{display:grid;grid-template-columns:minmax(110px,190px) 1fr 96px;gap:10px;align-items:center;padding:6px 0}
.barras .nom{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.barras .pista{height:14px;background:var(--loza);border-radius:3px;overflow:hidden}
.barras .relleno{height:100%;background:var(--coste);border-radius:3px}
.barras .val{text-align:right;font-weight:650}
.vacio-msg{color:var(--gris);padding:12px 0}
.grafico{width:100%;height:auto;display:block}
.grafico text{font-family:var(--fuente);fill:var(--gris);font-size:12px}
.rango{display:flex;align-items:center;gap:12px}
.rango input[type=range]{flex:1;accent-color:var(--accion)}
.rango output{min-width:70px;text-align:right;font-weight:700}
.chip{display:inline-block;padding:1px 8px;border-radius:99px;font-size:.84rem;font-weight:600}
.chip.ok{background:var(--margen-suave);color:#1D6B3A}
.chip.justo{background:var(--ambar-suave);color:#8A5300}
.chip.mal{background:var(--coste-suave);color:#8E2219}
.legal{font-size:.86rem;color:var(--gris);margin:14px 0 0;max-width:80ch}
@media (max-width:820px){.dos-col{grid-template-columns:1fr}}
@media (max-width:520px){.barras .fila{grid-template-columns:1fr 80px}.barras .pista{grid-column:1/-1;grid-row:2}}
"""

CORE_JS = r"""
/* ===== Utilidades comunes ===== */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function num(v){
  if (typeof v === "number") return isFinite(v) ? v : 0;
  let s = String(v ?? "").replace(/[€%\s]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");   // 1.200 = mil doscientos
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
}
const vacioONum = v => String(v).trim() === "" ? "" : num(v);
const fEur = (n, dec = 2) => (isFinite(n) ? n : 0).toLocaleString("es-ES", {style:"currency", currency:"EUR", minimumFractionDigits:dec, maximumFractionDigits:dec});
const fEur0 = n => fEur(n, 0);
const fPct = n => isFinite(n) ? (n*100).toLocaleString("es-ES", {maximumFractionDigits:1}) + " %" : "—";
const fNum = (n, d = 1) => (isFinite(n) ? n : 0).toLocaleString("es-ES", {maximumFractionDigits:d});
const enCampo = n => (n === 0 || n) ? String(n).replace(".", ",") : "";
const enCampo2 = n => (n === "" || n == null) ? "" : num(n).toFixed(2).replace(".", ",");
const isoLocal = f => `${f.getFullYear()}-${String(f.getMonth()+1).padStart(2,"0")}-${String(f.getDate()).padStart(2,"0")}`;
const hoy = () => isoLocal(new Date());

/* ===== Guardado ===== */
let D, vistaActual = null, tGuardar;
function cargar(){
  try {
    const raw = localStorage.getItem(CONFIG.clave);
    if (raw) { const d = JSON.parse(raw); if (T.valido(d)) return d; }
  } catch(e) {}
  return T.ejemplo();
}
function guardar(){
  clearTimeout(tGuardar);
  tGuardar = setTimeout(() => { try { localStorage.setItem(CONFIG.clave, JSON.stringify(D)); } catch(e) {} }, 250);
}
function descargar(texto, nombre, tipo){
  const b = new Blob([texto], {type:tipo});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/* CSV para Excel en español: separador ; y coma decimal */
const cN = v => (isFinite(v) ? v : 0).toFixed(2).replace(".", ",");
function csv(filas, nombre){
  const q = v => typeof v === "number" ? cN(v) : `"${String(v ?? "").replace(/"/g,'""')}"`;
  const texto = "﻿" + filas.map(f => f.map(q).join(";")).join("\r\n");
  descargar(texto, `${nombre}-${hoy()}.csv`, "text/csv;charset=utf-8");
}

/* ===== Avisos y preguntas dentro de la página (las ventanas del navegador a veces están bloqueadas) ===== */
function dialogo({texto, si = "Aceptar", no = "", campo = null}){
  return new Promise(res => {
    if (!document.getElementById("dlg-estilo")) document.head.insertAdjacentHTML("beforeend", `<style id="dlg-estilo">.dlg-fondo{position:fixed;inset:0;background:rgb(23 20 15 / .45);display:flex;align-items:center;justify-content:center;z-index:1000;padding:16px}.dlg{background:#fff;border-radius:14px;max-width:420px;width:100%;padding:20px;box-shadow:0 20px 50px rgb(0 0 0 / .25)}.dlg p{margin:0 0 14px;line-height:1.45}.dlg .campo{width:100%;margin-bottom:14px}.dlg-bot{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}@media print{.dlg-fondo{display:none}}</style>`);
    const f = document.createElement("div"); f.className = "dlg-fondo";
    f.innerHTML = `<div class="dlg" role="dialog" aria-modal="true"><p></p>${campo !== null ? `<input class="campo" type="text">` : ""}<div class="dlg-bot">${no ? `<button type="button" class="btn-linea" data-dlg="no"></button>` : ""}<button type="button" class="btn" data-dlg="si"></button></div></div>`;
    f.querySelector("p").textContent = texto; f.querySelector('[data-dlg="si"]').textContent = si; if (no) f.querySelector('[data-dlg="no"]').textContent = no;
    const inp = f.querySelector("input"); if (inp) inp.value = campo;
    const fin = v => { f.remove(); document.removeEventListener("keydown", tecla, true); res(v); };
    const tecla = ev => { if (ev.key === "Escape") { ev.stopPropagation(); fin(no ? (campo !== null ? null : false) : true); } if (ev.key === "Enter") { ev.preventDefault(); fin(campo !== null ? inp.value : true); } };
    f.addEventListener("click", ev => { ev.stopPropagation(); const b = ev.target.closest("[data-dlg]"); if (!b) return; fin(b.dataset.dlg === "si" ? (campo !== null ? inp.value : true) : (campo !== null ? null : false)); });
    document.addEventListener("keydown", tecla, true); document.body.appendChild(f); (inp || f.querySelector('[data-dlg="si"]')).focus();
  });
}
const confirmar = t => dialogo({texto:t, si:"Sí, seguir", no:"Cancelar"});
const avisar = t => dialogo({texto:t, si:"Entendido"});
const pedir = (t, v = "") => dialogo({texto:t, si:"Aceptar", no:"Cancelar", campo:v});

/* ===== Navegación ===== */
function irA(v){
  vistaActual = v;
  $$(".pestana").forEach(b => b.setAttribute("aria-selected", b.dataset.ir === v ? "true" : "false"));
  $$(".vista").forEach(s => s.hidden = s.dataset.vista !== v);
  if (T.pintar[v]) T.pintar[v]();
}
function repintar(){ if (T.pintar[vistaActual]) T.pintar[vistaActual](); }
function pintarAviso(){ $("#aviso-ejemplo").hidden = !D.ejemplo; }

document.addEventListener("click", async e => {
  const t = e.target.closest("button, a");
  if (!t) return;
  if (t.matches(".pestana")) return irA(t.dataset.ir);
  if (t.dataset.irLink) { e.preventDefault(); return irA(t.dataset.irLink); }
  if (t.id === "empezar") {
    if (!(await confirmar("Se borrarán los datos de ejemplo para que empieces con los tuyos. ¿Seguimos?"))) return;
    D = T.vacio(); guardar(); pintarAviso(); return irA(T.vistas[0]);
  }
  if (t.id === "guardar-copia") return descargar(JSON.stringify({app:CONFIG.app, version:1, guardado:new Date().toISOString(), datos:D}, null, 2), `${CONFIG.archivo}-${hoy()}.json`, "application/json");
  if (t.id === "abrir-copia") return $("#archivo").click();
  if (t.id === "exportar") return T.exportarCSV();
  if (t.id === "imprimir") { if (T.vistaImprimir && vistaActual === "automatico") irA(T.vistaImprimir); return setTimeout(() => window.print(), 60); }
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.id === "archivo" && el.files[0]) {
    const fr = new FileReader();
    fr.onload = async () => {
      try {
        const o = JSON.parse(fr.result); const d = o.datos || o;
        if ((o.app && o.app !== CONFIG.app) || !T.valido(d)) throw new Error();
        if (!(await confirmar("Se sustituirán los datos actuales por los de la copia. ¿Seguimos?"))) return;
        D = d; D.ejemplo = false; guardar(); pintarAviso(); irA(T.vistas[0]);
      } catch(err) { avisar(`Este archivo no es una copia de esta plantilla. Elige el archivo .json que guardaste con “Guardar copia” en ${CONFIG.nombre}.`); }
    };
    fr.readAsText(el.files[0]); el.value = "";
  }
});
"""


def venta(h2, intro, prueba, programa, extras):
    li = lambda xs: "\n".join(f"          <li>{x}</li>" for x in xs)
    return f"""
  <section class="vista" data-vista="automatico" hidden>
    <div class="venta-cab">
      <h2>{h2}</h2>
      <p>{intro}</p>
    </div>
    <div class="comparar">
      <div>
        <h3>Plantilla de prueba</h3>
        <ul>
{li(prueba)}
        </ul>
      </div>
      <div>
        <h3>Con tu programa de Software a Medida</h3>
        <ul>
{li(programa)}
          <li><strong>Y lo que tú quieras:</strong> {extras} Se añade a tu medida cuando lo pidas, sin pagar más: va incluido en la cuota.</li>
        </ul>
      </div>
    </div>
    <div class="oferta">
      <div class="precio-of num">100 € + 25 €/mes<small>Puesta en marcha y cuota mensual.</small></div>
      <p>Con la copia que guardas desde esta plantilla montamos tu programa con tus datos ya cargados. No empiezas de cero.</p>
      <a class="btn" id="cta" href="#">Quiero mi versión a medida</a>
    </div>
  </section>"""


def pagina(*, archivo, titulo, descripcion, sector, pestanas, vistas_html, venta_html,
           js, css="", app, clave, nombre_corto, ajustes_html="", slug_sector=""):
    tabs = "\n".join(
        f'    <button class="pestana" role="tab" data-ir="{k}" aria-selected="{"true" if i == 0 else "false"}">{v}</button>'
        for i, (k, v) in enumerate(pestanas))
    html = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo} · Software a Medida</title>
<meta name="description" content="{descripcion}">
<meta name="robots" content="noindex">
<style>
{BASE_CSS}
{EXTRA_CSS}
{css}
</style>
</head>
<body>

<header class="cabecera">
  <div class="cabecera-in">
    <div>
      <p class="marca"><a href="#" id="enlace-marca">Software a Medida</a> &nbsp;/&nbsp; Plantilla de prueba para {sector}</p>
      <h1 class="titulo">{titulo}</h1>
    </div>
    <div class="herramientas">
      <button class="btn-claro" id="guardar-copia" type="button">Guardar copia</button>
      <button class="btn-claro" id="abrir-copia" type="button">Abrir copia</button>
      <button class="btn-claro" id="exportar" type="button">Descargar para Excel</button>
      <button class="btn-claro" id="imprimir" type="button">Imprimir</button>
      <input type="file" id="archivo" accept=".json,application/json" hidden>
    </div>
  </div>
  <nav class="pestanas" role="tablist" aria-label="Secciones">
{tabs}
    <button class="pestana venta" role="tab" data-ir="automatico" aria-selected="false">¿Y si esto se hiciera solo?</button>
  </nav>
</header>
<div class="prueba" role="note">
  <div class="prueba-in">
    <span><strong>Plantilla de prueba gratuita.</strong> Hace los cálculos básicos a mano y tiene límites a propósito.</span>
    <span>Tu programa a medida lo hace solo, sin esos límites y con todo lo que quieras añadir. <a href="#" data-ir-link="automatico">Ver qué cambia</a></span>
  </div>
</div>

<main>
  <div class="aviso" id="aviso-ejemplo" hidden>
    <p>Estás viendo datos de ejemplo para que veas cómo funciona. Cuando quieras, empieza con los tuyos.</p>
    <button class="btn" id="empezar" type="button">Empezar con mis datos</button>
  </div>
{ajustes_html}
{vistas_html}
{venta_html}
</main>

<footer>
  <p>Plantilla gratuita de Software a Medida. Es una herramienta de cálculo orientativa para ayudarte a decidir: no es contabilidad ni un documento oficial. Tus datos se guardan solo en este navegador; usa “Guardar copia” para tenerlos a salvo o llevarlos a otro equipo.</p>
</footer>

<script>
/* ===== Configuración para la web ===== */
const CONFIG = {{
  urlOferta: "/{slug_sector}/#programa",   // Bloque de la versión a medida en la página del sector
  urlMarca: "/",                            // Portada de Software a Medida
  clave: "{clave}",
  app: "{app}",
  archivo: "{archivo}",
  nombre: "{nombre_corto}"
}};
{CORE_JS}
{js}
/* ===== Arranque ===== */
D = cargar();
$("#cta").href = CONFIG.urlOferta;
$("#enlace-marca").href = CONFIG.urlMarca;
pintarAviso();
if (T.init) T.init();
irA(T.vistas[0]);
</script>
</body>
</html>
"""
    return html
