from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="movimientos">
    <form class="bloque alta" id="f-mov" autocomplete="off">
      <h2>Entra o sale material</h2>
      <p class="intro">Cuando llega un pedido o cuando montas una pieza en un coche.</p>
      <div class="selector" role="group" aria-label="Tipo de movimiento">
        <button type="button" data-tipo-mov="salida" aria-pressed="true">Sale (lo monto en un coche)</button>
        <button type="button" data-tipo-mov="entrada" aria-pressed="false">Entra (llega del proveedor)</button>
      </div>
      <div class="grid-campos">
        <div><label for="m-fecha">Fecha</label><input class="campo" type="date" id="m-fecha" required></div>
        <div style="grid-column:span 2"><label for="m-item">Pieza</label><select class="campo" id="m-item" data-selitems></select></div>
        <div><label for="m-cant">Cantidad</label><input class="campo dcha num" id="m-cant" inputmode="decimal" placeholder="1"></div>
        <div><label for="m-nota">Matrícula o albarán</label><input class="campo" id="m-nota" placeholder="Opcional"></div>
      </div>
      <div class="alta-pie"><p id="m-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar</button></div>
    </form>
    <div class="bloque">
      <h2>Últimos movimientos</h2>
      <div class="scroll"><table class="tabla" style="min-width:600px"><thead><tr><th>Fecha</th><th>Pieza</th><th class="dcha">Cantidad</th><th>Matrícula o albarán</th><th class="dcha">Queda</th><th></th></tr></thead><tbody id="cuerpo-mov"></tbody></table></div>
    </div>
  </section>

  <section class="vista" data-vista="decidir" hidden>
    <div class="bloque">
      <div class="destacado" id="hero" aria-live="polite"></div>
      <div class="kpis" id="kpis"></div>
      <h3 class="sub">Qué pedir y a quién</h3>
      <div id="pedidos"></div>
      <h3 class="sub">Dinero parado en la estantería</h3>
      <p class="nota" style="margin-top:0">Piezas que no has montado en ningún coche en los últimos <input class="campo s dcha num" id="dias-parado" inputmode="numeric" aria-label="Días sin moverse"> días.</p>
      <div class="scroll"><table class="tabla" style="min-width:560px"><thead><tr><th>Pieza</th><th>Última salida</th><th class="dcha">Unidades</th><th class="dcha">Dinero parado</th></tr></thead><tbody id="parados"></tbody></table></div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> cada salida y cada entrada la apuntas tú, y el pedido lo haces copiando el texto. En tu programa a medida la salida se descuenta sola al cerrar la orden de trabajo, la entrada se carga del albarán del proveedor con una foto y el pedido se envía desde el programa. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="almacen" hidden>
    <div class="bloque">
      <div class="cab-tabla"><h2>Tu almacén</h2><label class="periodo">Familia <select class="campo" id="filtro-cat"></select></label></div>
      <p class="intro">El stock se actualiza con cada movimiento. Si haces recuento, corrige aquí la cantidad.</p>
      <div class="scroll"><table class="tabla" style="min-width:960px"><thead><tr><th>Referencia</th><th>Descripción</th><th>Familia</th><th>Proveedor</th><th class="dcha">Stock</th><th class="dcha">Mínimo</th><th class="dcha">Coste (€)</th><th class="dcha">Venta (€)</th><th class="dcha">Margen</th><th></th></tr></thead><tbody id="cuerpo-items"></tbody></table></div>
      <button class="btn-linea" id="nuevo-item" type="button" style="margin-top:10px">+ Añadir pieza</button>
    </div>
  </section>
"""

JS = r"""
const FAMILIAS = ["Aceites y líquidos","Filtros","Frenos","Neumáticos","Baterías","Distribución","Suspensión","Electricidad","Otros"];
let tipoMov = "salida";
const T = {
  vistas: ["movimientos","decidir","almacen"],
  vistaImprimir: "decidir",
  ejemplo(){
    const I = (ref, desc, cat, prov, stock, minimo, coste, pvp) => ({id:uid(), ref, desc, cat, prov, stock, minimo, coste, pvp});
    const items = [
      I("AC-5W30","Aceite 5W30 (litro)","Aceites y líquidos","Lubricantes Ebro",38,20,4.9,9.5),
      I("AC-5W40","Aceite 5W40 (litro)","Aceites y líquidos","Lubricantes Ebro",12,15,4.6,9),
      I("LR-G12","Anticongelante G12 (litro)","Aceites y líquidos","Lubricantes Ebro",9,6,2.8,6),
      I("FA-1021","Filtro de aceite (VAG 1.6/2.0 TDI)","Filtros","Recambios Aragón",7,6,6.2,12.5),
      I("FA-2210","Filtro de aceite (Renault 1.5 dCi)","Filtros","Recambios Aragón",3,5,5.4,11),
      I("FR-0330","Filtro de aire (Seat León)","Filtros","Recambios Aragón",4,3,9.8,19),
      I("FH-0711","Filtro de habitáculo","Filtros","Recambios Aragón",6,4,7.5,16),
      I("PF-4410","Pastillas de freno delanteras (Golf/León)","Frenos","Recambios Aragón",2,4,24,48),
      I("DF-2810","Discos de freno delanteros 288 mm (par)","Frenos","Recambios Aragón",2,2,58,105),
      I("BT-70","Batería 70 Ah","Baterías","Baterías del Ebro",3,2,72,125),
      I("BT-95","Batería 95 Ah (camioneta)","Baterías","Baterías del Ebro",2,1,118,190),
      I("NE-2055516","Neumático 205/55 R16 91V","Neumáticos","Neumáticos Huerva",8,8,54,79),
      I("NE-2254517","Neumático 225/45 R17 94W","Neumáticos","Neumáticos Huerva",2,4,71,104),
      I("NE-1956515","Neumático 195/65 R15 91H","Neumáticos","Neumáticos Huerva",6,4,46,68),
      I("NE-2156017","Neumático 215/60 R17 (SUV)","Neumáticos","Neumáticos Huerva",4,0,82,118),
      I("KD-1102","Kit de distribución con bomba (1.9 TDI)","Distribución","Recambios Aragón",2,0,165,260),
      I("AM-3301","Amortiguadores traseros (Citroën C4, par)","Suspensión","Recambios Aragón",2,0,96,170),
      I("LH-7","Lámpara H7","Electricidad","Recambios Aragón",14,10,3.1,8),
      I("ES-600","Escobillas 600/400 mm (juego)","Otros","Recambios Aragón",3,4,11,22)];
    const d = n => { const f = new Date(); f.setDate(f.getDate() - n); return isoLocal(f); };
    const movs = [];
    const S = (n, i, c, nota = "") => movs.push({id:uid(), fecha:d(n), item:items[i].id, tipo:"salida", cantidad:c, nota});
    const E = (n, i, c, nota = "") => movs.push({id:uid(), fecha:d(n), item:items[i].id, tipo:"entrada", cantidad:c, nota});
    const mats = ["4821 KLM","7733 HBC","2290 JDF","5512 LMN","9081 GHT","1144 KZX","3376 JPL","6620 FVB"];
    for (let n = 2; n < 90; n += 3) { const m = mats[n % mats.length]; S(n, 0, 4.5, m); if (n % 2) S(n, 3, 1, m); else S(n, 4, 1, m); if (n % 9 === 2) S(n, 5, 1, m); if (n % 6 === 2) S(n, 6, 1, m); }
    for (let n = 4; n < 90; n += 11) { S(n, 7, 1); S(n + 1, 1, 4.5); }
    for (let n = 3; n < 90; n += 8) { S(n, 11, 2); S(n + 2, 13, 2); if (n % 3 === 0) S(n + 4, 12, 2); }
    [10, 34, 61].forEach(n => S(n, 9, 1)); [22, 70].forEach(n => S(n, 8, 1)); [5, 18, 40, 63].forEach(n => S(n, 17, 2)); [15, 50].forEach(n => S(n, 18, 1));
    S(25, 2, 5); S(56, 10, 1); S(150, 15, 1, "6745 GTR"); S(230, 16, 1, "3110 HKL"); S(260, 14, 2);
    E(30, 0, 60, "Albarán 2211"); E(30, 3, 12, "Albarán 2211"); E(45, 11, 16, "Albarán N-884"); E(45, 13, 10, "Albarán N-884");
    return {ejemplo:true, items, movs, diasParado:120, filtroCat:""};
  },
  vacio(){ return {ejemplo:false, items:[{id:uid(), ref:"", desc:"", cat:"Filtros", prov:"", stock:"", minimo:"", coste:"", pvp:""}], movs:[], diasParado:120, filtroCat:""}; },
  valido: d => d && Array.isArray(d.items) && Array.isArray(d.movs),
  pintar: {},
};
const itemPorId = id => D.items.find(i => i.id === id);
const fFecha = f => f ? (([a,m,d]) => `${d}/${m}/${a.slice(2)}`)(f.split("-")) : "—";
const nomItem = i => `${i.ref ? i.ref + " · " : ""}${i.desc || "Sin descripción"}`;
const desdeDias = n => { const f = new Date(); f.setDate(f.getDate() - n + 1); return isoLocal(f); };
function ultimaSalida(i){ return D.movs.filter(m => m.item === i.id && m.tipo === "salida").reduce((u, m) => m.fecha > u ? m.fecha : u, ""); }
function consumoMes(i){ const d = desdeDias(90); return D.movs.filter(m => m.item === i.id && m.tipo === "salida" && m.fecha >= d).reduce((s,m) => s + num(m.cantidad), 0) / 3; }
function aPedir(i){ const cm = consumoMes(i), st = num(i.stock), mn = num(i.minimo); if (!(st <= mn && (mn > 0 || cm > 0))) return 0; return Math.max(Math.ceil(mn + cm - st), 1); }

function rellenarItems(){
  const s = $("#m-item"), v = s.value;
  s.innerHTML = FAMILIAS.map(f => { const xs = D.items.filter(i => i.cat === f); return xs.length ? `<optgroup label="${f}">${xs.map(i => `<option value="${i.id}">${esc(nomItem(i))} (quedan ${fNum(num(i.stock))})</option>`).join("")}</optgroup>` : ""; }).join("");
  if (D.items.some(i => i.id === v)) s.value = v;
}
T.pintar.movimientos = function(){
  rellenarItems();
  if (!$("#m-fecha").value) $("#m-fecha").value = hoy();
  $$("[data-tipo-mov]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tipoMov === tipoMov));
  const lista = [...D.movs].sort((a,b) => b.fecha.localeCompare(a.fecha)).slice(0, 15);
  $("#cuerpo-mov").innerHTML = lista.map(m => { const i = itemPorId(m.item); return `<tr><td class="num">${fFecha(m.fecha)}</td><td>${esc(i ? nomItem(i) : "—")}</td>
    <td class="dcha num" style="font-weight:650;color:${m.tipo === "entrada" ? "var(--margen)" : "inherit"}">${m.tipo === "entrada" ? "+" : "−"}${fNum(num(m.cantidad))}</td><td>${esc(m.nota)}</td>
    <td class="dcha num">${i ? fNum(num(i.stock)) : ""}</td><td><button class="quitar" type="button" data-quitar-mov="${m.id}" aria-label="Deshacer movimiento">✕</button></td></tr>`; }).join("")
    || `<tr><td colspan="6" class="vacio-msg">Sin movimientos todavía.</td></tr>`;
};

T.pintar.decidir = function(){
  $("#dias-parado").value = enCampo(D.diasParado);
  const valor = D.items.reduce((s,i) => s + Math.max(num(i.stock),0) * num(i.coste), 0);
  const pedir = D.items.map(i => ({i, q:aPedir(i)})).filter(x => x.q > 0);
  const lim = desdeDias(num(D.diasParado) || 120);
  const parados = D.items.filter(i => num(i.stock) > 0 && (ultimaSalida(i) || "0") < lim).map(i => ({i, u:ultimaSalida(i), v:num(i.stock) * num(i.coste)})).sort((a,b) => b.v - a.v);
  const vParado = parados.reduce((s,x) => s + x.v, 0);
  const ventaStock = D.items.reduce((s,i) => s + Math.max(num(i.stock),0) * num(i.pvp), 0);
  const h = $("#hero");
  h.innerHTML = !D.items.length ? `<p class="frase">Añade tus piezas en “Tu almacén”.</p>`
    : `<p class="frase">Tienes <span class="num">${fEur0(valor)}</span> en la estantería${vParado > 0 ? `, y <span class="mal num">${fEur0(vParado)}</span> llevan más de ${fNum(num(D.diasParado),0)} días sin moverse` : ""}.</p>
       <p class="frase-sub" style="margin:0">${pedir.length ? `Te faltan <strong>${pedir.length} ${pedir.length === 1 ? "pieza" : "piezas"}</strong> por debajo del mínimo: abajo tienes el pedido de cada proveedor.` : "No tienes nada por debajo del mínimo."}</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Valor del stock (a coste)</span><strong>${fEur0(valor)}</strong><small>${D.items.length} referencias</small></div>
    <div class="kpi ${pedir.length ? "mal" : "ok"}"><span>Bajo mínimo</span><strong>${pedir.length}</strong><small>${pedir.length ? "Pídelas antes de que entre el coche" : "Todo cubierto"}</small></div>
    <div class="kpi ${vParado > 0 ? "mal" : ""}"><span>Dinero parado</span><strong>${fEur0(vParado)}</strong><small>${valor > 0 ? fPct(vParado / valor) + " del almacén" : ""}</small></div>
    <div class="kpi"><span>Margen si lo vendes todo</span><strong>${fPct(ventaStock > 0 ? (ventaStock - valor) / ventaStock : NaN)}</strong><small>${fEur0(ventaStock - valor)} sobre precio de venta</small></div>`;
  const provs = [...new Set(pedir.map(x => x.i.prov || "Sin proveedor"))];
  $("#pedidos").innerHTML = provs.length ? `<div class="tarjetas">${provs.map(p => { const xs = pedir.filter(x => (x.i.prov || "Sin proveedor") === p);
    return `<div class="tarjeta"><h3>${esc(p)}</h3><table class="tabla"><tbody>${xs.map(x => `<tr><td>${esc(nomItem(x.i))}<br><span class="nota" style="margin:0">Quedan ${fNum(num(x.i.stock))}, mínimo ${fNum(num(x.i.minimo))}</span></td><td class="dcha num" style="font-weight:700">${fNum(x.q)}</td></tr>`).join("")}</tbody></table>
      <p class="tarjeta-pie num">Unos ${fEur0(xs.reduce((s,x) => s + x.q * num(x.i.coste), 0))} a precio de coste</p>
      <div class="fila-acciones" style="margin-top:10px"><button class="btn-mini" type="button" data-copiar="${esc(p)}">Copiar pedido</button></div></div>`; }).join("")}</div>`
    : `<p class="vacio-msg">Nada que pedir ahora mismo.</p>`;
  $("#parados").innerHTML = parados.length ? parados.map(x => `<tr><td>${esc(nomItem(x.i))}</td><td class="num">${x.u ? fFecha(x.u) : "Sin salidas apuntadas"}</td><td class="dcha num">${fNum(num(x.i.stock))}</td><td class="dcha num" style="font-weight:650">${fEur0(x.v)}</td></tr>`).join("")
    : `<tr><td colspan="4" class="vacio-msg">Todo lo que tienes se ha movido en este tiempo.</td></tr>`;
};

T.pintar.almacen = function(){
  const f = $("#filtro-cat"); f.innerHTML = `<option value="">Todas</option>` + FAMILIAS.map(x => `<option>${x}</option>`).join(""); f.value = D.filtroCat || "";
  const xs = D.items.filter(i => !D.filtroCat || i.cat === D.filtroCat);
  $("#cuerpo-items").innerHTML = xs.map(i => { const m = num(i.pvp) > 0 ? (num(i.pvp) - num(i.coste)) / num(i.pvp) : NaN; return `<tr data-item="${i.id}">
    <td><input class="campo" style="width:110px" data-f="ref" value="${esc(i.ref)}" aria-label="Referencia"></td>
    <td><input class="campo w" data-f="desc" value="${esc(i.desc)}" placeholder="Ej. Filtro de aceite" aria-label="Descripción"></td>
    <td><select class="campo" data-f="cat" aria-label="Familia">${FAMILIAS.map(x => `<option ${x === i.cat ? "selected" : ""}>${x}</option>`).join("")}</select></td>
    <td><input class="campo" style="width:150px" data-f="prov" value="${esc(i.prov)}" aria-label="Proveedor"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="stock" inputmode="decimal" value="${enCampo(i.stock)}" aria-label="Stock"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="minimo" inputmode="decimal" value="${enCampo(i.minimo)}" aria-label="Mínimo"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="coste" inputmode="decimal" value="${enCampo(i.coste)}" aria-label="Coste"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="pvp" inputmode="decimal" value="${enCampo(i.pvp)}" aria-label="Precio de venta"></td>
    <td class="dcha" data-margen>${isFinite(m) ? `<span class="chip ${m < .25 ? "mal" : m < .35 ? "justo" : "ok"}">${fPct(m)}</span>` : "—"}</td>
    <td><button class="quitar" type="button" data-quitar-item="${i.id}" aria-label="Quitar pieza">✕</button></td></tr>`; }).join("")
    || `<tr><td colspan="10" class="vacio-msg">Sin piezas en esta familia.</td></tr>`;
};

T.init = function(){
  $("#f-mov").addEventListener("submit", e => {
    e.preventDefault();
    const i = itemPorId($("#m-item").value), c = num($("#m-cant").value) || 1;
    if (!i) { $("#m-msg").textContent = "Añade antes la pieza en “Tu almacén”."; return; }
    D.movs.push({id:uid(), fecha:$("#m-fecha").value || hoy(), item:i.id, tipo:tipoMov, cantidad:c, nota:$("#m-nota").value.trim()});
    i.stock = num(i.stock) + (tipoMov === "entrada" ? c : -c); guardar();
    $("#m-cant").value = ""; $("#m-nota").value = ""; T.pintar.movimientos();
    $("#m-msg").textContent = `${tipoMov === "entrada" ? "Entrada" : "Salida"} apuntada. Quedan ${fNum(num(i.stock))}.${num(i.stock) <= num(i.minimo) ? " Ya está en el mínimo: pídela." : ""}`;
  });
  document.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.tipoMov) { tipoMov = t.dataset.tipoMov; $$("[data-tipo-mov]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tipoMov === tipoMov)); }
    if (t.dataset.quitarMov) { const m = D.movs.find(x => x.id === t.dataset.quitarMov), i = m && itemPorId(m.item); if (i) i.stock = num(i.stock) - (m.tipo === "entrada" ? num(m.cantidad) : -num(m.cantidad)); D.movs = D.movs.filter(x => x !== m); guardar(); T.pintar.movimientos(); }
    if (t.id === "nuevo-item") { D.items.push({id:uid(), ref:"", desc:"", cat:D.filtroCat || "Filtros", prov:"", stock:"", minimo:"", coste:"", pvp:""}); guardar(); T.pintar.almacen(); $$("#cuerpo-items input[data-f=desc]").pop()?.focus(); }
    if (t.dataset.quitarItem) { if (D.movs.some(m => m.item === t.dataset.quitarItem) && !confirm("Esta pieza tiene movimientos. Se borrarán también. ¿Seguimos?")) return; D.movs = D.movs.filter(m => m.item !== t.dataset.quitarItem); D.items = D.items.filter(i => i.id !== t.dataset.quitarItem); guardar(); T.pintar.almacen(); }
    if (t.dataset.copiar !== undefined) {
      const xs = D.items.filter(i => (i.prov || "Sin proveedor") === t.dataset.copiar).map(i => ({i, q:aPedir(i)})).filter(x => x.q > 0);
      const texto = `Hola, os paso pedido:\n${xs.map(x => `- ${fNum(x.q)} x ${x.i.ref ? x.i.ref + " " : ""}${x.i.desc}`).join("\n")}\nGracias.`;
      navigator.clipboard?.writeText(texto).then(() => { t.textContent = "Copiado"; t.classList.add("hecho"); }, () => prompt("Copia el pedido:", texto));
    }
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "dias-parado") { D.diasParado = vacioONum(el.value); guardar(); return; }
    const tr = el.closest("tr[data-item]");
    if (tr && el.dataset.f) { const i = itemPorId(tr.dataset.item); i[el.dataset.f] = ["ref","desc","cat","prov"].includes(el.dataset.f) ? el.value : vacioONum(el.value); guardar();
      if (["coste","pvp"].includes(el.dataset.f)) { const m = num(i.pvp) > 0 ? (num(i.pvp) - num(i.coste)) / num(i.pvp) : NaN; tr.querySelector("[data-margen]").innerHTML = isFinite(m) ? `<span class="chip ${m < .25 ? "mal" : m < .35 ? "justo" : "ok"}">${fPct(m)}</span>` : "—"; } }
  });
  document.addEventListener("change", e => {
    if (e.target.id === "filtro-cat") { D.filtroCat = e.target.value; guardar(); T.pintar.almacen(); }
    if (e.target.id === "dias-parado") T.pintar.decidir();
  });
};

T.exportarCSV = function(){
  csv([["Referencia","Descripción","Familia","Proveedor","Stock","Mínimo","Coste","Venta","Última salida","A pedir"],
    ...D.items.map(i => [i.ref, i.desc, i.cat, i.prov, num(i.stock), num(i.minimo), num(i.coste), num(i.pvp), fFecha(ultimaSalida(i)), aPedir(i)]), [],
    ["Fecha","Pieza","Tipo","Cantidad","Matrícula o albarán"], ...[...D.movs].sort((a,b) => a.fecha.localeCompare(b.fecha)).map(m => [fFecha(m.fecha), itemPorId(m.item)?.desc || "", m.tipo, num(m.cantidad), m.nota])], CONFIG.archivo);
};
"""

html = pagina(
    archivo="stock-recambios", app="tal-stock", clave="sam-tal-stock-v1", nombre_corto="Stock de recambios y neumáticos",
    titulo="Stock de recambios y neumáticos",
    descripcion="Controla lo que tienes en la estantería, qué pedir a cada proveedor y cuánto dinero tienes parado en piezas que no se mueven. Plantilla gratuita de Software a Medida.",
    sector="talleres", slug_sector="talleres",
    pestanas=[("movimientos","Entradas y salidas"),("decidir","Qué pedir y qué está parado"),("almacen","Tu almacén")],
    vistas_html=VISTAS, js=JS, css=CSS_COMUN,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida lleva el almacén solo",
        "La plantilla funciona si apuntas cada pieza que entra y sale. Tu programa las descuenta al cerrar cada orden de trabajo, carga los albaranes con una foto y te prepara el pedido de cada proveedor.",
        ["Cada entrada y cada salida se apunta a mano.",
         "El pedido se copia y se manda por tu cuenta.",
         "No sabe qué pieza va en qué coche ni en qué reparación.",
         "Un solo navegador; nadie más del taller lo ve."],
        ["La pieza se descuenta sola al cerrar la orden de trabajo.",
         "Albaranes de proveedor cargados con una foto, con su precio.",
         "Pedido a cada proveedor preparado cuando algo baja del mínimo.",
         "Aviso del stock parado y de los precios que suben."],
        "neumáticos en depósito de clientes, garantías de piezas, varios almacenes…"),
)
guardar("talleres", "stock-recambios", html)
