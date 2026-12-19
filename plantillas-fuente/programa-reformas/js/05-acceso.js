/* ===== Acceso y guardado: en la web manda el servidor ===== */
let token = null, estado = null, soloLectura = false;
/* Quién entra: el dueño (con el enlace de su email), la oficina o un jefe de obra (con el enlace que
   les da el dueño en Ajustes → Usuarios). Lo que ve y guarda cada uno lo decide el servidor. */
let ROL = "dueno", PERM = {};
const CLAVE_ENLACE = "sam-prueba-" + SECTOR, CLAVE_LOCAL = "sam-prueba-local-" + SECTOR + "-v" + VERSION, CLAVE_VER_LOCAL = CLAVE_LOCAL + "-ver";

const api = (ruta, op = {}) => MODO === "local" ? apiLocal(ruta, op)
  : fetch(API + ruta, {...op, headers:{"content-type":"application/json", ...(token ? {authorization:"Bearer " + token} : {}), ...(op.headers || {})}});
function pantalla(id){ ["cargando","sin-acceso","terminada","error-carga"].forEach(x => $("#" + x).classList.toggle("oculto", x !== id)); }

/* Vista previa (sin servidor): hace de servidor con los datos guardados en este navegador. Los
   permisos de la oficina y del jefe de obra son el mismo código que usa el servidor (PERMISOS). */
function apiLocal(ruta, op = {}){
  const resp = (b, status = 200) => Promise.resolve(new Response(JSON.stringify(b), {status, headers:{"content-type":"application/json"}}));
  const acc = token ? leerLocal(CLAVE_ACCESOS_LOCAL, []).find(a => a.token === token) : null;
  if (token && !acc) return resp({error:"enlace"}, 401);
  const rol = acc ? acc.rol : "dueno";
  if (!["dueno","oficina","jefe"].includes(rol)) return resp({error:"rol"}, 403);
  const datos = leerLocal(CLAVE_LOCAL, null), ver = leerLocal(CLAVE_VER_LOCAL, null), [r] = ruta.split("?");
  if (r === "/fotos") return fotosLocal(ruta, op, acc, datos);
  if (r === "/estado") {
    if (ruta.includes("solo=version")) return resp({actualizado:ver, activa:true});
    const e = {activa:true, diasRestantes:5, fin:sumaDias(hoy(), 5), actualizado:ver};
    if (!acc) return resp({...e, datos, rol:"dueno"});
    return resp({...e, datos:PERMISOS.filtrar(datos, acc), rol, permisos:{nombre:acc.nombre, margenes:!!acc.margenes}});
  }
  if (r === "/datos" && op.method === "PUT") {
    const b = JSON.parse(op.body);
    if (b.base !== undefined && ver && b.base !== ver) return resp({error:"version", datos:PERMISOS.filtrar(datos, acc), actualizado:ver}, 409);
    let nuevos = b.datos, ajustado = false;
    if (acc) { const x = PERMISOS.aplicar(datos, PERMISOS.filtrar(datos, acc), b.datos, acc); if (x.error) return resp({error:x.error}, 400); nuevos = x.datos; ajustado = x.ajustado; }
    const v = new Date().toISOString() + "-" + uid();
    try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(nuevos)); localStorage.setItem(CLAVE_VER_LOCAL, JSON.stringify(v)); }
    catch(e) { return resp({error:"grande"}, 413); }
    return resp({ok:true, actualizado:v, ...(ajustado ? {datos:PERMISOS.filtrar(nuevos, acc)} : {})});
  }
  return resp({error:"no"}, 404);
}

async function arrancar(){
  const u = new URL(location.href), t = u.searchParams.get("t");
  if (MODO === "local") token = t || null;   // en la vista previa, el enlace del equipo se queda en la dirección
  else {
    if (t) { try { localStorage.setItem(CLAVE_ENLACE, t); } catch(e) {} u.searchParams.delete("t"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
    token = t || (() => { try { return localStorage.getItem(CLAVE_ENLACE); } catch(e) { return null; } })();
    if (!token) return pantalla("sin-acceso");
  }
  let r; try { r = await api("/estado"); } catch(e) { return pantalla("error-carga"); }
  if (r.status === 401 || r.status === 403) { if (MODO !== "local") { try { localStorage.removeItem(CLAVE_ENLACE); } catch(e) {} } token = null; return pantalla("sin-acceso"); }
  if (!r.ok) return pantalla("error-carga");
  estado = await r.json();
  ROL = ["oficina","jefe"].includes(estado.rol) ? estado.rol : "dueno"; PERM = estado.permisos || {};
  // El dueño sin datos guardados empieza con la empresa de ejemplo; el equipo ve lo que haya guardado el dueño
  D = valido(estado.datos) ? estado.datos : ROL === "dueno" ? ejemplo() : vacio();
  base = estado.actualizado || null; D0 = copia(D);
  if (!estado.activa) return pantallaTerminada();
  abrirPrograma();
  refrescarFotos();
  empezarSincro();
}
function pantallaTerminada(){
  soloLectura = true;
  document.body.classList.toggle("no-dueno", ROL !== "dueno");
  $("#terminada-texto").textContent = ROL !== "dueno" ? `La prueba gratis de ${D.ajustes.negocio || "tu empresa"} terminó el ${fFechaLarga(String(estado.fin).slice(0,10))}. Puedes ver los datos, pero ya no se guardan cambios.`
    : `Tu prueba gratis terminó el ${fFechaLarga(String(estado.fin).slice(0,10))}. Tus datos y tus fotos siguen guardados ${RETENCION_DIAS} días: puedes verlos y descargarlos. Si quieres tu programa a medida, los cargamos en él y no empiezas de cero.`;
  pantalla("terminada");
  cargarFotos().then(() => $("#descargar-fotos-fin").classList.toggle("oculto", !FOTOS.length));
}

/* Guardado. «base» es la versión de los datos que tenemos (la marca «actualizado» del servidor) y
   «D0» una copia de esos datos tal cual. Si al guardar otro dispositivo ya ha guardado otra cosa,
   el servidor responde 409 con sus datos: juntamos sus cambios y los nuestros y volvemos a guardar.
   Si alguien del equipo envía algo que su acceso no permite, el servidor no lo aplica y responde con
   los datos como han quedado: el programa se pone al día con ellos. */
let tGuardar = null, enCurso = null, otraVez = false, base = null, D0 = null;
const copia = o => JSON.parse(JSON.stringify(o));
function guardar(){
  if (soloLectura) return;
  $("#guardado").textContent = "Guardando…";
  clearTimeout(tGuardar); tGuardar = setTimeout(enviar, 800);
}
/* Guarda ya (o espera al guardado en marcha). Devuelve true si todo ha quedado guardado. */
function enviar(){
  clearTimeout(tGuardar); tGuardar = null;
  if (enCurso) { otraVez = true; return enCurso; }
  enCurso = subir().then(ok => { enCurso = null; if (otraVez) { otraVez = false; return enviar(); } return ok; });
  return enCurso;
}
async function subir(){
  let juntado = false;
  for (let intento = 0; intento < 4; intento++) {
    const texto = JSON.stringify(D);
    let r;
    try { r = await api("/datos", {method:"PUT", body:`{"base":${JSON.stringify(base)},"datos":${texto}}`}); }
    catch(e) { $("#guardado").textContent = "Sin conexión: se guardará al volver"; clearTimeout(tGuardar); tGuardar = setTimeout(enviar, 5000); return false; }
    if (r.status === 409) {
      const s = await r.json().catch(() => null);
      if (!s || !valido(s.datos)) { $("#guardado").textContent = "No se ha podido guardar"; return false; }
      D = fusionar(D0, D, copia(s.datos)); normalizar(D); D0 = s.datos; base = s.actualizado; juntado = true;
      continue;
    }
    if (r.status === 403) { estado.activa = false; pantallaTerminada(); return false; }
    if (r.status === 413) { $("#guardado").textContent = "Demasiados datos para la prueba"; return false; }
    if (r.status === 401) { $("#guardado").textContent = "Enlace caducado: pide uno nuevo"; return false; }
    if (!r.ok) { $("#guardado").textContent = "No se ha podido guardar"; return false; }
    const j = await r.json().catch(() => ({}));
    base = j.actualizado || base;
    if (j.datos && valido(j.datos)) {           // el servidor ha dejado algo sin aplicar: nos ponemos al día
      D = fusionar(JSON.parse(texto), D, copia(j.datos)); normalizar(D); D0 = j.datos;
      pintarSinMolestar(); $("#guardado").textContent = "Guardado (lo que tu acceso no permite no se ha cambiado)";
      return true;
    }
    D0 = JSON.parse(texto);
    if (juntado) { pintarSinMolestar(); $("#guardado").textContent = "Guardado (con los cambios de otro dispositivo)"; }
    else $("#guardado").textContent = "Guardado";
    return true;
  }
  $("#guardado").textContent = "No se ha podido guardar: inténtalo de nuevo";
  return false;
}
function descargarDatos(){
  descargar(JSON.stringify({app:"programa-" + SECTOR, version:VERSION, guardado:new Date().toISOString(), datos:D}, null, 2), `mi-programa-${SECTOR}-${hoy()}.json`, "application/json");
}
