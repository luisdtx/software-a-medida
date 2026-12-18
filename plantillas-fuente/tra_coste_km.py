from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="coste">
    <div class="bloque">
      <div class="selector" id="sel-veh" role="group" aria-label="Vehículo"></div>
      <div class="destacado" id="hero" aria-live="polite"></div>
      <div class="kpis" id="kpis"></div>
      <div class="dos-col">
        <div>
          <h3 class="sub">De dónde sale cada kilómetro</h3>
          <table class="desglose" id="desglose"></table>
        </div>
        <div>
          <h3 class="sub">¿Y si cambia el gasoil o los kilómetros en vacío?</h3>
          <label class="nota" for="r-gasoil" style="display:block;margin:0 0 4px">Precio del gasoil (sin IVA)</label>
          <div class="rango"><input type="range" id="r-gasoil" min="0.9" max="1.8" step="0.01"><output id="o-gasoil"></output></div>
          <label class="nota" for="r-vacio" style="display:block;margin:14px 0 4px">Kilómetros en vacío</label>
          <div class="rango"><input type="range" id="r-vacio" min="0" max="60" step="1"><output id="o-vacio"></output></div>
          <div class="kpis" id="simul" style="margin-top:16px"></div>
          <p class="nota">Solo para probar: no cambia los datos que has guardado.</p>
        </div>
      </div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> los kilómetros, el consumo y los gastos los pones tú, normalmente de un año que ya pasó. En tu programa a medida salen solos de los repostajes, las facturas del taller y los viajes, y el coste por kilómetro de cada camión se recalcula cada mes. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="datos" hidden>
    <div class="bloque">
      <div class="selector" id="sel-veh2" role="group" aria-label="Vehículo"></div>
      <div id="form-veh"></div>
      <div class="fila-acciones" style="justify-content:flex-start;margin-top:16px"><button class="btn-linea" id="nuevo-veh" type="button">+ Añadir vehículo</button><button class="btn-borrar" id="borrar-veh" type="button">Quitar este vehículo</button></div>
    </div>
  </section>

  <section class="vista" data-vista="comparar" hidden>
    <div class="bloque">
      <h2>Tus vehículos, uno al lado del otro</h2>
      <p class="intro">Para saber qué camión te sale más caro y qué precio mínimo darle a cada servicio.</p>
      <div class="scroll"><table class="tabla" style="min-width:760px"><thead><tr><th>Vehículo</th><th class="dcha">Km al año</th><th class="dcha">Coste al año</th><th class="dcha">Por km</th><th class="dcha">Por km cargado</th><th class="dcha">Por hora</th><th class="dcha">Por día</th><th class="dcha">Precio mínimo por km cargado</th></tr></thead><tbody id="cuerpo-comp"></tbody></table></div>
    </div>
  </section>
"""

JS = r"""
const DEVOLUCION_L = 0.049, LIMITE_L = 50000;   // Gasóleo profesional: 49 € por cada 1.000 litros, hasta 50.000 litros por vehículo y año (orientativo)
const CAMPOS = [
  ["El vehículo", [["nombre","Nombre","txt"],["matricula","Matrícula","txt"],["gasProf","Tiene derecho a la devolución del gasóleo profesional (mercancías, 7,5 t o más)","chk"]]],
  ["Compra y financiación", [["compra","Precio de compra (€)"],["residual","Lo que valdrá cuando lo vendas (€)"],["anios","Años que lo vas a tener"],["financiacion","Intereses del préstamo o renting al año (€)"]]],
  ["Gastos fijos al año", [["seguro","Seguro (€)"],["impuestos","Impuesto de circulación (€)"],["itv","ITV y tacógrafo (€)"],["visado","Tarjeta de transporte, visado y gestoría (€)"],["conductor","Conductor: sueldo y Seguridad Social (€)"],["dietas","Dietas y pernoctas (€)"],["otros","Otros: GPS, móvil, aparcamiento (€)"]]],
  ["Gastos por kilómetro", [["consumo","Consumo (litros cada 100 km)"],["gasoil","Precio del gasoil sin IVA (€/l)"],["adblue","AdBlue (€ cada 100 km)"],["neumaticos","Juego de neumáticos completo (€)"],["vidaNeum","Km que duran los neumáticos"],["mantenimiento","Taller y mantenimiento (€/km)"],["peajes","Peajes (€/km de media)"]]],
  ["Lo que trabaja", [["km","Km al año"],["vacio","Km en vacío (%)"],["horas","Horas de trabajo al año"],["dias","Días de trabajo al año"],["margen","Beneficio que quieres ganar (%)"]]]
];
let vehSel = null, simG = null, simV = null;
const T = {
  vistas: ["coste","datos","comparar"],
  vistaImprimir: "coste",
  ejemplo(){
    const V = o => ({id:uid(), ...o});
    return {ejemplo:true, vehiculos:[
      V({nombre:"Camión rígido 3 ejes (12 t)", matricula:"1234 KLM", gasProf:true, compra:110000, residual:25000, anios:8, financiacion:2400, seguro:3800, impuestos:280, itv:450, visado:600, conductor:36000, dietas:6500, otros:1800, consumo:28, gasoil:1.25, adblue:0.9, neumaticos:2700, vidaNeum:120000, mantenimiento:0.06, peajes:0.02, km:90000, vacio:30, horas:2000, dias:225, margen:12}),
      V({nombre:"Tráiler (tractora y semirremolque)", matricula:"5678 LMN", gasProf:true, compra:195000, residual:40000, anios:7, financiacion:5000, seguro:5500, impuestos:500, itv:700, visado:700, conductor:38000, dietas:9000, otros:2000, consumo:32, gasoil:1.25, adblue:1.2, neumaticos:3600, vidaNeum:150000, mantenimiento:0.07, peajes:0.04, km:120000, vacio:20, horas:2100, dias:230, margen:10}),
      V({nombre:"Furgoneta 3,5 t", matricula:"9012 JKL", gasProf:false, compra:38000, residual:8000, anios:6, financiacion:900, seguro:1200, impuestos:150, itv:120, visado:200, conductor:28000, dietas:2000, otros:900, consumo:10, gasoil:1.25, adblue:0.3, neumaticos:600, vidaNeum:60000, mantenimiento:0.04, peajes:0.01, km:60000, vacio:25, horas:1900, dias:220, margen:15})]};
  },
  vacio(){ return {ejemplo:false, vehiculos:[{id:uid(), nombre:"Mi camión", matricula:"", gasProf:false, compra:"", residual:"", anios:8, financiacion:"", seguro:"", impuestos:"", itv:"", visado:"", conductor:"", dietas:"", otros:"", consumo:"", gasoil:1.25, adblue:"", neumaticos:"", vidaNeum:"", mantenimiento:"", peajes:"", km:"", vacio:25, horas:"", dias:"", margen:10}]}; },
  valido: d => d && Array.isArray(d.vehiculos) && d.vehiculos.length > 0,
  pintar: {},
};
const veh = () => D.vehiculos.find(v => v.id === vehSel) || D.vehiculos[0];
function calc(v, o = {}){
  const g = o.gasoil ?? num(v.gasoil), vac = (o.vacio ?? num(v.vacio)) / 100, km = num(v.km);
  const amort = num(v.anios) > 0 ? Math.max(num(v.compra) - num(v.residual), 0) / num(v.anios) : 0;
  const vehiculo = amort + num(v.financiacion), papeles = num(v.seguro) + num(v.impuestos) + num(v.itv) + num(v.visado);
  const persona = num(v.conductor) + num(v.dietas), otros = num(v.otros);
  const fijos = vehiculo + papeles + persona + otros;
  const litros = num(v.consumo) / 100 * km;
  const devol = v.gasProf ? Math.min(litros, LIMITE_L) * DEVOLUCION_L : 0;
  const gasoil = litros * g - devol + num(v.adblue) / 100 * km;
  const neum = num(v.vidaNeum) > 0 ? num(v.neumaticos) / num(v.vidaNeum) * km : 0;
  const mant = num(v.mantenimiento) * km, peajes = num(v.peajes) * km;
  const total = fijos + gasoil + neum + mant + peajes;
  const cargados = km * (1 - vac);
  return {km, cargados, total, fijos, vehiculo, papeles, persona, otros, gasoil, neum, mant, peajes, devol, litros,
    porKm: km > 0 ? total / km : NaN, porCargado: cargados > 0 ? total / cargados : NaN,
    porHora: num(v.horas) > 0 ? total / num(v.horas) : NaN, porDia: num(v.dias) > 0 ? total / num(v.dias) : NaN,
    minimo: cargados > 0 ? total / cargados * (1 + num(v.margen) / 100) : NaN};
}
function pintarSelector(sel){
  $(sel).innerHTML = D.vehiculos.map(v => `<button type="button" data-veh="${v.id}" aria-pressed="${v.id === veh().id}">${esc(v.nombre) || "Sin nombre"}</button>`).join("");
}
T.pintar.coste = function(){
  const v = veh(); vehSel = v.id; pintarSelector("#sel-veh");
  const c = calc(v);
  if (!(c.km > 0) || !(c.total > 0)) {
    $("#hero").innerHTML = `<p class="frase">Rellena los datos de ${esc(v.nombre) || "tu vehículo"} para saber lo que te cuesta cada kilómetro.</p>`;
    ["#kpis","#desglose","#simul"].forEach(s => $(s).innerHTML = ""); return;
  }
  $("#hero").innerHTML = `<p class="frase">Cada kilómetro cargado te cuesta <span class="num">${fEur(c.porCargado)}</span>.</p>
    <p class="frase-sub" style="margin:0">Con un ${fNum(num(v.vacio),0)} % de kilómetros en vacío, para ganar un ${fNum(num(v.margen),0)} % no deberías bajar de <strong>${fEur(c.minimo)}</strong> por km cargado. Si cobras por horas: <strong>${fEur(c.porHora * (1 + num(v.margen)/100))}</strong> la hora.</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Te cuesta al año</span><strong>${fEur0(c.total)}</strong><small>Fijos ${fEur0(c.fijos)} · por km ${fEur0(c.total - c.fijos)}</small></div>
    <div class="kpi"><span>Por kilómetro (todos)</span><strong>${fEur(c.porKm)}</strong><small>${fNum(c.km,0)} km al año</small></div>
    <div class="kpi"><span>Por hora</span><strong>${fEur(c.porHora)}</strong><small>${fNum(num(v.horas),0)} h al año</small></div>
    <div class="kpi"><span>Por día de trabajo</span><strong>${fEur0(c.porDia)}</strong><small>${fNum(num(v.dias),0)} días al año</small></div>`;
  const filas = [["Camión: amortización e intereses", c.vehiculo],["Conductor y dietas", c.persona],["Seguro, impuestos, ITV y papeles", c.papeles],
    [`Gasoil y AdBlue${c.devol ? ` <span class="sub-d">(ya descontados ${fEur0(c.devol)} de devolución)</span>` : ""}`, c.gasoil],["Neumáticos", c.neum],["Taller y mantenimiento", c.mant],["Peajes", c.peajes],["Otros", c.otros]];
  $("#desglose").innerHTML = filas.filter(f => f[1] > 0).map(([n, x]) => `<tr><td>${n} <span class="sub-d">(${fPct(x / c.total)})</span></td><td>${fEur(x / c.cargados)}</td></tr>`).join("")
    + `<tr class="total"><td>Coste por km cargado</td><td>${fEur(c.porCargado)}</td></tr>`;
  const rg = $("#r-gasoil"), rv = $("#r-vacio");
  rg.value = simG ?? num(v.gasoil); rv.value = simV ?? num(v.vacio);
  pintarSimul();
};
function pintarSimul(){
  const v = veh(), g = num($("#r-gasoil").value), va = num($("#r-vacio").value), base = calc(v), c = calc(v, {gasoil:g, vacio:va});
  $("#o-gasoil").textContent = fEur(g); $("#o-vacio").textContent = `${va} %`;
  const dif = c.total - base.total;
  $("#simul").innerHTML = `<div class="kpi"><span>Por km cargado</span><strong>${fEur(c.porCargado)}</strong><small>Ahora ${fEur(base.porCargado)}</small></div>
    <div class="kpi ${dif > 0 ? "mal" : dif < 0 ? "ok" : ""}"><span>Diferencia al año</span><strong>${dif > 0 ? "+" : ""}${fEur0(dif)}</strong><small>Por el gasoil</small></div>`;
}

T.pintar.datos = function(){
  const v = veh(); vehSel = v.id; pintarSelector("#sel-veh2");
  $("#form-veh").innerHTML = CAMPOS.map(([tit, cs]) => `<h3 class="sub">${tit}</h3><div class="grid-campos">${cs.map(([k, et, t]) =>
    t === "chk" ? `<div style="grid-column:1/-1"><label style="display:flex;gap:8px;align-items:center;color:var(--tinta);font-size:.95rem"><input type="checkbox" data-v="${k}" ${v[k] ? "checked" : ""}> ${et}</label></div>`
    : `<div><label for="v-${k}">${et}</label><input class="campo ${t === "txt" ? "" : "dcha num"}" id="v-${k}" data-v="${k}" ${t === "txt" ? "" : 'inputmode="decimal"'} value="${t === "txt" ? esc(v[k]) : enCampo(v[k])}"></div>`).join("")}</div>`).join("")
    + `<p class="nota">La devolución del gasóleo profesional es de 49 € por cada 1.000 litros, hasta 50.000 litros por vehículo y año, para camiones de mercancías de 7,5 t o más inscritos en el censo de la Agencia Tributaria y pagando con la tarjeta de gasóleo profesional. Lo aplicamos de forma orientativa: confírmalo con tu gestoría.</p>`;
  $("#borrar-veh").hidden = D.vehiculos.length < 2;
};

T.pintar.comparar = function(){
  $("#cuerpo-comp").innerHTML = D.vehiculos.map(v => { const c = calc(v); return `<tr><td><strong>${esc(v.nombre)}</strong><br><span class="nota" style="margin:0">${esc(v.matricula)}</span></td>
    <td class="dcha num">${fNum(c.km,0)}</td><td class="dcha num">${fEur0(c.total)}</td><td class="dcha num">${fEur(c.porKm)}</td><td class="dcha num" style="font-weight:700">${fEur(c.porCargado)}</td>
    <td class="dcha num">${fEur(c.porHora)}</td><td class="dcha num">${fEur0(c.porDia)}</td><td class="dcha num"><span class="chip justo">${fEur(c.minimo)}</span></td></tr>`; }).join("");
};

T.init = function(){
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.veh) { vehSel = t.dataset.veh; simG = simV = null; repintar(); }
    if (t.id === "nuevo-veh") { const n = T.vacio().vehiculos[0]; n.nombre = `Vehículo ${D.vehiculos.length + 1}`; D.vehiculos.push(n); vehSel = n.id; guardar(); T.pintar.datos(); $("#v-nombre")?.select(); }
    if (t.id === "borrar-veh") { if (D.vehiculos.length < 2 || !(await confirmar(`¿Quitar ${veh().nombre}?`))) return; D.vehiculos = D.vehiculos.filter(v => v.id !== veh().id); vehSel = D.vehiculos[0].id; guardar(); T.pintar.datos(); }
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "r-gasoil") { simG = num(el.value); return pintarSimul(); }
    if (el.id === "r-vacio") { simV = num(el.value); return pintarSimul(); }
    if (el.dataset.v && el.type !== "checkbox") { const v = veh(); v[el.dataset.v] = ["nombre","matricula"].includes(el.dataset.v) ? el.value : vacioONum(el.value); guardar();
      if (el.dataset.v === "nombre") pintarSelector("#sel-veh2"); }
  });
  document.addEventListener("change", e => { const el = e.target; if (el.dataset.v && el.type === "checkbox") { veh()[el.dataset.v] = el.checked; guardar(); } });
};

T.exportarCSV = function(){
  const f = [["Vehículo","Matrícula","Km al año","Coste al año","Fijos","Gasoil y AdBlue","Neumáticos","Mantenimiento","Peajes","Por km","Por km cargado","Por hora","Por día","Precio mínimo por km cargado"]];
  D.vehiculos.forEach(v => { const c = calc(v); f.push([v.nombre, v.matricula, c.km, c.total, c.fijos, c.gasoil, c.neum, c.mant, c.peajes, c.porKm, c.porCargado, c.porHora, c.porDia, c.minimo]); });
  csv(f, CONFIG.archivo);
};
"""

html = pagina(
    archivo="coste-km", app="tra-coste-km", clave="sam-tra-coste-km-v1", nombre_corto="Coste real por km y por hora",
    titulo="Coste real por km y por hora",
    descripcion="Calcula lo que te cuesta de verdad cada kilómetro, cada hora y cada día de tu camión o furgoneta, y el precio mínimo al que deberías trabajar. Plantilla gratuita de Software a Medida.",
    sector="transporte", slug_sector="transporte",
    pestanas=[("coste","Tu coste"),("datos","Datos del vehículo"),("comparar","Comparar vehículos")],
    vistas_html=VISTAS, js=JS, css=CSS_COMUN,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida calcula tu coste por km cada mes, solo",
        "La plantilla calcula con los datos que tú le das, normalmente de un año que ya pasó. Tu programa los saca de los repostajes, las facturas del taller y los viajes, y te avisa cuando un camión empieza a salirte más caro.",
        ["Consumo, kilómetros y gastos los pones tú.",
         "Un cálculo anual; no ves cómo cambia mes a mes.",
         "No sabe qué viajes hace cada camión ni con qué cliente.",
         "Un solo navegador; no lo ve nadie más."],
        ["Coste por km de cada vehículo recalculado cada mes con tus datos reales.",
         "Gasoil cargado de las tarjetas de combustible, facturas del taller con una foto.",
         "Precio mínimo para cada presupuesto según el vehículo y los km en vacío.",
         "Aviso cuando un camión sube de coste o de consumo."],
        "rentabilidad por cliente y ruta, control de tacógrafo, documentación de los conductores…"),
)
guardar("transporte", "coste-km", html)
