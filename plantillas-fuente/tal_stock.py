from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

PERIODO = '<label class="periodo">Periodo <select class="campo" data-periodo><option value="90">Últimos 3 meses</option><option value="180">Últimos 6 meses</option><option value="365">Último año</option><option value="0">Todo</option></select></label>'

VISTAS = r"""
  <section class="vista" data-vista="fugas">
    <div class="bloque">
      <div class="cab-tabla"><div class="destacado" id="hero" aria-live="polite" style="margin:0;flex:1;min-width:280px"></div>""" + PERIODO + r"""</div>
      <div class="kpis" id="kpis"></div>
      <h3 class="sub">Dónde se te va el dinero en recambios</h3>
      <div class="barras" id="barras-fugas"></div>
      <p class="nota">Lo que no cobras, lo que vendes por debajo de tu margen y lo que te deben los proveedores, en el periodo elegido. Lo parado en la estantería es lo que te cuesta en un año tenerlo ahí (dinero inmovilizado y piezas que pierden valor).</p>
      <div class="tarjeta" id="acciones" style="margin-top:16px"></div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> los recambios de cada coche y el stock los apuntas tú. En tu programa a medida salen solos del albarán del proveedor y de la orden de trabajo: si un recambio entra para un coche y no sale en la factura, te avisa antes de entregarlo. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="coches" hidden>
    <form class="bloque alta" id="f-pieza" autocomplete="off">
      <h2>Recambio comprado para un coche</h2>
      <p class="intro">Sin IVA. Apunta lo que pediste para cada coche y lo que le cobraste al cliente por él. Si no se lo cobraste, deja «Cobrado» vacío.</p>
      <div class="grid-campos">
        <div><label for="p-fecha">Fecha</label><input class="campo" type="date" id="p-fecha" required></div>
        <div><label for="p-mat">Matrícula u orden</label><input class="campo" id="p-mat" placeholder="1234 ABC"></div>
        <div><label for="p-desc">Recambio</label><input class="campo" id="p-desc" placeholder="Pastillas de freno delanteras"></div>
        <div><label for="p-prov">Proveedor</label><select class="campo" id="p-prov" data-sel="proveedores"></select></div>
        <div><label for="p-coste">Te costó (€)</label><input class="campo dcha num" id="p-coste" inputmode="decimal" placeholder="0,00"></div>
        <div><label for="p-cobro">Cobrado al cliente (€)</label><input class="campo dcha num" id="p-cobro" inputmode="decimal" placeholder="0,00"></div>
        <div style="justify-content:center"><label class="chk-sim" style="margin:18px 0 0"><input type="checkbox" id="p-gar"> Garantía o cortesía</label></div>
      </div>
      <div class="alta-pie"><p id="p-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar recambio</button></div>
    </form>
    <div class="bloque">
      <div class="cab-tabla"><h2>Recambios de cada coche</h2><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><select class="campo" id="filtro-coches" style="max-width:220px"><option value="todo">Todos</option><option value="sin">Sin cobrar</option><option value="bajo">Por debajo de tu margen</option></select><input class="campo" id="buscar" placeholder="Buscar matrícula, recambio…" style="max-width:240px"></div></div>
      <div class="scroll"><table class="tabla" style="min-width:900px">
        <thead><tr><th>Fecha</th><th>Matrícula</th><th>Recambio</th><th>Proveedor</th><th class="dcha">Te costó</th><th class="dcha">Cobrado</th><th class="dcha">Margen</th><th>Estado</th><th></th></tr></thead>
        <tbody id="cuerpo-piezas"></tbody></table></div>
      <p class="nota" id="nota-piezas"></p>
    </div>
  </section>

  <section class="vista" data-vista="parado" hidden>
    <div class="bloque">
      <div class="destacado" id="hero-parado" aria-live="polite"></div>
      <div class="kpis" id="kpis-parado"></div>
      <div class="cab-tabla"><h2>Tu estantería</h2><button class="btn-linea" type="button" id="nueva-ref">+ Añadir pieza</button></div>
      <div class="scroll"><table class="tabla" style="min-width:1180px">
        <thead><tr><th>Referencia y pieza</th><th>Familia</th><th>Proveedor</th><th class="dcha">Unidades</th><th class="dcha">Coste unidad (€)</th><th>Último movimiento</th><th class="dcha">Valor</th><th>Qué hacer</th><th></th></tr></thead>
        <tbody id="cuerpo-stock"></tbody></table></div>
      <p class="nota">«Último movimiento»: la última vez que vendiste o usaste esa pieza. Ordenado de más a menos dinero parado. Pregunta a tu proveedor si te admite la devolución: muchos la aceptan en los primeros meses, a veces con un pequeño cargo.</p>
    </div>
  </section>

  <section class="vista" data-vista="devoluciones" hidden>
    <form class="bloque alta" id="f-dev" autocomplete="off">
      <h2>Devolución, garantía o casco pendiente de abono</h2>
      <p class="intro">Todo lo que has devuelto al proveedor y te tiene que abonar: piezas que sobraron o que no eran, garantías de piezas defectuosas y cascos (motores de arranque, alternadores, inyectores…).</p>
      <div class="grid-campos">
        <div><label for="d-fecha">Fecha en que lo devolviste</label><input class="campo" type="date" id="d-fecha" required></div>
        <div><label for="d-prov">Proveedor</label><select class="campo" id="d-prov" data-sel="proveedores"></select></div>
        <div><label for="d-tipo">Tipo</label><select class="campo" id="d-tipo"><option>Devolución</option><option>Garantía</option><option>Casco</option></select></div>
        <div><label for="d-desc">Qué es</label><input class="campo" id="d-desc" placeholder="Alternador Bosch 0 986…"></div>
        <div><label for="d-imp">Te tienen que abonar (€)</label><input class="campo dcha num" id="d-imp" inputmode="decimal" placeholder="0,00"></div>
      </div>
      <div class="alta-pie"><p id="d-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar</button></div>
    </form>
    <div class="bloque">
      <div class="destacado" id="hero-dev" aria-live="polite"></div>
      <div class="scroll"><table class="tabla" style="min-width:860px">
        <thead><tr><th>Devuelto el</th><th>Proveedor</th><th>Tipo</th><th>Qué es</th><th class="dcha">Importe</th><th>Estado</th><th></th></tr></thead>
        <tbody id="cuerpo-dev"></tbody></table></div>
      <h3 class="sub">Lo que te debe cada proveedor</h3>
      <div class="barras" id="barras-prov"></div>
    </div>
  </section>

  <section class="vista" data-vista="ajustes" hidden>
    <div class="dos-col">
      <div class="bloque">
        <h2>Tus criterios</h2>
        <div class="grid-campos" style="grid-template-columns:1fr">
          <div><label for="a-margen">Margen que quieres sacar a los recambios</label><div class="campo-unidad"><input class="campo dcha num" id="a-margen" data-p="margenObj" inputmode="decimal"><span>% sobre lo que cobras</span></div></div>
          <div><label for="a-meses">Una pieza está parada si no se mueve en</label><div class="campo-unidad"><input class="campo dcha num" id="a-meses" data-p="mesesParada" inputmode="numeric"><span>meses</span></div></div>
          <div><label for="a-coste">Lo que te cuesta al año tener una pieza parada</label><div class="campo-unidad"><input class="campo dcha num" id="a-coste" data-p="costeParado" inputmode="decimal"><span>% de su valor</span></div></div>
          <div><label for="a-dias">Reclamar un abono si no llega en</label><div class="campo-unidad"><input class="campo dcha num" id="a-dias" data-p="diasAbono" inputmode="numeric"><span>días</span></div></div>
        </div>
        <p class="nota">Lo que cuesta tener una pieza parada: el interés del dinero que tienes metido en ella, el sitio que ocupa y lo que pierde de valor (cambios de referencia, modelos que dejan de venir, gomas que se secan). Un 15-25 % al año es habitual.</p>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>Proveedores</h2>
        <table class="tabla"><tbody id="cuerpo-prov"></tbody></table>
        <button class="btn-linea" type="button" id="nuevo-prov" style="margin-top:8px">+ Añadir proveedor</button>
      </div>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["fugas","coches","parado","devoluciones","ajustes"],
  vistaImprimir: "fugas",
  ejemplo(){
    const proveedores = ["Recambios Aragón","Distribuidora Ebro","Neumáticos Ruta","Oficial de marca"].map(n => ({id:uid(), nombre:n}));
    let sem = 11; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const P = i => proveedores[i].id, hace = d => { const f = new Date(); f.setDate(f.getDate() - d); return isoLocal(f); };
    const MAT = () => `${1000 + Math.floor(rnd() * 8999)} ${"BCDFGHJKLMNPRSTVWXYZ"[Math.floor(rnd() * 20)]}${"BCDFGHJKLMNPRSTVWXYZ"[Math.floor(rnd() * 20)]}${"BCDFGHJKLMNPRSTVWXYZ"[Math.floor(rnd() * 20)]}`;
    /* [pieza, coste medio, proveedor] */
    const TP = [["Pastillas de freno delanteras",32,0],["Discos de freno (par)",68,0],["Kit de distribución con bomba",185,1],["Filtro de aceite",7,0],["Filtro de aire",11,0],["Aceite 5W30 (5 l)",29,1],
      ["Batería 70 Ah",78,1],["Amortiguador delantero",54,0],["Kit de embrague",210,1],["Neumático 205/55 R16",58,2],["Escobillas",14,0],["Sensor ABS",46,3],["Bieleta de dirección",19,0],["Termostato",27,3]];
    const piezas = [];
    for (let i = 0; i < 180; i++) {
      const [desc, c, pv] = TP[Math.floor(rnd() * TP.length)], coste = Math.round(c * (.85 + rnd() * .3) * 100) / 100, r = rnd();
      /* La mayoría se cobran bien; algunas por debajo del margen (aseguradoras, prisa), unas pocas se olvidan */
      const cobro = r < .06 ? 0 : r < .24 ? Math.round(coste * (1.05 + rnd() * .15) * 100) / 100 : Math.round(coste * (1.45 + rnd() * .35) * 100) / 100;
      const garantia = r >= .06 && r < .08;
      piezas.push({id:uid(), fecha:hace(Math.floor(rnd() * 360)), matricula:MAT(), desc, proveedor:P(pv), coste, cobro: garantia ? 0 : cobro, garantia});
    }
    piezas.sort((a,b) => b.fecha.localeCompare(a.fecha));
    const S = (ref, desc, familia, pv, uds, coste, dias) => ({id:uid(), ref, desc, familia, proveedor:P(pv), uds, coste, ultMov:hace(dias)});
    const stock = [S("BP-1182","Pastillas de freno Golf VII","Frenos",0,6,24,20), S("FO-0453","Filtro de aceite PSA","Filtros",0,22,5.2,8), S("AC-5W30","Aceite 5W30 (bidón 5 l)","Lubricantes",1,14,27,4),
      S("BT-70","Batería 70 Ah","Eléctrico",1,5,74,35), S("NE-2055516","Neumático 205/55 R16","Neumáticos",2,16,55,12), S("NE-1956515","Neumático 195/65 R15","Neumáticos",2,12,49,230),
      S("KD-TDI19","Kit distribución 1.9 TDI","Motor",1,3,160,410), S("EM-C4","Kit de embrague Citroën C4","Transmisión",1,2,198,520), S("AM-MEG3","Amortiguadores Mégane III (par)","Suspensión",0,2,108,300),
      S("SE-ABS207","Sensor ABS Peugeot 207","Eléctrico",3,4,42,640), S("FA-0612","Filtro de aire Seat León","Filtros",0,9,9.5,60), S("NE-2254517","Neumático 225/45 R17 invierno","Neumáticos",2,8,82,280),
      S("TE-1.6","Termostato 1.6 HDi","Motor",3,5,24,700), S("ES-600","Escobillas 600 mm","Accesorios",0,18,6,45), S("BI-CLIO","Bieletas Clio IV","Dirección",0,6,15,380), S("FA-XEN","Lámparas de xenón D1S","Eléctrico",3,6,38,800)];
    const D_ = (dias, pv, tipo, desc, imp, abonado) => ({id:uid(), fecha:hace(dias), proveedor:P(pv), tipo, desc, importe:imp, abonado: abonado ? hace(Math.max(dias - abonado, 0)) : ""});
    const devoluciones = [D_(12,0,"Devolución","Pastillas que no eran (Golf VI)",31,0), D_(48,1,"Casco","Alternador Valeo",65,0), D_(75,1,"Garantía","Bomba de agua que goteaba",88,0), D_(95,3,"Garantía","Sensor ABS defectuoso",46,0),
      D_(30,0,"Devolución","Discos sobrantes",64,12), D_(110,1,"Casco","Motor de arranque",48,40), D_(60,2,"Devolución","Neumático equivocado",55,20), D_(140,1,"Casco","Inyector 1.6 HDi",72,0)];
    return {ejemplo:true, margenObj:30, mesesParada:6, costeParado:20, diasAbono:30, periodo:"365", proveedores, piezas, stock, devoluciones};
  },
  vacio(){ return {ejemplo:false, margenObj:30, mesesParada:6, costeParado:20, diasAbono:30, periodo:"365", proveedores:[{id:uid(), nombre:""}], piezas:[], stock:[], devoluciones:[]}; },
  valido: d => d && Array.isArray(d.piezas) && Array.isArray(d.stock),
  pintar: {},
};
const fFecha = f => f ? (([a,m,d]) => `${d}/${m}/${a.slice(2)}`)(f.split("-")) : "—";
const dias = f => f ? Math.round((new Date(hoy()) - new Date(f)) / 864e5) : Infinity;
const nombre = (col, id) => D[col].find(x => x.id === id)?.nombre || "—";
const selPeriodo = () => $$("[data-periodo]").forEach(s => { s.value = String(D.periodo ?? "365"); });
const enPeriodo = xs => { const d = num(D.periodo); return d ? xs.filter(x => dias(x.fecha) <= d) : xs; };
/* Estado de cada recambio cobrado */
function estado(p){
  const obj = num(D.margenObj) / 100, cobro = num(p.cobro), coste = num(p.coste);
  if (p.garantia) return {k:"gar", txt:"Garantía o cortesía", pierde:coste};
  if (!cobro) return {k:"sin", txt:"Sin cobrar", pierde:coste};
  const debido = coste / Math.max(1 - obj, .05);   // precio para sacar el margen que quieres
  if (cobro < debido - .01) return {k:"bajo", txt:"Por debajo de tu margen", pierde:debido - cobro};
  return {k:"ok", txt:"Bien", pierde:0};
}
const parada = s => dias(s.ultMov) > num(D.mesesParada) * 30.4;
const valor = s => num(s.uds) * num(s.coste);
const pendiente = d => !d.abonado;
const tarde = d => pendiente(d) && dias(d.fecha) > num(D.diasAbono);
function totales(){
  const ps = enPeriodo(D.piezas), est = ps.map(p => ({p, e:estado(p)}));
  const sin = est.filter(x => x.e.k === "sin"), bajo = est.filter(x => x.e.k === "bajo"), gar = est.filter(x => x.e.k === "gar");
  const paradas = D.stock.filter(parada), vParado = paradas.reduce((s,x) => s + valor(x), 0);
  const devP = D.devoluciones.filter(pendiente), devT = devP.filter(tarde);
  const meses = num(D.periodo) ? num(D.periodo) / 30.4 : Math.max(1, dias(D.piezas.reduce((m,p) => !m || p.fecha < m ? p.fecha : m, "")) / 30.4);
  return {ps, sin, bajo, gar, paradas, vParado, devP, devT, meses,
    eSin: sin.reduce((s,x) => s + x.e.pierde, 0), eBajo: bajo.reduce((s,x) => s + x.e.pierde, 0), eGar: gar.reduce((s,x) => s + x.e.pierde, 0),
    eParado: vParado * num(D.costeParado) / 100 * Math.min(meses / 12, 1), eDev: devT.reduce((s,d) => s + num(d.importe), 0)};
}

T.pintar.fugas = function(){
  selPeriodo();
  const t = totales(), h = $("#hero"), total = t.eSin + t.eBajo + t.eParado + t.eDev, anual = total / Math.max(t.meses, 1) * 12;
  if (!D.piezas.length && !D.stock.length && !D.devoluciones.length) { h.innerHTML = `<p class="frase">Apunta los recambios de cada coche, tu estantería o lo que te deben los proveedores y aquí verás dónde se te va el dinero.</p>`; ["#kpis","#barras-fugas","#acciones"].forEach(s => $(s).innerHTML = ""); return; }
  h.innerHTML = `<p class="frase">En recambios se te han escapado <span class="num mal">${fEur0(total)}</span>${num(D.periodo) ? "" : " en total"}${num(D.periodo) && num(D.periodo) < 365 ? `: a este ritmo, <span class="num mal">${fEur0(anual)}</span> al año` : ""}.</p>
    <p class="frase-sub" style="margin:0">No es lo que ganas menos por precios: es dinero que ya era tuyo y no ha llegado a caja. Lo más rápido de recuperar suele ser lo que te deben los proveedores y lo que no se cobró.</p>`;
  const costeT = t.ps.reduce((s,p) => s + num(p.coste), 0), cobroT = t.ps.filter(p => !p.garantia).reduce((s,p) => s + num(p.cobro), 0);
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Recambios de coches</span><strong>${t.ps.length}</strong><small>${fEur0(costeT)} de coste</small></div>
    <div class="kpi ${cobroT > 0 && (cobroT - costeT) / cobroT < num(D.margenObj) / 100 ? "mal" : "ok"}"><span>Margen real de recambios</span><strong>${cobroT > 0 ? fPct((cobroT - costeT) / cobroT) : "—"}</strong><small>Quieres un ${fNum(num(D.margenObj), 0)} %</small></div>
    <div class="kpi ${t.vParado > 0 ? "mal" : ""}"><span>Parado en la estantería</span><strong>${fEur0(t.vParado)}</strong><small>${t.paradas.length} ${t.paradas.length === 1 ? "pieza" : "piezas"} sin moverse ${fNum(num(D.mesesParada), 0)} meses</small></div>
    <div class="kpi ${t.devP.length ? "mal" : ""}"><span>Te deben los proveedores</span><strong>${fEur0(t.devP.reduce((s,d) => s + num(d.importe), 0))}</strong><small>${t.devT.length} ${t.devT.length === 1 ? "abono" : "abonos"} con más de ${fNum(num(D.diasAbono), 0)} días</small></div>`;
  const F = [["Recambios que no cobraste", t.eSin, `${t.sin.length} ${t.sin.length === 1 ? "recambio" : "recambios"}`], ["Vendidos por debajo de tu margen", t.eBajo, `${t.bajo.length} recambios`], ["Coste de tener piezas paradas", t.eParado, `${fEur0(t.vParado)} parados`], ["Abonos que no llegan", t.eDev, `${t.devT.length} pendientes`]].sort((a,b) => b[1] - a[1]);
  const mx = Math.max(...F.map(f => f[1]), 1);
  $("#barras-fugas").innerHTML = F.map(([n, v, sub]) => `<div class="fila"><span class="nom">${n} <span class="nota" style="margin:0">· ${sub}</span></span><div class="pista"><div class="relleno" style="width:${Math.max(v / mx * 100, 1)}%"></div></div><span class="val num">${fEur0(v)}</span></div>`).join("");
  const A = [];
  if (t.devT.length) { const porProv = {}; t.devT.forEach(d => porProv[d.proveedor] = (porProv[d.proveedor] || 0) + num(d.importe)); const [pv, imp] = Object.entries(porProv).sort((a,b) => b[1] - a[1])[0];
    A.push(`Llama a <strong>${esc(nombre("proveedores", pv))}</strong>: te debe <strong>${fEur0(imp)}</strong> de abonos que ya deberían haber llegado. <a href="#" data-ir-link="devoluciones">Ver cuáles</a>`); }
  if (t.sin.length) A.push(`Revisa los <strong>${t.sin.length} recambios sin cobrar</strong> (${fEur0(t.eSin)}). Si alguno está en una factura sin cerrar, añádelo; si fue un olvido, que no se repita: el recambio se apunta en la orden al pedirlo, no al facturar. <a href="#" data-ir-link="coches" data-filtro="sin">Ver cuáles</a>`);
  if (t.paradas.length) { const top = [...t.paradas].sort((a,b) => valor(b) - valor(a)).slice(0, 3);
    A.push(`Pregunta si te admiten la devolución de ${top.map(s => `<strong>${esc(s.desc)}</strong>`).join(", ")}: entre las tres son ${fEur0(top.reduce((s,x) => s + valor(x), 0))} parados. <a href="#" data-ir-link="parado">Ver la estantería</a>`); }
  if (t.bajo.length) { const porProv = {}; t.bajo.forEach(x => porProv[x.p.proveedor] = (porProv[x.p.proveedor] || 0) + x.e.pierde); const [pv] = Object.entries(porProv).sort((a,b) => b[1] - a[1])[0] || [];
    A.push(`Los recambios que vendes por debajo de tu margen vienen sobre todo de <strong>${esc(nombre("proveedores", pv))}</strong>: revisa la tarifa que aplicas o pide mejor precio. <a href="#" data-ir-link="coches" data-filtro="bajo">Ver cuáles</a>`); }
  $("#acciones").innerHTML = A.length ? `<h3>Esta semana, haz esto</h3><ol class="lista-dec">${A.slice(0, 4).map(a => `<li>${a}</li>`).join("")}</ol>` : `<h3>Todo en orden</h3><p class="tarjeta-pie">No hay fugas importantes en este periodo.</p>`;
};

let filtroCoches = "todo";
T.pintar.coches = function(){
  const f = $("#f-pieza"); if (!f.dataset.listo) { $("#p-fecha").value = hoy(); f.dataset.listo = "1"; }
  $$("[data-sel]").forEach(s => { const v = s.value; s.innerHTML = D[s.dataset.sel].map(x => `<option value="${x.id}">${esc(x.nombre || "Sin nombre")}</option>`).join(""); if (v) s.value = v; });
  $("#filtro-coches").value = filtroCoches;
  const q = ($("#buscar").value || "").toLowerCase();
  const xs = D.piezas.map(p => ({p, e:estado(p)})).filter(({p, e}) => (filtroCoches === "todo" || e.k === filtroCoches || (filtroCoches === "sin" && e.k === "gar")) && (!q || `${p.matricula} ${p.desc} ${nombre("proveedores", p.proveedor)}`.toLowerCase().includes(q)));
  const chip = e => `<span class="chip ${e.k === "ok" ? "ok" : e.k === "bajo" ? "justo" : "mal"}">${e.txt}</span>`;
  $("#cuerpo-piezas").innerHTML = xs.slice(0, 100).map(({p, e}) => { const m = num(p.cobro) > 0 ? (num(p.cobro) - num(p.coste)) / num(p.cobro) : NaN;
    return `<tr data-id="${p.id}"><td>${fFecha(p.fecha)}</td><td><strong>${esc(p.matricula)}</strong></td><td>${esc(p.desc)}</td><td>${esc(nombre("proveedores", p.proveedor))}</td><td class="dcha num">${fEur(num(p.coste))}</td>
      <td class="dcha"><input class="campo s dcha num" data-cobro="${p.id}" value="${enCampo(p.cobro)}" inputmode="decimal" aria-label="Cobrado al cliente"></td><td class="dcha num">${fPct(m)}</td><td>${chip(e)}</td>
      <td><button class="quitar" type="button" data-quitar-pieza="${p.id}" aria-label="Quitar">✕</button></td></tr>`; }).join("") || `<tr><td colspan="9" class="vacio-msg">${q || filtroCoches !== "todo" ? "Nada coincide." : "Aún no has apuntado recambios."}</td></tr>`;
  $("#nota-piezas").textContent = xs.length > 100 ? `Se ven los 100 más recientes de ${xs.length}. Con «Descargar para Excel» te llevas todos.` : "Si ya has cobrado un recambio que salía sin cobrar, pon el importe en «Cobrado» y deja de contar como fuga.";
};

T.pintar.parado = function(){
  const t = totales(), h = $("#hero-parado"), vTot = D.stock.reduce((s,x) => s + valor(x), 0);
  h.innerHTML = D.stock.length ? `<p class="frase">Tienes <span class="num mal">${fEur0(t.vParado)}</span> en piezas que no se mueven desde hace más de ${fNum(num(D.mesesParada), 0)} meses.</p>
    <p class="frase-sub" style="margin:0">Es el ${fPct(vTot > 0 ? t.vParado / vTot : 0)} de tu estantería. Tenerlas ahí te cuesta unos <strong>${fEur0(t.vParado * num(D.costeParado) / 100)}</strong> al año, y cada mes que pasa es más difícil devolverlas.</p>`
    : `<p class="frase">Apunta las piezas que tienes en la estantería (al menos las caras) y verás cuáles llevan meses sin moverse.</p>`;
  const fam = {}; D.stock.filter(parada).forEach(s => fam[s.familia || "Sin familia"] = (fam[s.familia || "Sin familia"] || 0) + valor(s));
  const topFam = Object.entries(fam).sort((a,b) => b[1] - a[1])[0];
  $("#kpis-parado").innerHTML = D.stock.length ? `
    <div class="kpi"><span>Valor de tu estantería</span><strong>${fEur0(vTot)}</strong><small>${D.stock.length} referencias</small></div>
    <div class="kpi mal"><span>Parado</span><strong>${fEur0(t.vParado)}</strong><small>${t.paradas.length} referencias</small></div>
    <div class="kpi"><span>Donde más hay parado</span><strong style="font-size:1.2rem">${topFam ? esc(topFam[0]) : "—"}</strong><small>${topFam ? fEur0(topFam[1]) : ""}</small></div>` : "";
  const que = s => { const d = dias(s.ultMov), m = num(D.mesesParada) * 30.4;
    return d > m * 2 ? `<span class="chip mal">Liquídala o devuélvela</span>` : d > m ? `<span class="chip justo">Pregunta si la devuelven</span>` : `<span class="chip ok">Se mueve</span>`; };
  $("#cuerpo-stock").innerHTML = [...D.stock].sort((a,b) => (parada(b) - parada(a)) || valor(b) - valor(a)).map(s => `<tr data-col="stock" data-id="${s.id}">
    <td><span class="ref-pieza"><input class="campo" data-f="ref" value="${esc(s.ref)}" style="width:118px" aria-label="Referencia"><input class="campo" data-f="desc" value="${esc(s.desc)}" style="width:230px" aria-label="Pieza"></span></td>
    <td><input class="campo" data-f="familia" value="${esc(s.familia)}" style="width:110px" aria-label="Familia"></td>
    <td><select class="campo" data-f="proveedor" aria-label="Proveedor">${D.proveedores.map(p => `<option value="${p.id}" ${p.id === s.proveedor ? "selected" : ""}>${esc(p.nombre || "Sin nombre")}</option>`).join("")}</select></td>
    <td class="dcha"><input class="campo s dcha num" data-f="uds" value="${enCampo(s.uds)}" inputmode="decimal" aria-label="Unidades"></td><td class="dcha"><input class="campo s dcha num" data-f="coste" value="${enCampo(s.coste)}" inputmode="decimal" aria-label="Coste"></td>
    <td><input class="campo" type="date" data-f="ultMov" value="${esc(s.ultMov || "")}" aria-label="Último movimiento"><span class="nota" style="margin:2px 0 0;display:block">${isFinite(dias(s.ultMov)) ? `Hace ${Math.round(dias(s.ultMov) / 30.4)} meses` : ""}</span></td>
    <td class="dcha num"><strong>${fEur0(valor(s))}</strong></td><td>${que(s)}</td><td><button class="quitar" type="button" data-quitar="stock:${s.id}" aria-label="Quitar">✕</button></td></tr>`).join("") || `<tr><td colspan="9" class="vacio-msg">Aún no has apuntado piezas.</td></tr>`;
};

T.pintar.devoluciones = function(){
  const f = $("#f-dev"); if (!f.dataset.listo) { $("#d-fecha").value = hoy(); f.dataset.listo = "1"; }
  $$("[data-sel]").forEach(s => { const v = s.value; s.innerHTML = D[s.dataset.sel].map(x => `<option value="${x.id}">${esc(x.nombre || "Sin nombre")}</option>`).join(""); if (v) s.value = v; });
  const pend = D.devoluciones.filter(pendiente), tard = pend.filter(tarde), h = $("#hero-dev");
  h.innerHTML = pend.length ? `<p class="frase">Tus proveedores te deben <span class="num mal">${fEur0(pend.reduce((s,d) => s + num(d.importe), 0))}</span> en abonos${tard.length ? `, y <span class="num mal">${fEur0(tard.reduce((s,d) => s + num(d.importe), 0))}</span> llevan más de ${fNum(num(D.diasAbono), 0)} días` : ""}.</p>
    <p class="frase-sub" style="margin:0">Los cascos y las garantías son lo que más se olvida: el abono llega tarde o no llega, y nadie lo reclama.</p>` : `<p class="frase">No tienes abonos pendientes.</p>`;
  $("#cuerpo-dev").innerHTML = [...D.devoluciones].sort((a,b) => (pendiente(b) - pendiente(a)) || a.fecha.localeCompare(b.fecha)).map(d => `<tr><td>${fFecha(d.fecha)}</td><td>${esc(nombre("proveedores", d.proveedor))}</td><td>${esc(d.tipo)}</td><td>${esc(d.desc)}</td><td class="dcha num">${fEur(num(d.importe))}</td>
    <td>${d.abonado ? `<span class="chip ok">Abonado el ${fFecha(d.abonado)}</span>` : tarde(d) ? `<span class="chip mal">Reclámalo: ${dias(d.fecha)} días</span>` : `<span class="chip justo">Esperando: ${dias(d.fecha)} días</span>`}</td>
    <td><span class="fila-acciones">${d.abonado ? `<button class="btn-mini" type="button" data-noabonado="${d.id}">Deshacer</button>` : `<button class="btn-mini" type="button" data-abonado="${d.id}">Ya me lo han abonado</button>`}<button class="quitar" type="button" data-quitar="devoluciones:${d.id}" aria-label="Quitar">✕</button></span></td></tr>`).join("") || `<tr><td colspan="7" class="vacio-msg">Aún no has apuntado devoluciones.</td></tr>`;
  const pp = {}; pend.forEach(d => pp[d.proveedor] = (pp[d.proveedor] || 0) + num(d.importe)); const xs = Object.entries(pp).sort((a,b) => b[1] - a[1]), mx = Math.max(...xs.map(x => x[1]), 1);
  $("#barras-prov").innerHTML = xs.map(([p, v]) => `<div class="fila"><span class="nom">${esc(nombre("proveedores", p))}</span><div class="pista"><div class="relleno" style="width:${v / mx * 100}%"></div></div><span class="val num">${fEur0(v)}</span></div>`).join("") || `<p class="vacio-msg">Nadie te debe nada.</p>`;
};

T.pintar.ajustes = function(){
  ["margenObj","mesesParada","costeParado","diasAbono"].forEach(k => { $(`[data-p="${k}"]`).value = enCampo(D[k]); });
  $("#cuerpo-prov").innerHTML = D.proveedores.map(p => `<tr data-col="proveedores" data-id="${p.id}"><td><input class="campo w" data-f="nombre" value="${esc(p.nombre)}" aria-label="Nombre"></td><td><button class="quitar" type="button" data-quitar="proveedores:${p.id}" aria-label="Quitar">✕</button></td></tr>`).join("");
};

T.init = function(){
  $("#f-pieza").addEventListener("submit", e => {
    e.preventDefault();
    const v = id => $(id).value, p = {id:uid(), fecha:v("#p-fecha") || hoy(), matricula:v("#p-mat").toUpperCase().trim(), desc:v("#p-desc").trim(), proveedor:v("#p-prov"), coste:num(v("#p-coste")), cobro:vacioONum(v("#p-cobro")), garantia:$("#p-gar").checked};
    if (!p.coste) { $("#p-msg").textContent = "Pon al menos lo que te costó."; return; }
    D.piezas.unshift(p); D.piezas.sort((a,b) => b.fecha.localeCompare(a.fecha)); guardar();
    const e2 = estado(p); $("#p-msg").innerHTML = e2.k === "ok" ? "Apuntado." : `Apuntado: <strong class="t-mal">${e2.txt.toLowerCase()}</strong> (${fEur(e2.pierde)}).`;
    ["#p-mat","#p-desc","#p-coste","#p-cobro"].forEach(s => $(s).value = ""); $("#p-gar").checked = false; T.pintar.coches(); $("#p-mat").focus();
  });
  $("#f-dev").addEventListener("submit", e => {
    e.preventDefault();
    const v = id => $(id).value, d = {id:uid(), fecha:v("#d-fecha") || hoy(), proveedor:v("#d-prov"), tipo:v("#d-tipo"), desc:v("#d-desc").trim(), importe:num(v("#d-imp")), abonado:""};
    if (!d.importe) { $("#d-msg").textContent = "Pon el importe que te tienen que abonar."; return; }
    D.devoluciones.push(d); guardar(); ["#d-desc","#d-imp"].forEach(s => $(s).value = ""); $("#d-msg").textContent = "Apuntado."; T.pintar.devoluciones();
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "buscar") return T.pintar.coches();
    if (el.dataset.p) { D[el.dataset.p] = vacioONum(el.value); guardar(); return; }
    if (el.dataset.cobro) { const p = D.piezas.find(x => x.id === el.dataset.cobro); p.cobro = vacioONum(el.value); guardar(); return; }
    const tr = el.closest("tr[data-col]");
    if (tr && el.dataset.f && el.type !== "date" && el.tagName !== "SELECT") { const it = D[tr.dataset.col].find(x => x.id === tr.dataset.id); it[el.dataset.f] = ["uds","coste"].includes(el.dataset.f) ? vacioONum(el.value) : el.value; guardar(); }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.dataset.periodo !== undefined) { D.periodo = el.value; guardar(); return repintar(); }
    if (el.id === "filtro-coches") { filtroCoches = el.value; return T.pintar.coches(); }
    if (el.dataset.cobro || ["uds","coste"].includes(el.dataset.f)) return repintar();
    const tr = el.closest("tr[data-col]");
    if (tr && el.dataset.f && (el.type === "date" || el.tagName === "SELECT")) { const it = D[tr.dataset.col].find(x => x.id === tr.dataset.id); it[el.dataset.f] = el.value; guardar(); repintar(); }
  });
  document.addEventListener("click", e => { const a = e.target.closest("[data-filtro]"); if (a) filtroCoches = a.dataset.filtro; else if (e.target.closest('.pestana[data-ir="coches"]')) filtroCoches = "todo"; }, true);
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "nueva-ref") { D.stock.unshift({id:uid(), ref:"", desc:"", familia:"", proveedor:D.proveedores[0]?.id || "", uds:1, coste:"", ultMov:hoy()}); guardar(); T.pintar.parado(); $("#cuerpo-stock input[data-f=ref]")?.focus(); }
    if (t.id === "nuevo-prov") { D.proveedores.push({id:uid(), nombre:""}); guardar(); T.pintar.ajustes(); $$("#cuerpo-prov input").pop()?.focus(); }
    if (t.dataset.abonado) { D.devoluciones.find(d => d.id === t.dataset.abonado).abonado = hoy(); guardar(); T.pintar.devoluciones(); }
    if (t.dataset.noabonado) { D.devoluciones.find(d => d.id === t.dataset.noabonado).abonado = ""; guardar(); T.pintar.devoluciones(); }
    if (t.dataset.quitarPieza) { if (!(await confirmar("¿Quitar este recambio?"))) return; D.piezas = D.piezas.filter(p => p.id !== t.dataset.quitarPieza); guardar(); T.pintar.coches(); }
    if (t.dataset.quitar) { const [col, id] = t.dataset.quitar.split(":");
      if (col === "proveedores") { if ([...D.piezas, ...D.stock, ...D.devoluciones].some(x => x.proveedor === id)) return avisar("Este proveedor tiene apuntes. Cámbiale el nombre en vez de quitarlo."); if (D.proveedores.length === 1) return avisar("Tiene que quedar al menos uno."); }
      else if (!(await confirmar("¿Quitarlo de la lista?"))) return;
      D[col] = D[col].filter(x => x.id !== id); guardar(); repintar(); }
  });
};

T.exportarCSV = function(){
  csv([["Fecha","Matrícula","Recambio","Proveedor","Te costó","Cobrado","Estado","Dinero perdido"],
    ...D.piezas.map(p => { const e = estado(p); return [fFecha(p.fecha), p.matricula, p.desc, nombre("proveedores", p.proveedor), num(p.coste), num(p.cobro), e.txt, e.pierde]; }),
    [], ["Referencia","Pieza","Familia","Proveedor","Unidades","Coste unidad","Último movimiento","Valor","Parada"],
    ...D.stock.map(s => [s.ref, s.desc, s.familia, nombre("proveedores", s.proveedor), num(s.uds), num(s.coste), fFecha(s.ultMov), valor(s), parada(s) ? "Sí" : "No"]),
    [], ["Devuelto el","Proveedor","Tipo","Qué es","Importe","Abonado el"],
    ...D.devoluciones.map(d => [fFecha(d.fecha), nombre("proveedores", d.proveedor), d.tipo, d.desc, num(d.importe), fFecha(d.abonado)])], CONFIG.archivo);
};
"""

CSS = CSS_COMUN + """
.t-ok{color:var(--margen)}.t-mal{color:var(--coste)}
.chk-sim{display:flex;align-items:center;gap:8px;font-size:.92rem;cursor:pointer}
.chk-sim input{width:18px;height:18px;accent-color:var(--margen)}
.lista-dec{margin:0 0 4px;padding-left:20px}
.lista-dec li{margin-bottom:10px;line-height:1.45}
.lista-dec a,.tarjeta a{color:var(--tinta);text-decoration-color:var(--naranja);text-decoration-thickness:2px;font-weight:600}
#barras-fugas .fila{grid-template-columns:minmax(200px,340px) 1fr 100px}
#barras-fugas .nom{white-space:normal}
.ref-pieza{display:flex;gap:6px}
#cuerpo-stock .chip,#cuerpo-dev .chip{white-space:nowrap}
@media (max-width:520px){#barras-fugas .fila{grid-template-columns:1fr 80px}}
"""

html = pagina(
    archivo="dinero-perdido-recambios", app="tal-recambios", clave="sam-tal-recambios-v1", nombre_corto="Dinero perdido en recambios",
    titulo="Dinero perdido en recambios",
    descripcion="Recambios que no se cobran, que se venden por debajo de tu margen, piezas paradas en la estantería y abonos de proveedores que no llegan: cuánto dinero se te escapa y qué hacer esta semana. Plantilla gratuita de Software a Medida.",
    sector="talleres", slug_sector="talleres",
    pestanas=[("fugas","Dónde se te va"),("coches","Recambios de cada coche"),("parado","Estantería"),("devoluciones","Abonos pendientes"),("ajustes","Ajustes")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida lo vigila solo",
        "La plantilla te enseña cuánto dinero se te escapa en recambios con lo que apuntas tú. Tu programa cruza solo los albaranes de tus proveedores con las órdenes de trabajo y las facturas, y te avisa antes de que el dinero se pierda.",
        ["Los recambios de cada coche y la estantería los apuntas a mano.",
         "Te das cuenta de lo que no cobraste cuando ya has entregado el coche.",
         "Los abonos pendientes los tienes que revisar tú.",
         "Un solo navegador; no lo ve nadie más del taller."],
        ["El albarán del proveedor se carga con una foto y cada recambio queda unido a su orden.",
         "Aviso antes de facturar si un recambio pedido para ese coche no está en la factura.",
         "Precio de venta con tu margen aplicado solo, por proveedor y por cliente.",
         "Lista de abonos, cascos y garantías por reclamar a cada proveedor."],
        "neumáticos en depósito de clientes, pedidos a proveedores con lo que gastas, varios almacenes…"),
)
guardar("talleres", "dinero-perdido-recambios", html)
