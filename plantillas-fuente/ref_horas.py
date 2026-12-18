from comun import pagina, venta, guardar

VISTAS = r"""
  <section class="vista" data-vista="parte">
    <div class="dos-col">
      <form class="bloque alta" id="f-horas" autocomplete="off">
        <h2>Apuntar horas</h2>
        <p class="intro">Quién ha trabajado, en qué obra y cuántas horas.</p>
        <div class="grid-campos">
          <div><label for="h-fecha">Fecha</label><input class="campo" type="date" id="h-fecha" required></div>
          <div><label for="h-obra">Obra</label><select class="campo" id="h-obra" data-selobras></select></div>
          <div><label for="h-trab">Quién</label><select class="campo" id="h-trab" data-seltrab></select></div>
          <div><label for="h-horas">Horas</label><input class="campo dcha num" id="h-horas" inputmode="decimal" placeholder="8" required></div>
        </div>
        <div class="alta-pie"><p id="h-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar horas</button></div>
      </form>
      <form class="bloque alta" id="f-mat" autocomplete="off">
        <h2>Apuntar material o gasto</h2>
        <p class="intro">Un albarán, una compra en el almacén, un contenedor…</p>
        <div class="grid-campos">
          <div><label for="m-fecha">Fecha</label><input class="campo" type="date" id="m-fecha" required></div>
          <div><label for="m-obra">Obra</label><select class="campo" id="m-obra" data-selobras></select></div>
          <div><label for="m-concepto">Qué es</label><input class="campo" id="m-concepto" placeholder="Ej. Azulejo 30x60" required></div>
          <div><label for="m-importe">Importe sin IVA (€)</label><input class="campo dcha num" id="m-importe" inputmode="decimal" placeholder="0,00" required></div>
        </div>
        <div class="alta-pie"><p id="m-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar gasto</button></div>
      </form>
    </div>
    <div class="bloque">
      <div class="cab-tabla"><h2>Últimos apuntes</h2>
        <label class="periodo">Obra <select class="campo" id="filtro-obra"></select></label></div>
      <div class="scroll"><table class="tabla" style="min-width:640px">
        <thead><tr><th>Fecha</th><th>Obra</th><th>Qué</th><th class="dcha">Cantidad</th><th class="dcha">Coste</th><th></th></tr></thead>
        <tbody id="cuerpo-partes"></tbody>
      </table></div>
      <p class="nota" id="nota-partes"></p>
    </div>
  </section>

  <section class="vista" data-vista="obras" hidden>
    <div class="bloque">
      <div class="destacado" id="hero-obras" aria-live="polite"></div>
      <div id="tarjetas-obras" class="tarjetas"></div>
      <h3 class="sub">Horas de cada persona en los últimos 30 días</h3>
      <div class="barras" id="por-persona"></div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> los partes los pasas tú a mano, normalmente a final de semana y de memoria. En tu programa a medida cada trabajador apunta sus horas y sus fotos desde el móvil en la propia obra, y los albaranes se asignan a su obra al llegar. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="config" hidden>
    <div class="dos-col">
      <div class="bloque">
        <h2>Tu equipo</h2>
        <p class="intro">Lo que te cuesta una hora de cada persona: sueldo y Seguridad Social, o lo que te cobra si es autónomo.</p>
        <table class="tabla"><thead><tr><th>Nombre</th><th class="dcha">Coste por hora (€)</th><th></th></tr></thead><tbody id="cuerpo-trab"></tbody></table>
        <button class="btn-linea" id="nuevo-trab" type="button" style="margin-top:10px">+ Añadir persona</button>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>Tus obras</h2>
        <p class="intro">Las horas y el material que presupuestaste en cada una.</p>
        <div class="scroll"><table class="tabla" style="min-width:420px"><thead><tr><th>Obra</th><th class="dcha">Horas previstas</th><th class="dcha">Material previsto (€)</th><th>Activa</th><th></th></tr></thead><tbody id="cuerpo-obras"></tbody></table></div>
        <button class="btn-linea" id="nueva-obra" type="button" style="margin-top:10px">+ Añadir obra</button>
      </div>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["parte","obras","config"],
  vistaImprimir: "obras",
  ejemplo(){
    const t = [{id:uid(), nombre:"Javi (oficial)", coste:22}, {id:uid(), nombre:"Rubén (peón)", coste:17}, {id:uid(), nombre:"Marcos (alicatador)", coste:23}];
    const o = [{id:uid(), nombre:"Cocina, avenida Goya", horas:160, material:5200, activa:true},
               {id:uid(), nombre:"Baño, calle Delicias", horas:70, material:2100, activa:true},
               {id:uid(), nombre:"Fachada comunidad Torrero", horas:220, material:3800, activa:true}];
    const d = n => { const f = new Date(); f.setDate(f.getDate() - n); return isoLocal(f); };
    const partes = [];
    const H = (n, obra, trab, horas) => partes.push({id:uid(), fecha:d(n), obra:o[obra].id, tipo:"horas", trab:t[trab].id, horas});
    const M = (n, obra, concepto, importe) => partes.push({id:uid(), fecha:d(n), obra:o[obra].id, tipo:"material", concepto, importe});
    // Cocina: va bien (unas 110 h de 160)
    for (let n = 18; n >= 4; n--) { if (n % 7 === 0 || n % 7 === 6) continue; H(n,0,0,8); if (n % 2) H(n,0,1,6); }
    M(17,0,"Muebles de cocina (señal)",2100); M(12,0,"Encimera de cuarzo",1180); M(8,0,"Material de fontanería",310); M(5,0,"Azulejo y cola",640);
    // Baño: se ha pasado de horas y de material
    for (let n = 16; n >= 3; n--) { if (n % 7 === 0 || n % 7 === 6) continue; H(n,1,2,7); }
    H(4,1,1,6); H(3,1,1,6);
    M(15,1,"Plato de ducha y mampara",620); M(13,1,"Azulejo 30x60 y cola",780); M(9,1,"Sanitarios",540); M(6,1,"Segundo pedido de azulejo (roturas)",260);
    // Fachada: empezando
    for (let n = 5; n >= 1; n--) { if (n % 7 === 0 || n % 7 === 6) continue; H(n,2,0,8); H(n,2,1,8); }
    M(5,2,"Alquiler de andamio (mes)",950); M(2,2,"Mortero y pintura de fachada",420);
    return {ejemplo:true, trabajadores:t, obras:o, partes, filtro:""};
  },
  vacio(){ return {ejemplo:false, trabajadores:[{id:uid(), nombre:"", coste:""}], obras:[{id:uid(), nombre:"", horas:"", material:"", activa:true}], partes:[], filtro:""}; },
  valido: d => d && Array.isArray(d.partes) && Array.isArray(d.obras) && Array.isArray(d.trabajadores),
  pintar: {},
};
const trabPorId = id => D.trabajadores.find(t => t.id === id);
const obraPorId = id => D.obras.find(o => o.id === id);
const costeParte = p => p.tipo === "horas" ? num(p.horas) * num(trabPorId(p.trab)?.coste) : num(p.importe);
const fFecha = f => { const [a,m,d] = f.split("-"); return `${d}/${m}/${a.slice(2)}`; };

function rellenarSelects(){
  const act = D.obras.filter(o => o.activa !== false);
  $$("[data-selobras]").forEach(s => { const v = s.value; s.innerHTML = act.map(o => `<option value="${o.id}">${esc(o.nombre) || "Obra sin nombre"}</option>`).join(""); if (act.some(o => o.id === v)) s.value = v; });
  $$("[data-seltrab]").forEach(s => { const v = s.value; s.innerHTML = D.trabajadores.map(t => `<option value="${t.id}">${esc(t.nombre) || "Sin nombre"}</option>`).join(""); if (D.trabajadores.some(t => t.id === v)) s.value = v; });
  const f = $("#filtro-obra"); f.innerHTML = `<option value="">Todas</option>` + D.obras.map(o => `<option value="${o.id}">${esc(o.nombre)}</option>`).join(""); f.value = D.filtro || "";
}

T.pintar.parte = function(){
  rellenarSelects();
  ["#h-fecha","#m-fecha"].forEach(s => { if (!$(s).value) $(s).value = hoy(); });
  const lista = D.partes.filter(p => !D.filtro || p.obra === D.filtro).sort((a,b) => b.fecha.localeCompare(a.fecha));
  const total = lista.length; lista.splice(15);
  $("#cuerpo-partes").innerHTML = lista.map(p => `<tr>
    <td class="num">${fFecha(p.fecha)}</td><td>${esc(obraPorId(p.obra)?.nombre || "—")}</td>
    <td>${p.tipo === "horas" ? esc(trabPorId(p.trab)?.nombre || "—") : esc(p.concepto)}</td>
    <td class="dcha num">${p.tipo === "horas" ? fNum(num(p.horas)) + " h" : "Material"}</td>
    <td class="dcha num" style="font-weight:650">${fEur(costeParte(p))}</td>
    <td><button class="quitar" type="button" data-quitar-parte="${p.id}" aria-label="Borrar apunte">✕</button></td></tr>`).join("")
    || `<tr><td colspan="6" class="vacio-msg">Todavía no hay apuntes. Empieza con el parte de hoy.</td></tr>`;
  $("#nota-partes").textContent = total > 15 ? `Se ven los 15 últimos de ${total}. Todos están en “Descargar para Excel”.` : "";
};

function calcObraH(o){
  const ps = D.partes.filter(p => p.obra === o.id);
  const horas = ps.filter(p => p.tipo === "horas").reduce((s,p) => s + num(p.horas), 0);
  const mano = ps.filter(p => p.tipo === "horas").reduce((s,p) => s + costeParte(p), 0);
  const mat = ps.filter(p => p.tipo === "material").reduce((s,p) => s + num(p.importe), 0);
  const ph = num(o.horas), pm = num(o.material);
  return {horas, mano, mat, ph, pm, pctH: ph > 0 ? horas/ph : NaN, pctM: pm > 0 ? mat/pm : NaN};
}
function progreso(etq, usado, previsto, pct, fmt){
  const est = !isFinite(pct) ? "" : pct > 1 ? "mal" : pct > 0.85 ? "justo" : "ok";
  const ancho = isFinite(pct) ? Math.min(pct, 1) * 100 : 0;
  return `<div class="prog"><div class="prog-cab"><span>${etq}</span><span class="num"><strong>${fmt(usado)}</strong>${previsto > 0 ? ` de ${fmt(previsto)}` : ""}${isFinite(pct) ? ` <span class="chip ${est}">${fPct(pct)}</span>` : ""}</span></div>
    <div class="pista"><div class="relleno ${est}" style="width:${ancho}%"></div>${pct > 1 ? `<div class="exceso" style="width:${Math.min(pct-1,1)*100}%"></div>` : ""}</div></div>`;
}

T.pintar.obras = function(){
  const act = D.obras.filter(o => o.activa !== false);
  const datos = act.map(o => ({o, c:calcObraH(o)}));
  const pasadas = datos.filter(({c}) => c.pctH > 1 || c.pctM > 1);
  const casi = datos.filter(({c}) => !(c.pctH > 1 || c.pctM > 1) && (c.pctH > 0.85 || c.pctM > 0.85));
  $("#hero-obras").innerHTML = !datos.length ? `<p class="frase">Añade tus obras en “Equipo y obras” para ver cómo va cada una.</p>`
    : pasadas.length ? `<p class="frase"><span class="mal num">${pasadas.length === 1 ? "1 obra" : pasadas.length + " obras"}</span> ya ${pasadas.length === 1 ? "ha gastado" : "han gastado"} más de lo previsto.</p><p class="frase-sub" style="margin:0">${pasadas.map(({o}) => esc(o.nombre)).join(", ")}. Cada hora o cada euro de más sale de tu margen.</p>`
    : casi.length ? `<p class="frase">Ninguna obra se ha pasado, pero <span class="num" style="color:var(--ambar)">${casi.length === 1 ? "1 está" : casi.length + " están"}</span> cerca del límite.</p>`
    : `<p class="frase">Todas las obras van <span class="ok">dentro de lo previsto</span>.</p>`;
  $("#tarjetas-obras").innerHTML = datos.map(({o,c}) => `<div class="tarjeta">
    <h3>${esc(o.nombre) || "Obra sin nombre"}</h3>
    ${progreso("Horas", c.horas, c.ph, c.pctH, v => fNum(v) + " h")}
    ${progreso("Material", c.mat, c.pm, c.pctM, fEur0)}
    <p class="tarjeta-pie num">Coste hasta hoy: <strong>${fEur0(c.mano + c.mat)}</strong> (mano de obra ${fEur0(c.mano)}, material ${fEur0(c.mat)})</p></div>`).join("");
  const desde = (() => { const f = new Date(); f.setDate(f.getDate() - 29); return isoLocal(f); })();
  const m = new Map();
  D.partes.filter(p => p.tipo === "horas" && p.fecha >= desde).forEach(p => m.set(p.trab, (m.get(p.trab) || 0) + num(p.horas)));
  const pares = [...m.entries()].map(([id,h]) => [trabPorId(id)?.nombre || "—", h]).sort((a,b) => b[1]-a[1]);
  const max = Math.max(...pares.map(p => p[1]), 1);
  $("#por-persona").innerHTML = pares.length ? pares.map(([n,h]) => `<div class="fila"><span class="nom">${esc(n)}</span><div class="pista"><div class="relleno" style="width:${h/max*100}%;background:#2D6FB0"></div></div><span class="val num">${fNum(h)} h</span></div>`).join("")
    : `<p class="vacio-msg">Sin horas apuntadas en los últimos 30 días.</p>`;
};

T.pintar.config = function(){
  $("#cuerpo-trab").innerHTML = D.trabajadores.map(t => `<tr data-trab="${t.id}">
    <td><input class="campo w" data-t="nombre" value="${esc(t.nombre)}" placeholder="Nombre" aria-label="Nombre"></td>
    <td class="dcha"><input class="campo n dcha num" data-t="coste" inputmode="decimal" value="${enCampo(t.coste)}" aria-label="Coste por hora"></td>
    <td><button class="quitar" type="button" data-quitar-trab="${t.id}" aria-label="Quitar persona">✕</button></td></tr>`).join("");
  $("#cuerpo-obras").innerHTML = D.obras.map(o => `<tr data-obra="${o.id}">
    <td><input class="campo w" data-o="nombre" value="${esc(o.nombre)}" placeholder="Nombre de la obra" aria-label="Obra"></td>
    <td class="dcha"><input class="campo s dcha num" data-o="horas" inputmode="decimal" value="${enCampo(o.horas)}" aria-label="Horas previstas"></td>
    <td class="dcha"><input class="campo n dcha num" data-o="material" inputmode="decimal" value="${enCampo(o.material)}" aria-label="Material previsto"></td>
    <td style="text-align:center"><input type="checkbox" data-o="activa" ${o.activa !== false ? "checked" : ""} aria-label="Obra activa"></td>
    <td><button class="quitar" type="button" data-quitar-obra="${o.id}" aria-label="Quitar obra">✕</button></td></tr>`).join("");
};

T.init = function(){
  $("#f-horas").addEventListener("submit", async e => {
    e.preventDefault();
    const p = {id:uid(), fecha:$("#h-fecha").value || hoy(), obra:$("#h-obra").value, tipo:"horas", trab:$("#h-trab").value, horas:num($("#h-horas").value)};
    if (!p.obra || !p.trab || !(p.horas > 0)) { $("#h-msg").textContent = "Elige obra, persona y horas."; return; }
    D.partes.push(p); guardar(); $("#h-horas").value = ""; T.pintar.parte();
    $("#h-msg").textContent = `Apuntado: ${fNum(p.horas)} h (${fEur(costeParte(p))}).`;
  });
  $("#f-mat").addEventListener("submit", async e => {
    e.preventDefault();
    const p = {id:uid(), fecha:$("#m-fecha").value || hoy(), obra:$("#m-obra").value, tipo:"material", concepto:$("#m-concepto").value.trim(), importe:num($("#m-importe").value)};
    if (!p.obra || !p.concepto || !(p.importe > 0)) { $("#m-msg").textContent = "Elige obra, concepto e importe."; return; }
    D.partes.push(p); guardar(); $("#m-concepto").value = ""; $("#m-importe").value = ""; T.pintar.parte();
    $("#m-msg").textContent = `Apuntado: ${fEur(p.importe)}.`;
  });
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.quitarParte) { D.partes = D.partes.filter(p => p.id !== t.dataset.quitarParte); guardar(); return T.pintar.parte(); }
    if (t.id === "nuevo-trab") { D.trabajadores.push({id:uid(), nombre:"", coste:""}); guardar(); T.pintar.config(); $$("#cuerpo-trab input[data-t=nombre]").pop()?.focus(); }
    if (t.id === "nueva-obra") { D.obras.push({id:uid(), nombre:"", horas:"", material:"", activa:true}); guardar(); T.pintar.config(); $$("#cuerpo-obras input[data-o=nombre]").pop()?.focus(); }
    if (t.dataset.quitarTrab) {
      if (D.partes.some(p => p.trab === t.dataset.quitarTrab)) { avisar("Esta persona tiene horas apuntadas. Borra antes esos apuntes."); return; }
      D.trabajadores = D.trabajadores.filter(x => x.id !== t.dataset.quitarTrab); guardar(); T.pintar.config();
    }
    if (t.dataset.quitarObra) {
      if (D.partes.some(p => p.obra === t.dataset.quitarObra)) { avisar("Esta obra tiene apuntes. Si ya ha terminado, desmarca “Activa” en lugar de borrarla."); return; }
      D.obras = D.obras.filter(x => x.id !== t.dataset.quitarObra); guardar(); T.pintar.config();
    }
  });
  document.addEventListener("input", e => {
    const el = e.target;
    const tt = el.closest("tr[data-trab]");
    if (tt && el.dataset.t) { const t = trabPorId(tt.dataset.trab); t[el.dataset.t] = el.dataset.t === "nombre" ? el.value : vacioONum(el.value); guardar(); return; }
    const to = el.closest("tr[data-obra]");
    if (to && el.dataset.o && el.type !== "checkbox") { const o = obraPorId(to.dataset.obra); o[el.dataset.o] = el.dataset.o === "nombre" ? el.value : vacioONum(el.value); guardar(); }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.id === "filtro-obra") { D.filtro = el.value; guardar(); return T.pintar.parte(); }
    if (el.dataset.o === "activa") { obraPorId(el.closest("tr[data-obra]").dataset.obra).activa = el.checked; guardar(); }
  });
};

T.exportarCSV = function(){
  const f = [["Fecha","Obra","Tipo","Persona o concepto","Horas","Coste"],
    ...[...D.partes].sort((a,b) => a.fecha.localeCompare(b.fecha)).map(p => [fFecha(p.fecha), obraPorId(p.obra)?.nombre || "", p.tipo === "horas" ? "Horas" : "Material", p.tipo === "horas" ? (trabPorId(p.trab)?.nombre || "") : p.concepto, p.tipo === "horas" ? num(p.horas) : "", costeParte(p)]),
    [], ["Obra","Horas previstas","Horas apuntadas","Material previsto","Material gastado","Coste mano de obra"],
    ...D.obras.map(o => { const c = calcObraH(o); return [o.nombre, c.ph, c.horas, c.pm, c.mat, c.mano]; })];
  csv(f, CONFIG.archivo);
};
"""

CSS = """
.bloque h2{font-size:1.3rem;margin:0 0 4px}
.dos-col > .bloque + .bloque{margin-top:0}
.dos-col + .bloque{margin-top:20px}
.alta-pie{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:flex-end;margin-top:14px}
.alta-pie p{margin:0;color:var(--gris);font-weight:600}
.alta .grid-campos{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}
.cab-tabla{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between;margin-bottom:12px}
.cab-tabla h2{margin:0}
.periodo{display:flex;align-items:center;gap:8px;color:var(--gris);font-size:.92rem}
.tarjetas{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
.tarjeta{border:1px solid var(--linea);border-radius:var(--radio);padding:16px;background:var(--papel)}
.tarjeta h3{margin:0 0 12px;font-size:1.05rem}
.prog{margin-bottom:12px}
.prog-cab{display:flex;justify-content:space-between;gap:8px;font-size:.92rem;margin-bottom:5px;color:var(--gris)}
.prog-cab strong{color:var(--tinta)}
.prog .pista{height:12px;background:var(--loza);border-radius:3px;overflow:hidden;display:flex}
.prog .relleno{height:100%;background:var(--margen)}
.prog .relleno.justo{background:var(--ambar)}
.prog .relleno.mal{background:var(--coste)}
.prog .exceso{height:100%;background:repeating-linear-gradient(45deg,var(--coste) 0 5px,#E8A39D 5px 10px)}
.tarjeta-pie{margin:4px 0 0;font-size:.88rem;color:var(--gris)}
#hero-obras{margin-bottom:18px}
"""

html = pagina(
    archivo="horas-y-materiales", app="ref-horas", clave="sam-ref-horas-v1", nombre_corto="Horas y materiales por obra",
    titulo="Horas y materiales por obra",
    descripcion="Apunta las horas y los materiales de cada obra y ve al momento cuáles se están pasando de lo previsto. Plantilla gratuita de Software a Medida.",
    sector="construcción y reformas", slug_sector="reformas",
    pestanas=[("parte","Parte del día"),("obras","Cómo va cada obra"),("config","Equipo y obras")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida recoge los partes solo, desde la obra",
        "La plantilla te dice cómo va cada obra si alguien pasa los partes. Tu programa hace que cada uno apunte lo suyo desde el móvil y te avisa antes de que una obra se coma el margen.",
        ["Los partes los pasa una persona a mano, normalmente tarde y de memoria.",
         "Sin fotos, sin firma del cliente y sin ubicación.",
         "No avisa: tienes que entrar tú a mirar.",
         "Un solo navegador; el equipo no puede apuntar desde su móvil."],
        ["Cada trabajador ficha y apunta sus horas desde el móvil, en la obra.",
         "Fotos del avance y albaranes asociados a cada obra.",
         "Aviso cuando una obra llega al 85 % de las horas o del material previsto.",
         "Conectado con tu presupuesto: ves el margen de cada obra en tiempo real."],
        "parte firmado por el cliente, control de herramientas y furgonetas, pedidos a almacén…"),
)
guardar("reformas", "horas-y-materiales", html)
