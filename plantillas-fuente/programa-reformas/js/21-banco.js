/* ===== Cuadrar con el banco: subir el extracto y marcar lo cobrado y lo pagado =====
   El extracto (Norma 43, CSV o Excel de la banca online) se lee aquí, en el navegador, y NO se guarda:
   solo se apunta la fecha de cobro o de pago de lo que el programa casa y la persona confirma.
   La conexión automática con el banco (agregadores PSD2) queda para el programa a medida. */
let banco = null, bancoHecho = null, bancoFiltro2 = "con";
REINICIAR.push(() => { banco = null; bancoHecho = null; bancoFiltro2 = "con"; });
const XLS_VIEJO = "Ese archivo es de un Excel antiguo (.xls) que el programa no puede leer. Ábrelo y guárdalo como Excel (.xlsx) o CSV, o descarga el extracto en formato Norma 43 (cuaderno 43): lo dan casi todos los bancos.";
/* Los errores que se explican a la persona llevan «mio»; cualquier otro fallo al leer sale como SIN_COLUMNAS */
const falloBanco = t => Object.assign(new Error(t), {mio:true});
const SIN_COLUMNAS = "No encontramos en el archivo las columnas de fecha e importe. Descarga los movimientos de tu banca online en Norma 43 (cuaderno 43), CSV o Excel y vuelve a probar.";

/* ----- Leer el archivo ----- */
const sinAcentos = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const r2 = n => Math.round(n * 100) / 100;
function leerImporte(v){
  if (typeof v === "number") return v;
  let s = String(v ?? "").trim().replace(/€|eur|\s/gi, ""), neg = false; if (!s) return NaN;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s.endsWith("-")) { neg = true; s = s.slice(0, -1); }
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/\.\d{1,2}$/.test(s)) s = s.replace(/,/g, "");
  else s = s.replace(/[.,](?=\d{3}(\D|$))/g, "");
  const n = parseFloat(s); return isFinite(n) && /^[+-]?\d/.test(s) ? (neg ? -Math.abs(n) : n) : NaN;
}
const isoBanco = (a, m, d) => +m >= 1 && +m <= 12 && +d >= 1 && +d <= 31 ? `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : "";
function leerFechaBanco(v){
  if (typeof v === "number") return v > 20000 && v < 80000 ? new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5).toISOString().slice(0, 10) : "";
  const s = String(v ?? "").trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s); if (m) return isoBanco(m[1], m[2], m[3]);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})\b/.exec(s); if (m) return isoBanco(m[3].length === 2 ? "20" + m[3] : m[3], m[2], m[1]);
  return "";
}
function textoDe(u8){ try { return new TextDecoder("utf-8", {fatal:true}).decode(u8); } catch(e) { return new TextDecoder("windows-1252").decode(u8); } }

/* Norma 43 (cuaderno 43 de la AEB): registros de 80 caracteres. 11 = cuenta, 22 = movimiento,
   23 = concepto complementario, 33 = final de cuenta con el saldo. Clave 1 = debe (sale), 2 = haber (entra). */
const N43_CONCEPTO = {"03":"Recibo", "04":"Transferencia", "12":"Tarjeta", "14":"Devolución", "15":"Nómina o seguros sociales", "17":"Comisiones e intereses"};
function leerN43(txt){
  let ls = txt.split(/\r?\n/).filter(l => l.trim());
  if (ls.length === 1 && ls[0].length >= 160) ls = ls[0].match(/.{1,80}/g);
  const movs = [], imp = (s, clave) => (parseInt(s, 10) / 100 || 0) * (clave === "1" ? -1 : 1), f6 = s => isoBanco("20" + s.slice(0, 2), s.slice(2, 4), s.slice(4, 6));
  let saldo = null, hasta = "", ult = null;
  for (const l0 of ls) {
    const l = l0.padEnd(80), t = l.slice(0, 2);
    if (t === "11") hasta = f6(l.slice(26, 32)) || hasta;
    else if (t === "22") { ult = {fecha:f6(l.slice(10, 16)), importe:imp(l.slice(28, 42), l[27]), extra:[], refs:[l.slice(52, 64), l.slice(64, 80)].map(x => x.trim()).filter(x => x && !/^0+$/.test(x)), comun:l.slice(22, 24)}; movs.push(ult); }
    else if (t === "23" && ult) ult.extra.push(l.slice(4, 42).trim(), l.slice(42, 80).trim());
    else if (t === "33") saldo = r2((saldo ?? 0) + imp(l.slice(59, 73), l[58]));
  }
  return {movs:movs.filter(m => m.fecha && m.importe).map(m => ({fecha:m.fecha, importe:r2(m.importe), concepto:[...m.extra, ...m.refs].filter(Boolean).join(" ") || N43_CONCEPTO[m.comun] || "Movimiento"})), saldo, saldoFecha:hasta || movs.map(m => m.fecha).sort().at(-1) || ""};
}
function partirCsv(txt){
  const muestra = txt.split(/\r?\n/).slice(0, 60), cuenta = d => muestra.reduce((n, l) => n + l.split(d).length - 1, 0);
  const sep = [";", "\t", ","].sort((a, b) => cuenta(b) - cuenta(a))[0], filas = [];
  let fila = [], campo = "", com = false;
  for (let i = 0; i < txt.length; i++) { const ch = txt[i];
    if (com) { if (ch === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else com = false; } else campo += ch; continue; }
    if (ch === '"') com = true;
    else if (ch === sep) { fila.push(campo); campo = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && txt[i + 1] === "\n") i++; fila.push(campo); filas.push(fila); fila = []; campo = ""; }
    else campo += ch; }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}
function leerHtmlTabla(txt){
  const d = new DOMParser().parseFromString(txt, "text/html");
  return [...d.querySelectorAll("tr")].map(tr => [...tr.querySelectorAll("th,td")].map(c => c.textContent.replace(/\s+/g, " ").trim()));
}
/* Excel (.xlsx): es un ZIP con XML. Se lee la primera hoja. */
async function leerXlsx(buf){
  const u8 = new Uint8Array(buf), dv = new DataView(buf), ent = {}, tags = (el, n) => [...el.getElementsByTagNameNS("*", n)];
  let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw falloBanco(SIN_COLUMNAS);
  let p = dv.getUint32(e + 16, true);
  for (let k = dv.getUint16(e + 10, true); k > 0; k--) {
    const ln = dv.getUint16(p + 28, true);
    ent[new TextDecoder().decode(u8.subarray(p + 46, p + 46 + ln))] = {met:dv.getUint16(p + 10, true), tam:dv.getUint32(p + 20, true), off:dv.getUint32(p + 42, true)};
    p += 46 + ln + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  const leer = async nombre => { const x = ent[nombre]; if (!x) return null;
    const d0 = x.off + 30 + dv.getUint16(x.off + 26, true) + dv.getUint16(x.off + 28, true), datos = u8.slice(d0, d0 + x.tam);
    if (x.met === 0) return new TextDecoder().decode(datos);
    return new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text(); };
  const xml = t => new DOMParser().parseFromString(t, "application/xml");
  const ss = await leer("xl/sharedStrings.xml"), textos = ss ? tags(xml(ss), "si").map(si => tags(si, "t").map(t => t.textContent).join("")) : [];
  const hoja = ent["xl/worksheets/sheet1.xml"] ? "xl/worksheets/sheet1.xml" : Object.keys(ent).filter(k => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort()[0];
  if (!hoja) throw falloBanco(SIN_COLUMNAS);
  return tags(xml(await leer(hoja)), "row").map(r => { const fila = [];
    tags(r, "c").forEach(c => { const letras = (/^[A-Z]+/.exec(c.getAttribute("r") || "") || [""])[0]; let ci = 0; for (const ch of letras) ci = ci * 26 + ch.charCodeAt(0) - 64;
      const t = c.getAttribute("t"), v = tags(c, "v")[0]?.textContent ?? "";
      fila[letras ? ci - 1 : fila.length] = t === "s" ? textos[+v] ?? "" : t === "inlineStr" ? tags(c, "t").map(x => x.textContent).join("") : ["str","b","e"].includes(t) || v === "" ? v : Number(v); });
    return Array.from(fila, x => x ?? ""); });
}
/* De una tabla (CSV, Excel o HTML) a movimientos: se busca la fila de títulos y qué columna es cada cosa */
function filasAMovs(filas){
  const norm = c => sinAcentos(c).trim();
  let h = -1;
  for (let i = 0; i < Math.min(filas.length, 40) && h < 0; i++) { const r = filas[i].map(norm);
    if (r.some(c => /fecha|^f\.? ?(oper|valor|contable)/.test(c)) && r.some(c => /importe|cargo|abono|debe|haber|cantidad|ingreso|gasto|^monto/.test(c))) h = i; }
  if (h < 0) return null;
  const cab = filas[h].map(norm), col = re => cab.findIndex(c => re.test(c));
  let cf = cab.findIndex(c => /fecha|^f\.? ?(oper|contable)/.test(c) && !/valor/.test(c)); if (cf < 0) cf = col(/fecha|^f\.? ?valor/);
  const ci = cab.findIndex(c => /importe|cantidad|^monto/.test(c) && !/saldo/.test(c)), cc = col(/cargo|^debe|gasto|salida|reintegro/), ca = col(/abono|haber|ingreso|entrada/), cs = col(/saldo/);
  const ct = cab.map((c, i) => /concepto|descrip|movimiento|detalle|observ|beneficiario|ordenante|remitente|referencia|mas datos|informacion/.test(c) && ![ci, cs, cf].includes(i) ? i : -1).filter(i => i >= 0);
  if (cf < 0 || (ci < 0 && cc < 0 && ca < 0)) return null;
  const movs = [], saldos = [], abs = v => { const n = leerImporte(v); return isFinite(n) ? Math.abs(n) : 0; };
  filas.slice(h + 1).forEach(r => {
    const fecha = leerFechaBanco(r[cf]); if (!fecha) return;
    const importe = ci >= 0 ? leerImporte(r[ci]) : abs(r[ca]) - abs(r[cc]); if (!isFinite(importe) || !r2(importe)) return;
    movs.push({fecha, importe:r2(importe), concepto:ct.map(i => String(r[i] ?? "").trim()).filter(Boolean).join(" · ") || "Movimiento"});
    saldos.push(cs >= 0 ? leerImporte(r[cs]) : NaN);
  });
  if (!movs.length) return null;
  // El saldo: el del movimiento más reciente (los bancos ordenan unos de arriba abajo y otros al revés)
  const max = movs.reduce((m, x) => x.fecha > m ? x.fecha : m, ""), asc = movs[0].fecha <= movs.at(-1).fecha;
  const i = asc ? movs.map(m => m.fecha).lastIndexOf(max) : movs.findIndex(m => m.fecha === max);
  return {movs, saldo:isFinite(saldos[i]) ? r2(saldos[i]) : null, saldoFecha:max};
}
async function leerExtracto(file){
  if (file.size > 5e6) throw falloBanco("Ese archivo es demasiado grande para un extracto. Descarga solo los movimientos de los últimos meses.");
  const buf = await file.arrayBuffer(), u8 = new Uint8Array(buf);
  if (u8[0] === 0xd0 && u8[1] === 0xcf) throw falloBanco(XLS_VIEJO);
  let filas;
  if (u8[0] === 0x50 && u8[1] === 0x4b) filas = await leerXlsx(buf);
  else {
    const txt = textoDe(u8), ls = txt.split(/\r?\n/).filter(l => l.trim());
    if (ls.length && /^11\d{4}/.test(ls[0]) && (ls.some(l => l.startsWith("22")) || ls[0].length >= 160)) return leerN43(txt);
    filas = /^\s*</.test(txt) ? leerHtmlTabla(txt) : partirCsv(txt);
  }
  const r = filasAMovs(filas); if (!r) throw falloBanco(SIN_COLUMNAS);
  return r;
}

/* ----- Casar cada movimiento con los cobros y pagos pendientes ----- */
const VACIAS = new Set(("del las los con por para que una uno sus transferencia transf trf recibo recibos pago pagos cobro abono cargo factura fra fras ref referencia concepto " +
  "comunidad propietarios materiales construcciones construccion reformas obras servicios suministros hermanos hnos grupo sociedad limitada anonima empresa comercial industrial " +
  "distribuciones instalaciones sociedad espana iberica slu sau sll scoop").split(" "));
const palabrasBanco = s => sinAcentos(s).replace(/[^a-z0-9ñ]+/g, " ").split(" ").filter(w => w.length >= 3 && !VACIAS.has(w) && !/^\d+$/.test(w));
function pendientesBanco(){
  const cobros = D.facturas.filter(f => !f.cobrado && tFac(f).total > 0).map(f => { const o = obraP(f.obra), c = cli(o?.cliente);
    return {tipo:"cobro", id:f.id, importe:r2(tFac(f).total), fecha:f.fecha, vence:f.vence || f.fecha, quien:c?.nombre || "", grupo:"c:" + (o?.cliente || f.obra), texto:`${c?.nombre || "Cliente"} · ${f.concepto}`, doc:""}; });
  const pagos = D.costes.filter(c => !c.pagado && conIva(c) > 0).map(c => ({tipo:"pago", id:c.id, importe:r2(conIva(c)), fecha:c.fecha, vence:c.vence || c.fecha, quien:nomProv(c.proveedor), grupo:"p:" + (c.proveedor || c.id), texto:`${nomProv(c.proveedor)} · ${c.concepto}`, doc:c.doc || ""}));
  return [...cobros, ...pagos];
}
const pendientePorId = id => pendientesBanco().find(p => p.id === id);
function casarExtracto(movs){
  const P = pendientesBanco(), opciones = [], igual = (a, b) => Math.abs(a - b) < 0.011;
  movs.forEach((m, mi) => {
    m.par = null; m.ok = m.seguro = false; m.alternativas = []; m.hecho = false;
    const tipo = m.importe > 0 ? "cobro" : "pago", abs = r2(Math.abs(m.importe)), txt = new Set(palabrasBanco(m.concepto)), plano = sinAcentos(m.concepto).replace(/[^a-z0-9]/g, "");
    const ps = P.filter(p => p.tipo === tipo), dice = p => palabrasBanco(p.quien).some(w => txt.has(w));
    const iguales = ps.filter(p => igual(p.importe, abs));
    iguales.forEach(p => {
      const doc = sinAcentos(p.doc).replace(/[^a-z0-9]/g, ""), conDoc = doc.length >= 3 && plano.includes(doc), nombre = dice(p);
      const dv = Math.abs((deIso(m.fecha) - deIso(p.vence)) / 864e5), antes = m.fecha < sumaDias(p.fecha, -3);
      opciones.push({mi, ids:[p.id], tipo, s:10 + (nombre ? 6 : 0) + (conDoc ? 4 : 0) + (dv <= 10 ? 2 : dv <= 45 ? 1 : 0) - (antes ? 5 : 0), seguro:(nombre || conDoc || iguales.length === 1) && !antes});
    });
    // Un movimiento que paga varias facturas del mismo cliente o proveedor (solo si su nombre sale en el banco)
    if (!iguales.length) { const grupos = {}; ps.forEach(p => (grupos[p.grupo] ||= []).push(p));
      Object.values(grupos).forEach(g => { if (g.length < 2 || !dice(g[0])) return; const xs = g.slice(0, 14);
        for (let a = 0; a < xs.length; a++) for (let b = a + 1; b < xs.length; b++) {
          if (igual(xs[a].importe + xs[b].importe, abs)) opciones.push({mi, ids:[xs[a].id, xs[b].id], tipo, s:9, seguro:true});
          for (let c = b + 1; c < xs.length; c++) if (igual(xs[a].importe + xs[b].importe + xs[c].importe, abs)) opciones.push({mi, ids:[xs[a].id, xs[b].id, xs[c].id], tipo, s:8, seguro:true}); } }); }
  });
  // Cada cobro o pago va con un solo movimiento: primero las parejas más claras
  const usados = new Set();
  opciones.sort((a, b) => b.s - a.s).forEach(o => { const m = movs[o.mi];
    if (o.ids.length === 1 && !m.alternativas.includes(o.ids[0])) m.alternativas.push(o.ids[0]);
    if (m.par || o.ids.some(id => usados.has(id))) return;
    m.par = {tipo:o.tipo, ids:o.ids}; m.ok = m.seguro = o.seguro; o.ids.forEach(id => usados.add(id)); });
}
async function abrirExtracto(nombre, leido){
  if (!leido.movs.length) return avisar("El archivo no trae movimientos.");
  const fs = leido.movs.map(m => m.fecha).sort();
  banco = {nombre, movs:leido.movs, saldo:leido.saldo, saldoFecha:leido.saldoFecha, desde:fs[0], hasta:fs.at(-1)};
  casarExtracto(banco.movs); bancoHecho = null; bancoFiltro2 = banco.movs.some(m => m.par) ? "con" : "todos"; pintar();
  requestAnimationFrame(() => $("#banco-caja")?.scrollIntoView({behavior:"smooth", block:"start"}));
}

/* Extracto de ejemplo (con la empresa de ejemplo): sale de sus cobros y pagos pendientes, más lo que no es de obra */
function extractoEjemplo(){
  const h = hoy(), P = pendientesBanco(), cobros = P.filter(p => p.tipo === "cobro").sort((a, b) => a.vence.localeCompare(b.vence)), pagos = P.filter(p => p.tipo === "pago").sort((a, b) => a.vence.localeCompare(b.vence));
  const dia = (p, n) => { const f = sumaDias(h, -n); return f < p.fecha ? p.fecha > h ? h : p.fecha : f; }, M = [], may = s => sinAcentos(s).toUpperCase();
  cobros.slice(0, 3).forEach((p, i) => M.push([dia(p, 2 + i * 3), i === 2 ? "TRANSFERENCIA RECIBIDA" : `TRANSFERENCIA DE ${may(p.quien)}`, p.importe]));
  const porProv = {}; pagos.forEach(p => (porProv[p.grupo] ||= []).push(p));
  const doble = Object.values(porProv).find(g => g.length >= 2), sueltos = pagos.filter(p => !doble || !doble.slice(0, 2).includes(p));
  sueltos.slice(0, 3).forEach((p, i) => M.push([dia(p, 1 + i * 4), `TRANSF. A ${may(p.quien)}${p.doc ? " " + p.doc : ""}`, -p.importe]));
  if (doble) M.push([dia(doble[1], 6), `TRANSF. A ${may(doble[0].quien)} VARIAS FRAS`, -r2(doble[0].importe + doble[1].importe)]);
  M.push([sumaDias(h, -1), "COMISION MANTENIMIENTO CUENTA", -12], [sumaDias(h, -9), "RECIBO TELEFONIA MOVIL", -86.5], [sumaDias(h, -5), "SEGUROS SOCIALES TGSS", -4380.27], [sumaDias(h, -8), "TRASPASO DESDE CUENTA AHORRO", 3000]);
  M.sort((a, b) => b[0].localeCompare(a[0]));
  const eur = n => n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "."), dmy = f => f.split("-").reverse().join("/");
  let saldo = r2((num(D.ajustes.saldo) || 45000) + sum(M, x => x[2]));
  const filas = M.map(([f, c, i]) => { const fila = `${dmy(f)};${dmy(f)};"${c}";${eur(i)};${eur(saldo)}`; saldo = r2(saldo - i); return fila; });
  return `Cuenta;ES00 0000 0000 0000 0000 0000\nTitular;${D.ajustes.negocio || "Tu empresa"}\n\nFecha operación;Fecha valor;Concepto;Importe;Saldo\n${filas.join("\n")}\n`;
}

/* ----- La caja de Tesorería ----- */
function cajaBanco(){
  if (soloLectura) return "";
  const subir = (texto, sec) => `<label class="${sec ? "btn-sec" : "btn"}">${ico("upload")}${texto}<input type="file" class="sr-only" data-extracto accept=".n43,.q43,.aeb,.txt,.csv,.xlsx,.xls,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"></label>`;
  const medida = `¿Lo quieres automático, sin subir nada? La conexión diaria con tu banco se puede añadir en <a href="#" data-ir="medida">tu programa a medida</a>.`;
  if (!banco) return UI.caja("Cuadrar con el banco", `<p class="sin-m">Sube el extracto que descargas de tu banca online y el programa te dice qué cobros y pagos pendientes ya han pasado por el banco. Lo revisas y los marca de una vez, con la fecha del banco.</p>
      <div class="fila-btns" style="margin-top:12px">${subir("Subir el extracto del banco")}${D.ejemplo ? UI.btn("Probar con un extracto de ejemplo", "extracto-ejemplo", {sec:true}) : ""}</div>`,
    {completo:true, id:"banco-caja", nota:`Vale el fichero Norma 43 (cuaderno 43), CSV o Excel (.xlsx). El extracto se lee en este dispositivo y no se guarda: solo se apuntan las fechas de cobro y de pago que confirmes. ${medida}`});
  const ms = banco.movs.map((m, i) => ({m, i})), con = ms.filter(x => x.m.par && !x.m.hecho), sin = ms.filter(x => !x.m.par && !x.m.hecho), hechos = ms.filter(x => x.m.hecho);
  const ver = bancoFiltro2 === "con" ? con : bancoFiltro2 === "sin" ? sin : ms, elegidos = con.filter(x => x.m.ok);
  const usados = new Set(banco.movs.filter(m => m.par).flatMap(m => m.par.ids));
  const celdaPar = ({m, i}) => {
    if (m.hecho) return `${UI.estado("ok", m.importe > 0 ? "Marcado como cobrado" : "Marcado como pagado")}<span class="sub">${esc(m.hechoTxt || "")}</span>`;
    if (m.par?.ids.length > 1) { const xs = m.par.ids.map(pendientePorId).filter(Boolean); return `<strong>${xs.length} ${m.importe > 0 ? "cobros" : "facturas"} de ${esc(xs[0]?.quien || "")}</strong>${xs.map(p => `<span class="sub">${esc(corto(p.texto.split(" · ").slice(1).join(" · "), 50))} · ${fEur(p.importe)}</span>`).join("")}`; }
    const ops = m.alternativas.map(pendientePorId).filter(p => p && (!usados.has(p.id) || m.par?.ids[0] === p.id));
    if (!ops.length) return `<span class="sub">Sin pareja: puede ser una nómina, una comisión o algo que no está en el programa.</span>`;
    return `<select class="campo campo-tabla" data-ui="extracto-par" data-i="${i}" aria-label="Con qué ${m.importe > 0 ? "cobro" : "pago"} casa">${ops.map(p => `<option value="${p.id}" ${m.par?.ids[0] === p.id ? "selected" : ""}>${esc(corto(p.texto, 52))} · vence ${fFecha(p.vence)}</option>`).join("")}<option value="" ${m.par ? "" : "selected"}>No es ninguno</option></select>${m.par && !m.seguro ? `<span class="sub">Revísalo: ${/^(transferencia|transf|recibo|ingreso|abono)/i.test(m.concepto.trim()) && palabrasBanco(m.concepto).length < 2 ? "el banco no dice de quién es" : "hay otro con el mismo importe o la fecha no cuadra"}.</span>` : ""}`;
  };
  const fila = x => `<div class="banco-fila" role="listitem"><span class="b-chk">${x.m.hecho || !x.m.par ? "" : `<label class="chk"><input type="checkbox" data-ui="extracto-ok" data-i="${x.i}" ${x.m.ok ? "checked" : ""} aria-label="Marcar este movimiento"></label>`}</span>`
    + `<span class="b-fecha">${fFecha(x.m.fecha)}</span><span class="b-txt">${esc(corto(x.m.concepto, 90))}</span><span class="b-imp ${x.m.importe < 0 ? "t-baja" : "t-sube"}">${x.m.importe > 0 ? "+" : ""}${fEur(x.m.importe)}</span><span class="b-par">${celdaPar(x)}</span></div>`;
  const lista = ver.length ? `<div class="banco-lista" role="list"><div class="banco-fila banco-cab" aria-hidden="true"><span></span><span>Fecha</span><span>Concepto del banco</span><span class="b-imp">Importe</span><span>Es…</span></div>${ver.map(fila).join("")}</div>`
    : `<p class="vacio-msg">${bancoFiltro2 === "con" ? "No queda nada por marcar." : "Nada aquí."}</p>`;
  const nC = elegidos.filter(x => x.m.importe > 0).reduce((n, x) => n + x.m.par.ids.length, 0), nP = elegidos.filter(x => x.m.importe < 0).reduce((n, x) => n + x.m.par.ids.length, 0);
  const saldo = banco.saldo != null ? `<p class="sin-m">Saldo según el extracto el ${fFecha(banco.saldoFecha)}: <strong>${fEur(banco.saldo)}</strong>${String(D.ajustes.saldo).trim() !== "" ? ` (en el programa tienes ${fEur(num(D.ajustes.saldo))})` : ""}.${esDueno() && r2(num(D.ajustes.saldo)) !== banco.saldo ? ` <button class="btn-sec btn-peq" type="button" data-accion="extracto-saldo">Usar como saldo de hoy</button>` : ""}</p>` : "";
  const hecho = bancoHecho ? `<div class="aviso-ok"><p class="sin-m">${ico("circle-check")}${esc(bancoHecho.texto)}</p><button class="btn-sec btn-peq" type="button" data-accion="extracto-deshacer">Deshacer</button></div>` : "";
  return UI.caja("Cuadrar con el banco", hecho
      + `<p class="sin-m"><strong>${esc(banco.nombre)}</strong> · del ${fFecha(banco.desde)} al ${fFecha(banco.hasta)} · ${pl(banco.movs.length, "movimiento")}. ${con.length ? `El programa ha encontrado <strong>${pl(con.length, "movimiento")}</strong> que ${con.length === 1 ? "casa" : "casan"} con cobros o pagos pendientes: revísalos y márcalos.` : hechos.length ? "Ya has marcado todo lo que casaba." : "Ningún movimiento casa con un cobro o un pago pendiente del programa."}</p>`
      + saldo
      + `<div class="fila-btns" style="justify-content:flex-start;margin:12px 0 6px">${UI.tabs([["con",`Casan (${con.length})`],["sin",`Sin pareja (${sin.length})`],["todos",`Todos (${banco.movs.length})`]], bancoFiltro2, "extracto-filtro").replace('class="subnav"', 'class="subnav" style="margin:0"')}</div>`
      + lista
      + `<div class="fila-btns" style="margin-top:12px">${elegidos.length ? UI.btn(`Marcar ${[nC ? pl(nC, "cobro") : "", nP ? pl(nP, "pago") : ""].filter(Boolean).join(" y ")}`, "extracto-marcar", {icono:"check"}) : ""}${subir("Subir otro extracto", true)}${UI.btn("Cerrar el extracto", "extracto-cerrar", {sec:true})}</div>`,
    {completo:true, id:"banco-caja", nota:`Casa cada movimiento con un cobro o un pago pendiente del mismo importe (o con varias facturas del mismo cliente o proveedor que suman lo mismo) y mira el nombre y la fecha. Revisa antes de marcar: un mismo importe puede ser de otra cosa. El extracto no se guarda. ${medida}`});
}
async function marcarExtracto(){
  const xs = banco.movs.filter(m => m.par && m.ok && !m.hecho); if (!xs.length) return;
  const nC = xs.filter(m => m.importe > 0).reduce((n, m) => n + m.par.ids.length, 0), nP = xs.filter(m => m.importe < 0).reduce((n, m) => n + m.par.ids.length, 0);
  const txt = [nC ? `${pl(nC, "cobro")} como ${nC === 1 ? "cobrado" : "cobrados"}` : "", nP ? `${pl(nP, "pago")} como ${nP === 1 ? "pagado" : "pagados"}` : ""].filter(Boolean).join(" y ");
  if (!await confirmar(`Se marcarán ${txt}, con la fecha de cada movimiento del banco. ¿Seguimos?`)) return;
  const cambios = [];
  xs.forEach(m => { m.hechoTxt = m.par.ids.map(pendientePorId).filter(Boolean).map(p => p.texto).join(" + ");
    m.par.ids.forEach(id => { const f = porId(D.facturas, id), c = porId(D.costes, id);
      if (f && !f.cobrado) { cambios.push({col:"facturas", id, campo:"cobrado", antes:f.cobrado}); f.cobrado = m.fecha; }
      if (c && !c.pagado) { cambios.push({col:"costes", id, campo:"pagado", antes:c.pagado}); c.pagado = m.fecha; } });
    m.hecho = true; });
  bancoHecho = {cambios, movs:xs, texto:`Hecho: has marcado ${[nC ? pl(nC, "cobro") : "", nP ? pl(nP, "pago") : ""].filter(Boolean).join(" y ")} con la fecha del banco.`};
  guardar(); pintar();
}
function deshacerExtracto(){
  if (!bancoHecho) return;
  bancoHecho.cambios.forEach(x => { const o = porId(D[x.col], x.id); if (o) o[x.campo] = x.antes; });
  bancoHecho.movs.forEach(m => { m.hecho = false; m.hechoTxt = ""; });
  bancoHecho = null; guardar(); pintar();
}
document.addEventListener("change", async e => { const el = e.target; if (!el.dataset || el.dataset.extracto === undefined || !el.files?.[0]) return;
  const file = el.files[0]; el.value = "";
  try { await abrirExtracto(file.name, await leerExtracto(file)); }
  catch(err) { avisar(err?.mio ? err.message : SIN_COLUMNAS); }
});
