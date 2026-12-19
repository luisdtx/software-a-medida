/* ===== Estructura del programa: módulos, navegación y edición ===== */
const MOD = {};
const REINICIAR = [];   // cada módulo añade aquí cómo vaciar su estado de pantalla
let actual = "panel", MES = null;

function abrirPrograma(){
  pantalla(null);
  $("#app-shell").classList.remove("oculto");
  document.body.classList.toggle("solo-lectura", soloLectura);
  MES = mesActual();
  document.body.classList.toggle("no-dueno", !esDueno()); document.body.classList.toggle("es-jefe", esJefe());
  const q = $("#quien"); q.classList.toggle("oculto", esDueno()); q.textContent = esDueno() ? "" : `${PERM.nombre || "Equipo"} · ${ROL === "oficina" ? "Oficina" : "Jefe de obra"}`;
  const n = estado.diasRestantes;
  $("#dias").textContent = soloLectura ? "Prueba terminada" : (n <= 1 ? "Prueba gratis · último día" : `Prueba gratis · quedan ${pl(n, "día")}`);
  $("#franja-texto").innerHTML = soloLectura ? `<strong>Tu prueba ha terminado.</strong> Puedes ver tus datos, pero ya no se guardan cambios.`
    : `<strong>Prueba gratis hasta el ${fFechaLarga(String(estado.fin).slice(0,10))}.</strong>${MODO === "local" ? " (Vista previa: los datos se guardan solo en este navegador.)" : ""}`;
  ir(location.hash.slice(1) && MOD[location.hash.slice(1)] ? location.hash.slice(1) : inicio());
}
/* Quién entra y qué ve:
   · dueño: todo.
   · oficina: todo menos los ajustes; no borra obras, clientes, proveedores, personas, presupuestos ni cobros.
   · jefe de obra: solo sus obras (avance, partes, compras y repasos). Sin «ver precios», nada de dinero.
   Lo que manda es el servidor (netlify/lib/permisos.mjs): aquí solo se esconde lo que no le toca. */
const esDueno = () => ROL === "dueno", esJefe = () => ROL === "jefe";
const verDinero = () => !esJefe() || !!PERM.margenes;
const MODS_JEFE = ["obras","partes","compras","postventa"], NO_OFICINA = ["ajustes","medida"];
const puedeVer = id => esJefe() ? MODS_JEFE.includes(id) : ROL === "oficina" ? !NO_OFICINA.includes(id) : true;
const inicio = () => esJefe() ? "obras" : "panel";
/* Lo que solo hace el dueño (borrar fichas importantes y dar accesos) y lo que no hace el jefe de obra */
const SOLO_DUENO_ACC = ["empezar","extracto-saldo","obra-borrar","extra-quitar","fac-quitar","compra-quitar","presu-borrar","precio-quitar","sub-quitar","maq-quitar","poliza-quitar",
  "estr-quitar","cli-quitar","prov-quitar","ped-quitar","comp-quitar","trab-quitar","acc-crear","acc-quitar","usr-crear","usr-renovar","usr-quitar"];
const NO_JEFE_ACC = ["obra-nueva","partida-nueva","partida-quitar","cap-quitar","compra-pagada","compra-no-pagada","inc-quitar","uso-quitar","acta-ver","acta-firmar"];
const prohibida = a => (!esDueno() && SOLO_DUENO_ACC.includes(a)) || (esJefe() && NO_JEFE_ACC.includes(a));
/* Módulos activados: los que el cliente no usa no salen en el menú (Ajustes → Módulos) */
const activo = id => puedeVer(id) && !(D.ajustes.modulos && D.ajustes.modulos[id] === false);
function aplicarModulos(){
  $$("#nav .pestana[data-ir]").forEach(b => { b.hidden = !activo(b.dataset.ir); });
  $$("#nav .lat-tit").forEach(t => { let n = t.nextElementSibling, alguno = false; while (n && !n.classList.contains("lat-tit")) { if (n.matches(".pestana") && !n.hidden) alguno = true; n = n.nextElementSibling; } t.hidden = !alguno; });
}

function ir(id){
  const siempre = esDueno() ? ["panel","ajustes","medida"] : esJefe() ? ["obras"] : ["panel"];
  if (!MOD[id] || (!activo(id) && !siempre.includes(id))) id = inicio();
  actual = id;
  $$("#nav .pestana").forEach(b => b.setAttribute("aria-selected", b.dataset.ir === id ? "true" : "false"));
  pintar();
  try { history.replaceState(null, "", "#" + id); } catch(e) {}
  $("#contenido").scrollTop = 0; window.scrollTo({top:0});
}
function pintar(){
  $("#titulo").textContent = D.ajustes.negocio || "Tu empresa";
  aplicarModulos();
  const av = avisos().filter(a => a.nivel === "alto" || a.nivel === "medio").length;
  $("#campana-n").textContent = av; $("#campana-n").classList.toggle("oculto", !av);
  const ejemploAviso = D.ejemplo && !soloLectura && esDueno() ? `<div class="aviso-ejemplo"><p>Tu programa viene con una empresa de ejemplo, con sus obras, presupuestos, partes y cobros, para que veas todo funcionando. Cuando quieras, bórralo y empieza con lo tuyo.</p>${UI.btn("Empezar con mis datos", "empezar")}</div>` : "";
  // Si había un campo con el foco, se lo devolvemos tras repintar (para poder seguir tecleando con Tab)
  const a = document.activeElement, claves = ["b","pt","cs","pp","f","cl"];
  const k = a && a.closest?.("#contenido") ? claves.find(c => a.dataset?.[c] != null) : null, sel = k ? `[data-${k}="${CSS.escape(a.dataset[k])}"]` : null;
  $("#contenido").innerHTML = ejemploAviso + barraVolver() + MOD[actual].render();
  MOD[actual].despues?.();
  ponerFotos($("#contenido"));
  // Los ajustes son del dueño: la oficina los ve donde salgan, pero no los cambia
  if (!esDueno()) document.querySelectorAll('#contenido [data-b^="ajustes::"]').forEach(x => { x.disabled = true; x.title = "Lo cambia el dueño del programa"; });
  if (sel) { const n = $("#contenido " + sel); n?.focus({preventScroll:true}); }
}
/* Repintar después de que el foco haya pasado al siguiente campo */
const repintar = () => setTimeout(pintar, 0);

/* Edición genérica: data-b="coleccion:id:campo" | "objeto::campo" | "coleccion:id:sub:subid:campo"
   Campos especiales: "vendidas@2026-12" (unidades de un mes) y "turnos#3" (posición de una lista). */
function ponerCampo(obj, campo, valor){
  if (campo.includes("@")) { const [c, k] = campo.split("@"); (obj[c] ||= {})[k] = valor; return; }
  if (campo.includes("#")) { const [c, k] = campo.split("#"); obj[c][+k] = valor; return; }
  obj[campo] = valor;
}
const coleccion = nombre => nombre.split(".").reduce((o, k) => o?.[k], D);
function setRuta(ruta, valor){
  const p = ruta.split(":");
  if (p[1] === "") return ponerCampo(coleccion(p[0]), p[2], valor);
  const obj = porId(coleccion(p[0]) || [], p[1]); if (!obj) return;
  if (p.length === 3) return ponerCampo(obj, p[2], valor);
  const sub = porId(obj[p[2]], p[3]); if (sub) ponerCampo(sub, p[4], valor);
}
function valorDe(el){ return el.dataset.t === "bool" ? el.checked : el.dataset.t === "num" ? vn(el.value) : el.value; }

const noEditable = ruta => !esDueno() && /^(ajustes|listas|campos)[:.]/.test(ruta);
document.addEventListener("input", e => {
  const el = e.target; if (!D || soloLectura || !el.dataset.b || el.tagName === "SELECT" || el.type === "checkbox" || noEditable(el.dataset.b)) return;
  setRuta(el.dataset.b, valorDe(el)); guardar();
  if (MOD[actual].refrescar) MOD[actual].refrescar(el);
});
document.addEventListener("change", e => {
  const el = e.target; if (!D) return;
  if (el.matches("[data-mes]")) { MES = el.value; return pintar(); }
  if (el.dataset.ui) { MOD[actual].ui?.(el); return; }
  if (soloLectura || !el.dataset.b || noEditable(el.dataset.b)) return;
  if (el.tagName === "SELECT" || el.type === "checkbox") { setRuta(el.dataset.b, valorDe(el)); guardar(); }
  if (el.dataset.r || el.tagName === "SELECT" || el.type === "checkbox") repintar(); else if (MOD[actual].refrescar) MOD[actual].refrescar(el);
});
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-ir], [data-accion], #descargar, #descargar-fin, #ver-datos, #campana"); if (!t) return;
  if (t.dataset.ir) { e.preventDefault(); return ir(t.dataset.ir); }
  if (t.id === "descargar" || t.id === "descargar-fin") return descargarDatos();
  if (t.id === "ver-datos") return abrirPrograma();
  if (t.id === "campana") return verAvisos();
  const a = t.dataset.accion;
  if (a === "nav-atras") { e.preventDefault(); return navAtras(); }
  if (a === "exportar") return MOD[actual].exportar?.();
  if (a === "imprimir") return window.print();
  if (a === "abrir-obra") { e.preventDefault(); obraSel = t.dataset.id; obraTab = esJefe() ? "avance" : "resumen"; return ir("obras"); }
  const NAVEGAR = ["presu-vista","ir-cobros-obra","obras-filtro","semana","obra-tab","aj-tab","plan-obra","plan-cerrar","presu-abrir","presu-volver","obra-volver","extra-imprimir","extra-imprimir-ya","presu-imprimir","pend-todos","rv-ver","rv-hoy","rv-cerrar","rv-imprimir","obra-informe","resumen-mes","cal-tab","acta-ver","acta-cerrar","acta-imprimir","ficha-volver","ficha-presu","carta-ver","carta-cerrar","carta-imprimir","exportar","sub-abrir","sub-cerrar","ped-tab","ped-imprimir","med-abrir","med-cerrar","cuad-semana","banco-filtro"];
  if (soloLectura && !NAVEGAR.includes(a)) return;
  if (prohibida(a)) { e.preventDefault(); return avisar(esJefe() && NO_JEFE_ACC.includes(a) ? "Esto lo lleva la oficina o el dueño del programa: con tu acceso no se puede." : "Esto solo lo puede hacer el dueño del programa."); }
  if (a === "empezar") {
    if (!await confirmar(`Se borrará la empresa de ejemplo${FOTOS.length ? ` y ${FOTOS.length === 1 ? "la foto que has subido" : `las ${FOTOS.length} fotos que has subido`}` : ""} para que empieces con tus datos. ¿Seguimos?`)) return;
    await quitarFotos(() => true);
    D = vacio(); D.ajustes.negocio = estado?.negocio || ""; guardar();
    REINICIAR.forEach(f => f());
    return ir("ajustes");
  }
  const f = MOD[actual].acciones?.[a]; if (f) { e.preventDefault(); f(t); }
});
async function borrarDe(col, id, pregunta){
  if (pregunta && !await confirmar(pregunta)) return false;
  D[col] = D[col].filter(x => x.id !== id); guardar(); pintar(); return true;
}

/* Campana: lista de avisos desplegable */
function cerrarAvisos(){ $("#pop-avisos")?.remove(); $("#campana")?.setAttribute("aria-expanded", "false"); }
function verAvisos(){
  if ($("#pop-avisos")) return cerrarAvisos();
  const orden = {alto:0, medio:1, info:2, ok:3}, xs = avisos().sort((a, b) => orden[a.nivel] - orden[b.nivel]), imp = xs.filter(a => a.nivel === "alto" || a.nivel === "medio").length;
  const pop = document.createElement("div"); pop.id = "pop-avisos"; pop.className = "pop-avisos"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Avisos");
  pop.innerHTML = `<div class="pop-cab"><strong>${imp ? pl(imp, "aviso") + " que revisar" : "Sin avisos importantes"}</strong><button type="button" class="tb-ico" data-cerrar-avisos aria-label="Cerrar">${ico("x")}</button></div>
    <div class="pop-cuerpo">${UI.avisos(xs, 40)}</div>
    <div class="pop-pie">Pulsa «Ver» en cada aviso para ir a donde se arregla.</div>`;
  $("#campana").closest(".tb-der").appendChild(pop); $("#campana").setAttribute("aria-expanded", "true");
}
document.addEventListener("click", e => {
  const pop = $("#pop-avisos"); if (!pop) return;
  if (e.target.closest("[data-cerrar-avisos]") || e.target.closest("#pop-avisos [data-ir], #pop-avisos [data-accion]") || (!e.target.closest("#pop-avisos") && !e.target.closest("#campana"))) cerrarAvisos();
}, true);
document.addEventListener("keydown", e => { if (e.key === "Escape") cerrarAvisos(); });
