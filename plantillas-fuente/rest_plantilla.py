from comun import pagina, venta, guardar

VISTAS = r"""
  <section class="vista" data-vista="equipo">
    <div class="bloque">
      <div class="destacado" id="hero-equipo" aria-live="polite"></div>
      <h3 class="sub">Tu equipo</h3>
      <div class="scroll"><table class="tabla" style="min-width:820px">
        <thead><tr><th>Nombre</th><th>Puesto</th><th class="dcha">Sueldo bruto al mes (€)</th><th class="dcha">Pagas</th><th class="dcha">Horas a la semana</th><th class="dcha">Te cuesta al mes</th><th class="dcha">Te cuesta la hora</th><th></th></tr></thead>
        <tbody id="cuerpo-emp"></tbody>
        <tfoot><tr><td colspan="5">Total al mes</td><td class="dcha num" id="total-emp"></td><td></td><td></td></tr></tfoot>
      </table></div>
      <button class="btn-linea" id="nuevo-emp" type="button" style="margin-top:10px">+ Añadir persona</button>
      <h3 class="sub">Datos del local</h3>
      <div class="grid-campos">
        <div><label for="a-ventas">Lo que facturas al mes, con IVA (€)</label><input class="campo dcha num" id="a-ventas" data-aj="ventas" inputmode="decimal"></div>
        <div><label for="a-iva">IVA que cobras (%)</label><input class="campo dcha num" id="a-iva" data-aj="iva" inputmode="decimal"></div>
        <div><label for="a-objetivo">Lo máximo que quieres gastar en personal (% de ventas sin IVA)</label><input class="campo dcha num" id="a-objetivo" data-aj="objetivo" inputmode="decimal"></div>
        <div><label for="a-ss">Seguridad Social que pagas por cada trabajador (%)</label><input class="campo dcha num" id="a-ss" data-aj="ss" inputmode="decimal"></div>
      </div>
      <p class="nota">El sueldo es el bruto de la nómina. Si tiene 14 pagas, el coste de las extras se reparte entre los 12 meses. La Seguridad Social a cargo de la empresa suele rondar el 30–33 % del bruto: tu gestoría te puede dar tu cifra exacta.</p>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> el coste es aproximado (un % medio de Seguridad Social, sin pluses, extras ni bajas) y se compara con un mes tipo de ventas. En tu programa a medida ves el coste de personal real frente a las ventas de cada día y cada turno. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="cuadrante" hidden>
    <div class="bloque">
      <div class="destacado" id="hero-cuadrante" aria-live="polite"></div>
      <p class="nota" style="margin:0 0 12px">Escribe los turnos así: <strong>10-16</strong>, o si es partido <strong>10-14/20-24</strong>. También vale <strong>10:30-16</strong> o solo las horas, por ejemplo <strong>6</strong>. Deja en blanco los días libres.</p>
      <div class="scroll"><table class="tabla cuadrante" style="min-width:900px">
        <thead><tr><th>Persona</th><th>Lunes</th><th>Martes</th><th>Miércoles</th><th>Jueves</th><th>Viernes</th><th>Sábado</th><th>Domingo</th><th class="dcha">Horas</th><th class="dcha">Contrato</th><th class="dcha">Diferencia</th></tr></thead>
        <tbody id="cuerpo-cuad"></tbody>
        <tfoot><tr id="pie-cuad"></tr></tfoot>
      </table></div>
      <p class="legal">El cuadrante sirve para organizarte. No sustituye al registro de jornada obligatorio ni a las nóminas.</p>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> es una sola semana, sin vacaciones, bajas ni festivos, y no avisa antes de que alguien se pase de horas. En tu programa a medida tienes los cuadrantes de todo el año, las vacaciones de cada uno y cada empleado ve su horario en el móvil. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>
"""

JS = r"""
const DIAS = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
const T = {
  vistas: ["equipo","cuadrante"],
  vistaImprimir: "cuadrante",
  ejemplo(){
    const E = (nombre, puesto, bruto, pagas, horas, turnos) => ({id:uid(), nombre, puesto, bruto, pagas, horas, turnos});
    return {ejemplo:true, aj:{ventas:18000, iva:10, objetivo:35, ss:32}, empleados:[
      E("Ana","Camarera",1350,14,40,["","10-16","10-16","10-16/20-23","10-16/20-24","12-16/20-24",""]),
      E("Jorge","Cocinero",1550,14,40,["","11-16/20-23","11-16/20-23","11-16/20-23","11-16/20-24","11-16/20-24",""]),
      E("Lucía","Camarera de fin de semana",650,14,20,["","","","","20-24","11-16/20-24","11-17"]),
      E("Pedro","Ayudante de cocina",900,14,20,["","","","","12-16/20-24","12-16","11-17"])
    ]};
  },
  vacio(){ return {ejemplo:false, aj:{ventas:"", iva:10, objetivo:35, ss:32}, empleados:[{id:uid(), nombre:"", puesto:"", bruto:"", pagas:14, horas:40, turnos:["","","","","","",""]}]}; },
  valido: d => d && Array.isArray(d.empleados) && d.aj,
  pintar: {},
};

function costeMes(e){ return num(e.bruto) * num(e.pagas) / 12 * (1 + num(D.aj.ss)/100); }
function costeHora(e){ const h = num(e.horas) * 52 / 12; return h > 0 ? costeMes(e) / h : 0; }
function horasTurno(txt){
  const s = String(txt || "").trim().toLowerCase();
  if (!s || s === "libre" || s === "-") return 0;
  const re = /(\d{1,2})(?:[:.h](\d{2}))?\s*(?:-|–|a)\s*(\d{1,2})(?:[:.h](\d{2}))?/g;
  let m, total = 0, hay = false;
  while ((m = re.exec(s))) {
    hay = true;
    const ini = +m[1] + (+m[2] || 0)/60; let fin = +m[3] + (+m[4] || 0)/60;
    if (ini > 24 || fin > 24) return NaN;
    if (fin <= ini) fin += 24;              // turno que pasa de medianoche
    total += fin - ini;
  }
  if (hay) return total;
  const solo = s.match(/^(\d+(?:[.,]\d+)?)\s*h?$/);
  return solo ? num(solo[1]) : NaN;
}
const horasSemana = e => e.turnos.reduce((s,t) => s + (horasTurno(t) || 0), 0);

function chipPct(p, obj){
  if (!isFinite(p)) return "";
  const est = p <= obj ? "ok" : p <= obj + 0.05 ? "justo" : "mal";
  const txt = est === "ok" ? "Dentro de tu objetivo" : est === "justo" ? "Algo por encima de tu objetivo" : "Por encima de tu objetivo";
  return `<span class="chip ${est}">${txt}</span>`;
}

T.pintar.equipo = function(){
  $("#cuerpo-emp").innerHTML = D.empleados.map(e => `<tr data-emp="${e.id}">
    <td><input class="campo w" data-e="nombre" value="${esc(e.nombre)}" placeholder="Nombre" aria-label="Nombre"></td>
    <td><input class="campo w" data-e="puesto" value="${esc(e.puesto)}" placeholder="Ej. Camarero" aria-label="Puesto"></td>
    <td class="dcha"><input class="campo n dcha num" data-e="bruto" inputmode="decimal" value="${enCampo(e.bruto)}" aria-label="Sueldo bruto al mes"></td>
    <td class="dcha"><select class="campo" data-e="pagas" aria-label="Pagas"><option ${num(e.pagas)==12?"selected":""}>12</option><option ${num(e.pagas)==14?"selected":""}>14</option></select></td>
    <td class="dcha"><input class="campo s dcha num" data-e="horas" inputmode="decimal" value="${enCampo(e.horas)}" aria-label="Horas a la semana"></td>
    <td class="dcha num" data-c="mes" style="font-weight:650"></td>
    <td class="dcha num" data-c="hora"></td>
    <td><button class="quitar" type="button" data-quitar-emp="${e.id}" aria-label="Quitar persona">✕</button></td></tr>`).join("");
  $$("[data-aj]").forEach(el => { if (document.activeElement !== el) el.value = enCampo(D.aj[el.dataset.aj]); });
  actualizarEquipo();
};

function actualizarEquipo(){
  let total = 0, horas = 0;
  D.empleados.forEach(e => {
    const tr = $(`#cuerpo-emp tr[data-emp="${e.id}"]`); if (!tr) return;
    $('[data-c="mes"]', tr).textContent = fEur0(costeMes(e));
    $('[data-c="hora"]', tr).textContent = fEur(costeHora(e));
    total += costeMes(e); horas += num(e.horas);
  });
  $("#total-emp").textContent = fEur0(total);
  const neto = num(D.aj.ventas) / (1 + num(D.aj.iva)/100), obj = num(D.aj.objetivo)/100;
  const pct = neto > 0 ? total / neto : NaN;
  const medioHora = horas > 0 ? total / (horas * 52/12) : NaN;
  $("#hero-equipo").innerHTML = total > 0 ? `
    <p class="frase">Tu equipo te cuesta <span class="num">${fEur0(total)}</span> al mes.</p>
    <p class="frase-sub" style="margin:0">${isFinite(pct) ? `Es el <strong class="num" style="color:var(--tinta)">${fPct(pct)}</strong> de lo que facturas sin IVA. ${chipPct(pct, obj)}` : "Pon lo que facturas al mes para ver qué parte se lleva el personal."}</p>
    <div class="cifras" style="margin:16px 0 0">
      <div><span>Personas</span><strong class="num">${D.empleados.length}</strong></div>
      <div><span>Horas contratadas a la semana</span><strong class="num">${fNum(horas)}</strong></div>
      <div><span>Coste medio de una hora de trabajo</span><strong class="num">${isFinite(medioHora) ? fEur(medioHora) : "—"}</strong></div>
      <div><span>Al año</span><strong class="num">${fEur0(total*12)}</strong></div>
    </div>` : `<p class="frase">Apunta a tu equipo para ver cuánto te cuesta de verdad.</p>`;
}

T.pintar.cuadrante = function(){
  $("#cuerpo-cuad").innerHTML = D.empleados.map(e => `<tr data-emp="${e.id}">
    <td style="max-width:120px"><strong>${esc(e.nombre) || "Sin nombre"}</strong><small style="display:block;color:var(--gris);line-height:1.2">${esc(e.puesto)}</small></td>
    ${e.turnos.map((t,i) => `<td><input class="campo turno num" data-dia="${i}" value="${esc(t)}" aria-label="${esc(e.nombre)} ${DIAS[i]}"></td>`).join("")}
    <td class="dcha num" data-c="horas" style="font-weight:650"></td><td class="dcha num">${fNum(num(e.horas))}</td><td class="dcha" data-c="dif"></td></tr>`).join("");
  actualizarCuadrante();
};

function actualizarCuadrante(){
  let horasTot = 0, coste = 0; const avisos = [];
  const porDia = DIAS.map(() => ({h:0, p:0}));
  D.empleados.forEach(e => {
    const tr = $(`#cuerpo-cuad tr[data-emp="${e.id}"]`); if (!tr) return;
    e.turnos.forEach((t,i) => {
      const h = horasTurno(t), inp = $(`input[data-dia="${i}"]`, tr);
      inp.classList.toggle("error", isNaN(h)); inp.title = isNaN(h) ? "No entiendo este turno. Escríbelo así: 10-16 o 10-14/20-24" : (h ? `${fNum(h)} h` : "Libre");
      if (h > 0) { porDia[i].h += h; porDia[i].p++; }
    });
    const hs = horasSemana(e), dif = hs - num(e.horas);
    horasTot += hs; coste += hs * costeHora(e);
    $('[data-c="horas"]', tr).textContent = fNum(hs);
    $('[data-c="dif"]', tr).innerHTML = Math.abs(dif) < 0.01 ? `<span class="chip ok">Justo</span>`
      : dif > 0 ? `<span class="chip mal num">+${fNum(dif)} h</span>` : `<span class="chip justo num">−${fNum(-dif)} h</span>`;
    if (dif > 0.01) avisos.push(`<strong>${esc(e.nombre) || "Sin nombre"}</strong> tiene ${fNum(dif)} h más que su contrato: son horas extra que hay que pagar o compensar.`);
    if (dif < -0.01) avisos.push(`<strong>${esc(e.nombre) || "Sin nombre"}</strong> tiene ${fNum(-dif)} h menos que su contrato: las estás pagando sin usarlas.`);
  });
  $("#pie-cuad").innerHTML = `<td>Personas trabajando</td>${porDia.map(d => `<td class="num">${d.p ? `${d.p} pers., ${fNum(d.h)} h` : `<span style="color:var(--gris);font-weight:400">Cerrado</span>`}</td>`).join("")}<td class="dcha num">${fNum(horasTot)}</td><td></td><td></td>`;
  $("#hero-cuadrante").innerHTML = `
    <p class="frase">Esta semana tienes <span class="num">${fNum(horasTot)} horas</span> de trabajo: unos <span class="num">${fEur0(coste)}</span> de personal.</p>
    ${avisos.length ? `<ul class="avisos">${avisos.map(a => `<li>${a}</li>`).join("")}</ul>` : `<p class="frase-sub" style="margin:0">Todos tienen las horas de su contrato.</p>`}`;
}

T.init = function(){
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.aj) { D.aj[el.dataset.aj] = vacioONum(el.value); guardar(); return actualizarEquipo(); }
    const tr = el.closest("tr[data-emp]"); if (!tr) return;
    const emp = D.empleados.find(x => x.id === tr.dataset.emp);
    if (el.dataset.e) { emp[el.dataset.e] = ["nombre","puesto"].includes(el.dataset.e) ? el.value : vacioONum(el.value); guardar(); return actualizarEquipo(); }
    if (el.dataset.dia) { emp.turnos[+el.dataset.dia] = el.value; guardar(); return actualizarCuadrante(); }
  });
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "nuevo-emp") { D.empleados.push({id:uid(), nombre:"", puesto:"", bruto:"", pagas:14, horas:40, turnos:["","","","","","",""]}); guardar(); T.pintar.equipo(); $$("#cuerpo-emp input[data-e=nombre]").pop()?.focus(); }
    if (t.dataset.quitarEmp) {
      const emp = D.empleados.find(x => x.id === t.dataset.quitarEmp);
      if (!(await confirmar(`¿Quitar a ${emp.nombre || "esta persona"} del equipo y del cuadrante?`))) return;
      D.empleados = D.empleados.filter(x => x.id !== t.dataset.quitarEmp); guardar(); T.pintar.equipo();
    }
  });
};

T.exportarCSV = function(){
  const f = [["Nombre","Puesto","Sueldo bruto al mes","Pagas","Horas a la semana","Coste al mes","Coste por hora"],
    ...D.empleados.map(e => [e.nombre, e.puesto, num(e.bruto), String(e.pagas), String(num(e.horas)), costeMes(e), costeHora(e)]),
    [], ["Cuadrante", ...DIAS, "Horas", "Contrato"],
    ...D.empleados.map(e => [e.nombre, ...e.turnos.map(t => String(t || "Libre")), String(fNum(horasSemana(e))), String(num(e.horas))])];
  csv(f, CONFIG.archivo);
};
"""

CSS = """
#hero-equipo .cifras,#hero-cuadrante .cifras{border-bottom:0;border-top:1px solid var(--linea)}
.cuadrante td{padding:5px 4px}
.cuadrante input.turno{width:100%;min-width:104px;font-size:.86rem;padding:6px 5px;letter-spacing:-.01em}
.cuadrante input.turno.error{border-color:var(--coste);background:var(--coste-suave)}
.cuadrante tfoot td{font-size:.86rem}
.avisos{margin:8px 0 0;padding-left:20px;max-width:80ch}
.avisos li{margin-bottom:4px}
.frase-sub .chip{margin-left:6px}
.tabla select.campo{width:64px}
@media print{
  .vista[data-vista="cuadrante"]{display:block !important}
  .vista[data-vista="equipo"]{display:none !important}
  .cuadrante input{border:0;padding:0}
}
"""

html = pagina(
    archivo="coste-de-plantilla", app="plantilla", clave="sam-plantilla-v1", nombre_corto="Coste de plantilla y cuadrante",
    titulo="Coste de plantilla y cuadrante",
    descripcion="Calcula cuánto te cuesta de verdad tu equipo, qué parte de las ventas se lleva y organiza el cuadrante de la semana. Plantilla gratuita de Software a Medida.",
    sector="restauración", slug_sector="restauracion",
    pestanas=[("equipo","Equipo y costes"),("cuadrante","Cuadrante semanal")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida organiza a tu equipo todo el año, y lo que tú quieras",
        "La plantilla te dice cuánto te cuesta tu gente y te ayuda a cuadrar una semana. Tu programa lo lleva todo: los cuadrantes, las vacaciones, las horas y lo que cuesta cada turno frente a lo que vendes.",
        ["Un solo cuadrante de una semana.",
         "Coste aproximado, con un % medio de Seguridad Social.",
         "Sin vacaciones, bajas ni festivos.",
         "Ves las horas de más cuando ya están puestas, no antes."],
        ["Cuadrantes de todo el año, con vacaciones, bajas y festivos.",
         "Aviso antes de que alguien pase de sus horas.",
         "Coste de personal real frente a las ventas de cada día y de cada turno.",
         "Cada persona ve su horario en el móvil y tú dejas de mandar fotos del cuadrante por WhatsApp."],
        "cambios de turno entre compañeros, propinas, control de vacaciones pendientes…"),
)
guardar("restauracion", "plantilla-y-cuadrante", html)
