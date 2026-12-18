from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="hora">
    <div class="bloque">
      <div class="destacado" id="hero" aria-live="polite"></div>
      <div class="kpis" id="kpis"></div>
      <div class="dos-col">
        <div>
          <h3 class="sub">De dónde sale tu hora</h3>
          <table class="desglose" id="desglose"></table>
        </div>
        <div>
          <h3 class="sub">Lo que pesa de verdad: las horas que facturas</h3>
          <p class="nota" style="margin-top:0">De cada hora que tus mecánicos están en el taller, ¿cuántas acabas cobrando? Mueve la barra y mira cómo cambia tu precio mínimo.</p>
          <div class="rango"><input type="range" id="r-ocup" min="40" max="100" step="1" aria-label="Horas facturadas sobre horas en el taller"><output id="o-ocup"></output></div>
          <table class="tabla" style="margin-top:14px"><thead><tr><th>Horas facturadas</th><th class="dcha">Tu hora te cuesta</th><th class="dcha">Con tu beneficio</th></tr></thead><tbody id="tabla-ocup"></tbody></table>
        </div>
      </div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> el porcentaje de horas facturadas te lo inventas o lo calculas a ojo. En tu programa a medida sale solo de las órdenes de trabajo: cada mecánico ficha en cada reparación y ves, mecánico a mecánico, cuántas horas se cobran y cuántas se regalan. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="gastos" hidden>
    <div class="dos-col">
      <div class="bloque">
        <h2>Gastos del taller al mes</h2>
        <p class="intro">Todo lo que pagas aunque no entre ningún coche. Sin IVA.</p>
        <table class="tabla"><thead><tr><th>Concepto</th><th class="dcha">Al mes (€)</th><th></th></tr></thead><tbody id="cuerpo-gastos"></tbody>
          <tfoot><tr><td>Total</td><td class="dcha num" id="total-gastos"></td><td></td></tr></tfoot></table>
        <button class="btn-linea" id="nuevo-gasto" type="button" style="margin-top:10px">+ Añadir gasto</button>
        <p class="nota">Si pagas algo una vez al año (un seguro, el mantenimiento del elevador), divídelo entre 12. Si compraste una máquina sin financiar, pon su precio entre los meses que te va a durar.</p>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>Tu objetivo y tu precio</h2>
        <div class="grid-campos" style="grid-template-columns:1fr">
          <div><label for="p-precio">Lo que cobras ahora por hora (sin IVA)</label><div class="campo-unidad"><input class="campo dcha num" id="p-precio" data-p="precio" inputmode="decimal"><span>€/h</span></div></div>
          <div><label for="p-ocup">De cada 100 horas en el taller, ¿cuántas facturas?</label><div class="campo-unidad"><input class="campo dcha num" id="p-ocup" data-p="ocupacion" inputmode="decimal"><span>%</span></div></div>
          <div><label for="p-ben">Beneficio que quieres ganar sobre el coste</label><div class="campo-unidad"><input class="campo dcha num" id="p-ben" data-p="beneficio" inputmode="decimal"><span>%</span></div></div>
        </div>
        <p class="nota">Las horas facturadas nunca son el 100 %: hay tiempo de diagnosis que no se cobra, esperas de recambios, limpieza, garantías y repasos. Si no lo sabes, empieza con un 65 o un 70 %.</p>
      </div>
    </div>
  </section>

  <section class="vista" data-vista="equipo" hidden>
    <div class="bloque">
      <h2>Tu equipo</h2>
      <p class="intro">Lo que te cuesta cada persona al mes (sueldo bruto más Seguridad Social de empresa, o tu cuota de autónomo y lo que te pagas tú) y las horas que está en el taller.</p>
      <div class="scroll"><table class="tabla" style="min-width:620px"><thead><tr><th>Nombre y puesto</th><th class="dcha">Coste al mes (€)</th><th class="dcha">Horas al mes en el taller</th><th>¿Repara coches?</th><th></th></tr></thead><tbody id="cuerpo-equipo"></tbody>
        <tfoot><tr><td>Total</td><td class="dcha num" id="total-equipo"></td><td class="dcha num" id="total-horas"></td><td></td><td></td></tr></tfoot></table></div>
      <button class="btn-linea" id="nueva-persona" type="button" style="margin-top:10px">+ Añadir persona</button>
      <p class="nota">Quien no repara (recepción, administración, el jefe si solo atiende clientes) también cuenta en el coste, pero no aporta horas que cobrar. Por eso sube el precio de la hora de los demás.</p>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["hora","gastos","equipo"],
  vistaImprimir: "hora",
  ejemplo(){
    const G = (concepto, mensual) => ({id:uid(), concepto, mensual});
    const P = (nombre, coste, horas, productivo) => ({id:uid(), nombre, coste, horas, productivo});
    return {ejemplo:true, precio:42, ocupacion:65, beneficio:15,
      gastos:[G("Alquiler de la nave",1400), G("Luz y agua",320), G("Seguros (taller y responsabilidad civil)",180), G("Gestoría",150),
        G("Programa de diagnosis y suscripciones de datos técnicos",120), G("Cuota de los elevadores y la máquina de diagnosis",410),
        G("Recogida de aceites, filtros y residuos",90), G("Herramienta pequeña y consumibles",200), G("Publicidad y web",60), G("Otros",120)],
      equipo:[P("Antonio (jefe de taller)",2600,160,true), P("Raúl (oficial de 1ª)",2450,160,true), P("Iván (oficial de 2ª)",2150,160,true), P("Laura (recepción y facturas)",1700,140,false)]};
  },
  vacio(){ return {ejemplo:false, precio:"", ocupacion:70, beneficio:15, gastos:[{id:uid(), concepto:"Alquiler", mensual:""}, {id:uid(), concepto:"Luz y agua", mensual:""}, {id:uid(), concepto:"Seguros", mensual:""}], equipo:[{id:uid(), nombre:"", coste:"", horas:160, productivo:true}]}; },
  valido: d => d && Array.isArray(d.gastos) && Array.isArray(d.equipo),
  pintar: {},
};

function calc(ocup){
  const gastos = D.gastos.reduce((s,g) => s + num(g.mensual), 0);
  const personal = D.equipo.reduce((s,p) => s + num(p.coste), 0);
  const horasTaller = D.equipo.filter(p => p.productivo).reduce((s,p) => s + num(p.horas), 0);
  const oc = (ocup ?? num(D.ocupacion)) / 100;
  const vendibles = horasTaller * oc, total = gastos + personal;
  const coste = vendibles > 0 ? total / vendibles : NaN, ben = num(D.beneficio) / 100;
  const precio = num(D.precio);
  return {gastos, personal, total, horasTaller, vendibles, coste, recomendado: coste * (1 + ben), precio,
    porHora: precio - coste, alMes: (precio - coste) * vendibles, necesarias: precio > 0 ? total / precio : NaN};
}

T.pintar.hora = function(){
  const c = calc();
  const h = $("#hero");
  if (!(c.vendibles > 0) || !(c.total > 0)) {
    h.innerHTML = `<p class="frase">Pon tus gastos y tu equipo para saber lo que te cuesta de verdad cada hora de taller.</p><p class="frase-sub" style="margin:0">Empieza por “Gastos del taller” y “Tu equipo”.</p>`;
    $("#kpis").innerHTML = ""; $("#desglose").innerHTML = ""; $("#tabla-ocup").innerHTML = ""; return;
  }
  const bien = c.precio >= c.recomendado, cubre = c.precio >= c.coste;
  h.innerHTML = `<p class="frase">Cada hora que facturas te cuesta <span class="num">${fEur(c.coste)}</span>.${c.precio > 0 ? ` La cobras a <span class="${bien ? "ok" : "mal"} num">${fEur(c.precio)}</span>.` : ""}</p>
    <p class="frase-sub" style="margin:0">${!(c.precio > 0) ? `Para ganar un ${fNum(num(D.beneficio),0)} % tendrías que cobrarla a <strong>${fEur(c.recomendado)}</strong> sin IVA.`
      : !cubre ? `Pierdes <strong>${fEur(-c.porHora)}</strong> en cada hora: unos <strong>${fEur0(-c.alMes)}</strong> al mes que tienen que salir de los recambios. Para ganar un ${fNum(num(D.beneficio),0)} % tendrías que cobrarla a <strong>${fEur(c.recomendado)}</strong>.`
      : !bien ? `Ganas <strong>${fEur(c.porHora)}</strong> por hora (${fEur0(c.alMes)} al mes), pero por debajo de tu objetivo. Para ganar un ${fNum(num(D.beneficio),0)} % tendrías que cobrarla a <strong>${fEur(c.recomendado)}</strong>.`
      : `Ganas <strong>${fEur(c.porHora)}</strong> en cada hora: unos <strong>${fEur0(c.alMes)}</strong> al mes solo en mano de obra, por encima de tu objetivo.`}</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Te cuesta el taller al mes</span><strong>${fEur0(c.total)}</strong><small>Gastos ${fEur0(c.gastos)} · equipo ${fEur0(c.personal)}</small></div>
    <div class="kpi"><span>Horas que facturas al mes</span><strong>${fNum(c.vendibles,0)} h</strong><small>De ${fNum(c.horasTaller,0)} h en el taller (${fNum(num(D.ocupacion),0)} %)</small></div>
    <div class="kpi ${cubre ? "" : "mal"}"><span>Precio mínimo por hora</span><strong>${fEur(c.coste)}</strong><small>Por debajo pierdes dinero</small></div>
    <div class="kpi"><span>Precio para ganar un ${fNum(num(D.beneficio),0)} %</span><strong>${fEur(c.recomendado)}</strong><small>${fEur(c.recomendado * 1.21)} con IVA</small></div>`;
  const pct = v => c.total > 0 ? fPct(v / c.total) : "";
  const top = [...D.gastos].filter(g => num(g.mensual) > 0).sort((a,b) => num(b.mensual) - num(a.mensual)).slice(0, 4);
  $("#desglose").innerHTML = `
    <tr><td>Equipo <span class="sub-d">(${pct(c.personal)})</span></td><td>${fEur(c.personal / c.vendibles)}</td></tr>
    ${top.map(g => `<tr><td>${esc(g.concepto) || "Sin nombre"} <span class="sub-d">(${pct(num(g.mensual))})</span></td><td>${fEur(num(g.mensual) / c.vendibles)}</td></tr>`).join("")}
    ${D.gastos.length > top.length ? `<tr><td>Resto de gastos</td><td>${fEur((c.gastos - top.reduce((s,g) => s + num(g.mensual), 0)) / c.vendibles)}</td></tr>` : ""}
    <tr class="total"><td>Coste de cada hora facturada</td><td>${fEur(c.coste)}</td></tr>`;
  const r = $("#r-ocup"); r.value = num(D.ocupacion) || 70; $("#o-ocup").textContent = `${r.value} %`;
  pintarOcup();
};
function pintarOcup(){
  const actual = num($("#r-ocup").value), ben = 1 + num(D.beneficio) / 100;
  const filas = [...new Set([50, 60, 70, 80, 90, actual])].sort((a,b) => a - b);
  $("#tabla-ocup").innerHTML = filas.map(o => { const c = calc(o); return `<tr${o === actual ? ' style="font-weight:700;background:var(--sel)"' : ""}><td>${o} %${o === num(D.ocupacion) ? " (ahora)" : ""}</td><td class="dcha num">${fEur(c.coste)}</td><td class="dcha num">${fEur(c.coste * ben)}</td></tr>`; }).join("");
  $("#o-ocup").textContent = `${actual} %`;
}

T.pintar.gastos = function(){
  $("#cuerpo-gastos").innerHTML = D.gastos.map(g => `<tr data-col="gastos" data-id="${g.id}">
    <td><input class="campo w" data-f="concepto" value="${esc(g.concepto)}" placeholder="Concepto" aria-label="Concepto"></td>
    <td class="dcha"><input class="campo n dcha num" data-f="mensual" inputmode="decimal" value="${enCampo(g.mensual)}" aria-label="Importe al mes"></td>
    <td><button class="quitar" type="button" data-quitar="gastos:${g.id}" aria-label="Quitar gasto">✕</button></td></tr>`).join("");
  ["precio","ocupacion","beneficio"].forEach(k => { $(`[data-p="${k}"]`).value = enCampo(D[k]); });
  totales();
};
T.pintar.equipo = function(){
  $("#cuerpo-equipo").innerHTML = D.equipo.map(p => `<tr data-col="equipo" data-id="${p.id}">
    <td><input class="campo w" data-f="nombre" value="${esc(p.nombre)}" placeholder="Ej. Raúl (oficial de 1ª)" aria-label="Nombre y puesto"></td>
    <td class="dcha"><input class="campo n dcha num" data-f="coste" inputmode="decimal" value="${enCampo(p.coste)}" aria-label="Coste al mes"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="horas" inputmode="decimal" value="${enCampo(p.horas)}" aria-label="Horas al mes"></td>
    <td style="text-align:center"><input type="checkbox" data-f="productivo" ${p.productivo ? "checked" : ""} aria-label="Repara coches"></td>
    <td><button class="quitar" type="button" data-quitar="equipo:${p.id}" aria-label="Quitar persona">✕</button></td></tr>`).join("");
  totales();
};
function totales(){
  const c = calc();
  if ($("#total-gastos")) $("#total-gastos").textContent = fEur(c.gastos);
  if ($("#total-equipo")) $("#total-equipo").textContent = fEur(c.personal);
  if ($("#total-horas")) $("#total-horas").textContent = `${fNum(c.horasTaller,0)} h que reparan`;
}

T.init = function(){
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "r-ocup") return pintarOcup();
    if (el.dataset.p) { D[el.dataset.p] = vacioONum(el.value); guardar(); return; }
    const tr = el.closest("tr[data-col]");
    if (tr && el.dataset.f && el.type !== "checkbox") {
      const it = D[tr.dataset.col].find(x => x.id === tr.dataset.id);
      it[el.dataset.f] = ["concepto","nombre"].includes(el.dataset.f) ? el.value : vacioONum(el.value); guardar(); totales();
    }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.dataset.f === "productivo") { D.equipo.find(x => x.id === el.closest("tr").dataset.id).productivo = el.checked; guardar(); totales(); }
  });
  document.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "nuevo-gasto") { D.gastos.push({id:uid(), concepto:"", mensual:""}); guardar(); T.pintar.gastos(); $$("#cuerpo-gastos input[data-f=concepto]").pop()?.focus(); }
    if (t.id === "nueva-persona") { D.equipo.push({id:uid(), nombre:"", coste:"", horas:160, productivo:true}); guardar(); T.pintar.equipo(); $$("#cuerpo-equipo input[data-f=nombre]").pop()?.focus(); }
    if (t.dataset.quitar) { const [col, id] = t.dataset.quitar.split(":"); D[col] = D[col].filter(x => x.id !== id); guardar(); repintar(); }
  });
};

T.exportarCSV = function(){
  const c = calc();
  csv([["Concepto","Importe al mes"], ...D.gastos.map(g => [g.concepto, num(g.mensual)]), [],
    ["Persona","Coste al mes","Horas al mes","Repara"], ...D.equipo.map(p => [p.nombre, num(p.coste), num(p.horas), p.productivo ? "Sí" : "No"]), [],
    ["Resultado",""], ["Coste total al mes", c.total], ["Horas facturadas al mes", c.vendibles], ["Coste por hora facturada", c.coste], ["Precio con tu beneficio", c.recomendado], ["Precio actual", c.precio]], CONFIG.archivo);
};
"""

html = pagina(
    archivo="coste-hora-taller", app="tal-hora", clave="sam-tal-hora-v1", nombre_corto="Coste real de la hora de taller",
    titulo="Coste real de la hora de taller",
    descripcion="Calcula lo que te cuesta de verdad cada hora que facturas en tu taller y a cuánto tienes que cobrarla. Plantilla gratuita de Software a Medida.",
    sector="talleres", slug_sector="talleres",
    pestanas=[("hora","Tu hora de taller"),("gastos","Gastos del taller"),("equipo","Tu equipo")],
    vistas_html=VISTAS, js=JS, css=CSS_COMUN,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida sabe cuántas horas cobras de verdad",
        "La plantilla calcula tu hora con un porcentaje que pones tú a ojo. Tu programa lo saca de las órdenes de trabajo y te dice qué mecánico, qué tipo de reparación y qué cliente se comen las horas.",
        ["El porcentaje de horas facturadas lo estimas tú.",
         "Los gastos los tienes que poner y actualizar a mano.",
         "No sabe qué mecánico ni qué reparación regala horas.",
         "Un solo navegador; no lo ve nadie más del taller."],
        ["Cada mecánico ficha en cada orden de trabajo desde el móvil o la tablet.",
         "Horas facturadas frente a trabajadas, por mecánico y por tipo de trabajo.",
         "Tu precio por hora calculado cada mes con tus gastos reales.",
         "Te avisa cuando una reparación se pasa de las horas del baremo."],
        "órdenes de trabajo, presupuestos con fotos para el cliente, recambios, avisos de revisión…"),
)
guardar("talleres", "coste-hora-taller", html)
