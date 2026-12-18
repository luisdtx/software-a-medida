/* ===== Conectar el TPV e importar sus informes ===== */
let imp = {modo:"articulos", texto:"", tabla:null, cols:{}, mes:null, mapa:{}, hecho:""};
const SINONIMOS = {bocata:"bocadillo", bocatas:"bocadillo", racion:"racion", rac:"racion", cafe:"cafe", cana:"caña", refresco:"refresco"};
const normNombre = s => normTxt(s).split(" ").map(w => SINONIMOS[w] || w).join(" ");
/** Lee una tabla pegada desde Excel (tabuladores) o un CSV (; o ,) */
function parseTabla(t){
  const lineas = String(t || "").replace(/\r/g, "").split("\n").filter(l => l.trim());
  if (lineas.length < 2) return null;
  const cuenta = c => (lineas[0].split(c).length - 1);
  const sep = ["\t", ";", ","].sort((a,b) => cuenta(b) - cuenta(a))[0];
  if (!cuenta(sep)) return null;
  const partir = l => { const out = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur.trim()); cur = ""; } else cur += ch; } out.push(cur.trim()); return out; };
  const filas = lineas.map(partir);
  const esNum = c => /^-?[\d.,\s€%]+$/.test(c) && /\d/.test(c);
  const cab = filas[0].filter(c => c && !esNum(c)).length >= Math.ceil(filas[0].length / 2) ? filas.shift() : filas[0].map((_, k) => `Columna ${k + 1}`);
  return {cab, filas:filas.filter(f => f.some(c => c))};
}
const COLS = {
  articulos:[["nombre","Artículo",/art[ií]culo|producto|descrip|nombre|plato|concepto/i, true],["unidades","Unidades vendidas",/unid|cant|uds|vendid|n[uú]m|qty/i, true],["importe","Importe (opcional)",/importe|total|venta|bruto/i, false]],
  dias:[["fecha","Fecha",/fecha|d[ií]a|date/i, true],["total","Total vendido",/total|venta|importe|bruto/i, true],["delivery","Delivery (opcional)",/deliver|reparto|domicil|glovo|uber|just/i, false],["efectivo","Efectivo (opcional)",/efect|cash|metal/i, false],["tarjeta","Tarjeta (opcional)",/tarj|card|dat[aá]fono/i, false],["comensales","Comensales (opcional)",/comens|pax|cubierto|cliente/i, false]]
};
function adivinarCols(){
  const t = imp.tabla; imp.cols = {};
  COLS[imp.modo].forEach(([k,, re, oblig], j) => { const i = t.cab.findIndex((c, n) => re.test(c) && !Object.values(imp.cols).includes(n)); imp.cols[k] = i >= 0 ? i : (oblig && j < t.cab.length ? j : -1); });
}
function fechaDe(s){
  const t = String(s || "").trim(); let m;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t))) return `${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}`;
  if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(t))) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
  return null;
}
/** Artículos del informe, sumados por nombre, con el plato que les corresponde */
function articulosImp(){
  const t = imp.tabla, c = imp.cols, out = {};
  t.filas.forEach(f => { const n = String(f[c.nombre] ?? "").trim(); if (!n || /^total/i.test(n)) return; const k = normNombre(n);
    (out[k] ||= {nombre:n, unidades:0, importe:0}); out[k].unidades += num(f[c.unidades]); if (c.importe >= 0) out[k].importe += num(f[c.importe]); });
  return Object.entries(out).map(([k, a]) => {
    if (!(k in imp.mapa)) { const rec = D.ajustes.tpvMapa?.[k]; const p = rec !== undefined ? rec : (D.platos.map(x => ({x, s:parecido(normNombre(a.nombre), normNombre(x.nombre))})).filter(o => o.s >= .6).sort((a,b) => b.s - a.s)[0]?.x.id || ""); imp.mapa[k] = p && (porId(D.platos, p) || p === "__nuevo") ? p : ""; }
    return {k, ...a, plato:imp.mapa[k]};
  }).sort((a,b) => b.unidades - a.unidades);
}
function ejemploInforme(modo){
  if (modo === "dias") {
    const vs = [...D.ventas].sort((a,b) => b.fecha.localeCompare(a.fecha)).slice(0, 7).reverse();
    return "Fecha;Total ventas;Delivery;Efectivo;Tarjeta;Comensales\n" + (vs.length ? vs : [{fecha:sumaDias(hoy(), -1), comida:1100, cena:0, delivery:0, efectivo:300, tarjeta:800, comensales:70}]).map(v => `${fFecha(v.fecha).replace(/\/(\d\d)$/, "/20$1")};${ec2(totalV(v))};${ec2(v.delivery)};${ec2(v.efectivo)};${ec2(v.tarjeta)};${num(v.comensales)}`).join("\n");
  }
  const m = mesMas(mesActual(), -1), alias = {"Patatas bravas":"BRAVAS","Ración de calamares":"RACION CALAMARES","Croquetas caseras de jamón":"CROQUETAS JAMON","Ensalada mixta":"ENSALADA MIXTA","Ración de tortilla de patata":"TORTILLA RACION","Huevos rotos con jamón":"HUEVOS ROTOS JAMON","Bocadillo de calamares":"BOCATA CALAMARES","Bocadillo de jamón y tomate":"BOCATA JAMON","Entrecot a la brasa con patatas":"ENTRECOT","Merluza a la romana":"MERLUZA ROMANA","Pollo al ajillo":"POLLO AJILLO","Tarta de queso casera":"TARTA QUESO","Caña de cerveza":"CAÑA","Refresco":"REFRESCO","Copa de vino tinto":"COPA VINO TINTO","Café con leche":"CAFE C/LECHE"};
  const filas = D.platos.map(p => { const u = num(p.vendidas?.[m]) || 50; return `${alias[p.nombre] || p.nombre.toUpperCase()};${u};${ec2(u * num(p.precio))}`; });
  return "Artículo;Unidades;Importe\n" + [...filas, "AGUA 50 CL;610;915,00", "TOTAL;;"].join("\n");
}
MOD.conectar = {
  render(){
    const tpv = TPVS.find(t => t[0] === D.ajustes.tpv);
    const estadoTpv = !tpv ? "Elige tu TPV y te decimos cómo conectarlo."
      : tpv[2] === true ? `<strong>${esc(tpv[1])} permite conexión directa.</strong> En tu programa a medida la dejamos configurada nosotros con tu clave de acceso: las ventas por plato y los cierres de caja entran solos cada noche, sin que hagas nada. En la prueba gratis usa la importación o la foto del ticket de cierre.`
      : tpv[2] === null ? `<strong>Comprobamos con ${esc(tpv[1])} si permite conexión directa</strong> antes de ponerte tu programa. Mientras, cualquier TPV saca el informe de ventas por artículo y el de cierres: impórtalos aquí abajo, o haz una foto al ticket de cierre.`
      : `<strong>Tu caja solo guarda importes, no lo que se ha pedido.</strong> El programa funciona igual con lo que tienes:</p><ul class="texto-tpv">
          <li>Cada noche, foto al ticket de cierre (o apunta el total): ventas, caja y tesorería al día.</li>
          <li>El coste real de la materia prima sale de las compras y del recuento de inventario: no necesita saber qué platos se vendieron.</li>
          <li>Para saber qué platos te dejan más dinero (ingeniería de menú), apunta una vez al mes cuántas raciones calculas de cada plato. Basta con una estimación.</li></ul>
          <p class="texto-tpv">Si quieres el desglose sin esfuerzo, un TPV en tablet que marque cada plato cuesta poco o nada al mes, y el programa lo lee solo. Te ayudamos a elegirlo.`;
    if (!imp.mes) imp.mes = mesMas(mesActual(), -1);
    let paso = "";
    if (imp.tabla) {
      const t = imp.tabla, selCol = (k, etq) => `<div class="fcampo"><label>${etq}</label><select class="campo" data-ui="imp-col" data-k="${k}"><option value="-1">—</option>${t.cab.map((c, i) => `<option value="${i}" ${i === imp.cols[k] ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>`;
      paso = `<p class="caja-tit" style="margin-top:18px">Qué hay en cada columna</p><div class="form-g">${COLS[imp.modo].map(([k, etq]) => selCol(k, etq)).join("")}${imp.modo === "articulos" ? `<div class="fcampo"><label>Mes de estas ventas</label><select class="campo" data-ui="imp-mes">${[0,1,2,3,4,5].map(k => mesMas(mesActual(), -k)).map(m => `<option value="${m}" ${m === imp.mes ? "selected" : ""}>${mesAnio(m)}</option>`).join("")}</select></div>` : ""}</div>`;
      if (imp.modo === "articulos" && imp.cols.nombre >= 0 && imp.cols.unidades >= 0) {
        const arts = articulosImp(), sinPlato = arts.filter(a => !a.plato).length;
        const ops = sel => `<option value="" ${!sel ? "selected" : ""}>No es de la carta (no importar)</option><option value="__nuevo" ${sel === "__nuevo" ? "selected" : ""}>Crear plato nuevo</option>${D.platos.map(p => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(p.nombre)}</option>`).join("")}`;
        paso += `<p class="caja-tit" style="margin-top:18px">${arts.length} artículos: ${arts.length - sinPlato} emparejados con tu carta${sinPlato ? `, ${sinPlato} sin emparejar` : ""}</p>`
          + UI.tabla([{t:"En tu TPV"},{t:"Unidades", num:true},{t:"Es este plato"}], arts.map(a => [esc(a.nombre), fNum(a.unidades, 0), `<select class="campo campo-tabla" data-ui="imp-map" data-k="${esc(a.k)}">${ops(a.plato)}</select>`]))
          + `<div class="form-pie"><p class="caja-nota sin-m" style="margin-right:auto">El programa recuerda cómo se llama cada plato en tu TPV: la próxima vez se empareja solo.</p>${UI.btn(`Importar ventas de ${nombreMes(imp.mes).toLowerCase()}`, "imp-guardar")}</div>`;
      }
      if (imp.modo === "dias" && imp.cols.fecha >= 0 && imp.cols.total >= 0) {
        const ok = t.filas.filter(f => fechaDe(f[imp.cols.fecha]) && num(f[imp.cols.total]) > 0);
        paso += `<p class="caja-nota">${ok.length} días con fecha y total. Los días que ya tengas apuntados se sustituyen.</p><div class="form-pie">${UI.btn(`Importar ${ok.length} cierres`, "imp-guardar")}</div>`;
      }
    }
    return UI.cabecera("Conectar e importar", "Conectar e importar", "Para que no tengas que teclear: conecta tu TPV, importa sus informes o haz fotos a los papeles.", "")
      + `<div class="bloques">`
      + UI.caja("Tu TPV", `<div class="form-g" style="grid-template-columns:minmax(0,320px)"><div class="fcampo"><label>¿Qué TPV o caja usas?</label><select class="campo" data-b="ajustes::tpv" data-t="txt" data-r="1"><option value="">Elige…</option>${TPVS.map(([v,t]) => `<option value="${v}" ${v === D.ajustes.tpv ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div></div><p class="texto-tpv">${estadoTpv}</p>`, {completo:true})
      + UI.caja("Sin teclear", `<ul class="vias">
          <li>${ico("camera")}<div><p class="av-tit">Foto del ticket de cierre</p><p class="av-det">Cada noche, una foto al informe Z de tu caja: ventas, efectivo, tarjeta y comensales.</p><a href="#" data-ir="ventas">Ir a Ventas y caja</a></div></li>
          <li>${ico("camera")}<div><p class="av-tit">Foto del albarán</p><p class="av-det">Al recibir la mercancía: el programa lee cada línea, actualiza los precios y te avisa si te cobran de más.</p><a href="#" data-ir="compras">Ir a Compras</a></div></li>
          <li>${ico("upload")}<div><p class="av-tit">Informe de tu TPV</p><p class="av-det">Las ventas por plato de un mes, o los cierres de muchos días de golpe (para cargar tu historia).</p></div></li></ul>`, {completo:true})
      + UI.caja("Importar un informe de tu TPV", `<div class="form-g" style="grid-template-columns:minmax(0,320px) 1fr"><div class="fcampo"><label>Qué vas a importar</label><select class="campo" data-ui="imp-modo"><option value="articulos" ${imp.modo === "articulos" ? "selected" : ""}>Ventas por artículo de un mes</option><option value="dias" ${imp.modo === "dias" ? "selected" : ""}>Cierres de caja de varios días</option></select></div></div>
          <p class="caja-nota">En tu TPV, saca el informe ${imp.modo === "articulos" ? "de ventas por artículo (o por producto) del mes" : "de ventas por día"}. Ábrelo en Excel, selecciona la tabla, cópiala y pégala aquí. También vale un archivo CSV.</p>
          <textarea class="campo area" data-imp-texto rows="6" placeholder="Pega aquí la tabla">${esc(imp.texto)}</textarea>
          <div class="fila-btns"><label class="btn-sec btn-peq">${ico("file-spreadsheet")}Elegir archivo CSV<input type="file" accept=".csv,.txt,text/csv,text/plain" data-imp-file class="sr-only"></label>${UI.btn("Leer la tabla", "imp-leer", {sec:true})}<button class="enlace-btn" type="button" data-accion="imp-ejemplo">Probar con un informe de ejemplo</button></div>
          ${imp.hecho ? `<p class="nota-ok">${esc(imp.hecho)}</p>` : ""}${paso}`, {completo:true})
      + `</div>`;
  },
  ui(el){
    const u = el.dataset.ui;
    if (u === "imp-modo") { imp = {modo:el.value, texto:"", tabla:null, cols:{}, mes:imp.mes, mapa:{}, hecho:""}; pintar(); }
    if (u === "imp-col") { imp.cols[el.dataset.k] = +el.value; imp.mapa = {}; pintar(); }
    if (u === "imp-mes") { imp.mes = el.value; pintar(); }
    if (u === "imp-map") { imp.mapa[el.dataset.k] = el.value; repintar(); }
  },
  acciones:{
    "imp-leer"(){ const t = parseTabla(imp.texto); if (!t) return avisar("No encuentro una tabla. Copia desde Excel varias filas con sus columnas (o un CSV separado por punto y coma)."); imp.tabla = t; imp.mapa = {}; imp.hecho = ""; adivinarCols(); pintar(); },
    "imp-ejemplo"(){ imp.texto = ejemploInforme(imp.modo); MOD.conectar.acciones["imp-leer"](); },
    "imp-guardar"(){
      if (imp.modo === "articulos") {
        const arts = articulosImp(), m = imp.mes, nuevos = [];
        (D.ajustes.tpvMapa ||= {});
        const suma = {};
        arts.forEach(a => {
          D.ajustes.tpvMapa[a.k] = a.plato === "__nuevo" ? "" : a.plato;
          if (a.plato === "__nuevo") { const pr = a.unidades && a.importe ? Math.round(a.importe / a.unidades * 20) / 20 : ""; const p = {id:uid(), nombre:a.nombre.charAt(0) + a.nombre.slice(1).toLowerCase(), categoria:"Raciones", precio:pr, lineas:[], vendidas:{}}; D.platos.push(p); D.ajustes.tpvMapa[a.k] = p.id; nuevos.push(p.nombre); suma[p.id] = (suma[p.id] || 0) + a.unidades; }
          else if (a.plato) suma[a.plato] = (suma[a.plato] || 0) + a.unidades;
        });
        Object.entries(suma).forEach(([id, u]) => { const p = porId(D.platos, id); if (p) (p.vendidas ||= {})[m] = Math.round(u); });
        imp = {modo:"articulos", texto:"", tabla:null, cols:{}, mes:m, mapa:{}, hecho:`Importadas las ventas de ${Object.keys(suma).length} platos en ${nombreMes(m).toLowerCase()}.${nuevos.length ? ` Platos nuevos: ${nuevos.join(", ")} (ponles su receta en Escandallos).` : ""}`};
      } else {
        const c = imp.cols; let n = 0;
        imp.tabla.filas.forEach(f => { const fe = fechaDe(f[c.fecha]), tot = num(f[c.total]); if (!fe || !(tot > 0) || fe > hoy()) return;
          const del = c.delivery >= 0 ? num(f[c.delivery]) : 0;
          const reg = {fecha:fe, comida:Math.max(tot - del, 0), cena:0, delivery:del, turnoUnico:true, efectivo:c.efectivo >= 0 ? num(f[c.efectivo]) : 0, tarjeta:c.tarjeta >= 0 ? num(f[c.tarjeta]) : 0, comensales:c.comensales >= 0 ? num(f[c.comensales]) : 0};
          if (!(reg.efectivo + reg.tarjeta)) reg.tarjeta = reg.comida;
          const ex = D.ventas.find(v => v.fecha === fe); if (ex) Object.assign(ex, reg); else D.ventas.push({id:uid(), ...reg}); n++; });
        imp = {modo:"dias", texto:"", tabla:null, cols:{}, mes:imp.mes, mapa:{}, hecho:`Importados ${n} cierres de caja.`};
      }
      guardar(); pintar();
    }
  }
};
document.addEventListener("input", e => { if (e.target.dataset?.impTexto !== undefined) imp.texto = e.target.value; });
document.addEventListener("change", e => {
  const el = e.target; if (el.dataset?.impFile === undefined || !el.files?.[0]) return;
  const r = new FileReader(); r.onload = () => { imp.texto = String(r.result || ""); MOD.conectar.acciones["imp-leer"](); }; r.readAsText(el.files[0], "utf-8"); el.value = "";
});
