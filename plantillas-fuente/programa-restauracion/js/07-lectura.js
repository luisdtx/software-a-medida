/* ===== Leer documentos con una foto (IA): albaranes y tickets de cierre de caja ===== */
let lectura = null;   // {tipo:"albaran"|"cierre", estado:"leyendo"|"listo"|"error", img, error, aviso}
const normTxt = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim();
/** Parecido entre dos nombres: palabras en común sobre las del nombre más corto (0 a 1) */
function parecido(a, b){
  const A = new Set(normTxt(a).split(" ").filter(w => w.length > 1)), B = new Set(normTxt(b).split(" ").filter(w => w.length > 1));
  if (!A.size || !B.size) return 0;
  if (normTxt(a) === normTxt(b)) return 1;
  let n = 0; A.forEach(w => { if (B.has(w) || [...B].some(x => x.length > 3 && w.length > 3 && (x.startsWith(w) || w.startsWith(x)))) n++; });
  return n / Math.min(A.size, B.size) - Math.abs(A.size - B.size) * .01;
}
function masParecido(nombre, lista, campo = "nombre", minimo = .6){
  let mejor = null, nota = 0;
  lista.forEach(x => { const p = parecido(nombre, x[campo]); if (p > nota) { nota = p; mejor = x; } });
  return nota >= minimo ? mejor : null;
}

/** Reduce la foto a 1600 px como máximo (JPEG) para enviarla rápido y barato */
async function prepararImagen(file){
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL("image/jpeg", .82);
    return {dataUrl, base64: dataUrl.split(",")[1]};
  } finally { URL.revokeObjectURL(url); }
}
/** Lo que el lector necesita saber del local para emparejar líneas con tus productos */
function contextoLectura(tipo){
  if (tipo !== "albaran") return {};
  return {proveedores: D.proveedores.map(p => p.nombre).slice(0, 100),
    productos: D.ingredientes.slice(0, 300).map(i => ({id:i.id, nombre:i.nombre, unidad:i.unidad, paquete:num(i.cantidad), precio:num(i.precio), proveedor:prov(i.proveedor)?.nombre || ""}))};
}
async function leerFoto(tipo, file){
  if (soloLectura) return;
  lectura = {tipo, estado:"leyendo", img:null}; pintar();
  try {
    const {dataUrl, base64} = await prepararImagen(file);
    lectura.img = dataUrl; pintar();
    const r = await api("/leer", {method:"POST", body:JSON.stringify({tipo, imagen:base64, contexto:contextoLectura(tipo)})});
    const errores = {503:"La lectura con foto todavía no está activada en esta prueba. Mientras, apúntalo a mano.", 429:"Has llegado al máximo de lecturas con foto de la prueba gratis. En tu programa a medida no hay este límite.", 403:"Tu prueba ha terminado.", 413:"La foto es demasiado grande."};
    if (!r.ok) throw errores[r.status] || "No hemos podido leer la foto. Prueba otra vez con más luz y el documento entero.";
    aplicarLectura(tipo, (await r.json()).resultado || {});
  } catch(e) { lectura.estado = "error"; lectura.error = typeof e === "string" ? e : "No hemos podido leer la foto. Comprueba tu conexión y vuelve a intentarlo."; }
  pintar();
}
/** Vista previa: no hay servidor, así que se lee un documento de ejemplo */
async function leerDemo(tipo){
  lectura = {tipo, estado:"leyendo", img:imagenDemo(tipo)}; pintar();
  await new Promise(ok => setTimeout(ok, 1400));
  aplicarLectura(tipo, tipo === "albaran" ? demoAlbaran() : demoTicket());
  pintar();
}

function aplicarLectura(tipo, res){
  lectura.estado = "listo"; lectura.aviso = "";
  if (tipo === "cierre") {
    const f = /^\d{4}-\d{2}-\d{2}$/.test(res.fecha || "") && res.fecha <= hoy() ? res.fecha : sumaDias(hoy(), -1);
    cierre = nuevoCierre(f);
    const dosTurnos = num(res.comida) > 0 || num(res.cena) > 0, del = num(res.delivery);
    cierre.comida = dosTurnos ? num(res.comida) : Math.max(num(res.total) - del, 0);
    cierre.cena = dosTurnos ? num(res.cena) : "";
    cierre.turnoUnico = !dosTurnos;
    cierre.delivery = del || ""; cierre.efectivo = num(res.efectivo) || ""; cierre.tarjeta = num(res.tarjeta) || ""; cierre.comensales = num(res.comensales) || "";
    if (D.ventas.some(v => v.fecha === f)) lectura.aviso = `Ya había un cierre del ${fFecha(f)}: al guardar se sustituye.`;
    return;
  }
  // Albarán: proveedor, fecha, número y líneas emparejadas con tus productos
  const pv = masParecido(res.proveedor || "", D.proveedores, "nombre", .5);
  albaran = nuevoAlbaran();
  albaran.proveedor = pv ? pv.id : (res.proveedor ? "__nuevo" : albaran.proveedor);
  albaran.provNuevo = pv ? "" : String(res.proveedor || "").slice(0, 80);
  if (/^\d{4}-\d{2}-\d{2}$/.test(res.fecha || "") && res.fecha <= hoy()) albaran.fecha = res.fecha;
  albaran.numero = String(res.numero || "").slice(0, 40);
  albaran.leido = true;
  albaran.lineas = (res.lineas || []).map(l => {
    const i = l.producto_id ? ing(l.producto_id) : masParecido(l.descripcion || "", D.ingredientes, "nombre", .75);
    if (i) return {ing:i.id, paquetes:num(l.paquetes) || "", precio:num(l.precio_paquete) || num(i.precio), leida:l.descripcion || ""};
    return {ing:"__nuevo", paquetes:num(l.paquetes) || "", precio:num(l.precio_paquete) || "", leida:l.descripcion || "",
      nuevo:{nombre:String(l.nuevo_nombre || l.descripcion || "Producto nuevo").slice(0, 80), unidad:["kg","l","ud"].includes(l.nuevo_unidad) ? l.nuevo_unidad : "ud", cantidad:num(l.nuevo_cantidad) || 1, iva:IVAS.includes(num(l.iva)) ? num(l.iva) : 10}};
  }).filter(l => l.paquetes !== "" || l.precio !== "");
  const nuevos = albaran.lineas.filter(l => l.ing === "__nuevo").length;
  if (nuevos) lectura.aviso = `${nuevos === 1 ? "Hay un producto" : `Hay ${nuevos} productos`} que aún no tenías: se crea${nuevos === 1 ? "" : "n"} al guardar. Si es uno que ya tienes con otro nombre, elígelo en la lista.`;
  comprasVista = "albaranes";
}

/** Botón para hacer o elegir la foto (en la vista previa, documento de ejemplo) */
function botonFoto(tipo, texto){
  if (soloLectura) return "";
  if (MODO === "local") return `<button class="btn btn-foto" type="button" data-foto-demo="${tipo}">${ico("camera")}${texto}</button>`;
  return `<label class="btn btn-foto">${ico("camera")}${texto}<input type="file" accept="image/*" capture="environment" data-foto="${tipo}" class="sr-only"></label>`;
}
function panelLectura(tipo){
  if (!lectura || lectura.tipo !== tipo) return "";
  const que = tipo === "albaran" ? "el albarán" : "el ticket de cierre";
  const img = lectura.img ? `<img class="lect-img" src="${lectura.img}" alt="Foto de ${que}">` : "";
  if (lectura.estado === "leyendo") return `<div class="lectura">${img}<div><p class="lect-tit"><span class="girando"></span>Leyendo ${que}…</p><p class="caja-nota sin-m">Tarda unos segundos.</p></div></div>`;
  if (lectura.estado === "error") return `<div class="lectura lect-mal">${img}<div><p class="lect-tit">${ico("circle-alert")}No se ha podido leer</p><p class="caja-nota sin-m">${esc(lectura.error)}</p></div></div>`;
  return `<div class="lectura lect-ok">${img}<div><p class="lect-tit">${ico("circle-check")}Leído${MODO === "local" ? " (documento de ejemplo)" : ""}</p><p class="caja-nota sin-m">Revisa los datos de abajo y guarda. ${esc(lectura.aviso || "")}</p></div><button class="quitar" type="button" data-foto-cerrar aria-label="Cerrar">${ico("x")}</button></div>`;
}
document.addEventListener("change", e => { const el = e.target; if (el.dataset?.foto && el.files?.[0]) { leerFoto(el.dataset.foto, el.files[0]); el.value = ""; } });
document.addEventListener("click", e => {
  const d = e.target.closest("[data-foto-demo]"); if (d) { e.preventDefault(); return leerDemo(d.dataset.fotoDemo); }
  if (e.target.closest("[data-foto-cerrar]")) { lectura = null; pintar(); }
});

/* ===== Documentos de ejemplo para la vista previa ===== */
function demoAlbaran(){
  const b = n => D.ingredientes.find(i => normTxt(i.nombre).startsWith(n));
  const cal = b("calamar"), mer = b("merluza");
  return {proveedor:"Pescados y Mariscos Ebro, S.L.", numero:"PE-48213", fecha:sumaDias(hoy(), -1), lineas:[
    cal ? {descripcion:"CALAMAR ENTERO NACIONAL", producto_id:cal.id, paquetes:6, precio_paquete:10.9} : {descripcion:"CALAMAR ENTERO NACIONAL", paquetes:6, precio_paquete:10.9, nuevo_nombre:"Calamar entero", nuevo_unidad:"kg", nuevo_cantidad:1},
    mer ? {descripcion:"LOMO MERLUZA S/P", producto_id:mer.id, paquetes:4, precio_paquete:12.8} : {descripcion:"LOMO MERLUZA S/P", paquetes:4, precio_paquete:12.8, nuevo_nombre:"Merluza en lomos", nuevo_unidad:"kg", nuevo_cantidad:1},
    {descripcion:"MEJILLON ROCA MALLA 5 KG", paquetes:2, precio_paquete:16, nuevo_nombre:"Mejillón de roca", nuevo_unidad:"kg", nuevo_cantidad:5, iva:10}]};
}
function demoTicket(){ return {fecha:sumaDias(hoy(), -1), total:1236.4, delivery:0, efectivo:318.2, tarjeta:918.2, comensales:82}; }
function imagenDemo(tipo){
  const t = (x, y, s, txt, w = 400) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" font-family="Courier New, monospace" fill="#222">${txt}</text>`;
  let svg;
  if (tipo === "albaran") {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="560" viewBox="0 0 420 560"><rect width="420" height="560" fill="#fdfcf8"/>`
      + t(24, 44, 17, "PESCADOS Y MARISCOS EBRO, S.L.", 700) + t(24, 64, 11, "Mercazaragoza, nave 12 · CIF B50XXXXXX") + t(24, 100, 13, "ALBARÁN Nº PE-48213", 700) + t(250, 100, 12, fFecha(sumaDias(hoy(), -1)))
      + t(24, 124, 11, "Cliente: BAR EJEMPLO") + `<line x1="24" x2="396" y1="142" y2="142" stroke="#999"/>` + t(24, 160, 11, "ARTÍCULO                 KG    €/KG   IMPORTE", 700)
      + t(24, 186, 11, "CALAMAR ENTERO NACIONAL   6,0   10,90    65,40") + t(24, 208, 11, "LOMO MERLUZA S/P          4,0   12,80    51,20") + t(24, 230, 11, "MEJILLON ROCA MALLA 5 KG  2 ud  16,00    32,00")
      + `<line x1="24" x2="396" y1="250" y2="250" stroke="#999"/>` + t(210, 274, 12, "BASE      148,60") + t(210, 294, 12, "IVA 10%    14,86") + t(210, 318, 14, "TOTAL     163,46", 700)
      + t(24, 380, 11, "Recibido conforme:") + `<path d="M40 420 q30 -30 60 0 t60 0 t40 -10" stroke="#335" fill="none" stroke-width="2"/>` + t(24, 520, 9, "Temperatura de entrega: 2 ºC") + `</svg>`;
  } else {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="560" viewBox="0 0 300 560"><rect width="300" height="560" fill="#fdfdfb"/>`
      + t(70, 40, 15, "BAR EJEMPLO", 700) + t(56, 60, 10, "C/ Mayor, 1 · La Almunia") + t(40, 96, 13, "*** INFORME Z ***", 700) + t(30, 120, 11, `Fecha: ${fFecha(sumaDias(hoy(), -1))}  Nº Z: 0347`)
      + `<line x1="20" x2="280" y1="134" y2="134" stroke="#999" stroke-dasharray="4 3"/>` + t(30, 158, 11, "Tickets ............. 61") + t(30, 178, 11, "Comensales .......... 82")
      + t(30, 210, 11, "Base imponible .. 1.124,00") + t(30, 230, 11, "IVA 10% ........   112,40") + t(30, 256, 13, "TOTAL VENTAS .. 1.236,40", 700)
      + `<line x1="20" x2="280" y1="272" y2="272" stroke="#999" stroke-dasharray="4 3"/>` + t(30, 296, 11, "Efectivo .......   318,20") + t(30, 316, 11, "Tarjeta ........   918,20")
      + t(30, 352, 11, "Descuentos .....     0,00") + t(30, 372, 11, "Invitaciones ...     4,40") + `<line x1="20" x2="280" y1="392" y2="392" stroke="#999" stroke-dasharray="4 3"/>` + t(76, 420, 10, "Gracias por su visita") + `</svg>`;
  }
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
