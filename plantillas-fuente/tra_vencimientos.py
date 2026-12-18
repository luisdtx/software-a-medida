from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="vence">
    <div class="bloque">
      <div class="destacado" id="hero" aria-live="polite"></div>
      <div class="kpis" id="kpis"></div>
      <div class="cab-tabla"><h2>Todo lo que vence</h2><label class="periodo">Mirar los próximos <select class="campo" id="ventana"><option value="30">30 días</option><option value="60">60 días</option><option value="90">90 días</option><option value="365">12 meses</option></select></label></div>
      <div class="scroll"><table class="tabla" style="min-width:720px"><thead><tr><th>Qué</th><th>De quién</th><th>Cuándo</th><th>Estado</th><th class="dcha"></th></tr></thead><tbody id="cuerpo-vence"></tbody></table></div>
      <p class="nota">Las descargas del tacógrafo se calculan con los plazos habituales (cada 90 días la del vehículo y cada 28 la de la tarjeta del conductor) y la revisión del tacógrafo cada 2 años. Son orientativos: comprueba los tuyos con tu gestoría o tu asociación.</p>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> las fechas y los kilómetros los actualizas tú. En tu programa a medida los kilómetros entran de los repostajes o del GPS, las descargas del tacógrafo quedan registradas y los avisos llegan al móvil de quien tiene que hacerlo, con tiempo para pedir cita. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="vehiculos" hidden>
    <div class="bloque">
      <h2>Vehículos</h2>
      <p class="intro">Los kilómetros de hoy y la próxima fecha de cada cosa. La plantilla te avisa 30 días antes.</p>
      <div class="scroll"><table class="tabla" style="min-width:1240px"><thead><tr><th>Vehículo</th><th>Matrícula</th><th class="dcha">Km hoy</th><th class="dcha">Próximo cambio de aceite (km)</th><th>Próxima ITV</th><th>Revisión del tacógrafo</th><th>Última descarga del tacógrafo</th><th>Seguro vence</th><th>Tarjeta de transporte</th><th></th></tr></thead><tbody id="cuerpo-veh"></tbody></table></div>
      <button class="btn-linea" id="nuevo-veh" type="button" style="margin-top:10px">+ Añadir vehículo</button>
    </div>
  </section>

  <section class="vista" data-vista="conductores" hidden>
    <div class="bloque">
      <h2>Conductores</h2>
      <p class="intro">Fechas de caducidad del carné, del CAP y de la tarjeta del tacógrafo, y la última vez que descargaste su tarjeta.</p>
      <div class="scroll"><table class="tabla" style="min-width:900px"><thead><tr><th>Nombre</th><th>Carné caduca</th><th>CAP caduca</th><th>Tarjeta de tacógrafo caduca</th><th>Última descarga de la tarjeta</th><th></th></tr></thead><tbody id="cuerpo-cond"></tbody></table></div>
      <button class="btn-linea" id="nuevo-cond" type="button" style="margin-top:10px">+ Añadir conductor</button>
    </div>
  </section>

  <section class="vista" data-vista="taller" hidden>
    <div class="bloque">
      <form class="alta" id="f-taller" autocomplete="off">
        <h2>Apuntar un gasto de taller</h2>
        <div class="grid-campos">
          <div><label for="g-fecha">Fecha</label><input class="campo" type="date" id="g-fecha"></div>
          <div><label for="g-veh">Vehículo</label><select class="campo" id="g-veh" data-selveh></select></div>
          <div><label for="g-con">Qué se ha hecho</label><input class="campo" id="g-con" placeholder="Cambio de aceite y filtros"></div>
          <div><label for="g-km">Km</label><input class="campo dcha num" id="g-km" inputmode="numeric"></div>
          <div><label for="g-imp">Importe sin IVA (€)</label><input class="campo dcha num" id="g-imp" inputmode="decimal"></div>
        </div>
        <div class="alta-pie"><p id="g-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar gasto</button></div>
      </form>
      <h3 class="sub">Lo que te ha costado cada vehículo en el taller (últimos 12 meses)</h3>
      <div class="barras" id="por-veh"></div>
      <h3 class="sub">Últimos gastos</h3>
      <div class="scroll"><table class="tabla" style="min-width:600px"><thead><tr><th>Fecha</th><th>Vehículo</th><th>Qué</th><th class="dcha">Km</th><th class="dcha">Importe</th><th></th></tr></thead><tbody id="cuerpo-gastos"></tbody></table></div>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["vence","vehiculos","conductores","taller"],
  vistaImprimir: "vence",
  ejemplo(){
    const d = n => { const f = new Date(); f.setDate(f.getDate() + n); return isoLocal(f); };
    const v = [
      {id:uid(), nombre:"Camión rígido 12 t", matricula:"1234 KLM", km:412300, aceiteKm:413500, itv:d(18), tacoRev:d(240), tacoDescarga:d(-84), seguro:d(140), visado:d(400)},
      {id:uid(), nombre:"Tráiler", matricula:"5678 LMN", km:688900, aceiteKm:700000, itv:d(95), tacoRev:d(-6), tacoDescarga:d(-40), seguro:d(25), visado:d(400)},
      {id:uid(), nombre:"Furgoneta 3,5 t", matricula:"9012 JKL", km:154200, aceiteKm:160000, itv:d(200), tacoRev:"", tacoDescarga:"", seguro:d(300), visado:d(400)}];
    const c = [
      {id:uid(), nombre:"José Antonio", carnet:d(900), cap:d(45), tarjeta:d(600), descarga:d(-26)},
      {id:uid(), nombre:"Daniel", carnet:d(1500), cap:d(700), tarjeta:d(70), descarga:d(-9)},
      {id:uid(), nombre:"Mario (furgoneta)", carnet:d(2000), cap:"", tarjeta:"", descarga:""}];
    const g = [];
    const G = (n, vi, concepto, km, importe) => g.push({id:uid(), fecha:d(-n), veh:v[vi].id, concepto, km, importe});
    G(20,0,"Cambio de aceite y filtros",398000,420); G(75,0,"Pastillas y discos traseros",385000,980); G(160,0,"Neumáticos delanteros (2)",362000,860); G(300,0,"Embrague",330000,2300);
    G(15,1,"Revisión completa",682000,690); G(110,1,"Reparación de la suspensión neumática",655000,1450); G(200,1,"Neumáticos (6)",630000,2900); G(280,1,"Avería de la bomba de AdBlue",608000,1650);
    G(40,2,"Cambio de aceite y filtros",145000,240); G(230,2,"Batería y escobillas",128000,210);
    return {ejemplo:true, ventana:"30", vehiculos:v, conductores:c, gastos:g};
  },
  vacio(){ return {ejemplo:false, ventana:"30", vehiculos:[{id:uid(), nombre:"", matricula:"", km:"", aceiteKm:"", itv:"", tacoRev:"", tacoDescarga:"", seguro:"", visado:""}], conductores:[], gastos:[]}; },
  valido: d => d && Array.isArray(d.vehiculos) && Array.isArray(d.conductores),
  pintar: {},
};
const deIso = s => { const [a,m,d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
const sumaDias = (s, n) => { const f = deIso(s); f.setDate(f.getDate() + n); return isoLocal(f); };
const dias = (a, b) => Math.round((deIso(b) - deIso(a)) / 864e5);
const fFecha = f => f ? (([a,m,d]) => `${d}/${m}/${a.slice(2)}`)(f.split("-")) : "—";
function items(){
  const out = [], F = (que, quien, fecha, ref, campo, accion) => { if (fecha) out.push({que, quien, fecha, ref, campo, accion}); };
  D.vehiculos.forEach(v => { const q = `${v.nombre || "Vehículo"} ${v.matricula ? "· " + v.matricula : ""}`;
    F("ITV", q, v.itv, v.id, "itv", "fecha"); F("Revisión del tacógrafo", q, v.tacoRev, v.id, "tacoRev", "fecha");
    F("Descarga del tacógrafo del vehículo", q, v.tacoDescarga ? sumaDias(v.tacoDescarga, 90) : "", v.id, "tacoDescarga", "hoy");
    F("Seguro", q, v.seguro, v.id, "seguro", "fecha"); F("Tarjeta de transporte (visado)", q, v.visado, v.id, "visado", "fecha");
    if (num(v.aceiteKm) > 0 && num(v.km) > 0) out.push({que:"Cambio de aceite", quien:q, km:num(v.aceiteKm) - num(v.km), ref:v.id, campo:"aceiteKm", accion:"km"}); });
  D.conductores.forEach(c => { const q = c.nombre || "Conductor";
    F("Carné de conducir", q, c.carnet, c.id, "carnet", "fecha"); F("CAP", q, c.cap, c.id, "cap", "fecha"); F("Tarjeta del tacógrafo", q, c.tarjeta, c.id, "tarjeta", "fecha");
    F("Descarga de la tarjeta del conductor", q, c.descarga ? sumaDias(c.descarga, 28) : "", c.id, "descarga", "hoy"); });
  return out;
}
function estado(x){
  if (x.km !== undefined) return x.km < 0 ? ["mal", `Pasado ${fNum(-x.km,0)} km`, -1] : x.km <= 2000 ? ["justo", `Faltan ${fNum(x.km,0)} km`, 0] : ["ok", `Faltan ${fNum(x.km,0)} km`, 1];
  const d = dias(hoy(), x.fecha);
  return d < 0 ? ["mal", `Vencido hace ${-d} días`, -1] : d <= 30 ? ["justo", d === 0 ? "Vence hoy" : `En ${d} días`, 0] : ["ok", `En ${d} días`, 1];
}

T.pintar.vence = function(){
  $("#ventana").value = D.ventana;
  const lim = sumaDias(hoy(), num(D.ventana) || 30);
  const xs = items().map(x => ({...x, e:estado(x)})).filter(x => x.e[2] < 1 || (x.fecha && x.fecha <= lim))
    .sort((a,b) => a.e[2] - b.e[2] || String(a.fecha || "").localeCompare(String(b.fecha || "")));
  const venc = xs.filter(x => x.e[2] < 0), prox = xs.filter(x => x.e[2] === 0);
  $("#hero").innerHTML = venc.length ? `<p class="frase"><span class="mal num">${venc.length}</span> ${venc.length === 1 ? "cosa está vencida" : "cosas están vencidas"}.</p><p class="frase-sub" style="margin:0">${venc.slice(0, 3).map(x => `${x.que} de ${esc(x.quien)}`).join(", ")}${venc.length > 3 ? "…" : ""}. Un camión parado o una sanción en carretera cuestan mucho más que la cita.</p>`
    : prox.length ? `<p class="frase">Nada vencido, pero <span class="num" style="color:var(--ambar)">${prox.length}</span> ${prox.length === 1 ? "cosa vence" : "cosas vencen"} en menos de un mes.</p>`
    : `<p class="frase">Todo <span class="ok">al día</span>.</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi ${venc.length ? "mal" : "ok"}"><span>Vencido</span><strong>${venc.length}</strong><small>Hazlo cuanto antes</small></div>
    <div class="kpi"><span>Vence en 30 días</span><strong>${prox.length}</strong><small>Pide cita ya</small></div>
    <div class="kpi"><span>Vehículos</span><strong>${D.vehiculos.length}</strong><small>${D.conductores.length} conductores</small></div>`;
  $("#cuerpo-vence").innerHTML = xs.map((x, i) => `<tr><td><strong>${x.que}</strong></td><td>${esc(x.quien)}</td><td class="num">${x.fecha ? fFecha(x.fecha) : `${fNum(num(D.vehiculos.find(v => v.id === x.ref)?.aceiteKm),0)} km`}</td>
    <td><span class="chip ${x.e[0]}">${x.e[1]}</span></td><td><div class="fila-acciones"><button class="btn-mini" type="button" data-hecho="${i}">${x.accion === "hoy" ? "Descargado hoy" : "Hecho"}</button></div></td></tr>`).join("")
    || `<tr><td colspan="5" class="vacio-msg">Nada pendiente en este plazo.</td></tr>`;
  T._lista = xs;
};

const campoF = (k, v, tipo = "date") => tipo === "date" ? `<td><input class="campo" type="date" data-f="${k}" value="${esc(v[k])}" aria-label="${k}"></td>` : "";
T.pintar.vehiculos = function(){
  $("#cuerpo-veh").innerHTML = D.vehiculos.map(v => `<tr data-col="vehiculos" data-id="${v.id}">
    <td><input class="campo" style="width:170px" data-f="nombre" value="${esc(v.nombre)}" placeholder="Camión rígido" aria-label="Vehículo"></td>
    <td><input class="campo" style="width:100px" data-f="matricula" value="${esc(v.matricula)}" aria-label="Matrícula"></td>
    <td class="dcha"><input class="campo n dcha num" data-f="km" inputmode="numeric" value="${enCampo(v.km)}" aria-label="Km hoy"></td>
    <td class="dcha"><input class="campo n dcha num" data-f="aceiteKm" inputmode="numeric" value="${enCampo(v.aceiteKm)}" aria-label="Km del próximo cambio de aceite"></td>
    ${["itv","tacoRev","tacoDescarga","seguro","visado"].map(k => campoF(k, v)).join("")}
    <td><button class="quitar" type="button" data-quitar="vehiculos:${v.id}" aria-label="Quitar vehículo">✕</button></td></tr>`).join("");
};
T.pintar.conductores = function(){
  $("#cuerpo-cond").innerHTML = D.conductores.map(c => `<tr data-col="conductores" data-id="${c.id}">
    <td><input class="campo w" data-f="nombre" value="${esc(c.nombre)}" aria-label="Nombre"></td>
    ${["carnet","cap","tarjeta","descarga"].map(k => campoF(k, c)).join("")}
    <td><button class="quitar" type="button" data-quitar="conductores:${c.id}" aria-label="Quitar conductor">✕</button></td></tr>`).join("")
    || `<tr><td colspan="6" class="vacio-msg">Añade a tus conductores.</td></tr>`;
};
T.pintar.taller = function(){
  if (!$("#g-fecha").value) $("#g-fecha").value = hoy();
  const s = $("#g-veh"), val = s.value; s.innerHTML = D.vehiculos.map(v => `<option value="${v.id}">${esc(v.nombre) || "Vehículo"} ${esc(v.matricula)}</option>`).join(""); if (D.vehiculos.some(v => v.id === val)) s.value = val;
  const desde = sumaDias(hoy(), -365);
  const por = D.vehiculos.map(v => { const gs = D.gastos.filter(g => g.veh === v.id && g.fecha >= desde), t = gs.reduce((s,g) => s + num(g.importe), 0);
    const kms = gs.map(g => num(g.km)).filter(Boolean), rec = kms.length > 1 ? Math.max(...kms) - Math.min(...kms) : 0; return {v, t, rec}; }).sort((a,b) => b.t - a.t);
  const max = Math.max(...por.map(x => x.t), 1);
  $("#por-veh").innerHTML = por.map(x => `<div class="fila"><span class="nom">${esc(x.v.nombre)}</span><div class="pista"><div class="relleno" style="width:${x.t/max*100}%"></div></div><span class="val num">${fEur0(x.t)}${x.rec > 0 ? `<br><small class="nota" style="margin:0">${fEur(x.t / x.rec)}/km</small>` : ""}</span></div>`).join("") || `<p class="vacio-msg">Sin gastos todavía.</p>`;
  $("#cuerpo-gastos").innerHTML = [...D.gastos].sort((a,b) => b.fecha.localeCompare(a.fecha)).slice(0, 15).map(g => `<tr><td class="num">${fFecha(g.fecha)}</td><td>${esc(D.vehiculos.find(v => v.id === g.veh)?.nombre || "—")}</td><td>${esc(g.concepto)}</td><td class="dcha num">${g.km ? fNum(num(g.km),0) : ""}</td><td class="dcha num" style="font-weight:650">${fEur(num(g.importe))}</td><td><button class="quitar" type="button" data-quitar="gastos:${g.id}" aria-label="Borrar gasto">✕</button></td></tr>`).join("")
    || `<tr><td colspan="6" class="vacio-msg">Sin gastos apuntados.</td></tr>`;
};

T.init = function(){
  $("#f-taller").addEventListener("submit", async e => {
    e.preventDefault();
    const g = {id:uid(), fecha:$("#g-fecha").value || hoy(), veh:$("#g-veh").value, concepto:$("#g-con").value.trim(), km:num($("#g-km").value), importe:num($("#g-imp").value)};
    if (!g.veh || !(g.importe > 0)) { $("#g-msg").textContent = "Elige el vehículo y pon el importe."; return; }
    D.gastos.push(g); const v = D.vehiculos.find(x => x.id === g.veh); if (v && g.km > num(v.km)) v.km = g.km;
    guardar(); ["#g-con","#g-km","#g-imp"].forEach(s => $(s).value = ""); T.pintar.taller(); $("#g-msg").textContent = "Apuntado.";
  });
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.hecho !== undefined) {
      const x = T._lista[+t.dataset.hecho], col = D.vehiculos.find(v => v.id === x.ref) ? D.vehiculos : D.conductores, o = col.find(z => z.id === x.ref);
      if (x.accion === "hoy") o[x.campo] = hoy();
      else if (x.accion === "km") { const r = (await pedir("¿A cuántos km toca el próximo cambio de aceite?", String(num(o.km) + 30000))); if (r === null) return; o.aceiteKm = num(r); }
      else { const r = (await pedir(`Nueva fecha para «${x.que}» (dd/mm/aaaa):`, "")); if (r === null) return; const m = r.match(/(\d{1,2})\D(\d{1,2})\D(\d{2,4})/); if (!m) return avisar("Escribe la fecha como 15/03/2027.");
        o[x.campo] = `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`; }
      guardar(); T.pintar.vence();
    }
    if (t.id === "nuevo-veh") { D.vehiculos.push(T.vacio().vehiculos[0]); guardar(); T.pintar.vehiculos(); $$("#cuerpo-veh input[data-f=nombre]").pop()?.focus(); }
    if (t.id === "nuevo-cond") { D.conductores.push({id:uid(), nombre:"", carnet:"", cap:"", tarjeta:"", descarga:""}); guardar(); T.pintar.conductores(); $$("#cuerpo-cond input[data-f=nombre]").pop()?.focus(); }
    if (t.dataset.quitar) { const [col, id] = t.dataset.quitar.split(":"); if (col !== "gastos" && !(await confirmar("¿Quitarlo de la lista?"))) return; D[col] = D[col].filter(x => x.id !== id); if (col === "vehiculos") D.gastos = D.gastos.filter(g => g.veh !== id); guardar(); repintar(); }
  });
  document.addEventListener("input", e => {
    const el = e.target, tr = el.closest("tr[data-col]");
    if (tr && el.dataset.f) { const o = D[tr.dataset.col].find(x => x.id === tr.dataset.id); o[el.dataset.f] = ["km","aceiteKm"].includes(el.dataset.f) ? vacioONum(el.value) : (el.dataset.f === "matricula" ? el.value.toUpperCase() : el.value); guardar(); }
  });
  document.addEventListener("change", e => { if (e.target.id === "ventana") { D.ventana = e.target.value; guardar(); T.pintar.vence(); } });
};

T.exportarCSV = function(){
  csv([["Qué","De quién","Fecha o km","Estado"], ...items().map(x => [x.que, x.quien, x.fecha ? fFecha(x.fecha) : `${x.km} km`, estado(x)[1]]), [],
    ["Fecha","Vehículo","Gasto de taller","Km","Importe"], ...[...D.gastos].sort((a,b) => a.fecha.localeCompare(b.fecha)).map(g => [fFecha(g.fecha), D.vehiculos.find(v => v.id === g.veh)?.nombre || "", g.concepto, num(g.km), num(g.importe)])], CONFIG.archivo);
};
"""

html = pagina(
    archivo="mantenimientos-itv-tacografo", app="tra-vencimientos", clave="sam-tra-vencimientos-v1", nombre_corto="Mantenimientos, ITV y tacógrafo",
    titulo="Mantenimientos, ITV y tacógrafo",
    descripcion="Todas las fechas de tus camiones y conductores en una lista: ITV, tacógrafo, seguro, CAP, carné y cambios de aceite, con aviso antes de que venzan. Plantilla gratuita de Software a Medida.",
    sector="transporte", slug_sector="transporte",
    pestanas=[("vence","Qué vence"),("vehiculos","Vehículos"),("conductores","Conductores"),("taller","Gastos de taller")],
    vistas_html=VISTAS, js=JS, css=CSS_COMUN,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida te avisa antes de que algo venza",
        "La plantilla te enseña lo que vence si mantienes las fechas al día. Tu programa coge los kilómetros de los repostajes, registra cada descarga del tacógrafo y manda el aviso al móvil de quien tiene que encargarse.",
        ["Fechas y kilómetros puestos a mano.",
         "Tienes que entrar tú a mirar qué vence.",
         "Los gastos del taller se apuntan uno a uno.",
         "Un solo navegador; los conductores no lo ven."],
        ["Kilómetros actualizados solos desde los repostajes o el GPS.",
         "Aviso al móvil 30 días antes de cada ITV, seguro, CAP o descarga.",
         "Facturas del taller cargadas con una foto, con su coste por km.",
         "Carpeta de cada camión y cada conductor con sus documentos escaneados."],
        "control de neumáticos por posición, inspecciones antes de salir, partes de daños con fotos…"),
)
guardar("transporte", "mantenimientos-itv-tacografo", html)
