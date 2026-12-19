/* ===== Acceso y guardado: en la web manda el servidor ===== */
let token = null, estado = null, soloLectura = false;
const CLAVE_ENLACE = "sam-prueba-" + SECTOR, CLAVE_LOCAL = "sam-prueba-local-" + SECTOR + "-v" + VERSION;

const api = (ruta, op = {}) => fetch(API + ruta, {...op, headers:{"content-type":"application/json", ...(token ? {authorization:"Bearer " + token} : {}), ...(op.headers || {})}});
function pantalla(id){ ["cargando","sin-acceso","terminada","error-carga"].forEach(x => $("#" + x).classList.toggle("oculto", x !== id)); }

async function arrancar(){
  if (MODO === "local") {
    try { const g = JSON.parse(localStorage.getItem(CLAVE_LOCAL)); if (valido(g)) D = g; } catch(e) {}
    D = D || ejemplo();
    estado = {activa:true, diasRestantes:5, fin:sumaDias(hoy(), 5)};
    D0 = copia(D); abrirPrograma(); return empezarSincro();
  }
  const u = new URL(location.href), t = u.searchParams.get("t");
  if (t) { try { localStorage.setItem(CLAVE_ENLACE, t); } catch(e) {} u.searchParams.delete("t"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
  token = t || (() => { try { return localStorage.getItem(CLAVE_ENLACE); } catch(e) { return null; } })();
  if (!token) return pantalla("sin-acceso");
  let r; try { r = await api("/estado"); } catch(e) { return pantalla("error-carga"); }
  if (r.status === 401) { try { localStorage.removeItem(CLAVE_ENLACE); } catch(e) {} token = null; return pantalla("sin-acceso"); }
  if (!r.ok) return pantalla("error-carga");
  estado = await r.json();
  D = valido(estado.datos) ? estado.datos : ejemplo();
  base = estado.actualizado || null; D0 = copia(D);
  if (!estado.activa) return pantallaTerminada();
  abrirPrograma();
  empezarSincro();
}
function pantallaTerminada(){
  soloLectura = true;
  $("#terminada-texto").textContent = `Tu prueba gratis terminó el ${fFechaLarga(String(estado.fin).slice(0,10))}. Tus datos siguen guardados unos días: puedes verlos y descargarlos. Si quieres tu programa a medida, los cargamos en él y no empiezas de cero.`;
  pantalla("terminada");
}

/* Guardado. «base» es la versión de los datos que tenemos (la marca «actualizado» del servidor) y
   «D0» una copia de esos datos tal cual. Si al guardar otro dispositivo ya ha guardado otra cosa,
   el servidor responde 409 con sus datos: juntamos sus cambios y los nuestros y volvemos a guardar. */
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
  if (MODO === "local") { try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(D)); } catch(e) {} D0 = copia(D); $("#guardado").textContent = "Guardado"; return true; }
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
    base = j.actualizado || base; D0 = JSON.parse(texto);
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
