from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="viajes">
    <form class="bloque alta" id="f-viaje" autocomplete="off">
      <h2>Apuntar un viaje o servicio</h2>
      <p class="intro">Lo que cobras y los kilómetros que hace el camión, también los de vuelta en vacío. Sin IVA.</p>
      <div class="grid-campos">
        <div><label for="v-fecha">Fecha</label><input class="campo" type="date" id="v-fecha" required></div>
        <div><label for="v-cli">Cliente</label><input class="campo" id="v-cli" list="lista-clientes" placeholder="Nombre del cliente"><datalist id="lista-clientes"></datalist></div>
        <div><label for="v-ruta">Ruta</label><input class="campo" id="v-ruta" list="lista-rutas" placeholder="Zaragoza – Valencia"><datalist id="lista-rutas"></datalist></div>
        <div><label for="v-veh">Vehículo</label><select class="campo" id="v-veh" data-selveh></select></div>
        <div><label for="v-kc">Km cargado</label><input class="campo dcha num" id="v-kc" inputmode="decimal" placeholder="0"></div>
        <div><label for="v-kv">Km en vacío</label><input class="campo dcha num" id="v-kv" inputmode="decimal" placeholder="0"></div>
        <div><label for="v-precio">Cobras (€)</label><input class="campo dcha num" id="v-precio" inputmode="decimal" placeholder="0,00"></div>
        <div><label for="v-peajes">Peajes (€)</label><input class="campo dcha num" id="v-peajes" inputmode="decimal" placeholder="0,00"></div>
        <div><label for="v-otros">Otros gastos (€)</label><input class="campo dcha num" id="v-otros" inputmode="decimal" placeholder="Dietas extra, esperas…"></div>
      </div>
      <div class="alta-pie"><p id="v-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar viaje</button></div>
    </form>
    <div class="bloque">
      <h2>Últimos viajes</h2>
      <div class="scroll"><table class="tabla" style="min-width:820px"><thead><tr><th>Fecha</th><th>Cliente y ruta</th><th>Vehículo</th><th class="dcha">Km</th><th class="dcha">Cobras</th><th class="dcha">Te cuesta</th><th class="dcha">Te deja</th><th class="dcha">€ por km cargado</th><th></th></tr></thead><tbody id="cuerpo-viajes"></tbody></table></div>
      <p class="nota" id="nota-viajes"></p>
    </div>
  </section>

  <section class="vista" data-vista="clientes" hidden>
    <div class="bloque">
      <div class="cab-tabla"><div class="destacado" id="hero" aria-live="polite" style="margin:0;flex:1;min-width:280px"></div>
        <label class="periodo">Periodo <select class="campo" id="periodo"><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option><option value="0">Todo</option></select></label></div>
      <div class="kpis" id="kpis"></div>
      <h3 class="sub">Por cliente</h3>
      <div class="scroll"><table class="tabla" style="min-width:820px"><thead><tr><th>Cliente</th><th class="dcha">Viajes</th><th class="dcha">Facturado</th><th class="dcha">Te deja</th><th class="dcha">Margen</th><th class="dcha">€ por km cargado</th><th class="dcha">Km en vacío</th><th class="dcha">Paga a</th></tr></thead><tbody id="por-cliente"></tbody></table></div>
      <h3 class="sub">Por ruta</h3>
      <div class="barras" id="por-ruta"></div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> cada viaje lo apuntas tú y el coste por kilómetro es una media fija. En tu programa a medida los viajes salen de los albaranes o del GPS, cada uno con el coste real del camión que lo hizo ese mes, y ves el margen de cada cliente antes de mandarle la factura. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="ajustes" hidden>
    <div class="dos-col">
      <div class="bloque">
        <h2>Tus vehículos</h2>
        <p class="intro">Lo que te cuesta cada kilómetro, cargado o en vacío: sale de la plantilla “Coste real por km y por hora” (el coste por km de todos los kilómetros).</p>
        <table class="tabla"><thead><tr><th>Vehículo</th><th class="dcha">Coste por km (€)</th><th></th></tr></thead><tbody id="cuerpo-veh"></tbody></table>
        <button class="btn-linea" id="nuevo-veh" type="button" style="margin-top:10px">+ Añadir vehículo</button>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>Tus clientes</h2>
        <p class="intro">Los días que tardan en pagarte. Cuanto más tardan, más dinero adelantas tú.</p>
        <table class="tabla"><thead><tr><th>Cliente</th><th class="dcha">Paga a (días)</th></tr></thead><tbody id="cuerpo-cli"></tbody></table>
      </div>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["viajes","clientes","ajustes"],
  vistaImprimir: "clientes",
  ejemplo(){
    const veh = [{id:uid(), nombre:"Camión rígido 12 t", costeKm:1.03}, {id:uid(), nombre:"Tráiler", costeKm:1.12}, {id:uid(), nombre:"Furgoneta 3,5 t", costeKm:0.72}];
    const cli = {"Maquinaria Ebro":60, "Áridos del Jalón":30, "Agrícola Cariñena":45, "Logística Plaza":90, "Construcciones Huerva":75};
    const d = n => { const f = new Date(); f.setDate(f.getDate() - n); return isoLocal(f); };
    const V = (n, cliente, ruta, vi, kc, kv, precio, peajes = 0, otros = 0) => ({id:uid(), fecha:d(n), cliente, ruta, veh:veh[vi].id, kc, kv, precio, peajes, otros});
    const viajes = [];
    for (let n = 1; n < 60; n += 4) {
      viajes.push(V(n, "Maquinaria Ebro", "Zaragoza – Huesca (excavadora)", 0, 75, 75, 330));
      viajes.push(V(n + 1, "Áridos del Jalón", "La Almunia – Zaragoza", 0, 55, 55, 150));
      if (n % 8 === 1) viajes.push(V(n + 2, "Logística Plaza", "Zaragoza – Valencia", 1, 310, 140, 560, 0, 40));
      if (n % 12 === 1) viajes.push(V(n + 2, "Agrícola Cariñena", "Cariñena – Lleida (tractor)", 0, 190, 190, 620, 18));
      if (n % 8 === 5) viajes.push(V(n, "Construcciones Huerva", "Zaragoza ciudad (miniexcavadora)", 2, 25, 25, 85, 0, 15));
    }
    viajes.push(V(9, "Logística Plaza", "Zaragoza – Madrid", 1, 320, 320, 610, 0, 60));
    return {ejemplo:true, vehiculos:veh, clientes:cli, viajes, filtroDias:"30"};
  },
  vacio(){ return {ejemplo:false, vehiculos:[{id:uid(), nombre:"Mi camión", costeKm:""}], clientes:{}, viajes:[], filtroDias:"30"}; },
  valido: d => d && Array.isArray(d.viajes) && Array.isArray(d.vehiculos),
  pintar: {},
};
const vehPorId = id => D.vehiculos.find(v => v.id === id);
const fFecha = f => { const [a,m,d] = f.split("-"); return `${d}/${m}/${a.slice(2)}`; };
function calcV(v){
  const km = num(v.kc) + num(v.kv), ck = num(vehPorId(v.veh)?.costeKm);
  const coste = km * ck + num(v.peajes) + num(v.otros), precio = num(v.precio);
  return {km, coste, precio, margen:precio - coste, pct:precio > 0 ? (precio - coste) / precio : NaN, eurKm: num(v.kc) > 0 ? precio / num(v.kc) : NaN};
}
function enPeriodo(){
  const n = num(D.filtroDias); if (!n) return D.viajes;
  const f = new Date(); f.setDate(f.getDate() - n + 1); const desde = isoLocal(f); return D.viajes.filter(v => v.fecha >= desde);
}
function listas(){
  const cl = [...new Set([...Object.keys(D.clientes), ...D.viajes.map(v => v.cliente)])].filter(Boolean).sort();
  $("#lista-clientes").innerHTML = cl.map(c => `<option value="${esc(c)}">`).join("");
  $("#lista-rutas").innerHTML = [...new Set(D.viajes.map(v => v.ruta))].filter(Boolean).map(r => `<option value="${esc(r)}">`).join("");
  const s = $("#v-veh"), val = s.value; s.innerHTML = D.vehiculos.map(v => `<option value="${v.id}">${esc(v.nombre) || "Sin nombre"}</option>`).join(""); if (D.vehiculos.some(v => v.id === val)) s.value = val;
}

T.pintar.viajes = function(){
  listas(); if (!$("#v-fecha").value) $("#v-fecha").value = hoy();
  const lista = [...D.viajes].sort((a,b) => b.fecha.localeCompare(a.fecha)), total = lista.length; lista.splice(15);
  $("#cuerpo-viajes").innerHTML = lista.map(v => { const c = calcV(v); return `<tr><td class="num">${fFecha(v.fecha)}</td>
    <td><strong>${esc(v.cliente)}</strong><br><span class="nota" style="margin:0">${esc(v.ruta)}</span></td><td>${esc(vehPorId(v.veh)?.nombre || "—")}</td>
    <td class="dcha num">${fNum(c.km,0)}${num(v.kv) ? `<br><span class="nota" style="margin:0">${fNum(num(v.kv),0)} en vacío</span>` : ""}</td>
    <td class="dcha num">${fEur(c.precio)}</td><td class="dcha num">${fEur(c.coste)}</td><td class="dcha num" style="font-weight:700;color:${c.margen < 0 ? "var(--coste)" : "inherit"}">${fEur(c.margen)}</td>
    <td class="dcha num">${isFinite(c.eurKm) ? fEur(c.eurKm) : "—"}</td><td><button class="quitar" type="button" data-quitar-viaje="${v.id}" aria-label="Borrar viaje">✕</button></td></tr>`; }).join("")
    || `<tr><td colspan="9" class="vacio-msg">Sin viajes apuntados todavía.</td></tr>`;
  $("#nota-viajes").textContent = total > 15 ? `Se ven los 15 últimos de ${total}. Todos están en “Descargar para Excel”.` : "";
};

T.pintar.clientes = function(){
  $("#periodo").value = D.filtroDias;
  const vs = enPeriodo().map(v => ({v, c:calcV(v)}));
  if (!vs.length) { $("#hero").innerHTML = `<p class="frase">Sin viajes en este periodo.</p>`; ["#kpis","#por-cliente","#por-ruta"].forEach(s => $(s).innerHTML = ""); return; }
  const S = (xs, f) => xs.reduce((s,x) => s + f(x), 0);
  const fac = S(vs, x => x.c.precio), mar = S(vs, x => x.c.margen), kc = S(vs, x => num(x.v.kc)), kv = S(vs, x => num(x.v.kv));
  const cls = [...new Set(vs.map(x => x.v.cliente))].map(cl => { const xs = vs.filter(x => x.v.cliente === cl), f = S(xs, x => x.c.precio), m = S(xs, x => x.c.margen), kcc = S(xs, x => num(x.v.kc)), kvv = S(xs, x => num(x.v.kv));
    return {cl, n:xs.length, f, m, p:f > 0 ? m / f : NaN, ek:kcc > 0 ? f / kcc : NaN, vac:kcc + kvv > 0 ? kvv / (kcc + kvv) : 0, dias:D.clientes[cl]}; }).sort((a,b) => b.m - a.m);
  const malos = cls.filter(x => x.m < 0);
  const primera = vs.reduce((m,x) => x.v.fecha < m ? x.v.fecha : m, hoy());
  const per = num(D.filtroDias) || Math.max(30, Math.round((new Date(hoy()) - new Date(primera)) / 864e5) + 1);
  const fin = cls.reduce((s,x) => s + x.f / per * num(x.dias), 0);
  $("#hero").innerHTML = `<p class="frase">Has ganado <span class="${mar >= 0 ? "ok" : "mal"} num">${fEur0(mar)}</span> con ${vs.length} viajes.</p>
    <p class="frase-sub" style="margin:0">${malos.length ? `<strong>${malos.map(x => esc(x.cl)).join(", ")}</strong> te ${malos.length === 1 ? "hace" : "hacen"} perder dinero: ${fEur0(-S(malos, x => x.m))} en este periodo.` : `Todos tus clientes te dejan dinero. El que más: <strong>${esc(cls[0].cl)}</strong>.`}</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Facturado</span><strong>${fEur0(fac)}</strong><small>Sin IVA</small></div>
    <div class="kpi ${mar >= 0 ? "ok" : "mal"}"><span>Te deja</span><strong>${fEur0(mar)}</strong><small>${fPct(fac > 0 ? mar / fac : NaN)} de lo facturado</small></div>
    <div class="kpi"><span>Cobras por km cargado</span><strong>${fEur(kc > 0 ? fac / kc : NaN)}</strong><small>De media</small></div>
    <div class="kpi ${kv / (kc + kv) > .35 ? "mal" : ""}"><span>Km en vacío</span><strong>${fPct(kc + kv > 0 ? kv / (kc + kv) : NaN)}</strong><small>${fNum(kv,0)} km sin cobrar</small></div>
    <div class="kpi"><span>Dinero que adelantas</span><strong>${fEur0(fin)}</strong><small>Lo que te deben de media por sus plazos de pago</small></div>`;
  $("#por-cliente").innerHTML = cls.map(x => `<tr><td><strong>${esc(x.cl)}</strong></td><td class="dcha num">${x.n}</td><td class="dcha num">${fEur0(x.f)}</td>
    <td class="dcha num" style="font-weight:700;color:${x.m < 0 ? "var(--coste)" : "inherit"}">${fEur0(x.m)}</td><td class="dcha"><span class="chip ${x.p < 0 ? "mal" : x.p < .1 ? "justo" : "ok"}">${fPct(x.p)}</span></td>
    <td class="dcha num">${fEur(x.ek)}</td><td class="dcha num">${fPct(x.vac)}</td><td class="dcha num">${x.dias ? `${x.dias} días` : "—"}</td></tr>`).join("");
  const rutas = [...new Set(vs.map(x => x.v.ruta))].map(r => { const xs = vs.filter(x => x.v.ruta === r); return {r, m:S(xs, x => x.c.margen), n:xs.length}; }).sort((a,b) => a.m - b.m);
  const max = Math.max(...rutas.map(x => Math.abs(x.m)), 1);
  $("#por-ruta").innerHTML = rutas.map(x => `<div class="fila"><span class="nom">${esc(x.r)} (${x.n})</span><div class="pista"><div class="relleno" style="width:${Math.abs(x.m)/max*100}%;background:${x.m < 0 ? "var(--coste)" : "var(--margen)"}"></div></div><span class="val num">${fEur0(x.m)}</span></div>`).join("");
};

T.pintar.ajustes = function(){
  $("#cuerpo-veh").innerHTML = D.vehiculos.map(v => `<tr data-vehrow="${v.id}"><td><input class="campo w" data-f="nombre" value="${esc(v.nombre)}" aria-label="Vehículo"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="costeKm" inputmode="decimal" value="${enCampo(v.costeKm)}" aria-label="Coste por km"></td>
    <td><button class="quitar" type="button" data-quitar-veh="${v.id}" aria-label="Quitar vehículo">✕</button></td></tr>`).join("");
  const cl = [...new Set([...Object.keys(D.clientes), ...D.viajes.map(v => v.cliente)])].filter(Boolean).sort();
  $("#cuerpo-cli").innerHTML = cl.map(c => `<tr><td>${esc(c)}</td><td class="dcha"><input class="campo s dcha num" data-cli="${esc(c)}" inputmode="numeric" value="${enCampo(D.clientes[c])}" aria-label="Días de pago"></td></tr>`).join("")
    || `<tr><td colspan="2" class="vacio-msg">Aparecerán cuando apuntes viajes.</td></tr>`;
};

T.init = function(){
  $("#f-viaje").addEventListener("submit", async e => {
    e.preventDefault();
    const v = {id:uid(), fecha:$("#v-fecha").value || hoy(), cliente:$("#v-cli").value.trim(), ruta:$("#v-ruta").value.trim(), veh:$("#v-veh").value,
      kc:num($("#v-kc").value), kv:num($("#v-kv").value), precio:num($("#v-precio").value), peajes:num($("#v-peajes").value), otros:num($("#v-otros").value)};
    if (!v.cliente || !(v.precio > 0) || !(v.kc + v.kv > 0)) { $("#v-msg").textContent = "Pon el cliente, los km y lo que cobras."; return; }
    D.viajes.push(v); if (!(v.cliente in D.clientes)) D.clientes[v.cliente] = ""; guardar();
    ["#v-kc","#v-kv","#v-precio","#v-peajes","#v-otros"].forEach(s => $(s).value = "");
    const c = calcV(v); T.pintar.viajes();
    $("#v-msg").textContent = `Apuntado: te deja ${fEur(c.margen)} (${fPct(c.pct)}).`;
  });
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.quitarViaje) { D.viajes = D.viajes.filter(v => v.id !== t.dataset.quitarViaje); guardar(); T.pintar.viajes(); }
    if (t.id === "nuevo-veh") { D.vehiculos.push({id:uid(), nombre:"", costeKm:""}); guardar(); T.pintar.ajustes(); $$("#cuerpo-veh input[data-f=nombre]").pop()?.focus(); }
    if (t.dataset.quitarVeh) { if (D.viajes.some(v => v.veh === t.dataset.quitarVeh)) { avisar("Este vehículo tiene viajes apuntados."); return; } D.vehiculos = D.vehiculos.filter(v => v.id !== t.dataset.quitarVeh); guardar(); T.pintar.ajustes(); }
  });
  document.addEventListener("input", e => {
    const el = e.target, tr = el.closest("tr[data-vehrow]");
    if (tr && el.dataset.f) { const v = vehPorId(tr.dataset.vehrow); v[el.dataset.f] = el.dataset.f === "nombre" ? el.value : vacioONum(el.value); guardar(); }
    if (el.dataset.cli !== undefined) { D.clientes[el.dataset.cli] = vacioONum(el.value); guardar(); }
  });
  document.addEventListener("change", e => { if (e.target.id === "periodo") { D.filtroDias = e.target.value; guardar(); T.pintar.clientes(); } });
};

T.exportarCSV = function(){
  csv([["Fecha","Cliente","Ruta","Vehículo","Km cargado","Km en vacío","Cobras","Peajes","Otros","Te cuesta","Te deja"],
    ...[...D.viajes].sort((a,b) => a.fecha.localeCompare(b.fecha)).map(v => { const c = calcV(v); return [fFecha(v.fecha), v.cliente, v.ruta, vehPorId(v.veh)?.nombre || "", num(v.kc), num(v.kv), c.precio, num(v.peajes), num(v.otros), c.coste, c.margen]; })], CONFIG.archivo);
};
"""

html = pagina(
    archivo="rentabilidad-cliente-ruta", app="tra-rentabilidad", clave="sam-tra-rentabilidad-v1", nombre_corto="Rentabilidad por cliente o ruta",
    titulo="Rentabilidad por cliente o ruta",
    descripcion="Apunta tus viajes y descubre qué clientes y qué rutas te dejan dinero, cuáles no y cuántos kilómetros haces en vacío. Plantilla gratuita de Software a Medida.",
    sector="transporte", slug_sector="transporte",
    pestanas=[("viajes","Apuntar viajes"),("clientes","Qué te deja cada cliente"),("ajustes","Vehículos y clientes")],
    vistas_html=VISTAS, js=JS, css=CSS_COMUN,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida calcula el margen de cada viaje solo",
        "La plantilla funciona si apuntas cada viaje. Tu programa los saca de los albaranes, de los partes del conductor o del GPS, con el coste real del camión ese mes, y te dice qué cliente subir de precio antes de renovar.",
        ["Cada viaje se apunta a mano.",
         "Coste por km fijo, sin cambiar con el gasoil ni el taller.",
         "No cruza con lo que te han pagado de verdad.",
         "Un solo navegador; los conductores no pueden apuntar."],
        ["El conductor apunta el servicio y las fotos del albarán desde el móvil.",
         "Coste real de cada camión cada mes, con su gasoil y su taller.",
         "Margen por cliente, ruta y conductor, y aviso de los viajes que pierden dinero.",
         "Facturas preparadas con los viajes del mes y control de lo que te deben."],
        "tarifas por cliente, retornos para no volver en vacío, CMR y albaranes digitales…"),
)
guardar("transporte", "rentabilidad-cliente-ruta", html)
