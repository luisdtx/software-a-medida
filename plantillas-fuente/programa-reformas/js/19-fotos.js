/* ===== Fotos de obra: el avance, los repasos y las incidencias, con su foto =====
   Las fotos no van con los datos (no cuentan en los 400 KB de la prueba): en la web se guardan en el
   servidor (/api/prueba/fotos, máximo 60 por prueba); en la vista previa, en este navegador. Se
   borran con la prueba, 30 días después de que termine. El jefe de obra ve las de sus obras y solo
   quita las que ha subido él (lo decide el servidor: cada foto trae «quitar»). */
let FOTOS = [], FOTOS_MAX = 60, fotosSubiendo = 0, fotoNota = "";
const URL_FOTO = {}, PIDIENDO_FOTO = {};
const DONDE_FOTO = {avance:"Avance de obra", repaso:"Repaso", incidencia:"Incidencia"};
const pad2 = n => String(n).padStart(2, "0");
/* El día y la hora de la foto en la hora de aquí (el servidor la guarda en hora universal) */
const diaFoto = f => { const d = new Date(f.fecha); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const horaFoto = f => new Date(f.fecha).toLocaleTimeString("es-ES", {hour:"2-digit", minute:"2-digit"});
const AVISO_PERSONAS = "No hagas fotos en las que se reconozca a personas (tu equipo, los vecinos o el cliente) sin su permiso, ni de papeles con datos personales.";

async function cargarFotos(){
  try {
    const r = await api("/fotos"); if (!r.ok) return false;
    const j = await r.json(), antes = JSON.stringify(FOTOS);
    FOTOS = j.fotos || []; FOTOS_MAX = j.max || FOTOS_MAX;
    return antes !== JSON.stringify(FOTOS);
  } catch(e) { return false; }
}
/* Al abrir el programa y en cada vuelta de la sincronización: si alguien ha subido o quitado fotos, se repinta */
async function refrescarFotos(){ if (await cargarFotos() && D && !$("#app-shell").classList.contains("oculto")) pintarSinMolestar(); }

const fotosDe = (donde, ref) => FOTOS.filter(f => f.donde === donde && f.ref === ref);
const fotosObra = obra => FOTOS.filter(f => f.obra === obra).sort((a, b) => b.fecha.localeCompare(a.fecha));
const listaIds = fs => fs.map(f => esc(f.id)).join(",");
const puedeFotos = () => !soloLectura;

function urlFoto(id){
  if (URL_FOTO[id]) return Promise.resolve(URL_FOTO[id]);
  return PIDIENDO_FOTO[id] ||= (async () => {
    try { const r = await api("/fotos?id=" + encodeURIComponent(id)); if (!r.ok) return null; return URL_FOTO[id] = URL.createObjectURL(await r.blob()); }
    catch(e) { return null; } finally { delete PIDIENDO_FOTO[id]; }
  })();
}
/* Las miniaturas salen vacías (<img data-fid>) y se rellenan cuando llega cada foto */
function ponerFotos(raiz = document){
  raiz.querySelectorAll("img[data-fid]:not([src])").forEach(img => urlFoto(img.dataset.fid).then(u => { if (u) img.src = u; else img.closest(".foto-mini")?.classList.add("foto-rota"); }));
}

/* Qué se ve: lo que escribió quien la subió o, si es de un repaso o una incidencia, lo que dice esa línea */
const queSeVe = f => f.nota || (f.donde === "repaso" ? porId(D.repasos, f.ref)?.desc : f.donde === "incidencia" ? porId(D.incidencias, f.ref)?.desc : "") || "";
const textoFoto = f => [DONDE_FOTO[f.donde] || "Foto", fFecha(diaFoto(f)), f.quien].filter(Boolean).join(" · ");
function miniFoto(f, {grande = false} = {}){
  return `<button type="button" class="foto-mini${grande ? " foto-g" : ""}" data-foto-ver="${esc(f.id)}" title="${esc(textoFoto(f))}"><img data-fid="${esc(f.id)}" alt="Foto: ${esc(queSeVe(f) || textoFoto(f))}" loading="lazy">${grande ? `<span class="foto-pie">${esc(f.donde === "avance" ? queSeVe(f) || DONDE_FOTO.avance : `${DONDE_FOTO[f.donde]}${queSeVe(f) ? ": " + corto(queSeVe(f), 60) : ""}`)}<br>${fFecha(diaFoto(f))}${f.quien ? ` · ${esc(f.quien)}` : ""}</span>` : ""}</button>`;
}
/* Botón de cámara: en el móvil deja hacer la foto o elegirla de la galería; se pueden subir varias */
function botonSubirFoto(obra, donde, ref = "", texto = "Añadir foto", {peq = true, sec = true} = {}){
  if (!puedeFotos() || !obra) return "";
  const etq = texto || "Añadir foto";
  return `<label class="${sec ? "btn-sec" : "btn"}${peq ? " btn-peq" : ""} btn-foto" title="${esc(etq)}">${ico("camera")}${texto ? esc(texto) : `<span class="sr-only">${esc(etq)}</span>`}<input type="file" accept="image/*" multiple class="sr-only" data-foto-sube="${esc(obra)}|${donde}|${esc(ref)}"></label>`;
}
/* Celda de una fila (repaso o incidencia): sus fotos pequeñas y el botón para añadir */
function celdaFotos(obra, donde, ref){
  const fs = fotosDe(donde, ref), ver = fs.slice(0, 3);
  return `<span class="fotos-celda" data-fotos="${fs.map(f => esc(f.id)).join(",")}">${ver.map(f => miniFoto(f)).join("")}${fs.length > 3 ? `<button type="button" class="foto-mas" data-foto-ver="${esc(fs[3].id)}">+${fs.length - 3}</button>` : ""}${botonSubirFoto(obra, donde, ref, "", {peq:true})}</span>`;
}

/* Pestaña «Fotos» de la ficha de la obra (dueño, oficina y jefe de obra) */
function cajaFotosObra(o){
  const fs = fotosObra(o.id), cuenta = esJefe() ? "" : ` · ${FOTOS.length} de ${FOTOS_MAX} en tu prueba`;
  const subir = puedeFotos() ? `<div class="fotos-subir"><input class="campo" data-ui="foto-nota" value="${esc(fotoNota)}" placeholder="Qué se ve (opcional)" aria-label="Qué se ve en la foto (opcional)" maxlength="140">${botonSubirFoto(o.id, "avance", "", "Hacer o subir fotos", {peq:false, sec:false})}</div>` : "";
  const grupos = {}; fs.forEach(f => (grupos[diaFoto(f)] ||= []).push(f));
  const galeria = fs.length ? Object.entries(grupos).map(([dia, xs]) => `<p class="fotos-dia">${fFechaLarga(dia)} de ${dia.slice(0, 4)}</p><div class="fotos-galeria">${xs.map(f => miniFoto(f, {grande:true})).join("")}</div>`).join("")
    : `<p class="vacio-msg">Todavía no hay fotos de esta obra. Haz fotos del avance, de los repasos y de las incidencias: quedan guardadas con su fecha, y la oficina y el jefe de obra las ven al momento.</p>`;
  const subiendo = fotosSubiendo ? `<p class="caja-nota"><span class="girando"></span>Subiendo ${pl(fotosSubiendo, "foto")}…</p>` : "";
  return UI.caja(`Fotos de la obra`, subir + subiendo + `<div data-fotos="${listaIds(fs)}">${galeria}</div>`
      + (fs.length ? `<div class="fila-btns" style="margin-top:12px"><button class="btn-sec btn-peq" type="button" data-fotos-zip="${esc(o.id)}">${ico("download")}Descargar todas (ZIP)</button></div>` : ""),
    {completo:true, id:"fotos-caja", derecha:`<span class="sub">${pl(fs.length, "foto")}${cuenta}</span>`,
     nota:`${AVISO_PERSONAS} Las fotos de la prueba se borran ${RETENCION_DIAS} días después de que termine: descárgalas antes si las quieres guardar.`});
}

/* Subir: se reducen en el propio móvil (unos 150 KB cada una) antes de enviarlas */
async function subirFotos(files, obra, donde, ref){
  if (!puedeFotos()) return;
  const lista = [...files].slice(0, 12); fotosSubiendo += lista.length; pintar();
  // La obra tiene que estar guardada antes (el servidor comprueba que existe y de quién es)
  if (tGuardar || enCurso || !base) await enviar();
  let fallo = "";
  for (const file of lista) {
    try {
      if (fallo) continue;
      let img = await prepararImagen(file, 1280, .72);
      if (img.base64.length * .75 > 380_000) img = await prepararImagen(file, 1024, .6);
      const nota = donde === "avance" ? fotoNota.trim().slice(0, 140) : "";
      const r = await api("/fotos", {method:"POST", body:JSON.stringify({id:uid() + uid(), obra, donde, ref, nota, imagen:img.base64})});
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { fallo = errorFoto(r.status, j); continue; }
      URL_FOTO[j.foto.id] = img.dataUrl; FOTOS.push(j.foto);
    } catch(e) { fallo = "No se ha podido abrir esa foto. Prueba a hacerla con la cámara o elige otra de la galería."; }
    finally { fotosSubiendo--; pintar(); }
  }
  if (!fallo && donde === "avance") { fotoNota = ""; pintar(); }
  if (fallo) avisar(fallo);
}
function errorFoto(status, j){
  if (j.error === "demasiadas") return `Ya hay ${j.max || FOTOS_MAX} fotos en esta prueba, que es el máximo. ${esJefe() ? "Pide a la oficina que quite alguna que no haga falta." : "Quita alguna que no necesites para subir más."}`;
  if (j.error === "terminada") return "La prueba ha terminado: ya no se pueden subir fotos.";
  if (j.error === "obra") return "Con tu acceso no puedes subir fotos a esta obra.";
  if (status === 401) return "Tu enlace ya no vale. Pide uno nuevo a quien te lo dio.";
  if (j.error === "grande" || j.error === "imagen") return "Esa foto no se puede subir. Prueba a hacerla otra vez con la cámara.";
  return "No se ha podido subir la foto. Comprueba la conexión e inténtalo de nuevo.";
}
/* Quitar fotos cuando se borra lo suyo (una obra, un repaso, una incidencia o la empresa de ejemplo) */
async function quitarFotos(filtro){
  const xs = FOTOS.filter(f => f.quitar && filtro(f)); if (!xs.length) return;
  await Promise.all(xs.map(f => api("/fotos?id=" + encodeURIComponent(f.id), {method:"DELETE"}).then(r => { if (r.ok || r.status === 404) FOTOS = FOTOS.filter(x => x.id !== f.id); }).catch(() => {})));
}

/* Visor: la foto en grande, con la de antes y la de después del mismo grupo */
let visorFotos = [], visorI = 0;
function verFoto(id, grupo){
  visorFotos = grupo?.length ? grupo : [id]; visorI = Math.max(0, visorFotos.indexOf(id));
  let v = $("#visor-foto");
  if (!v) { v = document.createElement("div"); v.id = "visor-foto"; v.className = "visor-fondo"; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); v.setAttribute("aria-label", "Foto"); document.body.appendChild(v); document.addEventListener("keydown", teclaVisor, true); }
  pintarVisor();
}
function pintarVisor(){
  const v = $("#visor-foto"), f = FOTOS.find(x => x.id === visorFotos[visorI]); if (!v) return;
  if (!f) return cerrarVisor();
  const o = obraP(f.obra);
  const n = visorFotos.length, flecha = (d, t) => n > 1 ? `<button type="button" class="btn-sec btn-peq visor-${d}" data-visor="${d}" aria-label="${t}">${ico("chevron-right")}</button>` : "";
  v.innerHTML = `<div class="visor-caja"><div class="visor-img">${flecha("antes", "Foto anterior")}<img data-fid="${esc(f.id)}" alt="Foto: ${esc(queSeVe(f) || textoFoto(f))}">${flecha("despues", "Foto siguiente")}</div>
    <div class="visor-pie"><p><strong>${esc(queSeVe(f) || DONDE_FOTO[f.donde] || "Foto")}</strong><span class="sub">${esc(DONDE_FOTO[f.donde] || "")} · ${esc(o?.nombre || "Obra")} · ${fFecha(diaFoto(f))} a las ${horaFoto(f)}${f.quien ? ` · subida por ${esc(f.quien)}` : ""}${n > 1 ? ` · ${visorI + 1} de ${n}` : ""}</span></p>
    <div class="fila-btns"><button type="button" class="btn-sec btn-peq" data-visor="bajar">${ico("download")}Descargar</button>${f.quitar && !soloLectura ? `<button type="button" class="btn-sec btn-peq" data-visor="quitar">${ico("x")}Quitar la foto</button>` : ""}<button type="button" class="btn btn-peq" data-visor="cerrar">Cerrar</button></div></div></div>`;
  ponerFotos(v); v.querySelector('[data-visor="cerrar"]').focus({preventScroll:true});
}
function cerrarVisor(){ $("#visor-foto")?.remove(); document.removeEventListener("keydown", teclaVisor, true); }
function teclaVisor(e){
  if (!$("#visor-foto") || $(".dlg-fondo")) return;
  if (e.key === "Escape") { e.preventDefault(); cerrarVisor(); }
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); moverVisor(e.key === "ArrowRight" ? 1 : -1); }
}
function moverVisor(d){ const n = visorFotos.length; visorI = (visorI + d + n) % n; pintarVisor(); }
const nombreFoto = (f, i = 0) => `${(obraP(f.obra)?.codigo || "obra").replace(/[^\w-]+/g, "_")}-${diaFoto(f)}-${f.donde}${i ? "-" + i : ""}.jpg`;
async function bajarFoto(f){
  const u = await urlFoto(f.id); if (!u) return avisar("No se ha podido descargar la foto. Inténtalo de nuevo.");
  const a = document.createElement("a"); a.href = u; a.download = nombreFoto(f); document.body.appendChild(a); a.click(); a.remove();
}

/* ZIP sin comprimir (las fotos JPG ya van comprimidas): para descargar todas de una vez */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function hacerZip(archivos){
  const enc = new TextEncoder(), partes = [], central = []; let off = 0;
  for (const a of archivos) {
    const n = enc.encode(a.nombre), c = crc32(a.datos), l = a.datos.length, d = new Date(a.fecha || Date.now());
    const hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dia = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const h = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, hora, 2], [12, dia, 2], [14, c, 4], [18, l, 4], [22, l, 4], [26, n.length, 2], [28, 0, 2]].forEach(([p, v, t]) => t === 4 ? h.setUint32(p, v, true) : h.setUint16(p, v, true));
    const ce = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, hora, 2], [14, dia, 2], [16, c, 4], [20, l, 4], [24, l, 4], [28, n.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([p, v, t]) => t === 4 ? ce.setUint32(p, v, true) : ce.setUint16(p, v, true));
    partes.push(h, n, a.datos); central.push(ce, n); off += 30 + n.length + l;
  }
  const tam = central.reduce((s, x) => s + x.byteLength, 0), fin = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [8, archivos.length, 2], [10, archivos.length, 2], [12, tam, 4], [16, off, 4]].forEach(([p, v, t]) => t === 4 ? fin.setUint32(p, v, true) : fin.setUint16(p, v, true));
  return new Blob([...partes, ...central, fin], {type:"application/zip"});
}
async function bajarZip(fs, nombre, boton){
  if (!fs.length) return avisar("No hay fotos que descargar.");
  if (boton) { boton.disabled = true; boton.dataset.txt = boton.innerHTML; boton.innerHTML = `<span class="girando"></span>Preparando ${pl(fs.length, "foto")}…`; }
  try {
    const archivos = [], usados = {};
    for (const f of fs) {
      const u = await urlFoto(f.id); if (!u) continue;
      const datos = new Uint8Array(await (await fetch(u)).arrayBuffer());
      let nom = nombreFoto(f), i = 1; while (usados[nom]) nom = nombreFoto(f, ++i); usados[nom] = 1;
      archivos.push({nombre:nom, datos, fecha:f.fecha});
    }
    if (!archivos.length) return avisar("No se han podido descargar las fotos. Comprueba la conexión e inténtalo de nuevo.");
    const a = document.createElement("a"); a.href = URL.createObjectURL(hacerZip(archivos)); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    if (archivos.length < fs.length) avisar(`Se han descargado ${archivos.length} de ${pl(fs.length, "foto")}: las demás no han llegado. Vuelve a intentarlo para tenerlas todas.`);
  } finally { if (boton) { boton.disabled = false; boton.innerHTML = boton.dataset.txt; } }
}

/* Vista previa (sin servidor): hace de servidor de fotos con este navegador (IndexedDB para las
   imágenes y la lista junto a los datos). Mismas reglas que el servidor (PERMISOS). */
const CLAVE_FOTOS_LOCAL = CLAVE_LOCAL + "-fotos", MEM_FOTOS = {};
let idbFotos = null;
const abrirIdb = () => idbFotos ||= new Promise(ok => { try { const q = indexedDB.open("sam-fotos-" + SECTOR, 1); q.onupgradeneeded = () => q.result.createObjectStore("fotos"); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch(e) { ok(null); } });
async function idbHacer(modo, hacer, sinIdb){
  const db = await abrirIdb(); if (!db) return sinIdb();
  return new Promise(ok => { const tx = db.transaction("fotos", modo), q = hacer(tx.objectStore("fotos")); tx.oncomplete = () => ok(q.result); tx.onerror = tx.onabort = () => ok(undefined); });
}
const idbGuardar = (id, blob) => idbHacer("readwrite", s => s.put(blob, id), () => { MEM_FOTOS[id] = blob; });
const idbLeer = id => idbHacer("readonly", s => s.get(id), () => MEM_FOTOS[id]);
const idbQuitar = id => idbHacer("readwrite", s => s.delete(id), () => { delete MEM_FOTOS[id]; });
async function fotosLocal(ruta, op, acc, datos){
  const resp = (b, status = 200) => new Response(JSON.stringify(b), {status, headers:{"content-type":"application/json"}});
  const lista = leerLocal(CLAVE_FOTOS_LOCAL, []), id = new URLSearchParams(ruta.split("?")[1] || "").get("id"), metodo = op.method || "GET";
  const publica = ({autor, ...f}) => ({...f, quitar:PERMISOS.puedeQuitarFoto(datos, acc, {autor, ...f})});
  if (metodo === "GET") {
    if (!id) return resp({fotos:lista.filter(f => PERMISOS.puedeVerFoto(datos, acc, f)).map(publica), max:60});
    const f = lista.find(x => x.id === id), b = f && PERMISOS.puedeVerFoto(datos, acc, f) ? await idbLeer(id) : null;
    return b ? new Response(b, {headers:{"content-type":"image/jpeg"}}) : resp({error:"no"}, 404);
  }
  if (metodo === "POST") {
    const b = JSON.parse(op.body);
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(b.id || "") || !["avance","repaso","incidencia"].includes(b.donde) || typeof b.imagen !== "string") return resp({error:"datos"}, 400);
    if (!PERMISOS.puedeSubirFoto(datos, acc, b.obra)) return resp({error:"obra"}, 403);
    if (lista.some(f => f.id === b.id)) return resp({error:"repetida"}, 409);
    if (lista.length >= 60) return resp({error:"demasiadas", max:60}, 409);
    const bytes = Uint8Array.from(atob(b.imagen), c => c.charCodeAt(0));
    if (bytes.length > 400_000) return resp({error:"grande"}, 413);
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return resp({error:"imagen"}, 400);
    const foto = {id:b.id, obra:b.obra, donde:b.donde, ref:String(b.ref ?? "").slice(0, 40), nota:String(b.nota ?? "").slice(0, 140), fecha:new Date().toISOString(), autor:acc ? acc.id : "dueno", quien:acc ? acc.nombre : "", tam:bytes.length};
    await idbGuardar(foto.id, new Blob([bytes], {type:"image/jpeg"}));
    ponerLocal(CLAVE_FOTOS_LOCAL, [...leerLocal(CLAVE_FOTOS_LOCAL, []), foto]);
    return resp({ok:true, foto:publica(foto)});
  }
  if (metodo === "DELETE") {
    const f = lista.find(x => x.id === id); if (!f) return resp({error:"no"}, 404);
    if (!PERMISOS.puedeQuitarFoto(datos, acc, f)) return resp({error:"rol"}, 403);
    ponerLocal(CLAVE_FOTOS_LOCAL, leerLocal(CLAVE_FOTOS_LOCAL, []).filter(x => x.id !== id)); await idbQuitar(id);
    return resp({ok:true});
  }
  return resp({error:"metodo"}, 405);
}

document.addEventListener("change", e => { const el = e.target;
  if (el.dataset?.fotoSube && el.files?.length) { const [obra, donde, ref] = el.dataset.fotoSube.split("|"); subirFotos(el.files, obra, donde, ref); el.value = ""; }
});
document.addEventListener("input", e => { if (e.target.dataset?.ui === "foto-nota") fotoNota = e.target.value; });
document.addEventListener("click", async e => {
  const ver = e.target.closest("[data-foto-ver]");
  if (ver) { e.preventDefault(); const caja = ver.closest("[data-fotos]"); return verFoto(ver.dataset.fotoVer, caja?.dataset.fotos ? caja.dataset.fotos.split(",") : null); }
  const zip = e.target.closest("[data-fotos-zip]");
  if (zip) { e.preventDefault(); const o = obraP(zip.dataset.fotosZip); return bajarZip(fotosObra(zip.dataset.fotosZip), `fotos-${(o?.codigo || "obra").replace(/[^\w-]+/g, "_")}-${hoy()}.zip`, zip); }
  if (e.target.closest("#descargar-fotos-fin")) return bajarZip(FOTOS, `fotos-de-la-prueba-${hoy()}.zip`, e.target.closest("#descargar-fotos-fin"));
  const v = $("#visor-foto"); if (!v || !v.contains(e.target)) return;
  const b = e.target.closest("[data-visor]");
  if (!b) { if (e.target === v) cerrarVisor(); return; }
  const f = FOTOS.find(x => x.id === visorFotos[visorI]), a = b.dataset.visor;
  if (a === "cerrar") return cerrarVisor();
  if (a === "antes" || a === "despues") return moverVisor(a === "despues" ? 1 : -1);
  if (a === "bajar" && f) return bajarFoto(f);
  if (a === "quitar" && f) {
    if (!await confirmar("¿Quitamos esta foto? Se borra para todos y no se puede deshacer.")) return;
    const r = await api("/fotos?id=" + encodeURIComponent(f.id), {method:"DELETE"}).catch(() => null);
    if (!r || (!r.ok && r.status !== 404)) return avisar(r?.status === 403 ? "Con tu acceso solo puedes quitar las fotos que has subido tú." : "No se ha podido quitar la foto. Inténtalo de nuevo.");
    FOTOS = FOTOS.filter(x => x.id !== f.id); visorFotos = visorFotos.filter(x => x !== f.id); visorI = Math.min(visorI, visorFotos.length - 1);
    visorFotos.length ? pintarVisor() : cerrarVisor(); pintarSinMolestar();
  }
});
