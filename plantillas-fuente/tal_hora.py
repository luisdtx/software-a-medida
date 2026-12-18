from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="hora">
    <div class="bloque">
      <div class="destacado" id="hero" aria-live="polite"></div>
      <div class="kpis" id="kpis"></div>
      <div class="dos-col">
        <div>
          <h3 class="sub">Dónde se te van las horas que pagas</h3>
          <div id="embudo"></div>
          <p class="nota" id="embudo-nota"></p>
        </div>
        <div>
          <h3 class="sub">Este mes, ¿llegas?</h3>
          <div class="grid-campos" style="grid-template-columns:1fr 1fr">
            <div><label for="m-horas">Horas facturadas este mes</label><div class="campo-unidad"><input class="campo dcha num" id="m-horas" data-p="mesHoras" inputmode="decimal"><span>h</span></div></div>
            <div><label for="m-dias">Días trabajados este mes</label><div class="campo-unidad"><input class="campo dcha num" id="m-dias" data-p="mesDias" inputmode="decimal"><span>días</span></div></div>
          </div>
          <div id="este-mes" style="margin-top:12px"></div>
          <h3 class="sub">De dónde sale el coste de tu hora</h3>
          <table class="desglose" id="desglose"></table>
        </div>
      </div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> las horas en reparaciones y las horas cobradas las apuntas tú cada mes. En tu programa a medida salen solas de las órdenes de trabajo: cada mecánico ficha al empezar y al terminar, y ves cada día si vas por encima o por debajo de tu punto muerto. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="mejorar" hidden>
    <div class="bloque">
      <div class="destacado" id="hero-mejorar" aria-live="polite"></div>
      <div class="dos-col">
        <div>
          <h3 class="sub">Lo que vale cada mejora en un año</h3>
          <p class="nota" style="margin-top:0">Cada barra es lo que ganarías de más en 12 meses haciendo solo esa mejora, con tus números de ahora.</p>
          <div class="barras" id="palancas"></div>
          <p class="nota" id="palancas-nota"></p>
        </div>
        <div>
          <h3 class="sub">Prueba tus cambios</h3>
          <div class="sim" id="sim"></div>
          <button class="btn-linea" id="sim-reset" type="button" style="margin-top:6px">Volver a mis números</button>
        </div>
      </div>
      <div class="tarjeta" id="sim-resultado" style="margin-top:18px"></div>
    </div>
  </section>

  <section class="vista" data-vista="equipo" hidden>
    <div class="bloque">
      <h2>Tu equipo, mecánico a mecánico</h2>
      <p class="intro">Apunta lo de un mes normal: las horas que cada uno está en el taller, las que pasa en reparaciones (las que ficha en las órdenes de trabajo) y las que acabas cobrando al cliente.</p>
      <div class="scroll"><table class="tabla" style="min-width:1020px"><thead><tr><th>Nombre y puesto</th><th class="dcha">Coste al mes (€)</th><th class="dcha">Horas en el taller</th><th class="dcha">Horas en reparaciones</th><th class="dcha">Horas cobradas</th><th>¿Repara?</th><th class="dcha">Productividad</th><th class="dcha">Eficiencia</th><th class="dcha">Te deja al mes</th><th></th></tr></thead><tbody id="cuerpo-equipo"></tbody>
        <tfoot><tr><td>Taller</td><td class="dcha num" id="t-coste"></td><td class="dcha num" id="t-pres"></td><td class="dcha num" id="t-fich"></td><td class="dcha num" id="t-fact"></td><td></td><td class="dcha num" id="t-prod"></td><td class="dcha num" id="t-efic"></td><td class="dcha num" id="t-deja"></td><td></td></tr></tfoot></table></div>
      <button class="btn-linea" id="nueva-persona" type="button" style="margin-top:10px">+ Añadir persona</button>
      <div class="dos-col" style="margin-top:18px">
        <div class="tarjeta"><h3>Productividad</h3><p class="tarjeta-pie">Horas en reparaciones entre horas en el taller. Lo que falta es tiempo muerto: esperar recambios o coches, limpiar, recados, días flojos.</p></div>
        <div class="tarjeta"><h3>Eficiencia</h3><p class="tarjeta-pie">Horas cobradas entre horas en reparaciones. Por debajo del 100 % regalas horas: diagnosis que no cobras, repasos, trabajos que se alargan. Por encima, el mecánico va más rápido que lo que cobras.</p></div>
      </div>
      <p class="nota">«Te deja al mes»: lo que cobras por sus horas a tu precio de mano de obra menos lo que te cuesta. Quien no repara (recepción, administración) también cuenta en el coste del taller, pero aquí sale en negativo porque no factura horas.</p>
    </div>
  </section>

  <section class="vista" data-vista="gastos" hidden>
    <div class="dos-col">
      <div class="bloque">
        <h2>Gastos del taller al mes</h2>
        <p class="intro">Todo lo que pagas aunque no entre ningún coche. Sin IVA y sin el personal, que va en «Tu equipo».</p>
        <table class="tabla"><thead><tr><th>Concepto</th><th class="dcha">Al mes (€)</th><th></th></tr></thead><tbody id="cuerpo-gastos"></tbody>
          <tfoot><tr><td>Total</td><td class="dcha num" id="total-gastos"></td><td></td></tr></tfoot></table>
        <button class="btn-linea" id="nuevo-gasto" type="button" style="margin-top:10px">+ Añadir gasto</button>
        <p class="nota">Si pagas algo una vez al año (un seguro, la revisión del elevador), divídelo entre 12. Si compraste una máquina sin financiar, pon su precio entre los meses que te va a durar.</p>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>Tus precios y tus objetivos</h2>
        <div class="grid-campos" style="grid-template-columns:1fr">
          <div><label for="p-precio">Lo que cobras por hora de mano de obra (sin IVA)</label><div class="campo-unidad"><input class="campo dcha num" id="p-precio" data-p="precio" inputmode="decimal"><span>€/h</span></div></div>
          <div><label for="p-rec">Recambios que vendes al mes (sin IVA)</label><div class="campo-unidad"><input class="campo dcha num" id="p-rec" data-p="recVenta" inputmode="decimal"><span>€</span></div></div>
          <div><label for="p-mrec">Lo que te queda de cada recambio (margen sobre la venta)</label><div class="campo-unidad"><input class="campo dcha num" id="p-mrec" data-p="recMargen" inputmode="decimal"><span>%</span></div></div>
          <div><label for="p-obj">Lo que quieres ganar al mes, después de pagarlo todo</label><div class="campo-unidad"><input class="campo dcha num" id="p-obj" data-p="objetivo" inputmode="decimal"><span>€</span></div></div>
          <div><label for="p-dias">Días que abres al mes</label><div class="campo-unidad"><input class="campo dcha num" id="p-dias" data-p="diasMes" inputmode="decimal"><span>días</span></div></div>
          <div><label for="p-oprod">Tu objetivo de productividad</label><div class="campo-unidad"><input class="campo dcha num" id="p-oprod" data-p="objProd" inputmode="decimal"><span>%</span></div></div>
          <div><label for="p-oefic">Tu objetivo de eficiencia</label><div class="campo-unidad"><input class="campo dcha num" id="p-oefic" data-p="objEfic" inputmode="decimal"><span>%</span></div></div>
        </div>
        <p class="nota">Margen de recambios: si compras un filtro a 6 € y lo vendes a 10 €, te quedan 4 €, el 40 % de la venta. Si no lo sabes, mira lo que te dejaron los recambios el año pasado entre lo que vendiste.</p>
      </div>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["hora","mejorar","equipo","gastos"],
  vistaImprimir: "hora",
  ejemplo(){
    const G = (concepto, mensual) => ({id:uid(), concepto, mensual});
    const P = (nombre, coste, presencia, fichadas, facturadas, productivo = true) => ({id:uid(), nombre, coste, presencia, fichadas, facturadas, productivo});
    return {ejemplo:true, precio:46, recVenta:16500, recMargen:27, objetivo:4000, diasMes:21, objProd:85, objEfic:100, mesHoras:236, mesDias:13,
      gastos:[G("Alquiler de la nave",1500), G("Luz y agua",340), G("Seguros (taller y responsabilidad civil)",190), G("Gestoría",160),
        G("Programa del taller, diagnosis y datos técnicos",210), G("Cuota de los elevadores y la máquina de diagnosis",420),
        G("Recogida de aceites, filtros y residuos",95), G("Herramienta pequeña y consumibles",230), G("Furgoneta y gasoil",260), G("Publicidad y web",80), G("Otros",140)],
      equipo:[P("Antonio (jefe de taller)",3100,160,120,126), P("Raúl (oficial de 1ª)",2550,160,138,141), P("Iván (oficial de 2ª)",2200,160,131,104),
        P("Hugo (aprendiz)",1450,160,96,58), P("Laura (recepción y facturas)",1750,160,0,0,false)]};
  },
  vacio(){ return {ejemplo:false, precio:"", recVenta:"", recMargen:"", objetivo:"", diasMes:21, objProd:85, objEfic:100, mesHoras:"", mesDias:"",
    gastos:[{id:uid(), concepto:"Alquiler", mensual:""}, {id:uid(), concepto:"Luz y agua", mensual:""}, {id:uid(), concepto:"Seguros", mensual:""}],
    equipo:[{id:uid(), nombre:"", coste:"", presencia:160, fichadas:"", facturadas:"", productivo:true}]}; },
  valido: d => d && Array.isArray(d.gastos) && Array.isArray(d.equipo),
  pintar: {},
};

/* ===== Cálculos ===== */
function base(){
  const rep = D.equipo.filter(p => p.productivo);
  const gastos = D.gastos.reduce((s,g) => s + num(g.mensual), 0), personal = D.equipo.reduce((s,p) => s + num(p.coste), 0);
  const pres = rep.reduce((s,p) => s + num(p.presencia), 0), fich = rep.reduce((s,p) => s + num(p.fichadas), 0), fact = rep.reduce((s,p) => s + num(p.facturadas), 0);
  return {gastos, personal, pres, fich, fact, prod: pres > 0 ? fich / pres : NaN, efic: fich > 0 ? fact / fich : NaN,
    precio: num(D.precio), recVenta: num(D.recVenta), recMargen: num(D.recMargen) / 100};
}
/* Resultado del mes con unos parámetros (sirve para el taller real y para el simulador) */
function resultado(b, x = {}){
  const precio = x.precio ?? b.precio, prod = x.prod ?? b.prod, efic = x.efic ?? b.efic, recM = x.recMargen ?? b.recMargen;
  const pres = b.pres + (x.presExtra || 0), gastos = (b.gastos * (x.gastosF ?? 1)) + (x.costeExtra || 0);
  const costes = gastos + b.personal;
  const fact = pres * (isFinite(prod) ? prod : 0) * (isFinite(efic) ? efic : 0);
  const recPorHora = b.fact > 0 ? b.recVenta / b.fact : 0;                // los recambios van con el trabajo: si facturas más horas, vendes más recambios
  const recVenta = fact * recPorHora * (x.recF ?? 1);
  const mo = fact * precio, margenRec = recVenta * recM, ben = mo + margenRec - costes;
  const contribHora = precio + recPorHora * (x.recF ?? 1) * recM;
  const pm = contribHora > 0 ? costes / contribHora : NaN;
  return {precio, prod, efic, fact, costes, mo, recVenta, margenRec, ben, pm, contribHora, costeHora: fact > 0 ? costes / fact : NaN,
    precioMin: fact > 0 ? (costes - margenRec) / fact : NaN, precioObj: fact > 0 ? (costes + num(D.objetivo) - margenRec) / fact : NaN};
}
const listo = b => b.pres > 0 && b.fact > 0 && (b.gastos + b.personal) > 0;

T.pintar.hora = function(){
  const b = base(), h = $("#hero");
  ["mesHoras","mesDias"].forEach(k => { const el = $(`[data-p="${k}"]`); if (el !== document.activeElement) el.value = enCampo(D[k]); });
  if (!listo(b)) {
    h.innerHTML = `<p class="frase">Pon tus gastos, tu equipo y las horas que cobras para saber cuántas horas tienes que facturar para no perder dinero.</p><p class="frase-sub" style="margin:0">Empieza por «Tu equipo» y «Gastos y precios».</p>`;
    ["#kpis","#embudo","#desglose","#este-mes"].forEach(s => $(s).innerHTML = ""); $("#embudo-nota").textContent = ""; return;
  }
  const r = resultado(b), dias = num(D.diasMes) || 21, ok = r.ben >= 0, obj = num(D.objetivo);
  h.innerHTML = `<p class="frase">Necesitas facturar <span class="num">${fNum(r.pm, 0)} horas</span> al mes para cubrir gastos: unas <span class="num">${fNum(r.pm / dias, 1)}</span> al día.</p>
    <p class="frase-sub" style="margin:0">Facturas ${fNum(r.fact, 0)} h al mes, así que ${ok ? `ganas <strong class="t-ok">${fEur0(r.ben)}</strong> al mes` : `pierdes <strong class="t-mal">${fEur0(-r.ben)}</strong> al mes`} con la mano de obra y los recambios.${obj > 0 ? (r.ben >= obj ? ` Llegas a tu objetivo de ${fEur0(obj)}.` : ` Para ganar tus ${fEur0(obj)} tendrías que cobrar la hora a <strong>${fEur(r.precioObj)}</strong> o facturar <strong>${fNum((r.costes + obj) / r.contribHora - r.fact, 0)} horas más</strong> al mes.`) : ""}</p>`;
  const rend = b.pres > 0 ? r.fact / b.pres : 0;
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Punto muerto</span><strong>${fNum(r.pm, 0)} h/mes</strong><small>${fNum(r.pm / dias, 1)} h al día · ${fPct(r.pm / r.fact)} de lo que facturas</small></div>
    <div class="kpi ${ok ? "ok" : "mal"}"><span>Te queda al mes</span><strong>${fEur0(r.ben)}</strong><small>${fEur0(r.ben * 12)} al año</small></div>
    <div class="kpi ${r.precio >= r.precioMin ? "" : "mal"}"><span>Precio mínimo por hora</span><strong>${fEur(r.precioMin)}</strong><small>Contando lo que te dejan los recambios · cobras ${fEur(r.precio)}</small></div>
    <div class="kpi"><span>Cada hora pagada se cobra</span><strong>${fPct(rend)}</strong><small>Productividad ${fPct(b.prod)} × eficiencia ${fPct(b.efic)}</small></div>`;
  const muerto = b.pres - b.fich, regal = Math.max(b.fich - b.fact, 0), mx = b.pres;
  const fila = (nom, h, cls, txt) => `<div class="fila"><span class="nom">${nom}</span><div class="pista"><div class="relleno ${cls}" style="width:${mx > 0 ? Math.max(h / mx * 100, .5) : 0}%"></div></div><span class="val num">${fNum(h, 0)} h</span></div>${txt ? `<p class="nota" style="margin:-2px 0 6px">${txt}</p>` : ""}`;
  $("#embudo").innerHTML = `<div class="barras embudo">${fila("Pagas", b.pres, "gris")}${fila("En reparaciones", b.fich, "ambar", `${fNum(muerto, 0)} h de tiempo muerto (${fPct(1 - b.prod)})`)}${fila("Cobras", b.fact, "verde", b.fact <= b.fich ? `${fNum(regal, 0)} h trabajadas y no cobradas (${fPct(1 - b.efic)})` : `Cobras ${fNum(b.fact - b.fich, 0)} h más de las que trabajas: vais más rápido que el baremo`)}</div>`;
  const perdidas = muerto + regal;
  $("#embudo-nota").innerHTML = perdidas > 0 ? `Cada mes pagas <strong>${fNum(perdidas, 0)} horas</strong> que no cobras. A tu precio son <strong>${fEur0(perdidas * r.precio)}</strong> al mes. Recuperar solo una de cada cinco serían <strong>${fEur0(perdidas * .2 * r.precio * 12)}</strong> al año.` : "";
  const hechos = num(D.mesHoras), dm = num(D.mesDias), em = $("#este-mes");
  if (hechos > 0 && dm > 0 && dm < dias) {
    const ritmo = hechos / dm, prev = ritmo * dias, quedan = dias - dm, falta = Math.max(r.pm - hechos, 0);
    em.innerHTML = `<p class="${prev >= r.pm ? "nota-ok" : "nota-mal"}">${prev >= r.pm ? `A este ritmo (${fNum(ritmo, 1)} h al día) cerrarás el mes con unas <strong>${fNum(prev, 0)} h</strong>: <strong>${fNum(prev - r.pm, 0)} por encima</strong> de tu punto muerto.` : `A este ritmo (${fNum(ritmo, 1)} h al día) cerrarás el mes con unas <strong>${fNum(prev, 0)} h</strong>: te faltarán <strong>${fNum(r.pm - prev, 0)}</strong> para cubrir gastos. Necesitas <strong>${fNum(falta / quedan, 1)} h al día</strong> los ${quedan} días que quedan.`}</p>
      <div class="prog"><div class="prog-cab"><span>Llevas ${fNum(hechos, 0)} h de ${fNum(r.pm, 0)} del punto muerto</span><strong>${fPct(hechos / r.pm)}</strong></div><div class="pista"><div class="relleno ${hechos >= r.pm ? "" : prev >= r.pm ? "justo" : "mal"}" style="width:${Math.min(hechos / r.pm, 1) * 100}%"></div></div></div>`;
  } else em.innerHTML = `<p class="nota" style="margin:0">Apunta las horas que llevas facturadas este mes y los días que has abierto, y te digo si vas a llegar.</p>`;
  const pct = v => r.costes > 0 ? `(${fPct(v / r.costes)})` : "";
  const top = [...D.gastos].filter(g => num(g.mensual) > 0).sort((a,b) => num(b.mensual) - num(a.mensual)).slice(0, 4), topS = top.reduce((s,g) => s + num(g.mensual), 0);
  $("#desglose").innerHTML = `
    <tr><td>Equipo <span class="sub-d">${pct(b.personal)}</span></td><td>${fEur(b.personal / r.fact)}</td></tr>
    ${top.map(g => `<tr><td>${esc(g.concepto) || "Sin nombre"} <span class="sub-d">${pct(num(g.mensual))}</span></td><td>${fEur(num(g.mensual) / r.fact)}</td></tr>`).join("")}
    ${b.gastos - topS > 0 ? `<tr><td>Resto de gastos</td><td>${fEur((b.gastos - topS) / r.fact)}</td></tr>` : ""}
    <tr class="total"><td>Coste de cada hora cobrada</td><td>${fEur(r.costeHora)}</td></tr>
    ${r.margenRec > 0 ? `<tr><td>Menos lo que te dejan los recambios por hora</td><td>−${fEur(r.margenRec / r.fact)}</td></tr><tr class="total"><td>Precio mínimo de tu hora</td><td>${fEur(r.precioMin)}</td></tr>` : ""}`;
};

/* ===== Qué mejorar ===== */
let SIM = null;
const simBase = () => { const b = base(); return {precio:b.precio, prod:(b.prod || 0) * 100, efic:(b.efic || 0) * 100, recF:100, recMargen:b.recMargen * 100, gastosF:100, mecanico:false}; };
function simX(b, s){
  const x = {precio:s.precio, prod:s.prod / 100, efic:s.efic / 100, recF:s.recF / 100, recMargen:s.recMargen / 100, gastosF:s.gastosF / 100};
  if (s.mecanico) { const rep = D.equipo.filter(p => p.productivo); x.presExtra = rep.length ? b.pres / rep.length : 160; x.costeExtra = num(D.costeNuevo) || 2300; }
  return x;
}
T.pintar.mejorar = function(){
  const b = base(), h = $("#hero-mejorar");
  if (!listo(b)) { h.innerHTML = `<p class="frase">Rellena primero «Tu equipo» y «Gastos y precios».</p>`; ["#palancas","#sim","#sim-resultado"].forEach(s => $(s).innerHTML = ""); $("#palancas-nota").textContent = ""; return; }
  const r0 = resultado(b), oP = (num(D.objProd) || 85) / 100, oE = (num(D.objEfic) || 100) / 100;
  const pal = [
    ["Cobrar 2 € más por hora", {precio:b.precio + 2}],
    [b.efic < oE ? `Llegar a tu eficiencia del ${fNum(oE * 100, 0)} % (cobrar las horas que regalas)` : "Cobrar 5 de cada 100 horas que regalas", {efic: b.efic < oE ? oE : b.efic * 1.05}],
    [b.prod < oP ? `Llegar a tu productividad del ${fNum(oP * 100, 0)} % (menos tiempo muerto)` : "Reducir el tiempo muerto 5 puntos", {prod: b.prod < oP ? oP : Math.min(b.prod + .05, 1)}],
    ["Ganar 3 puntos más en los recambios", {recMargen:b.recMargen + .03}],
    ["Vender un 10 % más de recambios en cada coche", {recF:1.1}],
    ["Recortar un 5 % los gastos fijos", {gastosF:.95}]
  ].map(([n, x]) => ({n, v:(resultado(b, x).ben - r0.ben) * 12})).filter(p => p.v > 0).sort((a,c) => c.v - a.v);
  const mx = pal[0]?.v || 1;
  h.innerHTML = pal.length ? `<p class="frase">Lo que más dinero te da: <span class="ok">${pal[0].n.toLowerCase()}</span>. Son <span class="num">${fEur0(pal[0].v)}</span> más al año.</p>
    <p class="frase-sub" style="margin:0">Antes de subir precios, mira cuánto te dejas en horas sin cobrar: suele ser lo más rápido de arreglar y el cliente no lo nota.</p>` : `<p class="frase">Tu taller ya está en tus objetivos.</p>`;
  $("#palancas").innerHTML = pal.map(p => `<div class="fila"><span class="nom" title="${esc(p.n)}">${esc(p.n)}</span><div class="pista"><div class="relleno verde" style="width:${p.v / mx * 100}%"></div></div><span class="val num">+${fEur0(p.v)}</span></div>`).join("");
  $("#palancas-nota").innerHTML = `Calculado con lo que facturas ahora (${fNum(r0.fact, 0)} h al mes) y suponiendo que vendes los mismos recambios por hora cobrada.`;
  if (!SIM) SIM = simBase();
  const sl = (k, etq, min, max, paso, unidad) => `<div class="sim-fila"><label for="s-${k}">${etq}</label><div class="rango"><input type="range" id="s-${k}" data-sim="${k}" min="${min}" max="${max}" step="${paso}" value="${SIM[k]}"><output id="o-${k}"></output></div></div>`;
  $("#sim").innerHTML = sl("precio","Precio de la hora", Math.max(Math.floor(b.precio - 10), 10), Math.ceil(b.precio + 20), .5) + sl("efic","Eficiencia (horas cobradas / trabajadas)", 50, 130, 1)
    + sl("prod","Productividad (horas en reparaciones / pagadas)", 40, 100, 1) + sl("recMargen","Margen de los recambios", 5, 50, .5) + sl("recF","Recambios vendidos por coche", 70, 150, 1) + sl("gastosF","Gastos fijos", 70, 130, 1)
    + `<label class="chk-sim"><input type="checkbox" data-sim="mecanico" ${SIM.mecanico ? "checked" : ""}> Contratar un mecánico más que cueste <input class="campo dcha num" style="width:90px" data-p="costeNuevo" value="${enCampo(D.costeNuevo || 2300)}" inputmode="decimal"> € al mes</label>`;
  pintarSim();
};
function pintarSim(){
  const b = base(), r0 = resultado(b), r = resultado(b, simX(b, SIM));
  const fmt = {precio:v => fEur(+v), efic:v => `${fNum(+v, 0)} %`, prod:v => `${fNum(+v, 0)} %`, recMargen:v => `${fNum(+v, 1)} %`, recF:v => `${v - 100 >= 0 ? "+" : ""}${v - 100} %`, gastosF:v => `${v - 100 >= 0 ? "+" : ""}${v - 100} %`};
  Object.keys(fmt).forEach(k => { const o = $(`#o-${k}`); if (o) o.textContent = fmt[k](SIM[k]); });
  const d = r.ben - r0.ben;
  $("#sim-resultado").innerHTML = `<h3>Con tus cambios</h3><table class="desglose">
    <tr><td>Horas cobradas al mes</td><td>${fNum(r0.fact, 0)} → ${fNum(r.fact, 0)} h</td></tr>
    <tr><td>Mano de obra al mes</td><td>${fEur0(r0.mo)} → ${fEur0(r.mo)}</td></tr>
    <tr><td>Lo que te dejan los recambios</td><td>${fEur0(r0.margenRec)} → ${fEur0(r.margenRec)}</td></tr>
    <tr><td>Gastos y equipo</td><td>${fEur0(r0.costes)} → ${fEur0(r.costes)}</td></tr>
    <tr><td>Punto muerto</td><td>${fNum(r0.pm, 0)} → ${fNum(r.pm, 0)} h al mes</td></tr>
    <tr class="total"><td>Te queda al mes</td><td><span class="${r.ben >= 0 ? "t-ok" : "t-mal"}">${fEur0(r.ben)}</span></td></tr></table>
    <p class="tarjeta-pie">${Math.abs(d) < 1 ? "Mueve las barras para ver qué pasa." : `${d > 0 ? "Ganarías" : "Perderías"} <strong>${fEur0(Math.abs(d))}</strong> ${d > 0 ? "más" : "menos"} al mes: <strong>${fEur0(Math.abs(d) * 12)}</strong> al año.`}${SIM.mecanico ? " El mecánico nuevo solo sale a cuenta si tienes trabajo para llenar sus horas: si ahora rechazas coches o das cita a más de una semana, probablemente sí." : ""}</p>`;
}

/* ===== Equipo y gastos ===== */
T.pintar.equipo = function(){
  const b = base(), oP = (num(D.objProd) || 85) / 100, oE = (num(D.objEfic) || 100) / 100, precio = num(D.precio);
  const chip = (v, obj, flojo) => !isFinite(v) ? "—" : `<span class="chip ${v >= obj ? "ok" : v >= flojo ? "justo" : "mal"}">${fPct(v)}</span>`;
  $("#cuerpo-equipo").innerHTML = D.equipo.map(p => { const pr = num(p.presencia) > 0 ? num(p.fichadas) / num(p.presencia) : NaN, ef = num(p.fichadas) > 0 ? num(p.facturadas) / num(p.fichadas) : NaN, deja = num(p.facturadas) * precio - num(p.coste);
    return `<tr data-col="equipo" data-id="${p.id}">
    <td><input class="campo w" data-f="nombre" value="${esc(p.nombre)}" placeholder="Ej. Raúl (oficial de 1ª)" aria-label="Nombre y puesto"></td>
    <td class="dcha"><input class="campo n dcha num" data-f="coste" inputmode="decimal" value="${enCampo(p.coste)}" aria-label="Coste al mes"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="presencia" inputmode="decimal" value="${enCampo(p.presencia)}" aria-label="Horas en el taller al mes"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="fichadas" inputmode="decimal" value="${enCampo(p.fichadas)}" aria-label="Horas en reparaciones al mes"${p.productivo ? "" : " disabled"}></td>
    <td class="dcha"><input class="campo s dcha num" data-f="facturadas" inputmode="decimal" value="${enCampo(p.facturadas)}" aria-label="Horas cobradas al mes"${p.productivo ? "" : " disabled"}></td>
    <td style="text-align:center"><input type="checkbox" data-f="productivo" ${p.productivo ? "checked" : ""} aria-label="Repara coches"></td>
    <td class="dcha" data-c="prod">${p.productivo ? chip(pr, oP, oP - .15) : "—"}</td><td class="dcha" data-c="efic">${p.productivo ? chip(ef, oE, oE - .15) : "—"}</td>
    <td class="dcha num" data-c="deja"><span class="${deja >= 0 ? "t-ok" : "t-mal"}">${fEur0(deja)}</span></td>
    <td><button class="quitar" type="button" data-quitar="equipo:${p.id}" aria-label="Quitar persona">✕</button></td></tr>`; }).join("");
  totalesEquipo(b);
};
function totalesEquipo(b = base()){
  const precio = num(D.precio);
  $("#t-coste").textContent = fEur0(b.personal); $("#t-pres").textContent = `${fNum(b.pres, 0)} h`; $("#t-fich").textContent = `${fNum(b.fich, 0)} h`; $("#t-fact").textContent = `${fNum(b.fact, 0)} h`;
  $("#t-prod").textContent = fPct(b.prod); $("#t-efic").textContent = fPct(b.efic); $("#t-deja").textContent = fEur0(b.fact * precio - b.personal);
}
T.pintar.gastos = function(){
  $("#cuerpo-gastos").innerHTML = D.gastos.map(g => `<tr data-col="gastos" data-id="${g.id}">
    <td><input class="campo w" data-f="concepto" value="${esc(g.concepto)}" placeholder="Concepto" aria-label="Concepto"></td>
    <td class="dcha"><input class="campo n dcha num" data-f="mensual" inputmode="decimal" value="${enCampo(g.mensual)}" aria-label="Importe al mes"></td>
    <td><button class="quitar" type="button" data-quitar="gastos:${g.id}" aria-label="Quitar gasto">✕</button></td></tr>`).join("");
  ["precio","recVenta","recMargen","objetivo","diasMes","objProd","objEfic"].forEach(k => { $(`#gastos [data-p="${k}"], [data-vista=gastos] [data-p="${k}"]`).value = enCampo(D[k]); });
  $("#total-gastos").textContent = fEur(base().gastos);
};

T.init = function(){
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.sim && el.type === "range") { SIM[el.dataset.sim] = +el.value; return pintarSim(); }
    if (el.dataset.p) { D[el.dataset.p] = vacioONum(el.value); guardar(); if (vistaActual === "hora") T.pintar.hora(); if (vistaActual === "mejorar" && el.dataset.p === "costeNuevo") pintarSim(); if (vistaActual === "gastos") $("#total-gastos").textContent = fEur(base().gastos); return; }
    const tr = el.closest("tr[data-col]");
    if (tr && el.dataset.f && el.type !== "checkbox") {
      const it = D[tr.dataset.col].find(x => x.id === tr.dataset.id);
      it[el.dataset.f] = ["concepto","nombre"].includes(el.dataset.f) ? el.value : vacioONum(el.value); guardar();
      if (tr.dataset.col === "gastos") $("#total-gastos").textContent = fEur(base().gastos); else totalesEquipo();
    }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.dataset.sim === "mecanico") { SIM.mecanico = el.checked; return pintarSim(); }
    if (el.dataset.f === "productivo") { D.equipo.find(x => x.id === el.closest("tr").dataset.id).productivo = el.checked; guardar(); T.pintar.equipo(); }
    else if (el.closest("tr[data-col=equipo]")) T.pintar.equipo();
  });
  document.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "nuevo-gasto") { D.gastos.push({id:uid(), concepto:"", mensual:""}); guardar(); T.pintar.gastos(); $$("#cuerpo-gastos input[data-f=concepto]").pop()?.focus(); }
    if (t.id === "nueva-persona") { D.equipo.push({id:uid(), nombre:"", coste:"", presencia:160, fichadas:"", facturadas:"", productivo:true}); guardar(); T.pintar.equipo(); $$("#cuerpo-equipo input[data-f=nombre]").pop()?.focus(); }
    if (t.id === "sim-reset") { SIM = simBase(); T.pintar.mejorar(); }
    if (t.dataset.quitar) { const [col, id] = t.dataset.quitar.split(":"); D[col] = D[col].filter(x => x.id !== id); guardar(); repintar(); }
  });
  document.addEventListener("click", e => { if (e.target.closest(".pestana")) SIM = null; }, true);
};

T.exportarCSV = function(){
  const b = base(), r = resultado(b);
  csv([["Concepto","Importe al mes"], ...D.gastos.map(g => [g.concepto, num(g.mensual)]), [],
    ["Persona","Coste al mes","Horas en el taller","Horas en reparaciones","Horas cobradas","Repara"], ...D.equipo.map(p => [p.nombre, num(p.coste), num(p.presencia), num(p.fichadas), num(p.facturadas), p.productivo ? "Sí" : "No"]), [],
    ["Resultado",""], ["Gastos y equipo al mes", r.costes], ["Horas cobradas al mes", r.fact], ["Punto muerto (horas al mes)", r.pm], ["Productividad (%)", b.prod * 100], ["Eficiencia (%)", b.efic * 100],
    ["Coste por hora cobrada", r.costeHora], ["Precio mínimo con recambios", r.precioMin], ["Precio para tu objetivo", r.precioObj], ["Te queda al mes", r.ben]], CONFIG.archivo);
};
"""

CSS = CSS_COMUN + """
.t-ok{color:var(--margen)}.t-mal{color:var(--coste)}
.relleno.gris{background:var(--iva)}.relleno.ambar{background:var(--ambar)}.relleno.verde{background:var(--margen)}
.embudo .fila{grid-template-columns:minmax(110px,150px) 1fr 70px}
.nota-ok,.nota-mal{margin:0 0 10px;padding:10px 12px;border-radius:8px}
.nota-ok{background:var(--margen-suave)}.nota-mal{background:var(--coste-suave)}
.sim-fila{margin-bottom:10px}
.sim-fila .rango{display:grid;grid-template-columns:1fr 76px;gap:10px;align-items:center}
.sim-fila .rango input{width:100%}
.sim-fila .rango output{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
.sim-fila label{display:block;font-size:.88rem;color:var(--gris);margin-bottom:2px}
.chk-sim{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px;font-size:.92rem}
.chk-sim input[type=checkbox]{width:18px;height:18px;accent-color:var(--margen)}
#palancas .fila{grid-template-columns:minmax(150px,300px) 1fr 96px}
#palancas .nom{white-space:normal;line-height:1.3}
@media (max-width:520px){#palancas .fila{grid-template-columns:1fr 90px}}
"""

html = pagina(
    archivo="precio-hora-punto-muerto", app="tal-hora2", clave="sam-tal-hora-v2", nombre_corto="Precio de la hora y punto muerto del taller",
    titulo="Precio de la hora y punto muerto del taller",
    descripcion="Cuántas horas tienes que facturar al mes para no perder dinero, dónde se te van las horas que pagas y qué mejora te da más beneficio. Plantilla gratuita de Software a Medida.",
    sector="talleres", slug_sector="talleres",
    pestanas=[("hora","Tu punto muerto"),("mejorar","Qué mejorar"),("equipo","Tu equipo"),("gastos","Gastos y precios")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida sabe cada día si llegas",
        "La plantilla calcula con las horas que apuntas tú una vez al mes. Tu programa las saca de las órdenes de trabajo y te dice cada día si vas por encima del punto muerto, qué mecánico regala horas y en qué trabajos.",
        ["Las horas de cada mecánico las apuntas a mano una vez al mes.",
         "Los gastos y los recambios los actualizas tú.",
         "No sabe en qué reparaciones ni con qué clientes se pierden las horas.",
         "Un solo navegador; no lo ve nadie más del taller."],
        ["Cada mecánico ficha en cada orden de trabajo desde el móvil o la tablet.",
         "Punto muerto, productividad y eficiencia al día, por mecánico y por tipo de trabajo.",
         "Aviso cuando una reparación se pasa de las horas del baremo, antes de entregar el coche.",
         "Tus gastos reales cada mes, sin apuntarlos dos veces."],
        "órdenes de trabajo, presupuestos con fotos para el cliente, recambios, avisos de revisión…"),
)
guardar("talleres", "precio-hora-punto-muerto", html)
