/* ===== Albaranes y facturas leídos con una foto (IA) =====
   destino: "compra" (Compras y pagos) o "pedido:<id>" (Llegó la factura de un pedido).
   La foto no se guarda: se reduce en el navegador, se lee en el servidor y solo se guardan los datos que revisas. */
let lectura = null;   // {destino, estado:"leyendo"|"listo"|"error", img, error, aviso}
REINICIAR.push(() => { lectura = null; });
const MAX_LECTURAS_PRUEBA = 40;
const redondea = n => Math.round(num(n) * 100) / 100;
const fechaValida = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(deIso(s));
const normTxt = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim();
/** Parecido entre dos nombres: palabras en común sobre las del nombre más corto (0 a 1) */
function parecido(a, b){
  const A = new Set(normTxt(a).split(" ").filter(w => w.length > 1 && !["sl","sa","slu","sociedad","limitada"].includes(w))), B = new Set(normTxt(b).split(" ").filter(w => w.length > 1 && !["sl","sa","slu","sociedad","limitada"].includes(w)));
  if (!A.size || !B.size) return 0;
  if ([...A].join(" ") === [...B].join(" ")) return 1;
  let n = 0; A.forEach(w => { if (B.has(w) || [...B].some(x => x.length > 3 && w.length > 3 && (x.startsWith(w) || w.startsWith(x)))) n++; });
  return n / Math.min(A.size, B.size) - Math.abs(A.size - B.size) * .01;
}
function masParecido(nombre, lista, campo = "nombre", minimo = .6){
  let mejor = null, nota = 0;
  lista.forEach(x => { const p = parecido(nombre, x[campo]); if (p > nota) { nota = p; mejor = x; } });
  return nota >= minimo ? mejor : null;
}

/** Reduce la foto a 1600 px como máximo (JPEG) para enviarla rápido y barato */
async function prepararImagen(file, lado = 1600, calidad = .82){
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL("image/jpeg", calidad);
    return {dataUrl, base64: dataUrl.split(",")[1]};
  } finally { URL.revokeObjectURL(url); }
}
/** Lo que el lector necesita saber de la empresa para proponer la obra, el capítulo y el proveedor */
function contextoLectura(){
  return {proveedores: D.proveedores.map(p => p.nombre).slice(0, 150),
    obras: obrasActivas().slice(0, 40).map(o => ({id:o.id, codigo:o.codigo || "", nombre:o.nombre, direccion:o.direccion || "", cliente:cli(o.cliente)?.nombre || "", capitulos:(o.capitulos || []).map(c => ({id:c.id, nombre:c.nombre}))}))};
}
let antesDeLeer = null;
/* Lleva la vista a donde se ve la lectura (el botón de arriba queda lejos del formulario) */
const verLectura = () => requestAnimationFrame(() => { const el = $("#contenido .lectura"); if (el) el.scrollIntoView({block:"start", behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}); });
async function leerFoto(destino, file){
  if (soloLectura) return;
  antesDeLeer = destino.startsWith("pedido:") ? fotoNav() : null;
  lectura = {destino, estado:"leyendo", img:null}; pintar(); verLectura();
  try {
    const {dataUrl, base64} = await prepararImagen(file);
    lectura.img = dataUrl; pintar();
    const r = await api("/leer", {method:"POST", body:JSON.stringify({tipo:"albaran-obra", imagen:base64, contexto:contextoLectura()})});
    const errores = {503:"La lectura con foto todavía no está activada en esta prueba. Mientras, apúntalo a mano.", 429:`Has llegado al máximo de lecturas con foto de la prueba gratis (${MAX_LECTURAS_PRUEBA}). En tu programa a medida no hay este límite.`, 403:"Tu prueba ha terminado.", 413:"La foto es demasiado grande."};
    if (!r.ok) throw errores[r.status] || "No hemos podido leer la foto. Prueba otra vez con más luz y el documento entero.";
    aplicarLectura(destino, (await r.json()).resultado || {});
  } catch(e) { lectura.estado = "error"; lectura.error = typeof e === "string" ? e : "No hemos podido leer la foto. Comprueba tu conexión y vuelve a intentarlo."; }
  pintar(); verLectura();
}
/** Vista previa: no hay servidor, así que se lee un documento de ejemplo */
async function leerDemo(destino){
  antesDeLeer = destino.startsWith("pedido:") ? fotoNav() : null;
  const res = demoAlbaranObra(destino);
  lectura = {destino, estado:"leyendo", img:imagenDemo(res)}; pintar(); verLectura();
  await new Promise(ok => setTimeout(ok, 1200));
  aplicarLectura(destino, res);
  pintar(); verLectura();
}
/* Desde Pedidos, lo leído se revisa en Compras y pagos (con «Volver» a Pedidos) */
function irACompras(){
  if (actual === "compras") return;
  if (antesDeLeer) { HIST.push(antesDeLeer); antesDeLeer = null; }
  actual = "compras"; $$("#nav .pestana").forEach(b => b.setAttribute("aria-selected", b.dataset.ir === "compras" ? "true" : "false"));
  try { history.replaceState(null, "", "#compras"); } catch(e) {}
  window.scrollTo({top:0});
}
const pedidosPendientes = (proveedor, obra = "") => D.pedidos.filter(p => p.estado !== "facturado" && p.proveedor === proveedor && (!obra || p.obra === obra));

function aplicarLectura(destino, res){
  lectura.estado = "listo";
  const avisos = [], ped = destino.startsWith("pedido:") ? porId(D.pedidos, destino.slice(7)) : null;
  compra = compraNueva(); compra.obra = ""; compra.leido = true;
  let pv = null;
  if (ped) Object.assign(compra, {obra:ped.obra, cap:ped.cap || "", tipo:ped.tipo || "mat", proveedor:ped.proveedor, concepto:ped.desc, pedido:ped.id});
  else {
    pv = masParecido(res.proveedor || "", D.proveedores, "nombre", .5);
    if (pv) compra.proveedor = pv.id;
    else if (String(res.proveedor || "").trim()) { compra.proveedor = "__nuevo"; compra.provNuevo = String(res.proveedor).trim().slice(0, 80); avisos.push(`«${compra.provNuevo}» no estaba en tus proveedores: se añade al apuntar la compra.`); }
    compra.tipo = ["mat","maq","sub","otros"].includes(res.tipo) ? res.tipo : (pv?.tipo || "mat");
    const o = obraP(res.obra_id);
    if (o) compra.obra = o.id; else avisos.push("No he reconocido la obra en el documento: elígela.");
  }
  if (fechaValida(res.fecha) && res.fecha <= hoy()) compra.fecha = res.fecha;
  compra.doc = String(res.numero || "").slice(0, 40);
  if (fechaValida(res.vence) && res.vence >= compra.fecha) compra.vence = res.vence;
  const ivaProv = String(prov(compra.proveedor)?.iva ?? compra.iva ?? 21);
  compra.iva = ["21","10","4","0"].includes(ivaProv) ? ivaProv : "21";
  const caps = new Set((obraP(compra.obra)?.capitulos || []).map(c => c.id));
  compra.lineas = (Array.isArray(res.lineas) ? res.lineas : []).slice(0, 60).map(l => {
    let imp = num(l.importe); if (!imp && num(l.cantidad) && num(l.precio_unidad)) imp = num(l.cantidad) * num(l.precio_unidad);
    const iva = [21, 10, 4, 0].includes(num(l.iva)) && l.iva !== undefined && l.iva !== null && l.iva !== "" ? String(num(l.iva)) : compra.iva;
    const cant = num(l.cantidad) ? `${fNum(num(l.cantidad), 2)}${l.unidad ? " " + String(l.unidad).slice(0, 8) : ""}` : "";
    return {id:uid(), desc:String(l.descripcion || "").trim().slice(0, 120), cant, importe:redondea(imp), iva, cap:caps.has(l.capitulo_id) ? l.capitulo_id : (ped?.cap || "")};
  }).filter(l => l.importe !== 0);
  if (!compra.lineas.length) { compra.lineas = null; compra.importe = num(res.total_sin_iva) ? ec2(res.total_sin_iva) : ""; avisos.push("No he podido leer las líneas: revisa el importe."); }
  else {
    if (!ped) compra.concepto = corto(compra.lineas[0].desc || nombreTipoCoste(compra.tipo), 50) + (compra.lineas.length > 1 ? ` y ${pl(compra.lineas.length - 1, "línea")} más` : "");
    const conIvaL = sum(compra.lineas, l => num(l.importe) * (1 + num(l.iva) / 100)), doc = num(res.total_con_iva);
    if (doc > 0 && Math.abs(doc - conIvaL) > 1) avisos.push(`El total del documento es ${fEur(doc)} y las líneas suman ${fEur(conIvaL)} con IVA: revísalas.`);
  }
  // ¿Es de un pedido que tenías apuntado?
  if (ped) avisos.unshift(`Factura del pedido «${corto(ped.desc, 50)}» (${fEur(num(ped.importe))} sin IVA). Al apuntarla, el pedido queda facturado.`);
  else if (compra.proveedor && compra.proveedor !== "__nuevo") {
    const total = compra.lineas ? sum(compra.lineas, l => num(l.importe)) : num(compra.importe);
    const cand = pedidosPendientes(compra.proveedor, compra.obra).sort((a, b) => Math.abs(num(a.importe) - total) - Math.abs(num(b.importe) - total))[0];
    if (cand && Math.abs(num(cand.importe) - total) <= Math.max(num(cand.importe) * .15, 50)) { compra.pedido = cand.id; if (!compra.obra) compra.obra = cand.obra; avisos.push(`Parece del pedido «${corto(cand.desc, 50)}»: al apuntarla, ese pedido queda facturado. Si no lo es, quítalo en «Es del pedido».`); }
  }
  lectura.aviso = avisos.join(" ");
  compraMsg = ""; compraUlt = null;
  if (destino.startsWith("pedido:")) irACompras();
}

/** Botón para hacer o elegir la foto (en la vista previa, documento de ejemplo) */
function botonFoto(destino, texto, {sec = false, peq = false, titulo = ""} = {}){
  if (soloLectura) return "";
  const clase = `${sec ? "btn-sec" : "btn"}${peq ? " btn-peq" : ""} btn-foto`, t = titulo ? ` title="${esc(titulo)}"` : "", aria = !texto ? ` aria-label="${esc(titulo)}"` : "";
  if (MODO === "local") return `<button class="${clase}" type="button" data-foto-demo="${destino}"${t}${aria}>${ico("camera")}${texto}</button>`;
  return `<label class="${clase}"${t}>${ico("camera")}${texto}${!texto ? `<span class="sr-only">${esc(titulo)}</span>` : ""}<input type="file" accept="image/*" capture="environment" data-foto="${destino}" class="sr-only"></label>`;
}
/* En Pedidos se ve mientras lee (o si falla); lo leído se revisa siempre en Compras y pagos */
function panelLectura(donde){
  if (!lectura) return "";
  const dePedido = lectura.destino.startsWith("pedido:");
  if (donde === "pedidos" ? !dePedido || lectura.estado === "listo" : dePedido && lectura.estado !== "listo") return "";
  const img = lectura.img ? `<img class="lect-img" src="${lectura.img}" alt="Foto del documento">` : "";
  if (lectura.estado === "leyendo") return `<div class="lectura">${img}<div><p class="lect-tit"><span class="girando"></span>Leyendo el documento…</p><p class="caja-nota sin-m">Tarda unos segundos.</p></div></div>`;
  if (lectura.estado === "error") return `<div class="lectura lect-mal">${img}<div><p class="lect-tit">${ico("circle-alert")}No se ha podido leer</p><p class="caja-nota sin-m">${esc(lectura.error)}</p></div><button class="quitar" type="button" data-foto-cerrar aria-label="Cerrar">${ico("x")}</button></div>`;
  return `<div class="lectura lect-ok">${img}<div><p class="lect-tit">${ico("circle-check")}Leído${MODO === "local" ? " (documento de ejemplo)" : ""}</p><p class="caja-nota sin-m">Revisa los datos de abajo y pulsa «Apuntar compra». ${esc(lectura.aviso || "")}</p></div><button class="quitar" type="button" data-foto-cerrar aria-label="Cerrar">${ico("x")}</button></div>`;
}
document.addEventListener("change", e => { const el = e.target; if (el.dataset?.foto && el.files?.[0]) { leerFoto(el.dataset.foto, el.files[0]); el.value = ""; } });
document.addEventListener("click", e => {
  const d = e.target.closest("[data-foto-demo]"); if (d) { e.preventDefault(); return leerDemo(d.dataset.fotoDemo); }
  if (e.target.closest("[data-foto-cerrar]")) { lectura = null; pintar(); }
});

/* ===== Documento de ejemplo para la vista previa ===== */
function demoAlbaranObra(destino){
  const ped = destino.startsWith("pedido:") ? porId(D.pedidos, destino.slice(7)) : null;
  if (ped) {
    const imp = redondea(num(ped.importe) * 1.03);
    return {proveedor:nomProv(ped.proveedor), numero:"F-26/1187", fecha:hoy(), es_factura:true, vence:sumaDias(hoy(), 60), tipo:ped.tipo || "mat", obra_id:ped.obra,
      lineas:[{descripcion:String(ped.desc).toUpperCase(), cantidad:1, unidad:"ud", precio_unidad:imp, importe:imp, iva:21, capitulo_id:ped.cap || ""}], total_sin_iva:imp, total_con_iva:redondea(imp * 1.21)};
  }
  const o = obrasActivas().find(x => x.estado === "curso" && (x.capitulos || []).length) || obrasActivas()[0];
  const cap = re => (o?.capitulos || []).find(c => re.test(normTxt(c.nombre)))?.id || "";
  const alb = cap(/albanil/), fon = cap(/fontaner|saneamiento/);
  const pv = D.proveedores.find(p => /ebro/i.test(p.nombre)) || D.proveedores.find(p => p.tipo === "mat");
  return {proveedor:pv?.nombre || "Materiales Ebro, S.L.", numero:"AE-30418", fecha:sumaDias(hoy(), -1), es_factura:false, tipo:"mat", obra_id:o?.id || "",
    lineas:[{descripcion:"CEMENTO GRIS CEM II/B-L 32,5 N SACO 25 KG", cantidad:40, unidad:"saco", precio_unidad:5.2, importe:208, iva:21, capitulo_id:alb},
      {descripcion:"LADRILLO HUECO DOBLE 24x11,5x7", cantidad:1200, unidad:"ud", precio_unidad:.28, importe:336, iva:21, capitulo_id:alb},
      {descripcion:"TUBO PVC SANEAMIENTO D110 3 M", cantidad:12, unidad:"ud", precio_unidad:9.4, importe:112.8, iva:21, capitulo_id:fon},
      {descripcion:"PORTES OBRA", cantidad:1, unidad:"ud", precio_unidad:35, importe:35, iva:21, capitulo_id:""}],
    total_sin_iva:691.8, total_con_iva:837.08};
}
function imagenDemo(res){
  const t = (x, y, s, txt, w = 400, a = "start") => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" text-anchor="${a}" font-family="Courier New, monospace" fill="#222">${esc(txt)}</text>`;
  const o = obraP(res.obra_id), base = sum(res.lineas, l => l.importe);
  let y = 186, filas = "";
  res.lineas.forEach(l => { filas += t(24, y, 10, corto(l.descripcion, 34)) + t(300, y, 10, fNum(l.cantidad, 2), 400, "end") + t(396, y, 10, fEur(l.importe), 400, "end"); y += 22; });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="560" viewBox="0 0 420 560"><rect width="420" height="560" fill="#fdfcf8"/>`
    + t(24, 44, 16, String(res.proveedor).toUpperCase(), 700) + t(24, 64, 10, "Polígono Malpica, calle C · CIF B50XXXXXX")
    + t(24, 100, 13, `${res.es_factura ? "FACTURA" : "ALBARÁN"} Nº ${res.numero}`, 700) + t(396, 100, 12, fFecha(res.fecha), 400, "end")
    + t(24, 124, 10, `Obra: ${corto(o?.nombre || "—", 44)}`) + t(24, 140, 10, `Entregar en: ${corto(o?.direccion || "—", 40)}`)
    + `<line x1="24" x2="396" y1="152" y2="152" stroke="#999"/>` + t(24, 168, 10, "ARTÍCULO", 700) + t(300, 168, 10, "CANT.", 700, "end") + t(396, 168, 10, "IMPORTE", 700, "end") + filas
    + `<line x1="24" x2="396" y1="${y}" y2="${y}" stroke="#999"/>` + t(396, y + 24, 11, `BASE  ${fEur(base)}`, 400, "end") + t(396, y + 44, 11, `IVA 21 %  ${fEur(base * .21)}`, 400, "end") + t(396, y + 68, 13, `TOTAL  ${fEur(res.total_con_iva)}`, 700, "end")
    + t(24, 500, 10, "Recibido conforme:") + `<path d="M40 530 q30 -26 60 0 t60 0 t40 -10" stroke="#335" fill="none" stroke-width="2"/></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
