from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="canales">
    <div class="bloque">
      <div class="cab-tabla"><div class="destacado" id="hero" aria-live="polite" style="margin:0;flex:1;min-width:280px"></div>
        <label class="periodo">Periodo <select class="campo" data-periodo><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="365">Último año</option><option value="0">Todo</option></select></label></div>
      <div class="kpis" id="kpis"></div>
      <h3 class="sub">Lo que te deja cada hora que trabajas, según quién paga</h3>
      <div class="barras" id="barras-canal"></div>
      <div class="scroll" style="margin-top:16px"><table class="tabla" style="min-width:940px"><thead><tr><th>Quién paga</th><th class="dcha">Órdenes</th><th class="dcha">Horas trabajadas</th><th class="dcha">Cobras por hora trabajada</th><th class="dcha">Margen recambios</th><th class="dcha">Cobras a</th><th class="dcha">Te deja</th><th class="dcha">Por hora trabajada</th><th class="dcha">Precio hora para igualar</th></tr></thead><tbody id="por-canal"></tbody></table></div>
      <p class="nota">«Cobras por hora trabajada»: lo que te pagan de mano de obra entre las horas que de verdad han trabajado tus mecánicos (no las del baremo). «Te deja»: mano de obra y margen de recambios, menos lo que te cuestan esas horas, el papeleo de cada orden y lo que te cuesta esperar el cobro. «Precio hora para igualar»: a cuánto tendrías que cobrar la hora en ese canal para que te deje lo mismo por hora que tu mejor canal.</p>
      <div class="tarjeta" id="decision" style="margin-top:16px"></div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> cada orden la apuntas tú al cerrarla, con las horas de memoria. En tu programa a medida las horas salen del fichaje de cada mecánico, los recambios del albarán y las condiciones de cada aseguradora o renting se aplican solas. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="mecanicos" hidden>
    <div class="bloque">
      <div class="cab-tabla"><div class="destacado" id="hero-mec" aria-live="polite" style="margin:0;flex:1;min-width:280px"></div>
        <label class="periodo">Periodo <select class="campo" data-periodo><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="365">Último año</option><option value="0">Todo</option></select></label></div>
      <h3 class="sub">Por mecánico</h3>
      <div class="scroll"><table class="tabla" style="min-width:820px"><thead><tr><th>Mecánico</th><th class="dcha">Órdenes</th><th class="dcha">Horas trabajadas</th><th class="dcha">Horas cobradas</th><th class="dcha">Eficiencia</th><th class="dcha">Horas regaladas</th><th class="dcha">Coches que volvieron</th><th class="dcha">Te costaron las vueltas</th></tr></thead><tbody id="por-mec"></tbody></table></div>
      <h3 class="sub">Por tipo de trabajo</h3>
      <div class="scroll"><table class="tabla" style="min-width:760px"><thead><tr><th>Trabajo</th><th class="dcha">Órdenes</th><th class="dcha">Eficiencia</th><th class="dcha">Horas regaladas</th><th class="dcha">Margen recambios</th><th class="dcha">Por hora trabajada</th></tr></thead><tbody id="por-tipo"></tbody></table></div>
      <p class="nota">Eficiencia: horas cobradas entre horas trabajadas. «Coches que volvieron»: reparaciones repetidas dentro de la garantía (por ley, 3 meses o 2.000 km en turismos y 15 días o 2.000 km en industriales), que normalmente no cobras. Úsalo para formar, no para señalar: muchas veces el problema es el diagnóstico, el recambio o las prisas.</p>
    </div>
  </section>

  <section class="vista" data-vista="ordenes" hidden>
    <form class="bloque alta" id="f-ord" autocomplete="off">
      <h2>Apuntar una orden cerrada</h2>
      <p class="intro">Sin IVA. Si el coche vuelve por lo mismo dentro de la garantía, apúntalo también y marca «Ha vuelto».</p>
      <div class="grid-campos">
        <div><label for="o-fecha">Fecha</label><input class="campo" type="date" id="o-fecha" required></div>
        <div><label for="o-mat">Matrícula</label><input class="campo" id="o-mat" placeholder="1234 ABC"></div>
        <div><label for="o-canal">Quién paga</label><select class="campo" id="o-canal" data-sel="canales"></select></div>
        <div><label for="o-mec">Mecánico</label><select class="campo" id="o-mec" data-sel="mecanicos"></select></div>
        <div><label for="o-tipo">Trabajo</label><select class="campo" id="o-tipo" data-sel="tipos"></select></div>
        <div><label for="o-hc">Horas que cobras</label><input class="campo dcha num" id="o-hc" inputmode="decimal" placeholder="1,5"></div>
        <div><label for="o-hr">Horas que ha llevado</label><input class="campo dcha num" id="o-hr" inputmode="decimal" placeholder="2"></div>
        <div><label for="o-mo">Mano de obra cobrada (€)</label><input class="campo dcha num" id="o-mo" inputmode="decimal" placeholder="0,00"></div>
        <div><label for="o-rv">Recambios: los cobras (€)</label><input class="campo dcha num" id="o-rv" inputmode="decimal" placeholder="0,00"></div>
        <div><label for="o-rc">Recambios: te costaron (€)</label><input class="campo dcha num" id="o-rc" inputmode="decimal" placeholder="0,00"></div>
        <div style="justify-content:center"><label class="chk-sim" style="margin:18px 0 0"><input type="checkbox" id="o-vuelta"> Ha vuelto (garantía)</label></div>
      </div>
      <div class="alta-pie"><p id="o-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar orden</button></div>
    </form>
    <div class="bloque">
      <div class="cab-tabla"><h2>Órdenes apuntadas</h2><input class="campo" id="buscar" placeholder="Buscar matrícula, canal, mecánico…" style="max-width:280px"></div>
      <div class="scroll"><table class="tabla" style="min-width:980px">
        <thead><tr><th>Fecha</th><th>Matrícula</th><th>Quién paga</th><th>Mecánico</th><th>Trabajo</th><th class="dcha">Horas cobradas / reales</th><th class="dcha">Cobras</th><th class="dcha">Te deja</th><th></th></tr></thead>
        <tbody id="cuerpo-ord"></tbody></table></div>
      <p class="nota" id="nota-ord"></p>
    </div>
  </section>

  <section class="vista" data-vista="ajustes" hidden>
    <div class="dos-col">
      <div class="bloque">
        <h2>Tu coste</h2>
        <div class="grid-campos" style="grid-template-columns:1fr">
          <div><label for="a-coste">Lo que te cuesta cada hora que un mecánico trabaja en un coche</label><div class="campo-unidad"><input class="campo dcha num" id="a-coste" data-p="costeHora" inputmode="decimal"><span>€/h</span></div></div>
          <div><label for="a-int">Lo que te cuesta el dinero (interés de tu póliza o de tu préstamo)</label><div class="campo-unidad"><input class="campo dcha num" id="a-int" data-p="interes" inputmode="decimal"><span>% al año</span></div></div>
        </div>
        <p class="nota">El coste de la hora es todo lo que te cuesta el taller al mes (personal y gastos) entre las horas que tus mecánicos pasan en reparaciones. Lo calcula la plantilla «Precio de la hora y punto muerto».</p>
        <h2 style="margin-top:22px">Mecánicos</h2>
        <table class="tabla"><tbody id="cuerpo-mec"></tbody></table>
        <button class="btn-linea" type="button" data-nuevo="mecanicos" style="margin-top:8px">+ Añadir mecánico</button>
        <h2 style="margin-top:22px">Tipos de trabajo</h2>
        <table class="tabla"><tbody id="cuerpo-tipos"></tbody></table>
        <button class="btn-linea" type="button" data-nuevo="tipos" style="margin-top:8px">+ Añadir tipo</button>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>Quién te paga</h2>
        <p class="intro">Particulares, cada aseguradora, cada renting, cada flota o empresa con la que trabajes.</p>
        <div class="scroll"><table class="tabla" style="min-width:420px"><thead><tr><th>Nombre</th><th class="dcha">Te pagan a (días)</th><th class="dcha">Papeleo por orden (min)</th><th></th></tr></thead><tbody id="cuerpo-canales"></tbody></table></div>
        <button class="btn-linea" type="button" data-nuevo="canales" style="margin-top:8px">+ Añadir</button>
        <p class="nota">Papeleo por orden: el tiempo de peritación, fotos, subir el presupuesto al portal, pedir autorizaciones y reclamar el pago. Ese tiempo también lo pagas y no lo cobra nadie.</p>
      </div>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["canales","mecanicos","ordenes","ajustes"],
  vistaImprimir: "canales",
  ejemplo(){
    const C = (nombre, dias, gestion) => ({id:uid(), nombre, dias, gestion});
    const canales = [C("Particulares",0,5), C("Aseguradora Norte",45,35), C("Aseguradora Mediterránea",60,40), C("Renting Iberflota",75,25), C("Transportes Ebro (flota)",30,8)];
    const mecanicos = ["Antonio","Raúl","Iván","Hugo"].map(n => ({id:uid(), nombre:n}));
    const tipos = ["Mantenimiento y revisión","Frenos y suspensión","Distribución y embrague","Diagnosis y electricidad","Aire acondicionado","Neumáticos","Chapa y pintura"].map(n => ({id:uid(), nombre:n}));
    /* Generador fijo para que el ejemplo salga siempre igual */
    let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const elige = (xs, ps) => { let r = rnd() * ps.reduce((a,b) => a + b, 0); for (let i = 0; i < xs.length; i++) { r -= ps[i]; if (r <= 0) return xs[i]; } return xs.at(-1); };
    /* [horas baremo, € recambio venta, margen recambio] por tipo */
    const TB = [[1,140,.34],[2,190,.32],[4.5,420,.28],[1.5,60,.3],[1,70,.38],[.6,260,.2],[6,180,.3]];
    /* precio hora, dto. recambio y horas reales/baremo por canal */
    const CB = [[46,0,1.05],[38,.12,1.18],[35,.15,1.22],[39,.1,1.08],[42,.08,1]];
    const MB = [1, .95, 1.12, 1.35];                       // velocidad de cada mecánico (más es más lento)
    const ordenes = [], h = new Date();
    for (let i = 0; i < 150; i++) {
      const ci = elige([0,1,2,3,4], [44,16,12,14,14]), ti = elige([0,1,2,3,4,5,6], ci === 1 || ci === 2 ? [6,8,4,6,2,4,70] : [30,18,9,12,8,18,5]), mi = elige([0,1,2,3], [30,30,26,14]);
      const [hb, rv, mr] = TB[ti], [ph, dto, lento] = CB[ci];
      const hc = Math.round(hb * (.7 + rnd() * .7) * 10) / 10, hr = Math.round(hc * lento * MB[mi] * (.85 + rnd() * .35) * (ti === 3 ? 1.35 : 1) * 10) / 10;
      const rvv = Math.round(rv * (.6 + rnd() * .8) * (1 - dto)), rc = Math.round(rv * (.6 + rnd() * .8) * (1 - mr) * (rvv / Math.max(rv * (1 - dto), 1)) * 100) / 100;
      const f = new Date(h); f.setDate(f.getDate() - Math.floor(rnd() * 120));
      const vuelta = rnd() < (mi === 3 ? .07 : mi === 2 ? .035 : .015);
      ordenes.push({id:uid(), fecha:isoLocal(f), matricula:`${1000 + Math.floor(rnd() * 8999)} ${"BCDFGHJKLMNPRSTVWXYZ"[Math.floor(rnd() * 20)]}${"BCDFGHJKLMNPRSTVWXYZ"[Math.floor(rnd() * 20)]}${"BCDFGHJKLMNPRSTVWXYZ"[Math.floor(rnd() * 20)]}`,
        canal:canales[ci].id, mecanico:mecanicos[mi].id, tipo:tipos[ti].id, hc: vuelta ? 0 : hc, hr, mo: vuelta ? 0 : Math.round(hc * ph * 100) / 100, rv: vuelta ? 0 : rvv, rc: vuelta ? Math.round(rc * .4 * 100) / 100 : rc, vuelta});
    }
    ordenes.sort((a,b) => b.fecha.localeCompare(a.fecha));
    return {ejemplo:true, costeHora:30, interes:6, periodo:"90", canales, mecanicos, tipos, ordenes};
  },
  vacio(){ return {ejemplo:false, costeHora:"", interes:6, periodo:"30", canales:[{id:uid(), nombre:"Particulares", dias:0, gestion:5}], mecanicos:[{id:uid(), nombre:""}],
    tipos:["Mantenimiento y revisión","Frenos y suspensión","Diagnosis y electricidad","Neumáticos"].map(n => ({id:uid(), nombre:n})), ordenes:[]}; },
  valido: d => d && Array.isArray(d.ordenes) && Array.isArray(d.canales),
  pintar: {},
};
const deIso = s => { const [a,m,d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
const fFecha = f => f ? (([a,m,d]) => `${d}/${m}/${a.slice(2)}`)(f.split("-")) : "—";
const nombre = (col, id) => D[col].find(x => x.id === id)?.nombre || "—";
function enPeriodo(){
  const d = num(D.periodo); if (!d) return D.ordenes;
  const lim = new Date(); lim.setDate(lim.getDate() - d); const l = isoLocal(lim);
  return D.ordenes.filter(o => o.fecha >= l);
}
/* Lo que deja una orden */
function deja(o){
  const c = D.canales.find(x => x.id === o.canal) || {dias:0, gestion:0}, ch = num(D.costeHora);
  const cobro = num(o.mo) + num(o.rv), fin = cobro * num(D.interes) / 100 * num(c.dias) / 365;
  const costeH = (num(o.hr) + num(c.gestion) / 60) * ch;
  return {cobro, fin, costeH, margenRec: num(o.rv) - num(o.rc), neto: num(o.mo) + num(o.rv) - num(o.rc) - costeH - fin};
}
function agrupa(xs, clave){
  const m = new Map();
  xs.forEach(o => { const k = o[clave]; if (!m.has(k)) m.set(k, {id:k, n:0, hr:0, hc:0, mo:0, rv:0, rc:0, neto:0, fin:0, vueltas:0, costeVueltas:0});
    const g = m.get(k), d = deja(o); g.n++; g.hr += num(o.hr); g.hc += num(o.hc); g.mo += num(o.mo); g.rv += num(o.rv); g.rc += num(o.rc); g.neto += d.neto; g.fin += d.fin;
    if (o.vuelta) { g.vueltas++; g.costeVueltas += -d.neto; } });
  return [...m.values()].map(g => ({...g, porHora: g.hr > 0 ? g.neto / g.hr : NaN, cobraHora: g.hr > 0 ? g.mo / g.hr : NaN, efic: g.hr > 0 ? g.hc / g.hr : NaN, mRec: g.rv > 0 ? (g.rv - g.rc) / g.rv : NaN}));
}
const selPeriodo = () => $$("[data-periodo]").forEach(s => { s.value = String(D.periodo ?? "30"); });

T.pintar.canales = function(){
  selPeriodo();
  const xs = enPeriodo(), h = $("#hero");
  if (!num(D.costeHora)) { h.innerHTML = `<p class="frase">Pon en «Ajustes» lo que te cuesta cada hora de mecánico.</p>`; ["#kpis","#barras-canal","#por-canal","#decision"].forEach(s => $(s).innerHTML = ""); return; }
  if (!xs.length) { h.innerHTML = `<p class="frase">No hay órdenes en este periodo.</p><p class="frase-sub" style="margin:0">Apúntalas en «Órdenes» al cerrarlas.</p>`; ["#kpis","#barras-canal","#por-canal","#decision"].forEach(s => $(s).innerHTML = ""); return; }
  const gs = agrupa(xs, "canal").sort((a,b) => b.porHora - a.porHora), mejor = gs[0], peor = gs.at(-1), tot = agrupa(xs.map(o => ({...o, todo:1})), "todo")[0];
  h.innerHTML = gs.length > 1 && peor.porHora < mejor.porHora * .75 ? `<p class="frase">Cada hora que trabajas para <span class="${peor.porHora < 0 ? "mal" : ""}">${esc(nombre("canales", peor.id))}</span> te deja <span class="num ${peor.porHora < 0 ? "mal" : ""}">${fEur(peor.porHora)}</span>. Para ${esc(nombre("canales", mejor.id))}, <span class="num ok">${fEur(mejor.porHora)}</span>.</p>
      <p class="frase-sub" style="margin:0">${peor.porHora < 0 ? `En este periodo has <strong>pagado ${fEur0(-peor.neto)}</strong> por trabajar para ellos.` : `Son ${fEur0((mejor.porHora - peor.porHora) * peor.hr)} menos en este periodo que si esas horas te dejaran lo mismo.`} Su papeleo, los días que tardan en pagar y las horas que el baremo no reconoce se comen el margen.</p>`
    : `<p class="frase">Todos tus canales te dejan parecido: entre <span class="num">${fEur(peor.porHora)}</span> y <span class="num">${fEur(mejor.porHora)}</span> por hora trabajada.</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Órdenes</span><strong>${tot.n}</strong><small>${fNum(tot.hr, 0)} h trabajadas</small></div>
    <div class="kpi ${tot.neto >= 0 ? "ok" : "mal"}"><span>Te han dejado</span><strong>${fEur0(tot.neto)}</strong><small>${fEur(tot.porHora)} por hora trabajada</small></div>
    <div class="kpi"><span>Cobras por hora trabajada</span><strong>${fEur(tot.cobraHora)}</strong><small>Te cuesta ${fEur(num(D.costeHora))}</small></div>
    <div class="kpi ${tot.fin > 0 ? "" : "ok"}"><span>Te cuesta esperar los cobros</span><strong>${fEur0(tot.fin)}</strong><small>Al ${fNum(num(D.interes), 1)} % anual</small></div>`;
  const mx = Math.max(...gs.map(g => Math.abs(g.porHora)), 1);
  $("#barras-canal").innerHTML = gs.map(g => `<div class="fila"><span class="nom">${esc(nombre("canales", g.id))}</span><div class="pista"><div class="relleno ${g.porHora >= mejor.porHora * .75 ? "verde" : g.porHora >= 0 ? "ambar" : ""}" style="width:${Math.max(Math.abs(g.porHora) / mx * 100, 1)}%"></div></div><span class="val num">${fEur(g.porHora)}/h</span></div>`).join("");
  $("#por-canal").innerHTML = gs.map(g => { const c = D.canales.find(x => x.id === g.id) || {}, igual = g.hr > 0 && g.hc > 0 ? (g.mo + (mejor.porHora - g.porHora) * g.hr) / g.hc : NaN;
    return `<tr><td><strong>${esc(c.nombre || "—")}</strong></td><td class="dcha num">${g.n}</td><td class="dcha num">${fNum(g.hr, 1)} h</td><td class="dcha num">${fEur(g.cobraHora)}</td><td class="dcha num">${fPct(g.mRec)}</td>
      <td class="dcha num">${num(c.dias) ? `${num(c.dias)} días` : "Al momento"}</td><td class="dcha num"><span class="${g.neto >= 0 ? "t-ok" : "t-mal"}">${fEur0(g.neto)}</span></td><td class="dcha num"><strong>${fEur(g.porHora)}</strong></td>
      <td class="dcha num">${g.id === mejor.id ? "—" : `${fEur(igual)}/h`}</td></tr>`; }).join("");
  /* Decisión: ¿y si esas horas fueran para el mejor canal? */
  const malos = gs.filter(g => g.porHora < mejor.porHora * .75);
  $("#decision").innerHTML = malos.length ? `<h3>¿Qué haces con ${malos.length === 1 ? esc(nombre("canales", malos[0].id)) : "los canales que menos te dejan"}?</h3>
    <ul class="lista-dec">${malos.map(g => { const c = D.canales.find(x => x.id === g.id), sobra = g.hr / Math.max(g.hc, .1);
      return `<li><strong>${esc(c.nombre)}</strong>: ${g.hc > 0 && sobra > 1.08 ? `tus mecánicos tardan un ${fPct(sobra - 1)} más de lo que te pagan por baremo. ` : ""}${num(c.gestion) >= 20 ? `Cada orden te lleva ${num(c.gestion)} minutos de papeleo. ` : ""}${num(c.dias) >= 45 ? `Te pagan a ${num(c.dias)} días. ` : ""}Si esas ${fNum(g.hr, 0)} horas te dejaran lo que ${esc(nombre("canales", mejor.id))}, ganarías <strong>${fEur0((mejor.porHora - g.porHora) * g.hr)}</strong> más en el periodo.</li>`; }).join("")}</ul>
    <p class="tarjeta-pie">Antes de dejar un canal, piensa si tienes clientes para llenar esas horas: una hora vacía no deja nada. Lo que sí puedes hacer ya: llevar estos números a la próxima negociación, pedir que te reconozcan las horas reales en los trabajos donde el baremo se queda corto y cobrar aparte lo que hoy regalas (diagnosis, desplazamientos, almacenaje).</p>`
    : `<h3>Ningún canal se queda muy por detrás</h3><p class="tarjeta-pie">Revísalo cada trimestre: los baremos y los días de pago cambian.</p>`;
};

T.pintar.mecanicos = function(){
  selPeriodo();
  const xs = enPeriodo(), h = $("#hero-mec");
  if (!xs.length) { h.innerHTML = `<p class="frase">No hay órdenes en este periodo.</p>`; $("#por-mec").innerHTML = $("#por-tipo").innerHTML = ""; return; }
  const ms = agrupa(xs, "mecanico").sort((a,b) => b.efic - a.efic), ts = agrupa(xs, "tipo").sort((a,b) => a.porHora - b.porHora);
  const precioMedio = xs.reduce((s,o) => s + num(o.mo), 0) / Math.max(xs.reduce((s,o) => s + num(o.hc), 0), .1);
  const regal = g => Math.max(g.hr - g.hc, 0), totReg = ms.reduce((s,g) => s + regal(g), 0), vueltas = ms.reduce((s,g) => s + g.vueltas, 0), costeV = ms.reduce((s,g) => s + g.costeVueltas, 0);
  const peorT = [...ts].sort((a,b) => a.efic - b.efic)[0];
  h.innerHTML = `<p class="frase">En este periodo tus mecánicos han trabajado <span class="num">${fNum(totReg, 0)} horas</span> que no has cobrado: <span class="num mal">${fEur0(totReg * precioMedio)}</span> a tu precio medio.</p>
    <p class="frase-sub" style="margin:0">${peorT && peorT.efic < .9 ? `Donde más se escapan: <strong>${esc(nombre("tipos", peorT.id).toLowerCase())}</strong> (cobras ${fPct(peorT.efic)} de lo que trabajas). ` : ""}${vueltas ? `Y <strong>${vueltas} ${vueltas === 1 ? "coche ha vuelto" : "coches han vuelto"}</strong> en garantía: te ${vueltas === 1 ? "ha" : "han"} costado ${fEur0(costeV)}.` : "Ningún coche ha vuelto en garantía."}</p>`;
  const ch = (v, ok, justo) => !isFinite(v) ? "—" : `<span class="chip ${v >= ok ? "ok" : v >= justo ? "justo" : "mal"}">${fPct(v)}</span>`;
  $("#por-mec").innerHTML = ms.map(g => `<tr><td><strong>${esc(nombre("mecanicos", g.id))}</strong></td><td class="dcha num">${g.n}</td><td class="dcha num">${fNum(g.hr, 1)} h</td><td class="dcha num">${fNum(g.hc, 1)} h</td><td class="dcha">${ch(g.efic, 1, .85)}</td>
    <td class="dcha num">${fNum(regal(g), 1)} h <span class="nota" style="margin:0">(${fEur0(regal(g) * precioMedio)})</span></td><td class="dcha num">${g.vueltas ? `<span class="chip ${g.vueltas / g.n > .04 ? "mal" : "justo"}">${g.vueltas} de ${g.n}</span>` : "0"}</td><td class="dcha num">${g.vueltas ? fEur0(g.costeVueltas) : "—"}</td></tr>`).join("");
  $("#por-tipo").innerHTML = ts.map(g => `<tr><td><strong>${esc(nombre("tipos", g.id))}</strong></td><td class="dcha num">${g.n}</td><td class="dcha">${ch(g.efic, 1, .85)}</td><td class="dcha num">${fNum(regal(g), 1)} h</td><td class="dcha num">${fPct(g.mRec)}</td><td class="dcha num"><span class="${g.porHora >= 0 ? "" : "t-mal"}">${fEur(g.porHora)}</span></td></tr>`).join("");
};

T.pintar.ordenes = function(){
  const f = $("#f-ord"); if (!f.dataset.listo) { $("#o-fecha").value = hoy(); f.dataset.listo = "1"; }
  $$("[data-sel]").forEach(s => { const v = s.value; s.innerHTML = D[s.dataset.sel].map(x => `<option value="${x.id}">${esc(x.nombre || "Sin nombre")}</option>`).join(""); if (v) s.value = v; });
  const q = ($("#buscar").value || "").toLowerCase();
  const xs = D.ordenes.filter(o => !q || `${o.matricula} ${nombre("canales", o.canal)} ${nombre("mecanicos", o.mecanico)} ${nombre("tipos", o.tipo)}`.toLowerCase().includes(q));
  $("#cuerpo-ord").innerHTML = xs.slice(0, 80).map(o => { const d = deja(o);
    return `<tr><td>${fFecha(o.fecha)}</td><td><strong>${esc(o.matricula)}</strong>${o.vuelta ? ` <span class="chip mal">Volvió</span>` : ""}</td><td>${esc(nombre("canales", o.canal))}</td><td>${esc(nombre("mecanicos", o.mecanico))}</td><td>${esc(nombre("tipos", o.tipo))}</td>
      <td class="dcha num">${fNum(num(o.hc), 1)} / ${fNum(num(o.hr), 1)} h</td><td class="dcha num">${fEur(d.cobro)}</td><td class="dcha num"><span class="${d.neto >= 0 ? "t-ok" : "t-mal"}">${fEur(d.neto)}</span></td>
      <td><button class="quitar" type="button" data-quitar-ord="${o.id}" aria-label="Quitar orden">✕</button></td></tr>`; }).join("") || `<tr><td colspan="9" class="vacio-msg">${q ? "Nada coincide con la búsqueda." : "Aún no has apuntado ninguna orden."}</td></tr>`;
  $("#nota-ord").textContent = xs.length > 80 ? `Se ven las 80 más recientes de ${xs.length}. Con «Descargar para Excel» te llevas todas.` : "";
};

T.pintar.ajustes = function(){
  ["costeHora","interes"].forEach(k => { $(`[data-p="${k}"]`).value = enCampo(D[k]); });
  const fila = (col, x) => `<tr data-col="${col}" data-id="${x.id}"><td><input class="campo w" data-f="nombre" value="${esc(x.nombre)}" aria-label="Nombre"></td><td><button class="quitar" type="button" data-quitar="${col}:${x.id}" aria-label="Quitar">✕</button></td></tr>`;
  $("#cuerpo-mec").innerHTML = D.mecanicos.map(x => fila("mecanicos", x)).join("");
  $("#cuerpo-tipos").innerHTML = D.tipos.map(x => fila("tipos", x)).join("");
  $("#cuerpo-canales").innerHTML = D.canales.map(c => `<tr data-col="canales" data-id="${c.id}"><td><input class="campo w" data-f="nombre" value="${esc(c.nombre)}" aria-label="Nombre"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="dias" value="${enCampo(c.dias)}" inputmode="numeric" aria-label="Días de pago"></td><td class="dcha"><input class="campo s dcha num" data-f="gestion" value="${enCampo(c.gestion)}" inputmode="numeric" aria-label="Minutos de papeleo"></td>
    <td><button class="quitar" type="button" data-quitar="canales:${c.id}" aria-label="Quitar">✕</button></td></tr>`).join("");
};

T.init = function(){
  $("#f-ord").addEventListener("submit", async e => {
    e.preventDefault();
    const v = id => $(id).value, o = {id:uid(), fecha:v("#o-fecha") || hoy(), matricula:v("#o-mat").toUpperCase().trim(), canal:v("#o-canal"), mecanico:v("#o-mec"), tipo:v("#o-tipo"),
      hc:num(v("#o-hc")), hr:num(v("#o-hr")), mo:num(v("#o-mo")), rv:num(v("#o-rv")), rc:num(v("#o-rc")), vuelta:$("#o-vuelta").checked};
    if (!o.hr) { $("#o-msg").textContent = "Pon al menos las horas que ha llevado."; return; }
    D.ordenes.unshift(o); D.ordenes.sort((a,b) => b.fecha.localeCompare(a.fecha)); guardar();
    const d = deja(o); $("#o-msg").innerHTML = `Apuntada. Te deja <strong class="${d.neto >= 0 ? "t-ok" : "t-mal"}">${fEur(d.neto)}</strong>.`;
    ["#o-mat","#o-hc","#o-hr","#o-mo","#o-rv","#o-rc"].forEach(s => $(s).value = ""); $("#o-vuelta").checked = false; T.pintar.ordenes(); $("#o-mat").focus();
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "buscar") return T.pintar.ordenes();
    if (el.dataset.p) { D[el.dataset.p] = vacioONum(el.value); guardar(); return; }
    const tr = el.closest("tr[data-col]");
    if (tr && el.dataset.f) { const it = D[tr.dataset.col].find(x => x.id === tr.dataset.id); it[el.dataset.f] = el.dataset.f === "nombre" ? el.value : vacioONum(el.value); guardar(); }
  });
  document.addEventListener("change", e => { if (e.target.dataset.periodo !== undefined) { D.periodo = e.target.value; guardar(); repintar(); } });
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.nuevo) { const col = t.dataset.nuevo; D[col].push(col === "canales" ? {id:uid(), nombre:"", dias:30, gestion:15} : {id:uid(), nombre:""}); guardar(); T.pintar.ajustes(); }
    if (t.dataset.quitar) { const [col, id] = t.dataset.quitar.split(":"), campo = {canales:"canal", mecanicos:"mecanico", tipos:"tipo"}[col];
      if (D.ordenes.some(o => o[campo] === id)) return avisar("Tiene órdenes apuntadas. Cámbiale el nombre en vez de quitarlo.");
      if (D[col].length === 1) return avisar("Tiene que quedar al menos uno."); D[col] = D[col].filter(x => x.id !== id); guardar(); T.pintar.ajustes(); }
    if (t.dataset.quitarOrd) { if (!(await confirmar("¿Quitar esta orden?"))) return; D.ordenes = D.ordenes.filter(o => o.id !== t.dataset.quitarOrd); guardar(); T.pintar.ordenes(); }
  });
};

T.exportarCSV = function(){
  csv([["Fecha","Matrícula","Quién paga","Mecánico","Trabajo","Horas cobradas","Horas reales","Mano de obra","Recambios venta","Recambios coste","Ha vuelto","Te deja"],
    ...D.ordenes.map(o => [fFecha(o.fecha), o.matricula, nombre("canales", o.canal), nombre("mecanicos", o.mecanico), nombre("tipos", o.tipo), num(o.hc), num(o.hr), num(o.mo), num(o.rv), num(o.rc), o.vuelta ? "Sí" : "No", deja(o).neto])], CONFIG.archivo);
};
"""

CSS = CSS_COMUN + """
.t-ok{color:var(--margen)}.t-mal{color:var(--coste)}
.relleno.ambar{background:var(--ambar)}.relleno.verde{background:var(--margen)}
.chk-sim{display:flex;align-items:center;gap:8px;font-size:.92rem;cursor:pointer}
.chk-sim input{width:18px;height:18px;accent-color:var(--margen)}
.lista-dec{margin:0 0 10px;padding-left:20px}
.lista-dec li{margin-bottom:8px}
#barras-canal .fila{grid-template-columns:minmax(140px,230px) 1fr 100px}
"""

html = pagina(
    archivo="rentabilidad-canal-mecanico", app="tal-canales", clave="sam-tal-canales-v1", nombre_corto="Rentabilidad por canal y por mecánico",
    titulo="Rentabilidad por canal y por mecánico",
    descripcion="Cuánto te deja cada hora que trabajas para particulares, aseguradoras, renting y flotas, qué mecánico y qué trabajo regalan horas y cuánto te cuestan los coches que vuelven. Plantilla gratuita de Software a Medida.",
    sector="talleres", slug_sector="talleres",
    pestanas=[("canales","Quién te deja dinero"),("mecanicos","Mecánicos y trabajos"),("ordenes","Órdenes"),("ajustes","Ajustes")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida lo calcula con cada orden",
        "La plantilla te enseña qué canal y qué trabajos te dejan dinero con las órdenes que apuntas tú. Tu programa lo saca solo de las órdenes de trabajo, con el fichaje real de cada mecánico y las condiciones de cada aseguradora, renting o flota.",
        ["Cada orden la apuntas a mano al cerrarla.",
         "Las horas reales salen de tu memoria o de la del mecánico.",
         "Las condiciones de cada canal (días de pago, papeleo) son una media.",
         "Un solo navegador; no lo ve nadie más del taller."],
        ["Las horas salen del fichaje de cada mecánico en cada orden.",
         "Precio hora, descuentos y baremo de cada aseguradora, renting o flota aplicados solos.",
         "Aviso antes de entregar el coche si la orden va a dejar poco o nada.",
         "Informe trimestral por canal para llevar a la negociación."],
        "peritaciones con fotos, seguimiento de cobros a aseguradoras, coches que vuelven en garantía…"),
)
guardar("talleres", "rentabilidad-canal-mecanico", html)
