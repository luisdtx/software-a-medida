/* ===== Varios dispositivos a la vez y partes desde el móvil =====
   · fusionar(): junta lo que ha cambiado aquí con lo que ha guardado otro dispositivo, sin perder
     nada. Compara cada cosa (obra, parte, compra…) por su id con la versión de la que partimos.
   · El buzón: los partes que el equipo envía desde el móvil llegan a un buzón aparte del servidor.
     El programa los recoge, los guarda en sus datos y luego los quita del buzón.
   · Los enlaces del equipo (accesos): uno por trabajador, creado aquí, que se puede quitar. */
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const esObj = x => !!x && typeof x === "object" && !Array.isArray(x);
const conIds = a => Array.isArray(a) && a.every(x => esObj(x) && typeof x.id === "string");
function fusionar(b, m, s){
  if (igual(m, b)) return s;                    // aquí no ha cambiado: lo de allí
  if (igual(s, b) || igual(m, s)) return m;     // allí no ha cambiado: lo de aquí
  if (conIds(m) && conIds(s) && (b === undefined || conIds(b))) {
    const B = new Map((b || []).map(x => [x.id, x])), M = new Map(m.map(x => [x.id, x])), S = new Set(s.map(x => x.id)), out = [];
    for (const x of s) {
      const bx = B.get(x.id), mx = M.get(x.id);
      if (!mx) { if (!(bx && igual(x, bx))) out.push(x); continue; }   // si lo he borrado aquí y allí no lo han tocado, fuera
      out.push(fusionar(bx, mx, x));
    }
    for (const x of m) if (!S.has(x.id)) { const bx = B.get(x.id); if (!(bx && igual(x, bx))) out.push(x); }   // lo nuevo de aquí
    return out;
  }
  if (esObj(m) && esObj(s) && (b === undefined || esObj(b))) {
    const bb = b || {}, out = {};
    for (const k of new Set([...Object.keys(s), ...Object.keys(m)])) {
      if (k in m && k in s) out[k] = fusionar(bb[k], m[k], s[k]);
      else if (k in s) { if (!(k in bb && igual(s[k], bb[k]))) out[k] = s[k]; }
      else if (!(k in bb && igual(m[k], bb[k]))) out[k] = m[k];
    }
    return out;
  }
  return m;   // los dos han cambiado justo lo mismo: gana el último que guarda
}

/* Repinta sin estorbar a quien está escribiendo o tiene una pregunta abierta */
let tPintar = null;
function pintarSinMolestar(){
  clearTimeout(tPintar);
  const a = document.activeElement, escribiendo = a && a.closest?.("#contenido") && a.matches("input, textarea, select");
  if (escribiendo || $(".dlg-fondo")) { tPintar = setTimeout(pintarSinMolestar, 2500); return; }
  if (D && !$("#app-shell").classList.contains("oculto")) pintar();
}

/* ----- Buzón de partes enviados desde el móvil ----- */
const CLAVE_BUZON_LOCAL = "sam-buzon-local-" + SECTOR, CLAVE_ACCESOS_LOCAL = "sam-accesos-local-" + SECTOR;
const leerLocal = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch(e) { return def; } };
const ponerLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} };
let recogiendo = false;
/* Mete en los datos los partes que llegan del móvil. Si ya había un parte de esa persona, ese día,
   en esa obra y capítulo (por ejemplo, uno creado desde el cuadrante), manda el del móvil. */
function meterPartesMovil(ps){
  let n = 0;
  (ps || []).forEach(x => {
    if (!x || typeof x.id !== "string" || D.partes.some(p => p.id === x.id)) return;
    const p = {id:x.id, fecha:String(x.fecha || ""), trabajador:String(x.trabajador || ""), obra:String(x.obra || ""), cap:String(x.cap || ""), horas:num(x.horas), nota:String(x.nota || "").slice(0, 300), movil:true};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.fecha) || !(p.horas > 0)) return;
    D.partes = D.partes.filter(q => !(q.fecha === p.fecha && q.trabajador === p.trabajador && q.obra === p.obra && (q.cap || "") === p.cap));
    D.partes.push(p); n++;
  });
  return n;
}
async function traerBuzon(){
  if (recogiendo || soloLectura || !D || ROL === "jefe") return;   // el buzón lo recogen el dueño y la oficina
  recogiendo = true;
  try {
    let ps;
    if (MODO === "local") ps = leerLocal(CLAVE_BUZON_LOCAL, []);
    else { const r = await api("/buzon"); if (!r.ok) return; ps = (await r.json()).partes || []; }
    if (!ps.length) return;
    const n = meterPartesMovil(ps);
    if (!(await enviar())) return;                       // si no se ha podido guardar, se quedan en el buzón
    const ids = ps.map(p => p.id);
    if (MODO === "local") ponerLocal(CLAVE_BUZON_LOCAL, leerLocal(CLAVE_BUZON_LOCAL, []).filter(p => !ids.includes(p.id)));
    else await api("/buzon", {method:"DELETE", body:JSON.stringify({ids})});
    if (n) { $("#guardado").textContent = n === 1 ? "Ha llegado 1 parte desde el móvil" : `Han llegado ${n} partes desde el móvil`; pintarSinMolestar(); }
  } catch(e) {}
  finally { recogiendo = false; }
}
/* Al volver a la pestaña: si otro dispositivo ha guardado, juntamos sus cambios con los nuestros */
async function sincronizar(){
  if (soloLectura || document.hidden || (MODO !== "local" && !token)) return traerBuzon();
  try {
    const r = await api("/estado?solo=version"); if (!r.ok) return;
    const v = await r.json();
    if (v.activa && v.actualizado && v.actualizado !== base && !enCurso && !tGuardar) {
      const e = await (await api("/estado")).json();
      if (valido(e.datos) && e.actualizado !== base) {
        D = fusionar(D0, D, copia(e.datos)); normalizar(D); D0 = e.datos; base = e.actualizado;
        if (!igual(D, D0)) guardar();
        pintarSinMolestar(); $("#guardado").textContent = "Al día con lo guardado en otro dispositivo";
      }
    }
  } catch(e) {}
  await traerBuzon();
}
function empezarSincro(){
  if (soloLectura) return;
  traerBuzon();
  // En la vista previa se mira cada 4 segundos (otra pestaña puede ser el jefe de obra); en la web, cada minuto
  // y medio: el dueño y la oficina recogen el buzón, el jefe de obra se pone al día con lo que guardan los demás.
  setInterval(() => { if (!document.hidden) { (MODO === "local" || ROL === "jefe" ? sincronizar() : traerBuzon()); refrescarFotos(); } }, MODO === "local" ? 4000 : 90000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sincronizar(); });
}

/* ----- Enlaces del equipo ----- */
let ACCESOS = null;   // null = todavía sin cargar
async function cargarAccesos(){
  if (ROL !== "dueno") { ACCESOS = []; return ACCESOS; }   // los enlaces los gestiona el dueño
  if (MODO === "local") { ACCESOS = leerLocal(CLAVE_ACCESOS_LOCAL, []).map(({token, ...a}) => a); return ACCESOS; }
  try { const r = await api("/accesos"); ACCESOS = r.ok ? (await r.json()).accesos || [] : (ACCESOS || []); } catch(e) { ACCESOS = ACCESOS || []; }
  return ACCESOS;
}
/* Crea el enlace (guarda antes, para que el servidor ya conozca a esa persona). Devuelve {token, acceso} o {error} */
async function crearAcceso(datos){
  if (!(await enviar())) return {error:"guardar"};
  if (MODO === "local") {
    // Como en el servidor: un enlace de partes por persona y un enlace al programa (oficina o jefe de obra) por persona
    const programa = r => r === "oficina" || r === "jefe", mismo = a => a.trabajador === datos.trabajador && (a.rol === datos.rol || (programa(a.rol) && programa(datos.rol)));
    const token = "local" + uid() + uid() + uid(), lista = leerLocal(CLAVE_ACCESOS_LOCAL, []).filter(a => !mismo(a));
    const acceso = {id:uid(), ...datos, nombre:trab(datos.trabajador)?.nombre || "Trabajador", creado:new Date().toISOString()};
    ponerLocal(CLAVE_ACCESOS_LOCAL, [...lista, {...acceso, token}]); await cargarAccesos(); return {token, acceso};
  }
  try {
    const r = await api("/accesos", {method:"POST", body:JSON.stringify(datos)}), j = await r.json().catch(() => ({}));
    if (!r.ok) return {error:j.error || "error"};
    await cargarAccesos(); return j;
  } catch(e) { return {error:"red"}; }
}
async function quitarAcceso(id){
  if (MODO === "local") { ponerLocal(CLAVE_ACCESOS_LOCAL, leerLocal(CLAVE_ACCESOS_LOCAL, []).filter(a => a.id !== id)); await cargarAccesos(); return true; }
  try { const r = await api("/accesos?id=" + encodeURIComponent(id), {method:"DELETE"}); await cargarAccesos(); return r.ok || r.status === 404; } catch(e) { return false; }
}
const enlacePrograma = t => MODO === "local" ? new URL(`prueba-${SECTOR}.html?t=${t}`, location.href).href : `${location.origin}/prueba/${SECTOR}/?t=${t}`;
const enlaceParte = t => MODO === "local" ? new URL(`parte-${SECTOR}.html?t=${t}`, location.href).href : `${location.origin}/prueba/${SECTOR}/parte/?t=${t}`;
const ERROR_ACCESO = {terminada:"La prueba ha terminado: ya no se pueden crear enlaces.", demasiados:"Has llegado al máximo de enlaces de la prueba. Quita alguno que no se use.", trabajador:"Guarda primero a esa persona en tu equipo.", guardar:"No se ha podido guardar: revisa tu conexión y vuelve a intentarlo.", red:"Sin conexión. Inténtalo de nuevo."};
