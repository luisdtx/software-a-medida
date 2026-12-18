from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="apuntar">
    <form class="bloque alta" id="f-rep" autocomplete="off">
      <h2>Apuntar una reparación</h2>
      <p class="intro">Cuando la cierres: lo que cobras y lo que te ha costado de verdad. Sin IVA.</p>
      <div class="grid-campos">
        <div><label for="r-fecha">Fecha</label><input class="campo" type="date" id="r-fecha" required></div>
        <div><label for="r-mat">Matrícula</label><input class="campo" id="r-mat" placeholder="1234 ABC"></div>
        <div><label for="r-cli">Cliente</label><input class="campo" id="r-cli" placeholder="Nombre"></div>
        <div><label for="r-tipo">Tipo de trabajo</label><select class="campo" id="r-tipo" data-seltipos></select></div>
        <div><label for="r-hf">Horas que cobras</label><input class="campo dcha num" id="r-hf" inputmode="decimal" placeholder="1,5"></div>
        <div><label for="r-hr">Horas que ha llevado</label><input class="campo dcha num" id="r-hr" inputmode="decimal" placeholder="2"></div>
        <div><label for="r-ph">Precio de la hora (€)</label><input class="campo dcha num" id="r-ph" inputmode="decimal"></div>
        <div><label for="r-rc">Recambios: te costaron (€)</label><input class="campo dcha num" id="r-rc" inputmode="decimal" placeholder="0,00"></div>
        <div><label for="r-rv">Recambios: los cobras (€)</label><input class="campo dcha num" id="r-rv" inputmode="decimal" placeholder="0,00"></div>
        <div><label for="r-ot">Otros costes (grúa, rectificado…)</label><input class="campo dcha num" id="r-ot" inputmode="decimal" placeholder="0,00"></div>
      </div>
      <div class="alta-pie"><p id="r-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar reparación</button></div>
    </form>
    <div class="bloque">
      <div class="cab-tabla"><h2>Últimas reparaciones</h2></div>
      <div class="scroll"><table class="tabla" style="min-width:760px">
        <thead><tr><th>Fecha</th><th>Vehículo</th><th>Trabajo</th><th class="dcha">Cobras</th><th class="dcha">Te cuesta</th><th class="dcha">Te deja</th><th class="dcha">Horas regaladas</th><th></th></tr></thead>
        <tbody id="cuerpo-rep"></tbody>
      </table></div>
      <p class="nota" id="nota-rep"></p>
    </div>
  </section>

  <section class="vista" data-vista="resultados" hidden>
    <div class="bloque">
      <div class="cab-tabla"><div class="destacado" id="hero" aria-live="polite" style="margin:0;flex:1;min-width:280px"></div>
        <label class="periodo">Periodo <select class="campo" id="periodo"><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="0">Todo</option></select></label></div>
      <div class="kpis" id="kpis"></div>
      <h3 class="sub">Por tipo de trabajo</h3>
      <div class="scroll"><table class="tabla" style="min-width:640px"><thead><tr><th>Tipo</th><th class="dcha">Reparaciones</th><th class="dcha">Facturado</th><th class="dcha">Te deja</th><th class="dcha">Margen</th><th class="dcha">Horas regaladas</th></tr></thead><tbody id="por-tipo"></tbody></table></div>
      <div class="dos-col" style="margin-top:22px">
        <div><h3 class="sub" style="margin-top:0">Las que menos te dejan</h3><div class="barras" id="peores"></div></div>
        <div><h3 class="sub" style="margin-top:0">Dónde se van las horas</h3><div class="barras" id="regaladas"></div></div>
      </div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> las horas reales las apuntas tú de memoria al cerrar el trabajo. En tu programa a medida cada mecánico ficha al empezar y al terminar cada orden, los recambios se cargan del albarán del proveedor y ves el margen de cada coche antes de entregarlo. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="ajustes" hidden>
    <div class="dos-col">
      <div class="bloque">
        <h2>Tu hora</h2>
        <div class="grid-campos" style="grid-template-columns:1fr">
          <div><label for="a-coste">Lo que te cuesta una hora de mecánico (€)</label><input class="campo dcha num" id="a-coste" data-p="costeHora" inputmode="decimal"></div>
          <div><label for="a-precio">Lo que cobras normalmente por hora (€)</label><input class="campo dcha num" id="a-precio" data-p="precioHora" inputmode="decimal"></div>
        </div>
        <p class="nota">El coste de la hora sale de la plantilla “Coste real de la hora de taller”. Si no la tienes, pon lo que te cuesta un mecánico por hora con su parte de los gastos del taller.</p>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>Tipos de trabajo</h2>
        <table class="tabla"><tbody id="cuerpo-tipos"></tbody></table>
        <button class="btn-linea" id="nuevo-tipo" type="button" style="margin-top:10px">+ Añadir tipo</button>
      </div>
    </div>
  </section>
"""

JS = r"""
const TIPOS = ["Revisión y mantenimiento","Mecánica","Frenos y suspensión","Neumáticos","Electricidad y diagnosis","Chapa y pintura","Aire acondicionado"];
const T = {
  vistas: ["apuntar","resultados","ajustes"],
  vistaImprimir: "resultados",
  ejemplo(){
    const d = n => { const f = new Date(); f.setDate(f.getDate() - n); return isoLocal(f); };
    const R = (n, mat, cli, tipo, hf, hr, rc, rv, ot = 0, ph = 42) => ({id:uid(), fecha:d(n), matricula:mat, cliente:cli, tipo, hf, hr, ph, rc, rv, ot});
    return {ejemplo:true, costeHora:36, precioHora:42, tipos:[...TIPOS], filtroDias:"30", reparaciones:[
      R(1,"4821 KLM","Pilar Gómez","Revisión y mantenimiento",1,1,62,95), R(1,"7733 HBC","Transportes Ebro","Frenos y suspensión",2.5,3.5,180,252),
      R(2,"2290 JDF","Carlos Sanz","Electricidad y diagnosis",1,3,0,0), R(3,"5512 LMN","María López","Neumáticos",.5,.6,210,268),
      R(4,"9081 GHT","Luis Martín","Mecánica",6,8.5,640,830,90), R(5,"1144 KZX","Ana Ruiz","Revisión y mantenimiento",1.2,1.2,85,128),
      R(6,"3376 JPL","Javier Pérez","Chapa y pintura",9,12,260,340), R(7,"6620 FVB","Rosa Marín","Aire acondicionado",1,1.4,35,60),
      R(8,"7733 HBC","Transportes Ebro","Revisión y mantenimiento",1.5,1.5,140,198), R(9,"8890 LDC","Pedro Alonso","Neumáticos",.6,.7,320,398),
      R(10,"2217 HNR","Elena Ibáñez","Electricidad y diagnosis",1.5,2.5,95,140), R(12,"4401 KCM","Manuel Ruiz","Frenos y suspensión",2,2.2,150,228),
      R(13,"5003 JKS","Teresa Gil","Mecánica",3,4.5,220,290), R(14,"6745 GTR","Sergio Navarro","Revisión y mantenimiento",1,1.1,70,108),
      R(15,"1290 LPX","Beatriz Lázaro","Chapa y pintura",5,5.5,180,250), R(17,"3388 HZD","Jorge Cano","Neumáticos",.5,.5,180,236),
      R(18,"7731 KJN","Silvia Romero","Electricidad y diagnosis",1,2,0,0), R(20,"9024 FMS","Andrés Vela","Mecánica",4,4.5,380,500),
      R(22,"5560 JRT","Lucía Moreno","Revisión y mantenimiento",1.3,1.5,98,145), R(24,"2201 HDR","Óscar Ferrer","Frenos y suspensión",1.5,1.8,110,168),
      R(26,"8812 LCX","Nuria Blasco","Aire acondicionado",.8,.8,30,55), R(29,"4472 GNP","Raquel Soler","Mecánica",2,3.5,160,210),
      R(40,"6634 KDT","Fernando Gil","Chapa y pintura",7,9,240,320), R(55,"3110 HKL","Marta Pina","Mecánica",5,5,420,560)]};
  },
  vacio(){ return {ejemplo:false, costeHora:"", precioHora:"", tipos:[...TIPOS], filtroDias:"30", reparaciones:[]}; },
  valido: d => d && Array.isArray(d.reparaciones) && Array.isArray(d.tipos),
  pintar: {},
};
const fFecha = f => { const [a,m,d] = f.split("-"); return `${d}/${m}/${a.slice(2)}`; };
function calcR(r){
  const ingresos = num(r.hf) * num(r.ph) + num(r.rv);
  const coste = num(r.hr) * num(D.costeHora) + num(r.rc) + num(r.ot);
  const regaladas = Math.max(num(r.hr) - num(r.hf), 0);
  return {ingresos, coste, margen:ingresos - coste, pct: ingresos > 0 ? (ingresos - coste) / ingresos : NaN, regaladas, eurosRegalados:regaladas * num(r.ph), recMargen:num(r.rv) - num(r.rc)};
}
function enPeriodo(){
  const dias = num(D.filtroDias);
  if (!dias) return D.reparaciones;
  const f = new Date(); f.setDate(f.getDate() - dias + 1); const desde = isoLocal(f);
  return D.reparaciones.filter(r => r.fecha >= desde);
}
function rellenarTipos(){ $$("[data-seltipos]").forEach(s => { const v = s.value; s.innerHTML = D.tipos.map(t => `<option>${esc(t)}</option>`).join(""); if (D.tipos.includes(v)) s.value = v; }); }

T.pintar.apuntar = function(){
  rellenarTipos();
  if (!$("#r-fecha").value) $("#r-fecha").value = hoy();
  if (!$("#r-ph").value) $("#r-ph").value = enCampo(D.precioHora);
  const lista = [...D.reparaciones].sort((a,b) => b.fecha.localeCompare(a.fecha)), total = lista.length; lista.splice(15);
  $("#cuerpo-rep").innerHTML = lista.map(r => { const c = calcR(r); return `<tr>
    <td class="num">${fFecha(r.fecha)}</td><td><strong>${esc(r.matricula) || "—"}</strong><br><span class="nota" style="margin:0">${esc(r.cliente)}</span></td><td>${esc(r.tipo)}</td>
    <td class="dcha num">${fEur(c.ingresos)}</td><td class="dcha num">${fEur(c.coste)}</td>
    <td class="dcha num" style="font-weight:700;color:${c.margen < 0 ? "var(--coste)" : "inherit"}">${fEur(c.margen)}</td>
    <td class="dcha num">${c.regaladas > 0 ? `<span class="chip ${c.regaladas >= 1 ? "mal" : "justo"}">${fNum(c.regaladas)} h</span>` : "—"}</td>
    <td><button class="quitar" type="button" data-quitar-rep="${r.id}" aria-label="Borrar">✕</button></td></tr>`; }).join("")
    || `<tr><td colspan="8" class="vacio-msg">Todavía no has apuntado ninguna reparación.</td></tr>`;
  $("#nota-rep").textContent = total > 15 ? `Se ven las 15 últimas de ${total}. Todas están en “Descargar para Excel”.` : "";
};

T.pintar.resultados = function(){
  $("#periodo").value = D.filtroDias;
  const rs = enPeriodo().map(r => ({r, c:calcR(r)}));
  const h = $("#hero");
  if (!rs.length) { h.innerHTML = `<p class="frase">Sin reparaciones en este periodo.</p>`; ["#kpis","#por-tipo","#peores","#regaladas"].forEach(s => $(s).innerHTML = ""); return; }
  const S = f => rs.reduce((s,x) => s + f(x), 0);
  const ing = S(x => x.c.ingresos), mar = S(x => x.c.margen), reg = S(x => x.c.regaladas), regE = S(x => x.c.eurosRegalados);
  const recV = S(x => num(x.r.rv)), recM = S(x => x.c.recMargen), neg = rs.filter(x => x.c.margen < 0);
  h.innerHTML = `<p class="frase">Has ganado <span class="${mar >= 0 ? "ok" : "mal"} num">${fEur0(mar)}</span> en ${rs.length} reparaciones.</p>
    <p class="frase-sub" style="margin:0">${reg > 0 ? `Pero has regalado <strong>${fNum(reg)} horas</strong> que no has cobrado: <strong>${fEur0(regE)}</strong> que se han quedado en el taller.` : "Has cobrado todas las horas que has trabajado."}${neg.length ? ` ${neg.length === 1 ? "Una reparación te ha hecho" : neg.length + " reparaciones te han hecho"} perder dinero.` : ""}</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Facturado</span><strong>${fEur0(ing)}</strong><small>Sin IVA</small></div>
    <div class="kpi ${mar >= 0 ? "ok" : "mal"}"><span>Te deja</span><strong>${fEur0(mar)}</strong><small>${fPct(ing > 0 ? mar / ing : NaN)} de lo facturado</small></div>
    <div class="kpi ${regE > 0 ? "mal" : ""}"><span>Horas regaladas</span><strong>${fNum(reg)} h</strong><small>${fEur0(regE)} sin cobrar</small></div>
    <div class="kpi"><span>Margen en recambios</span><strong>${fPct(recV > 0 ? recM / recV : NaN)}</strong><small>${fEur0(recM)} sobre ${fEur0(recV)}</small></div>`;
  const porTipo = D.tipos.map(t => { const xs = rs.filter(x => x.r.tipo === t); const i = xs.reduce((s,x) => s + x.c.ingresos, 0), m = xs.reduce((s,x) => s + x.c.margen, 0);
    return {t, n:xs.length, i, m, p: i > 0 ? m / i : NaN, reg:xs.reduce((s,x) => s + x.c.regaladas, 0)}; }).filter(x => x.n).sort((a,b) => b.m - a.m);
  $("#por-tipo").innerHTML = porTipo.map(x => `<tr><td>${esc(x.t)}</td><td class="dcha num">${x.n}</td><td class="dcha num">${fEur0(x.i)}</td><td class="dcha num" style="font-weight:650">${fEur0(x.m)}</td>
    <td class="dcha"><span class="chip ${x.p < 0.15 ? "mal" : x.p < 0.3 ? "justo" : "ok"}">${fPct(x.p)}</span></td><td class="dcha num">${x.reg > 0 ? fNum(x.reg) + " h" : "—"}</td></tr>`).join("");
  const peores = [...rs].sort((a,b) => a.c.margen - b.c.margen).slice(0, 5);
  const maxP = Math.max(...peores.map(x => Math.abs(x.c.margen)), 1);
  $("#peores").innerHTML = peores.map(x => `<div class="fila"><span class="nom">${esc(x.r.matricula)} · ${esc(x.r.tipo)}</span><div class="pista"><div class="relleno" style="width:${Math.abs(x.c.margen)/maxP*100}%;background:${x.c.margen < 0 ? "var(--coste)" : "var(--ambar)"}"></div></div><span class="val num">${fEur0(x.c.margen)}</span></div>`).join("");
  const regT = porTipo.filter(x => x.reg > 0).sort((a,b) => b.reg - a.reg), maxR = Math.max(...regT.map(x => x.reg), 1);
  $("#regaladas").innerHTML = regT.length ? regT.map(x => `<div class="fila"><span class="nom">${esc(x.t)}</span><div class="pista"><div class="relleno" style="width:${x.reg/maxR*100}%"></div></div><span class="val num">${fNum(x.reg)} h</span></div>`).join("")
    : `<p class="vacio-msg">No se ha regalado ninguna hora en este periodo.</p>`;
};

T.pintar.ajustes = function(){
  ["costeHora","precioHora"].forEach(k => $(`[data-p="${k}"]`).value = enCampo(D[k]));
  $("#cuerpo-tipos").innerHTML = D.tipos.map((t, i) => `<tr><td><input class="campo w" data-tipo="${i}" value="${esc(t)}" aria-label="Tipo de trabajo"></td><td><button class="quitar" type="button" data-quitar-tipo="${i}" aria-label="Quitar tipo">✕</button></td></tr>`).join("");
};

T.init = function(){
  $("#f-rep").addEventListener("submit", e => {
    e.preventDefault();
    const r = {id:uid(), fecha:$("#r-fecha").value || hoy(), matricula:$("#r-mat").value.trim().toUpperCase(), cliente:$("#r-cli").value.trim(), tipo:$("#r-tipo").value,
      hf:num($("#r-hf").value), hr:num($("#r-hr").value), ph:num($("#r-ph").value), rc:num($("#r-rc").value), rv:num($("#r-rv").value), ot:num($("#r-ot").value)};
    if (!(r.hf > 0 || r.rv > 0)) { $("#r-msg").textContent = "Pon al menos las horas que cobras o los recambios."; return; }
    if (!r.hr) r.hr = r.hf;
    D.reparaciones.push(r); guardar();
    ["#r-mat","#r-cli","#r-hf","#r-hr","#r-rc","#r-rv","#r-ot"].forEach(s => $(s).value = "");
    const c = calcR(r); T.pintar.apuntar();
    $("#r-msg").textContent = `Apuntada: te deja ${fEur(c.margen)}${c.regaladas > 0 ? ` y has regalado ${fNum(c.regaladas)} h` : ""}.`;
  });
  document.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.quitarRep) { D.reparaciones = D.reparaciones.filter(r => r.id !== t.dataset.quitarRep); guardar(); T.pintar.apuntar(); }
    if (t.id === "nuevo-tipo") { D.tipos.push(""); guardar(); T.pintar.ajustes(); $$("#cuerpo-tipos input").pop()?.focus(); }
    if (t.dataset.quitarTipo !== undefined) { const i = +t.dataset.quitarTipo; if (D.reparaciones.some(r => r.tipo === D.tipos[i])) { alert("Hay reparaciones de este tipo. Cámbiales el tipo antes de quitarlo."); return; } D.tipos.splice(i, 1); guardar(); T.pintar.ajustes(); }
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.p) { D[el.dataset.p] = vacioONum(el.value); guardar(); }
    if (el.dataset.tipo !== undefined) { const i = +el.dataset.tipo, viejo = D.tipos[i]; D.tipos[i] = el.value; D.reparaciones.forEach(r => { if (r.tipo === viejo) r.tipo = el.value; }); guardar(); }
  });
  document.addEventListener("change", e => { if (e.target.id === "periodo") { D.filtroDias = e.target.value; guardar(); T.pintar.resultados(); } });
};

T.exportarCSV = function(){
  csv([["Fecha","Matrícula","Cliente","Tipo","Horas cobradas","Horas reales","Precio hora","Recambios coste","Recambios venta","Otros costes","Cobras","Te cuesta","Te deja"],
    ...[...D.reparaciones].sort((a,b) => a.fecha.localeCompare(b.fecha)).map(r => { const c = calcR(r); return [fFecha(r.fecha), r.matricula, r.cliente, r.tipo, num(r.hf), num(r.hr), num(r.ph), num(r.rc), num(r.rv), num(r.ot), c.ingresos, c.coste, c.margen]; })], CONFIG.archivo);
};
"""

html = pagina(
    archivo="rentabilidad-reparacion", app="tal-reparaciones", clave="sam-tal-reparaciones-v1", nombre_corto="Rentabilidad por reparación",
    titulo="Rentabilidad por reparación",
    descripcion="Apunta cada reparación y descubre cuáles te dejan dinero, cuáles no y cuántas horas regalas al mes. Plantilla gratuita de Software a Medida.",
    sector="talleres", slug_sector="talleres",
    pestanas=[("apuntar","Apuntar reparación"),("resultados","Qué te deja cada una"),("ajustes","Tu hora y tipos")],
    vistas_html=VISTAS, js=JS, css=CSS_COMUN,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida calcula el margen de cada coche solo",
        "La plantilla funciona si apuntas cada reparación al cerrarla. Tu programa saca las horas de los fichajes de cada orden y los recambios de los albaranes, y te avisa antes de entregar un coche que no te deja dinero.",
        ["Las horas reales se apuntan de memoria.",
         "Los recambios y su precio los metes a mano.",
         "Solo ves el margen cuando ya has terminado.",
         "Un solo navegador; los mecánicos no pueden apuntar."],
        ["Orden de trabajo digital: cada mecánico ficha al empezar y al terminar.",
         "Recambios cargados del albarán, con tu margen aplicado solo.",
         "Aviso cuando una reparación se pasa de las horas previstas.",
         "Margen por mecánico, por tipo de trabajo y por cliente cada mes."],
        "presupuestos con fotos que el cliente acepta por WhatsApp, historial del vehículo, stock de recambios…"),
)
guardar("talleres", "rentabilidad-reparacion", html)
