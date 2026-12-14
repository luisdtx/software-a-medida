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
    return abrirPrograma();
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
  if (!estado.activa) return pantallaTerminada();
  abrirPrograma();
}
function pantallaTerminada(){
  soloLectura = true;
  $("#terminada-texto").textContent = `Tu prueba gratis terminó el ${fFechaLarga(String(estado.fin).slice(0,10))}. Tus datos siguen guardados unos días: puedes verlos y descargarlos. Si quieres tu programa a medida, los cargamos en él y no empiezas de cero.`;
  pantalla("terminada");
}

let tGuardar, guardando = false, pendiente = false;
function guardar(){
  if (soloLectura) return;
  $("#guardado").textContent = "Guardando…";
  clearTimeout(tGuardar); tGuardar = setTimeout(enviar, 800);
}
async function enviar(){
  if (MODO === "local") { try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(D)); } catch(e) {} $("#guardado").textContent = "Guardado"; return; }
  if (guardando) { pendiente = true; return; }
  guardando = true;
  try {
    const r = await api("/datos", {method:"PUT", body:JSON.stringify({datos:D})});
    if (r.status === 403) { estado.activa = false; return pantallaTerminada(); }
    if (r.status === 413) { $("#guardado").textContent = "Demasiados datos para la prueba"; return; }
    if (r.status === 401) { $("#guardado").textContent = "Enlace caducado: pide uno nuevo"; return; }
    $("#guardado").textContent = r.ok ? "Guardado" : "No se ha podido guardar";
  } catch(e) { $("#guardado").textContent = "Sin conexión: se guardará al volver"; clearTimeout(tGuardar); tGuardar = setTimeout(enviar, 5000); }
  finally { guardando = false; if (pendiente) { pendiente = false; enviar(); } }
}
function descargarDatos(){
  descargar(JSON.stringify({app:"programa-restauracion", version:VERSION, guardado:new Date().toISOString(), datos:D}, null, 2), `mi-programa-restauracion-${hoy()}.json`, "application/json");
}
