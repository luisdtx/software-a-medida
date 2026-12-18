from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="repostar">
    <form class="bloque alta" id="f-rep" autocomplete="off">
      <h2>Apuntar un repostaje</h2>
      <p class="intro">Con el ticket delante. Si llenas el depósito, márcalo: así se calcula el consumo exacto.</p>
      <div class="grid-campos">
        <div><label for="r-fecha">Fecha</label><input class="campo" type="date" id="r-fecha" required></div>
        <div><label for="r-veh">Vehículo</label><select class="campo" id="r-veh" data-selveh></select></div>
        <div><label for="r-km">Km del cuentakilómetros</label><input class="campo dcha num" id="r-km" inputmode="numeric"></div>
        <div><label for="r-lit">Litros</label><input class="campo dcha num" id="r-lit" inputmode="decimal"></div>
        <div><label for="r-imp">Importe con IVA (€)</label><input class="campo dcha num" id="r-imp" inputmode="decimal"></div>
        <div><label for="r-lugar">Gasolinera</label><input class="campo" id="r-lugar" list="lista-lugares" placeholder="Dónde"><datalist id="lista-lugares"></datalist></div>
        <div style="justify-content:center"><label style="display:flex;gap:8px;align-items:center;color:var(--tinta);margin:18px 0 0"><input type="checkbox" id="r-lleno" checked> Depósito lleno</label></div>
      </div>
      <div class="alta-pie"><p id="r-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar repostaje</button></div>
    </form>
    <div class="bloque">
      <h2>Últimos repostajes</h2>
      <div class="scroll"><table class="tabla" style="min-width:760px"><thead><tr><th>Fecha</th><th>Vehículo</th><th class="dcha">Km</th><th class="dcha">Litros</th><th class="dcha">€/litro</th><th class="dcha">Importe</th><th>Gasolinera</th><th class="dcha">Consumo del tramo</th><th></th></tr></thead><tbody id="cuerpo-rep"></tbody></table></div>
    </div>
  </section>

  <section class="vista" data-vista="consumo" hidden>
    <div class="bloque">
      <div class="cab-tabla"><div class="destacado" id="hero" aria-live="polite" style="margin:0;flex:1;min-width:280px"></div>
        <label class="periodo">Periodo <select class="campo" id="periodo"><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="365">Último año</option></select></label></div>
      <div class="kpis" id="kpis"></div>
      <h3 class="sub">Consumo de cada vehículo</h3>
      <div class="scroll"><table class="tabla" style="min-width:720px"><thead><tr><th>Vehículo</th><th class="dcha">Km</th><th class="dcha">Litros</th><th class="dcha">Consumo real</th><th class="dcha">Lo normal</th><th class="dcha">Gasoil por km</th><th>Estado</th></tr></thead><tbody id="por-veh"></tbody></table></div>
      <h3 class="sub">Tramos que consumen demasiado</h3>
      <div id="alertas"></div>
      <h3 class="sub">Dónde repostas</h3>
      <div class="barras" id="lugares"></div>
      <p class="nota" id="nota-lugares"></p>
      <p class="nota" id="nota-dev"></p>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> cada ticket se apunta a mano y el conductor tiene que acordarse de los kilómetros. En tu programa a medida los repostajes entran solos desde la tarjeta de combustible o con una foto del ticket, y el aviso de un consumo raro llega el mismo día, no a final de mes. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="vehiculos" hidden>
    <div class="bloque">
      <h2>Tus vehículos</h2>
      <p class="intro">El consumo normal de cada uno (en litros cada 100 km) sirve para detectar los tramos raros: una fuga, una avería, una conducción brusca o gasoil que no va al camión.</p>
      <div class="scroll"><table class="tabla" style="min-width:620px"><thead><tr><th>Vehículo</th><th>Matrícula</th><th class="dcha">Consumo normal (l/100 km)</th><th>Gasóleo profesional</th><th></th></tr></thead><tbody id="cuerpo-veh"></tbody></table></div>
      <button class="btn-linea" id="nuevo-veh" type="button" style="margin-top:10px">+ Añadir vehículo</button>
      <p class="nota">Marca “Gasóleo profesional” en los camiones de mercancías de 7,5 t o más que estén inscritos en el censo de la Agencia Tributaria: la plantilla te estima cuánto te devuelven (49 € por cada 1.000 litros, hasta 50.000 litros por vehículo y año, pagando con la tarjeta de gasóleo profesional). Es orientativo: confírmalo con tu gestoría.</p>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["repostar","consumo","vehiculos"],
  vistaImprimir: "consumo",
  ejemplo(){
    const v = [{id:uid(), nombre:"Camión rígido 12 t", matricula:"1234 KLM", ref:28, gasProf:true}, {id:uid(), nombre:"Tráiler", matricula:"5678 LMN", ref:32, gasProf:true}, {id:uid(), nombre:"Furgoneta 3,5 t", matricula:"9012 JKL", ref:10, gasProf:false}];
    const d = n => { const f = new Date(); f.setDate(f.getDate() - n); return isoLocal(f); };
    const reps = [], lugares = ["Estación La Almunia","Área de servicio A-2 Calatayud","Gasolinera Polígono Plaza"], precios = [1.55, 1.62, 1.49];
    const serie = (vi, km0, kmDia, cada, consumo, raros = {}) => {
      let km = km0;
      for (let n = 95; n >= 1; n -= cada) {
        const rec = kmDia * cada; km += rec; const c = raros[n] || consumo * (0.97 + ((n * 7) % 7) / 100);
        const litros = Math.round(rec * c / 100), li = (n + vi) % 3;
        reps.push({id:uid(), fecha:d(n), veh:v[vi].id, km, litros, importe:+(litros * precios[li]).toFixed(2), lugar:lugares[li], lleno:true});
      }
    };
    serie(0, 398000, 360, 4, 28, {19:34.5, 15:33.8});
    serie(1, 676000, 480, 3, 32);
    serie(2, 149000, 250, 5, 10.2);
    return {ejemplo:true, vehiculos:v, repostajes:reps, filtroDias:"90"};
  },
  vacio(){ return {ejemplo:false, vehiculos:[{id:uid(), nombre:"Mi camión", matricula:"", ref:"", gasProf:false}], repostajes:[], filtroDias:"90"}; },
  valido: d => d && Array.isArray(d.repostajes) && Array.isArray(d.vehiculos),
  pintar: {},
};
const DEV_L = 0.049, LIM_L = 50000, IVA = 1.21;
const vehPorId = id => D.vehiculos.find(v => v.id === id);
const fFecha = f => { const [a,m,d] = f.split("-"); return `${d}/${m}/${a.slice(2)}`; };
const desde = n => { const f = new Date(); f.setDate(f.getDate() - n + 1); return isoLocal(f); };
/* Tramos entre dos llenos: litros repostados desde el lleno anterior / km recorridos */
function tramos(vid){
  const rs = D.repostajes.filter(r => r.veh === vid && num(r.km) > 0).sort((a,b) => num(a.km) - num(b.km));
  const out = []; let ultimo = null, litros = 0;
  rs.forEach(r => { if (ultimo) litros += num(r.litros); if (r.lleno) { if (ultimo && num(r.km) > num(ultimo.km)) out.push({desde:ultimo, hasta:r, km:num(r.km) - num(ultimo.km), litros, consumo:litros / (num(r.km) - num(ultimo.km)) * 100}); ultimo = r; litros = 0; } });
  return out;
}
function rellenar(){
  const s = $("#r-veh"), val = s.value; s.innerHTML = D.vehiculos.map(v => `<option value="${v.id}">${esc(v.nombre) || "Vehículo"} ${esc(v.matricula)}</option>`).join(""); if (D.vehiculos.some(v => v.id === val)) s.value = val;
  $("#lista-lugares").innerHTML = [...new Set(D.repostajes.map(r => r.lugar))].filter(Boolean).map(l => `<option value="${esc(l)}">`).join("");
}

T.pintar.repostar = function(){
  rellenar(); if (!$("#r-fecha").value) $("#r-fecha").value = hoy();
  const cons = new Map(); D.vehiculos.forEach(v => tramos(v.id).forEach(t => cons.set(t.hasta.id, t.consumo)));
  $("#cuerpo-rep").innerHTML = [...D.repostajes].sort((a,b) => b.fecha.localeCompare(a.fecha) || num(b.km) - num(a.km)).slice(0, 15).map(r => { const v = vehPorId(r.veh), c = cons.get(r.id), ref = num(v?.ref);
    return `<tr><td class="num">${fFecha(r.fecha)}</td><td>${esc(v?.nombre || "—")}</td><td class="dcha num">${fNum(num(r.km),0)}</td><td class="dcha num">${fNum(num(r.litros))}</td>
      <td class="dcha num">${num(r.litros) > 0 ? fEur(num(r.importe) / num(r.litros), 3) : "—"}</td><td class="dcha num">${fEur(num(r.importe))}</td><td>${esc(r.lugar)}</td>
      <td class="dcha">${c ? `<span class="chip ${ref && c > ref * 1.15 ? "mal" : ref && c > ref * 1.07 ? "justo" : "ok"}">${fNum(c)} l/100</span>` : (r.lleno ? "—" : '<span class="nota" style="margin:0">No lleno</span>')}</td>
      <td><button class="quitar" type="button" data-quitar-rep="${r.id}" aria-label="Borrar">✕</button></td></tr>`; }).join("")
    || `<tr><td colspan="9" class="vacio-msg">Sin repostajes todavía.</td></tr>`;
};

T.pintar.consumo = function(){
  $("#periodo").value = D.filtroDias;
  const f0 = desde(num(D.filtroDias) || 90), rs = D.repostajes.filter(r => r.fecha >= f0);
  const datos = D.vehiculos.map(v => { const ts = tramos(v.id).filter(t => t.hasta.fecha >= f0), km = ts.reduce((s,t) => s + t.km, 0), lt = ts.reduce((s,t) => s + t.litros, 0);
    const gasto = rs.filter(r => r.veh === v.id).reduce((s,r) => s + num(r.importe), 0) / IVA, litrosP = rs.filter(r => r.veh === v.id).reduce((s,r) => s + num(r.litros), 0);
    return {v, ts, km, lt, cons: km > 0 ? lt / km * 100 : NaN, gasto, litrosP, eurKm: km > 0 && litrosP > 0 ? gasto / litrosP * lt / km : NaN}; });
  const raros = datos.flatMap(x => x.ts.filter(t => num(x.v.ref) && t.consumo > num(x.v.ref) * 1.15).map(t => ({...t, v:x.v, extra:(t.consumo - num(x.v.ref)) / 100 * t.km})));
  const litros = rs.reduce((s,r) => s + num(r.litros), 0), gasto = rs.reduce((s,r) => s + num(r.importe), 0) / IVA;
  const precioMedio = litros > 0 ? gasto / litros : 0, extraEur = raros.reduce((s,t) => s + t.extra, 0) * precioMedio;
  const dev = D.vehiculos.filter(v => v.gasProf).reduce((s,v) => s + Math.min(rs.filter(r => r.veh === v.id).reduce((a,r) => a + num(r.litros), 0), LIM_L) * DEV_L, 0);
  $("#hero").innerHTML = !rs.length ? `<p class="frase">Sin repostajes en este periodo.</p>`
    : raros.length ? `<p class="frase"><span class="mal num">${raros.length}</span> ${raros.length === 1 ? "tramo ha gastado" : "tramos han gastado"} mucho más de lo normal.</p><p class="frase-sub" style="margin:0">Unos <strong>${fNum(raros.reduce((s,t) => s + t.extra, 0),0)} litros de más</strong> (${fEur0(extraEur)}). Míralo con el conductor: puede ser una avería, una fuga, la carga o gasoil que no ha ido al depósito.</p>`
    : `<p class="frase">Todos los vehículos consumen <span class="ok">dentro de lo normal</span>.</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Gasoil en el periodo</span><strong>${fEur0(gasto)}</strong><small>Sin IVA · ${fNum(litros,0)} litros</small></div>
    <div class="kpi"><span>Precio medio</span><strong>${fEur(precioMedio * IVA, 3)}</strong><small>Por litro con IVA</small></div>
    <div class="kpi ${raros.length ? "mal" : "ok"}"><span>Litros de más</span><strong>${fNum(raros.reduce((s,t) => s + t.extra, 0),0)}</strong><small>${fEur0(extraEur)} en tramos raros</small></div>
    <div class="kpi"><span>Devolución estimada</span><strong>${fEur0(dev)}</strong><small>Gasóleo profesional, orientativo</small></div>`;
  $("#por-veh").innerHTML = datos.map(x => { const ref = num(x.v.ref), est = !isFinite(x.cons) ? ["", "Faltan llenos"] : !ref ? ["", "Pon el consumo normal"] : x.cons > ref * 1.1 ? ["mal","Por encima"] : x.cons > ref * 1.04 ? ["justo","Algo alto"] : ["ok","Normal"];
    return `<tr><td><strong>${esc(x.v.nombre)}</strong></td><td class="dcha num">${fNum(x.km,0)}</td><td class="dcha num">${fNum(x.lt,0)}</td><td class="dcha num" style="font-weight:700">${isFinite(x.cons) ? fNum(x.cons) + " l" : "—"}</td>
      <td class="dcha num">${ref ? fNum(ref) + " l" : "—"}</td><td class="dcha num">${isFinite(x.eurKm) ? fEur(x.eurKm, 3) : "—"}</td><td>${est[0] ? `<span class="chip ${est[0]}">${est[1]}</span>` : `<span class="nota" style="margin:0">${est[1]}</span>`}</td></tr>`; }).join("");
  $("#alertas").innerHTML = raros.length ? `<div class="scroll"><table class="tabla" style="min-width:620px"><thead><tr><th>Vehículo</th><th>Entre</th><th class="dcha">Km</th><th class="dcha">Consumo</th><th class="dcha">Litros de más</th><th>Repostó en</th></tr></thead><tbody>${raros.map(t => `<tr><td>${esc(t.v.nombre)}</td><td class="num">${fFecha(t.desde.fecha)} y ${fFecha(t.hasta.fecha)}</td><td class="dcha num">${fNum(t.km,0)}</td><td class="dcha num"><span class="chip mal">${fNum(t.consumo)} l/100</span></td><td class="dcha num">${fNum(t.extra,0)} l</td><td>${esc(t.hasta.lugar)}</td></tr>`).join("")}</tbody></table></div>`
    : `<p class="vacio-msg">Ningún tramo fuera de lo normal en este periodo.</p>`;
  const lug = [...new Set(rs.map(r => r.lugar).filter(Boolean))].map(l => { const xs = rs.filter(r => r.lugar === l), li = xs.reduce((s,r) => s + num(r.litros), 0); return {l, li, p:li > 0 ? xs.reduce((s,r) => s + num(r.importe), 0) / li : 0}; }).sort((a,b) => a.p - b.p);
  const maxL = Math.max(...lug.map(x => x.li), 1);
  $("#lugares").innerHTML = lug.map(x => `<div class="fila"><span class="nom">${esc(x.l)}</span><div class="pista"><div class="relleno" style="width:${x.li/maxL*100}%;background:#2D6FB0"></div></div><span class="val num">${fEur(x.p, 3)}/l</span></div>`).join("");
  const ahorro = lug.length > 1 ? lug.reduce((s,x) => s + x.li * (x.p - lug[0].p), 0) : 0;
  $("#nota-lugares").innerHTML = ahorro > 1 ? `Si todos esos litros se hubieran repostado en <strong>${esc(lug[0].l)}</strong>, te habrías ahorrado unos <strong>${fEur0(ahorro)}</strong> con IVA.` : "";
  $("#nota-dev").textContent = D.vehiculos.some(v => v.gasProf) ? "La devolución del gasóleo profesional es una estimación orientativa (49 € por cada 1.000 litros, hasta 50.000 litros por vehículo y año) y solo se cobra si el vehículo está en el censo y pagas con la tarjeta de gasóleo profesional." : "";
};

T.pintar.vehiculos = function(){
  $("#cuerpo-veh").innerHTML = D.vehiculos.map(v => `<tr data-vehrow="${v.id}">
    <td><input class="campo w" data-f="nombre" value="${esc(v.nombre)}" aria-label="Vehículo"></td>
    <td><input class="campo" style="width:105px" data-f="matricula" value="${esc(v.matricula)}" aria-label="Matrícula"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="ref" inputmode="decimal" value="${enCampo(v.ref)}" aria-label="Consumo normal"></td>
    <td style="text-align:center"><input type="checkbox" data-f="gasProf" ${v.gasProf ? "checked" : ""} aria-label="Gasóleo profesional"></td>
    <td><button class="quitar" type="button" data-quitar-veh="${v.id}" aria-label="Quitar vehículo">✕</button></td></tr>`).join("");
};

T.init = function(){
  $("#f-rep").addEventListener("submit", async e => {
    e.preventDefault();
    const r = {id:uid(), fecha:$("#r-fecha").value || hoy(), veh:$("#r-veh").value, km:num($("#r-km").value), litros:num($("#r-lit").value), importe:num($("#r-imp").value), lugar:$("#r-lugar").value.trim(), lleno:$("#r-lleno").checked};
    if (!r.veh || !(r.litros > 0) || !(r.importe > 0)) { $("#r-msg").textContent = "Pon el vehículo, los litros y el importe."; return; }
    const ult = D.repostajes.filter(x => x.veh === r.veh).sort((a,b) => num(b.km) - num(a.km))[0];
    if (r.km && ult && r.km < num(ult.km) && !(await confirmar(`Los km (${fNum(r.km,0)}) son menos que en el último repostaje (${fNum(num(ult.km),0)}). ¿Los apunto igualmente?`))) return;
    D.repostajes.push(r); guardar(); ["#r-km","#r-lit","#r-imp"].forEach(s => $(s).value = ""); T.pintar.repostar();
    const t = tramos(r.veh).find(x => x.hasta.id === r.id), ref = num(vehPorId(r.veh)?.ref);
    $("#r-msg").textContent = t ? `Apuntado. Consumo del tramo: ${fNum(t.consumo)} l/100 km${ref && t.consumo > ref * 1.15 ? ". ¡Mucho más de lo normal!" : "."}` : "Apuntado.";
  });
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.quitarRep) { D.repostajes = D.repostajes.filter(r => r.id !== t.dataset.quitarRep); guardar(); T.pintar.repostar(); }
    if (t.id === "nuevo-veh") { D.vehiculos.push({id:uid(), nombre:"", matricula:"", ref:"", gasProf:false}); guardar(); T.pintar.vehiculos(); $$("#cuerpo-veh input[data-f=nombre]").pop()?.focus(); }
    if (t.dataset.quitarVeh) { if (D.repostajes.some(r => r.veh === t.dataset.quitarVeh)) { avisar("Este vehículo tiene repostajes apuntados."); return; } D.vehiculos = D.vehiculos.filter(v => v.id !== t.dataset.quitarVeh); guardar(); T.pintar.vehiculos(); }
  });
  document.addEventListener("input", e => {
    const el = e.target, tr = el.closest("tr[data-vehrow]");
    if (tr && el.dataset.f && el.type !== "checkbox") { const v = vehPorId(tr.dataset.vehrow); v[el.dataset.f] = el.dataset.f === "ref" ? vacioONum(el.value) : el.value; guardar(); }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.id === "periodo") { D.filtroDias = el.value; guardar(); T.pintar.consumo(); }
    if (el.dataset.f === "gasProf") { vehPorId(el.closest("tr").dataset.vehrow).gasProf = el.checked; guardar(); }
  });
};

T.exportarCSV = function(){
  csv([["Fecha","Vehículo","Km","Litros","Importe con IVA","Gasolinera","Lleno"],
    ...[...D.repostajes].sort((a,b) => a.fecha.localeCompare(b.fecha)).map(r => [fFecha(r.fecha), vehPorId(r.veh)?.nombre || "", num(r.km), num(r.litros), num(r.importe), r.lugar, r.lleno ? "Sí" : "No"])], CONFIG.archivo);
};
"""

html = pagina(
    archivo="control-gasoil", app="tra-gasoil", clave="sam-tra-gasoil-v1", nombre_corto="Control de gasoil",
    titulo="Control de gasoil",
    descripcion="Apunta los repostajes y mira el consumo real de cada camión, los tramos que gastan de más y dónde te sale más barato repostar. Plantilla gratuita de Software a Medida.",
    sector="transporte", slug_sector="transporte",
    pestanas=[("repostar","Apuntar repostaje"),("consumo","Consumo y alertas"),("vehiculos","Tus vehículos")],
    vistas_html=VISTAS, js=JS, css=CSS_COMUN,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida controla el gasoil solo",
        "La plantilla funciona si se apunta cada ticket con sus kilómetros. Tu programa carga los repostajes de la tarjeta de combustible, cruza los kilómetros con el GPS o el tacógrafo y te avisa el mismo día de un consumo raro.",
        ["Cada ticket se apunta a mano.",
         "Los kilómetros dependen de que el conductor se acuerde.",
         "Los avisos los ves cuando entras a mirar.",
         "Un solo navegador; los conductores no pueden apuntar."],
        ["Repostajes cargados de la tarjeta de combustible o con una foto del ticket.",
         "Kilómetros del GPS o del tacógrafo, sin depender de nadie.",
         "Aviso el mismo día cuando un camión gasta de más.",
         "Gasoil de cada viaje dentro del margen de cada cliente."],
        "AdBlue, ranking de conducción eficiente, informe para la devolución del gasóleo profesional…"),
)
guardar("transporte", "control-gasoil", html)
