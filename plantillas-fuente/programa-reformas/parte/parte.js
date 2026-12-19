/* ===== Partes desde el móvil: lo que usa cada trabajador con su enlace personal =====
   En la web habla con /api/prueba/parte. En la vista previa (MODO "local") lo simula con los datos
   que el programa guarda en este mismo navegador. */
const $ = s => document.querySelector(s);
const CLAVE_ENLACE = "sam-parte-" + SECTOR, CLAVE_COLA = "sam-parte-cola-" + SECTOR;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : 0; };
const fH = n => String(Math.round(n * 100) / 100).replace(".", ",");
const deIso = f => { const [a, m, d] = f.split("-").map(Number); return new Date(a, m - 1, d); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const sumaDias = (f, n) => { const d = deIso(f); d.setDate(d.getDate() + n); return iso(d); };
const diaSem = f => (deIso(f).getDay() + 6) % 7;
const fLarga = f => deIso(f).toLocaleDateString("es-ES", {weekday:"long", day:"numeric", month:"long"});
const leerLocal = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch(e) { return def; } };
const ponerLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} };
const ERR = {fecha:"Ese día no se puede apuntar: elige uno de los últimos 7 días.", horas:"Pon las horas (entre 0,5 y 16).", obra:"Esa obra ya no está en marcha. Elige otra.", datos:"Revisa los datos del parte."};

let token = null, info = null, dia = "hoy", enviando = false;

/* ----- Con quién hablamos: el servidor o, en la vista previa, este navegador ----- */
const cab = () => ({"content-type":"application/json", authorization:"Bearer " + token});
const srv = MODO === "local" ? simulado() : {
  async get(){ const r = await fetch(API + "/parte", {headers:cab()}); return {status:r.status, json:r.ok ? await r.json() : null}; },
  async post(p){ const r = await fetch(API + "/parte", {method:"POST", headers:cab(), body:JSON.stringify(p)}); return {status:r.status, json:await r.json().catch(() => ({}))}; },
  async del(id){ const r = await fetch(API + "/parte?id=" + encodeURIComponent(id), {method:"DELETE", headers:cab()}); return {status:r.status}; }
};
function simulado(){
  const K_ACC = "sam-accesos-local-" + SECTOR, K_BUZON = "sam-buzon-local-" + SECTOR, K_DATOS = "sam-prueba-local-" + SECTOR + "-v" + VERSION;
  const acceso = () => leerLocal(K_ACC, []).find(a => a.token === token && a.rol === "trabajador");   // como el servidor: solo enlaces de partes
  const ACTIVAS = ["preparacion", "curso", "parada"];
  return {
    async get(){
      const a = acceso(); if (!a) return {status:401};
      const d = leerLocal(K_DATOS, {}), hoy = iso(new Date()), i = diaSem(hoy), t = a.trabajador;
      const obras = (d.obras || []).filter(o => ACTIVAS.includes(o.estado));
      const ausente = (d.ausencias || []).some(x => x.trabajador === t && hoy >= x.desde && hoy <= (x.hasta || x.desde));
      const deHoy = i > 4 || ausente ? "" : (d.semanas?.[sumaDias(hoy, -i)] || d.cuadrante || {})[t]?.[i] || "";
      const desc = (x, estado) => { const o = (d.obras || []).find(y => y.id === x.obra); return {id:x.id, fecha:x.fecha, obra:o?.nombre || "Obra", cap:(o?.capitulos || []).find(c => c.id === x.cap)?.nombre || "", horas:num(x.horas), nota:x.nota || "", estado}; };
      const mios = (d.partes || []).filter(x => x.trabajador === t && x.fecha >= sumaDias(hoy, -14)).map(x => desc(x, "recibido"));
      const pend = leerLocal(K_BUZON, []).filter(x => x.acceso === a.id && !mios.some(m => m.id === x.id)).map(x => desc(x, "pendiente"));
      const orden = [...obras].sort((x, y) => (y.id === deHoy) - (x.id === deHoy) || (y.equipo || []).includes(t) - (x.equipo || []).includes(t));
      return {status:200, json:{negocio:d.ajustes?.negocio || "Tu empresa", nombre:a.nombre, activa:true, hoy, desde:sumaDias(hoy, -7), obraHoy:obras.some(o => o.id === deHoy) ? deHoy : "",
        obras:orden.map(o => ({id:o.id, codigo:o.codigo || "", nombre:o.nombre, capitulos:(o.capitulos || []).map(c => ({id:c.id, nombre:c.nombre}))})), partes:[...pend, ...mios].sort((x, y) => y.fecha.localeCompare(x.fecha))}};
    },
    async post(p){
      const a = acceso(); if (!a) return {status:401, json:{}};
      const b = leerLocal(K_BUZON, []); if (!b.some(x => x.id === p.id)) b.push({...p, trabajador:a.trabajador, acceso:a.id, enviado:new Date().toISOString()});
      ponerLocal(K_BUZON, b); return {status:200, json:{ok:true}};
    },
    async del(id){
      const a = acceso(); if (!a) return {status:401};
      const b = leerLocal(K_BUZON, []); if (!b.some(x => x.id === id && x.acceso === a.id)) return {status:409};
      ponerLocal(K_BUZON, b.filter(x => x.id !== id)); return {status:200};
    }
  };
}

/* ----- Pantallas ----- */
function pant(id){ ["cargando", "sin-acceso", "error", "app"].forEach(x => $("#" + x).classList.toggle("oculto", x !== id)); }
function msg(texto, tipo = ""){ const m = $("#msg"); m.textContent = texto; m.className = "msg" + (tipo ? " " + tipo : ""); }

async function arrancar(){
  const u = new URL(location.href), t = u.searchParams.get("t");
  if (t) { try { localStorage.setItem(CLAVE_ENLACE, t); } catch(e) {} u.searchParams.delete("t"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
  token = t || (() => { try { return localStorage.getItem(CLAVE_ENLACE); } catch(e) { return null; } })();
  if (!token) return pant("sin-acceso");
  pant("cargando");
  let r; try { r = await srv.get(); } catch(e) { return pant("error"); }
  if (r.status === 401 || r.status === 403) { try { localStorage.removeItem(CLAVE_ENLACE); } catch(e) {} return pant("sin-acceso"); }
  if (!r.json) return pant("error");
  info = r.json;
  pintarForm(); pintarLista(); pant("app");
  enviarCola();
}
async function recargar(){
  try { const r = await srv.get(); if (r.status === 401 || r.status === 403) return pant("sin-acceso"); if (r.json) { const antes = info; info = r.json; if (antes.activa !== info.activa) pintarForm(); pintarLista(); } } catch(e) {}
}

function fechaElegida(){ return dia === "hoy" ? info.hoy : dia === "ayer" ? sumaDias(info.hoy, -1) : $("#fecha").value; }
function pintarForm(){
  $("#empresa").textContent = info.negocio || "Partes de obra";
  $("#hola").textContent = `Hola, ${String(info.nombre || "").split(" ")[0]}`;
  const fin = !info.activa, sinObras = !info.obras.length;
  $("#aviso").textContent = fin ? "La prueba del programa de tu empresa ha terminado: ya no se pueden apuntar partes. Puedes ver los que enviaste." : sinObras ? "Tu empresa todavía no tiene obras en marcha en el programa. Cuando las tenga, podrás apuntar tus horas aquí." : "";
  $("#aviso").classList.toggle("oculto", !fin && !sinObras);
  $("#f-parte").classList.toggle("oculto", fin || sinObras);
  const f = $("#fecha"); f.min = info.desde; f.max = info.hoy; if (!f.value) f.value = info.hoy;
  const sel = $("#obra"), antes = sel.value;
  sel.innerHTML = info.obras.map(o => `<option value="${esc(o.id)}">${esc(o.codigo ? o.codigo + " · " : "")}${esc(o.nombre)}</option>`).join("");
  sel.value = info.obras.some(o => o.id === antes) ? antes : (info.obraHoy || info.obras[0]?.id || "");
  pintarCap(); pintarPistas();
}
function pintarCap(){
  const o = info.obras.find(x => x.id === $("#obra").value), caps = o?.capitulos || [];
  $("#cap").innerHTML = `<option value="">Sin capítulo (general)</option>` + caps.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("");
  $("#caja-cap").classList.toggle("oculto", !caps.length);
}
function pintarPistas(){
  document.querySelectorAll("#dias button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.dia === dia)));
  $("#fecha").classList.toggle("oculto", dia !== "otro");
  const f = fechaElegida();
  $("#pista-dia").textContent = f ? fLarga(f).replace(/^./, c => c.toUpperCase()) : "";
  $("#pista-obra").textContent = info.obraHoy && $("#obra").value === info.obraHoy && f === info.hoy ? "Según el cuadrante, hoy te toca esta obra." : "";
}
function pintarLista(){
  const cola = leerLocal(CLAVE_COLA, []).map(p => { const o = info.obras.find(x => x.id === p.obra); return {...p, obra:o?.nombre || "Obra", cap:(o?.capitulos || []).find(c => c.id === p.cap)?.nombre || "", estado:"cola"}; });
  const ps = [...cola, ...(info.partes || [])].sort((x, y) => y.fecha.localeCompare(x.fecha));
  const est = {recibido:"En la oficina", pendiente:"Enviado", cola:"Sin enviar"};
  $("#lista").innerHTML = ps.length ? ps.map(p => `<li><div class="l-txt"><strong>${esc(fLarga(p.fecha).replace(/^./, c => c.toUpperCase()))} · ${fH(p.horas)} h</strong><span>${esc(p.obra)}${p.cap ? " · " + esc(p.cap) : ""}</span>${p.nota ? `<span>${esc(p.nota)}</span>` : ""}</div>
      <div class="l-der"><span class="est ${p.estado}">${est[p.estado]}</span>${p.estado === "pendiente" && info.activa ? `<button class="quitar" type="button" data-quitar="${esc(p.id)}">Quitar</button>` : ""}</div></li>`).join("")
    : `<li><span class="vacio">Todavía no has enviado partes estos días.</span></li>`;
}

/* ----- Partes sin cobertura: se guardan en el móvil y se envían solos ----- */
let enviandoCola = false;
async function enviarCola(){
  if (enviandoCola) return;
  const cola = leerLocal(CLAVE_COLA, []); if (!cola.length) return;
  enviandoCola = true;
  let quedan = [...cola], enviados = 0;
  try {
    for (const p of cola) {
      let r; try { r = await srv.post(p); } catch(e) { break; }
      if (r.status === 401) { quedan = []; pant("sin-acceso"); break; }
      quedan = quedan.filter(x => x.id !== p.id);
      if (r.status === 200) enviados++;
    }
  } finally {
    ponerLocal(CLAVE_COLA, quedan); enviandoCola = false;
    if (enviados) { msg(enviados === 1 ? "Ya hay cobertura: hemos enviado el parte que tenías guardado." : `Ya hay cobertura: hemos enviado los ${enviados} partes que tenías guardados.`); await recargar(); }
    else pintarLista();
  }
}

/* ----- Eventos ----- */
$("#dias").addEventListener("click", e => { const b = e.target.closest("[data-dia]"); if (!b) return; dia = b.dataset.dia; pintarPistas(); if (dia === "otro") $("#fecha").focus(); });
$("#fecha").addEventListener("change", pintarPistas);
$("#obra").addEventListener("change", () => { pintarCap(); pintarPistas(); });
document.querySelectorAll(".paso").forEach(b => b.addEventListener("click", () => {
  const h = Math.min(16, Math.max(0.5, Math.round((num($("#horas").value) + num(b.dataset.paso)) * 2) / 2));
  $("#horas").value = fH(h);
}));
$("#reintentar").addEventListener("click", arrancar);
$("#f-parte").addEventListener("submit", async e => {
  e.preventDefault(); if (enviando) return;
  const p = {id:uid(), fecha:fechaElegida(), obra:$("#obra").value, cap:$("#cap").value, horas:Math.round(num($("#horas").value) * 4) / 4, nota:$("#nota").value.trim()};
  if (!p.obra) return msg("Elige la obra.", "mal");
  if (!(p.horas >= 0.5 && p.horas <= 16)) return msg(ERR.horas, "mal");
  if (!p.fecha || p.fecha > info.hoy || p.fecha < info.desde) return msg(ERR.fecha, "mal");
  const nombre = info.obras.find(o => o.id === p.obra)?.nombre || "la obra";
  enviando = true; const btn = $("#enviar"); btn.disabled = true; btn.textContent = "Enviando…";
  try {
    const r = await srv.post(p);
    if (r.status === 200) { msg(`Enviado: ${fH(p.horas)} h en ${nombre}. Lo verá la oficina.`); $("#nota").value = ""; await recargar(); }
    else if (r.status === 401) pant("sin-acceso");
    else if (r.status === 403) { info.activa = false; pintarForm(); pintarLista(); }
    else if (r.status === 429) msg("Tienes muchos partes que la oficina todavía no ha recogido. Espera un poco y vuelve a intentarlo.", "mal");
    else msg(ERR[r.json?.error] || "No se ha podido enviar. Revisa los datos y vuelve a intentarlo.", "mal");
  } catch(err) {
    ponerLocal(CLAVE_COLA, [...leerLocal(CLAVE_COLA, []), p]);
    msg("No hay cobertura: lo guardamos en el móvil y se enviará solo en cuanto haya conexión.", "espera");
    $("#nota").value = ""; pintarLista();
  } finally { enviando = false; btn.disabled = false; btn.textContent = "Enviar parte"; }
});
/* Quitar un parte enviado que la oficina aún no ha recogido: hay que pulsar dos veces */
$("#lista").addEventListener("click", async e => {
  const b = e.target.closest("[data-quitar]"); if (!b) return;
  if (!b.classList.contains("seguro")) { b.classList.add("seguro"); b.textContent = "¿Seguro? Quitar"; setTimeout(() => { if (b.isConnected) { b.classList.remove("seguro"); b.textContent = "Quitar"; } }, 4000); return; }
  b.disabled = true;
  try {
    const r = await srv.del(b.dataset.quitar);
    msg(r.status === 200 ? "Parte quitado." : r.status === 409 ? "La oficina ya lo ha recogido. Si hay que cambiarlo, díselo a la oficina." : "No se ha podido quitar. Inténtalo de nuevo.", r.status === 200 ? "" : "mal");
  } catch(err) { msg("No hay cobertura. Inténtalo cuando tengas conexión.", "mal"); }
  await recargar();
});
window.addEventListener("online", enviarCola);
setInterval(() => { if (!document.hidden && info) enviarCola(); }, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && info) { enviarCola(); recargar(); } });
arrancar();
