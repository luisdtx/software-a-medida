/* ===== Importar: presupuestos BC3 (Presto, Arquímedes, TCQ…) ===== */
let bc3 = null;
REINICIAR.push(() => { bc3 = null; });
const CP850 = {0x80:"Ç",0x81:"ü",0x82:"é",0x83:"â",0x84:"ä",0x85:"à",0x87:"ç",0x88:"ê",0x8A:"è",0x8B:"ï",0x8C:"î",0x90:"É",0x93:"ô",0x94:"ö",0x95:"ò",0x96:"û",0x97:"ù",0xA0:"á",0xA1:"í",0xA2:"ó",0xA3:"ú",0xA4:"ñ",0xA5:"Ñ",0xA6:"ª",0xA7:"º",0xB5:"Á",0xD6:"Í",0xE0:"Ó",0xE9:"Ú",0xF8:"°"};
function textoBC3(buf){
  const b = new Uint8Array(buf), cab = new TextDecoder("windows-1252").decode(b.slice(0, 400));
  if (/\|\s*850\s*\|/.test(cab) || /\|850\b/.test(cab)) return Array.from(b, c => c < 128 ? String.fromCharCode(c) : (CP850[c] || "?")).join("");
  return new TextDecoder("windows-1252").decode(b);
}
/* Lee un BC3 (FIEBDC-3): conceptos (~C), descomposiciones (~D) y mediciones (~M) */
function leerBC3(txt){
  const regs = txt.replace(/\r/g, "").split(/\n?~/).map(r => r.replace(/\n/g, " ")).filter(Boolean);
  const C = {}, Dd = {}, M = {}, limpio = c => String(c || "").trim().replace(/#+$/, "");
  let raiz = null;
  regs.forEach(r => { const f = r.split("|"), t = f[0];
    if (t === "C") { const codes = (f[1] || "").split("\\").filter(Boolean); const precio = num(String(f[4] || "").split("\\")[0].replace(",", ".")), tipo = String(f[6] || "").trim();
      codes.forEach(cd => { const k = limpio(cd); C[k] = {code:k, ud:(f[2] || "").trim(), resumen:(f[3] || "").trim(), precio, tipo, cap:/#$/.test(cd.trim())}; if (/##$/.test(cd.trim())) raiz = k; }); }
    if (t === "D") { const p = limpio(f[1]), xs = (f[2] || "").split("\\"), hijos = [];
      for (let i = 0; i + 2 < xs.length + 1; i += 3) { if (!xs[i]) continue; hijos.push({h:limpio(xs[i]), factor:xs[i+1] === "" || xs[i+1] == null ? 1 : num(xs[i+1].replace(",", ".")), rend:xs[i+2] === "" || xs[i+2] == null ? 1 : num(xs[i+2].replace(",", "."))}); }
      Dd[p] = hijos; }
    if (t === "M") { const ph = (f[1] || "").split("\\").map(limpio), k = ph.length > 1 ? ph[0] + "\\" + ph[1] : ph[0]; M[k] = num(String(f[3] || "").replace(",", ".")); }
  });
  if (!raiz) raiz = Object.keys(Dd).find(k => !Object.values(Dd).some(hs => hs.some(x => x.h === k)));
  const caps = [], partidas = [];
  const coste = code => { const ks = {mo:0, mat:0, maq:0, sub:0}; let tiene = false;
    (Dd[code] || []).forEach(x => { const c = C[x.h]; if (!c || x.h.startsWith("%")) return; tiene = true; const imp = x.factor * x.rend * c.precio;
      if (c.tipo === "1") ks.mo += imp; else if (c.tipo === "2") ks.maq += imp; else if (c.tipo === "3") ks.mat += imp; else ks.sub += imp; });
    return tiene ? ks : null; };
  const recorre = (code, nombreCap) => (Dd[code] || []).forEach(x => { const c = C[x.h]; if (!c) return;
    if (c.cap || (Dd[x.h] || []).some(y => C[y.h]?.cap)) { const n = nombreCap ? `${nombreCap} · ${c.resumen}` : c.resumen; if (!caps.includes(n)) caps.push(n); recorre(x.h, n); return; }
    if (!nombreCap) return;
    const med = M[code + "\\" + x.h] ?? M[x.h] ?? x.rend * x.factor;
    partidas.push({cap:nombreCap, codigo:x.h, desc:c.resumen, ud:c.ud, med:Math.round(med * 1000) / 1000, precio:c.precio, coste:coste(x.h)}); });
  if (raiz) recorre(raiz, "");
  return {titulo:C[raiz]?.resumen || "Presupuesto importado", caps, partidas, total:sum(partidas, p => p.med * p.precio), conCoste:partidas.filter(p => p.coste).length};
}
const BC3_EJEMPLO = `~V|SOFT S.A.|FIEBDC-3/2020|Ejemplo|1|ANSI|
~C|OBRA##||Reforma de vivienda (ejemplo)|0||0|
~C|01#||Demoliciones|0||0|
~C|02#||Albañilería|0||0|
~C|01.01|m2|Demolición de tabiquería de ladrillo|17.80||0|
~C|02.01|m2|Tabique de ladrillo hueco doble|41.50||0|
~C|MO.OF|h|Oficial 1ª construcción|24.00||1|
~C|MO.PE|h|Peón ordinario|19.00||1|
~C|MQ.MART|h|Martillo eléctrico|3.50||2|
~C|MT.LHD|ud|Ladrillo hueco doble|0.28||3|
~C|MT.MOR|m3|Mortero de cemento|85.00||3|
~D|OBRA##|01#\\1\\1\\02#\\1\\1\\|
~D|01#|01.01\\1\\1\\|
~D|02#|02.01\\1\\1\\|
~D|01.01|MO.PE\\1\\0.45\\MQ.MART\\1\\0.3\\|
~D|02.01|MO.OF\\1\\0.55\\MO.PE\\1\\0.3\\MT.LHD\\1\\33\\MT.MOR\\1\\0.012\\|
~M|01#\\01.01|1\\|86|
~M|02#\\02.01|1\\|64|
`;
MOD.conectar = {
  render(){
    const r = bc3, resumen = r ? `<p><strong>${esc(r.titulo)}</strong>: ${r.caps.length} capítulos, ${r.partidas.length} partidas, ${fEur(r.total)} de presupuesto de ejecución material. ${r.conCoste ? `${r.conCoste} partidas traen su coste descompuesto (mano de obra, materiales, maquinaria).` : "Las partidas no traen descomposición: tendrás que poner su coste."}</p>
      ${UI.tabla([{t:"Capítulo"},{t:"Partida"},{t:"Ud."},{t:"Medición", num:true},{t:"Precio", num:true},{t:"Coste descompuesto", num:true}], r.partidas.slice(0, 12).map(p => [esc(corto(p.cap, 30)), esc(corto(p.desc, 44)), esc(p.ud), fNum(p.med, 2), fEur(p.precio), p.coste ? fEur(p.coste.mo + p.coste.mat + p.coste.maq + p.coste.sub) : "—"]))}
      ${r.partidas.length > 12 ? `<p class="caja-nota">Y ${r.partidas.length - 12} partidas más.</p>` : ""}
      <div class="fila-btns" style="margin-top:12px">${UI.btn("Crear una obra con este presupuesto", "bc3-obra", {icono:"hard-hat"})}${UI.btn("Crear un presupuesto mío", "bc3-presu", {icono:"file-text", sec:true})}${UI.btn("Descartar", "bc3-quitar", {sec:true})}</div>` : "";
    return UI.cabecera("Importar datos", "Importar datos", "Trae los presupuestos que ya tienes en Presto, Arquímedes o cualquier programa que exporte en BC3, sin volver a teclearlos.")
      + `<div class="bloques">`
      + UI.caja("Presupuesto en formato BC3", `<p>El formato BC3 (FIEBDC-3) es el estándar de los presupuestos de construcción en España: lo exportan Presto, Arquímedes, TCQ y la mayoría de programas de mediciones, y es el que suelen dar los proyectos y las licitaciones públicas.</p>
          <div class="fila-btns" style="margin-top:12px"><label class="btn" style="cursor:pointer">${ico("upload")}Elegir archivo .bc3<input type="file" accept=".bc3,.BC3,text/plain" data-bc3 hidden></label>${UI.btn("Probar con un BC3 de ejemplo", "bc3-ejemplo", {sec:true})}</div>
          <p id="bc3-msg" class="caja-nota"></p>${resumen}`,
          {completo:true, nota:"«Crear una obra» la pone en marcha con los precios del presupuesto (por ejemplo, el de una licitación que has ganado) y su coste descompuesto, para seguir lo gastado frente a lo previsto. «Crear un presupuesto mío» usa los costes y calcula el precio con tus porcentajes."})
      + UI.caja("¿Usas otros programas?", `<ul class="texto-tpv"><li><strong>Excel:</strong> tus listados de obras, clientes, trabajadores o precios se cargan al poner en marcha tu programa a medida.</li>
          <li><strong>Partes desde el móvil:</strong> ya los tienes en Personal. Cada trabajador apunta sus horas desde su móvil, con la obra y el capítulo, y llegan solos a Partes de horas. En tu programa a medida se puede añadir el fichaje con ubicación.</li>
          <li><strong>Albaranes con foto:</strong> ya los tienes en Compras y pagos. El albarán o la factura se lee con una foto y se carga a su obra y a su capítulo.</li>
          <li><strong>Banco:</strong> los cobros y pagos se pueden conciliar con tus movimientos bancarios.</li></ul>`, {completo:true})
      + `</div>`;
  },
  acciones:{
    "bc3-ejemplo"(){ bc3 = leerBC3(BC3_EJEMPLO); pintar(); },
    "bc3-quitar"(){ bc3 = null; pintar(); },
    "bc3-obra"(){ const r = bc3, caps = {}, n = D.obras.length + 1;
      const o = {id:uid(), codigo:`O-${hoy().slice(2,4)}-${String(n + 20).padStart(3, "0")}`, nombre:r.titulo, cliente:"", direccion:"", tipo:"Obra nueva", estado:"preparacion", inicio:hoy(), fin:sumaDias(hoy(), 120), finReal:"", cobro:"certificaciones", retencion:num(D.ajustes.retencion), jefe:"", equipo:[], fases:[], docs:{}, nota:"Importada de un BC3", capitulos:[], partidas:[]};
      r.partidas.forEach(p => { if (!caps[p.cap]) { caps[p.cap] = {id:uid(), nombre:p.cap}; o.capitulos.push(caps[p.cap]); }
        const k = p.coste || {mo:"", mat:"", maq:"", sub:""}; o.partidas.push({id:uid(), cap:caps[p.cap].id, codigo:p.codigo, desc:p.desc, ud:p.ud, med:p.med, pv:p.precio, mo:k.mo && Math.round(k.mo * 100) / 100, mat:k.mat && Math.round(k.mat * 100) / 100, maq:k.maq && Math.round(k.maq * 100) / 100, sub:k.sub && Math.round(k.sub * 100) / 100, av:0}); });
      D.obras.push(o); bc3 = null; guardar(); obraSel = o.id; obraTab = "partidas"; ir("obras"); },
    "bc3-presu"(){ const r = bc3, a = D.ajustes, n = D.presupuestos.length + 1;
      const p = {id:uid(), codigo:`P-${hoy().slice(2,4)}-${String(n + 30).padStart(3, "0")}`, cliente:"", nombre:r.titulo, fecha:hoy(), tipo:"Reforma integral", estado:"borrador", ci:num(a.ci), gg:num(a.gg), bi:num(a.bi), iva:num(a.iva), validez:30, motivo:"", obra:"", nota:"Importado de un BC3",
        lineas:r.partidas.map(x => { const k = x.coste || {mo:0, mat:0, maq:0, sub:x.precio}; return {id:uid(), cap:x.cap, codigo:x.codigo, desc:x.desc, ud:x.ud, med:x.med, mo:Math.round(k.mo * 100) / 100, mat:Math.round(k.mat * 100) / 100, maq:Math.round(k.maq * 100) / 100, sub:Math.round(k.sub * 100) / 100}; })};
      D.presupuestos.push(p); bc3 = null; guardar(); presuSel = p.id; ir("presupuestos"); }
  }
};
document.addEventListener("change", e => {
  const el = e.target; if (!el.dataset || el.dataset.bc3 === undefined || !el.files?.[0]) return;
  const f = el.files[0], fr = new FileReader();
  fr.onload = () => { try { const r = leerBC3(textoBC3(fr.result)); if (!r.partidas.length) { $("#bc3-msg").textContent = "No he encontrado partidas en ese archivo. ¿Es un BC3 de presupuesto?"; return; } bc3 = r; pintar(); }
    catch(err) { $("#bc3-msg").textContent = "No he podido leer el archivo. Prueba a exportarlo de nuevo en formato FIEBDC-3."; } };
  fr.readAsArrayBuffer(f);
});
