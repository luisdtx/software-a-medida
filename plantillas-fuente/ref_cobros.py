from comun import pagina, venta, guardar

VISTAS = r"""
  <section class="vista" data-vista="facturas">
    <form class="bloque alta" id="f-factura" autocomplete="off">
      <h2>Apuntar una factura</h2>
      <p class="intro">Cada factura que emitas y aún no te hayan pagado.</p>
      <div class="grid-campos">
        <div class="ancho2"><label for="f-cliente">Cliente</label><input class="campo" id="f-cliente" list="lista-clientes" placeholder="Ej. Comunidad Calle Mayor 5" required></div>
        <div class="ancho2"><label for="f-concepto">Obra o concepto</label><input class="campo" id="f-concepto" placeholder="Ej. Reforma de portal, 2.ª certificación"></div>
        <div><label for="f-numero">N.º de factura</label><input class="campo" id="f-numero" placeholder="2026-041"></div>
        <div><label for="f-fecha">Fecha</label><input class="campo" type="date" id="f-fecha" required></div>
        <div><label for="f-vence">Vence</label><input class="campo" type="date" id="f-vence" required></div>
        <div><label for="f-importe">Importe con IVA (€)</label><input class="campo dcha num" id="f-importe" inputmode="decimal" placeholder="0,00" required></div>
      </div>
      <datalist id="lista-clientes"></datalist>
      <div class="alta-pie"><p id="f-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar factura</button></div>
    </form>
    <div class="bloque">
      <div class="cab-tabla"><h2>Facturas</h2>
        <label class="periodo"><input type="checkbox" id="ver-cobradas"> Ver también las cobradas</label></div>
      <div class="scroll"><table class="tabla" style="min-width:960px">
        <thead><tr><th>Cliente</th><th>Factura</th><th>Vence</th><th class="dcha">Importe</th><th class="dcha">Ya cobrado</th><th class="dcha">Falta</th><th>Estado</th><th></th></tr></thead>
        <tbody id="cuerpo-fact"></tbody>
      </table></div>
      <p class="nota" id="copiado" aria-live="polite"></p>
    </div>
  </section>

  <section class="vista" data-vista="deudas" hidden>
    <div class="bloque">
      <div class="destacado" id="hero-deudas" aria-live="polite"></div>
      <div class="dos-col">
        <div><h3 class="sub">Cuánto tiempo hace que venció</h3><div class="barras" id="por-antiguedad"></div></div>
        <div><h3 class="sub">Quién te debe más</h3><div class="barras" id="por-cliente"></div></div>
      </div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> tienes que acordarte de entrar, mirar quién no ha pagado y escribirle tú. En tu programa a medida te avisa el día que vence cada factura y te deja el recordatorio preparado para enviarlo en un toque. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["facturas","deudas"],
  vistaImprimir: "deudas",
  ejemplo(){
    const d = n => { const f = new Date(); f.setDate(f.getDate() + n); return isoLocal(f); };
    const F = (cliente, concepto, numero, fecha, vence, importe, cobrado) => ({id:uid(), cliente, concepto, numero, fecha:d(fecha), vence:d(vence), importe, cobrado});
    return {ejemplo:true, verCobradas:false, facturas:[
      F("Comunidad Calle Mayor 5","Reforma de portal, 2.ª certificación","2026-031",-128,-98,6840,2000),
      F("Panadería Sol","Reforma de local, final de obra","2026-034",-95,-65,9680,0),
      F("Familia López","Reforma de baño","2026-037",-70,-40,3630,0),
      F("Sr. Martínez","Cocina, 50 % al empezar","2026-040",-40,-10,8470,8470),
      F("Inmobiliaria Ebro","Pintura de piso en alquiler","2026-041",-34,-4,1452,0),
      F("Comunidad Calle Mayor 5","Reforma de portal, 3.ª certificación","2026-043",-20,10,5200,0),
      F("Ana Ruiz","Pintura de piso de 90 m²","2026-044",-9,21,3872,0),
      F("Inmobiliaria Ebro","Reparación de humedades","2026-045",-3,27,968,0),
      F("Clínica dental Sonrisa","Cambio de suelo de consulta","2026-033",-80,-50,2420,2420)
    ]};
  },
  vacio(){ return {ejemplo:false, verCobradas:false, facturas:[]}; },
  valido: d => d && Array.isArray(d.facturas),
  pintar: {},
};
const falta = f => Math.max(num(f.importe) - num(f.cobrado), 0);
const diasHasta = iso => Math.round((new Date(iso + "T00:00:00") - new Date(hoy() + "T00:00:00")) / 864e5);
const fFecha = f => { if (!f) return "—"; const [a,m,d] = f.split("-"); return `${d}/${m}/${a.slice(2)}`; };
function estado(f){
  if (falta(f) < 0.005) return {cls:"ok", txt:"Cobrada", orden:3};
  const n = diasHasta(f.vence);
  if (n < 0) return {cls:"mal", txt:`Vencida hace ${-n} ${-n === 1 ? "día" : "días"}`, orden:0, dias:-n};
  if (n === 0) return {cls:"justo", txt:"Vence hoy", orden:1, dias:0};
  return {cls: n <= 7 ? "justo" : "neutro", txt:`Vence en ${n} ${n === 1 ? "día" : "días"}`, orden:2, dias:-n};
}

T.pintar.facturas = function(){
  if (!$("#f-fecha").value) { $("#f-fecha").value = hoy(); ponerVence(); }
  $("#ver-cobradas").checked = !!D.verCobradas;
  $("#lista-clientes").innerHTML = [...new Set(D.facturas.map(f => f.cliente))].sort().map(c => `<option value="${esc(c)}">`).join("");
  const lista = D.facturas.filter(f => D.verCobradas || falta(f) > 0.005)
    .sort((a,b) => estado(a).orden - estado(b).orden || a.vence.localeCompare(b.vence));
  $("#cuerpo-fact").innerHTML = lista.map(f => { const e = estado(f); const cobrada = e.txt === "Cobrada"; return `<tr data-fact="${f.id}">
    <td><strong>${esc(f.cliente)}</strong><small style="display:block;color:var(--gris)">${esc(f.concepto)}</small></td>
    <td class="num" style="white-space:nowrap">${esc(f.numero) || "—"}<small style="display:block;color:var(--gris)">${fFecha(f.fecha)}</small></td>
    <td class="num">${fFecha(f.vence)}</td>
    <td class="dcha num">${fEur(num(f.importe))}</td>
    <td class="dcha"><input class="campo n dcha num" data-cobrado inputmode="decimal" value="${enCampo(f.cobrado)}" aria-label="Ya cobrado"></td>
    <td class="dcha num" style="font-weight:650">${fEur(falta(f))}</td>
    <td><span class="chip ${e.cls}">${e.txt}</span></td>
    <td class="acciones">${cobrada ? "" : `<button class="mini-btn" type="button" data-cobrar="${f.id}">Cobrada</button><button class="mini-btn" type="button" data-recordar="${f.id}">Recordatorio</button>`}<button class="quitar" type="button" data-quitar-fact="${f.id}" aria-label="Borrar factura">✕</button></td></tr>`; }).join("")
    || `<tr><td colspan="8" class="vacio-msg">${D.facturas.length ? "No te deben nada. Así da gusto." : "Apunta tus facturas pendientes con el formulario de arriba."}</td></tr>`;
};

function ponerVence(){
  const f = $("#f-fecha").value; if (!f) return;
  const v = new Date(f + "T00:00:00"); v.setDate(v.getDate() + 30); $("#f-vence").value = isoLocal(v);
}

function barras(cont, pares, color){
  const max = Math.max(...pares.map(p => p[1]), 0.01);
  $(cont).innerHTML = pares.some(p => p[1] > 0) ? pares.map(([n,v,c]) => `<div class="fila"><span class="nom">${esc(n)}</span><div class="pista"><div class="relleno" style="width:${v/max*100}%;background:${c || color}"></div></div><span class="val num">${fEur0(v)}</span></div>`).join("")
    : `<p class="vacio-msg">No te deben nada.</p>`;
}

T.pintar.deudas = function(){
  const pend = D.facturas.filter(f => falta(f) > 0.005);
  const total = pend.reduce((s,f) => s + falta(f), 0);
  const vencido = pend.filter(f => diasHasta(f.vence) < 0);
  const tv = vencido.reduce((s,f) => s + falta(f), 0);
  const mas60 = vencido.filter(f => -diasHasta(f.vence) > 60).reduce((s,f) => s + falta(f), 0);
  const porCli = new Map(); pend.forEach(f => porCli.set(f.cliente, (porCli.get(f.cliente) || 0) + falta(f)));
  const cli = [...porCli.entries()].sort((a,b) => b[1]-a[1]);
  const retraso = vencido.length ? vencido.reduce((s,f) => s - diasHasta(f.vence), 0) / vencido.length : NaN;
  $("#hero-deudas").innerHTML = total > 0 ? `
    <p class="frase">Te deben <span class="num">${fEur0(total)}</span>. De eso, <span class="num mal">${fEur0(tv)}</span> ya ha vencido.</p>
    <p class="frase-sub" style="margin:0">Es dinero tuyo que está financiando a tus clientes.</p>
    <div class="cifras" style="margin:16px 0 0">
      <div><span>Facturas sin cobrar</span><strong class="num">${pend.length}</strong></div>
      <div><span>Vencido hace más de 60 días</span><strong class="num" style="color:${mas60 > 0 ? "var(--coste)" : "inherit"}">${fEur0(mas60)}</strong></div>
      <div><span>Retraso medio de lo vencido</span><strong class="num">${isFinite(retraso) ? fNum(retraso,0) + " días" : "—"}</strong></div>
      <div><span>Quien más te debe</span><strong style="font-size:1.1rem">${esc(cli[0][0])}</strong></div>
    </div>` : `<p class="frase">No te deben nada.</p><p class="frase-sub">Cuando apuntes facturas pendientes, aquí verás quién te debe y desde cuándo.</p>`;
  const tramos = [["Sin vencer", f => diasHasta(f.vence) >= 0, "#1D6B3A"], ["1 a 30 días", f => { const n = -diasHasta(f.vence); return n >= 1 && n <= 30; }, "#E0A100"],
    ["31 a 60 días", f => { const n = -diasHasta(f.vence); return n > 30 && n <= 60; }, "#F2540D"], ["61 a 90 días", f => { const n = -diasHasta(f.vence); return n > 60 && n <= 90; }, "#B3261E"],
    ["Más de 90 días", f => -diasHasta(f.vence) > 90, "#7A1A14"]];
  barras("#por-antiguedad", tramos.map(([n,fn,c]) => [n, pend.filter(fn).reduce((s,f) => s + falta(f), 0), c]), "");
  barras("#por-cliente", cli.slice(0, 6).map(([n,v]) => [n, v]), "#2D6FB0");
};

function recordatorio(f){
  const n = diasHasta(f.vence);
  const cuando = n < 0 ? `venció el ${fFecha(f.vence)}` : `vence el ${fFecha(f.vence)}`;
  return `Hola, ${f.cliente}. Te escribo por la factura ${f.numero || ""}${f.concepto ? ` de ${f.concepto.toLowerCase()}` : ""}, de ${fEur(falta(f))}, que ${cuando}. ¿Me dices cuándo podrás hacer el pago? Muchas gracias. Un saludo.`.replace("  ", " ");
}

T.init = function(){
  $("#f-fecha").addEventListener("change", ponerVence);
  $("#f-factura").addEventListener("submit", async e => {
    e.preventDefault();
    const f = {id:uid(), cliente:$("#f-cliente").value.trim(), concepto:$("#f-concepto").value.trim(), numero:$("#f-numero").value.trim(),
      fecha:$("#f-fecha").value || hoy(), vence:$("#f-vence").value || hoy(), importe:num($("#f-importe").value), cobrado:0};
    if (!f.cliente || !(f.importe > 0)) { $("#f-msg").textContent = "Pon el cliente y el importe."; return; }
    D.facturas.push(f); guardar();
    ["#f-cliente","#f-concepto","#f-numero","#f-importe"].forEach(s => $(s).value = "");
    T.pintar.facturas(); $("#f-msg").textContent = `Apuntada: ${f.cliente}, ${fEur(f.importe)}.`;
  });
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.cobrar) { const f = D.facturas.find(x => x.id === t.dataset.cobrar); f.cobrado = num(f.importe); guardar(); return T.pintar.facturas(); }
    if (t.dataset.quitarFact) {
      const f = D.facturas.find(x => x.id === t.dataset.quitarFact);
      if (!(await confirmar(`¿Borrar la factura de ${f.cliente}? No se puede deshacer.`))) return;
      D.facturas = D.facturas.filter(x => x.id !== t.dataset.quitarFact); guardar(); return T.pintar.facturas();
    }
    if (t.dataset.recordar) {
      const txt = recordatorio(D.facturas.find(x => x.id === t.dataset.recordar));
      let ok = false; try { await navigator.clipboard.writeText(txt); ok = true; } catch(err) {}
      $("#copiado").innerHTML = ok ? `Copiado. Pégalo en WhatsApp o en un email:<br><em>${esc(txt)}</em>` : `Cópialo y pégalo en WhatsApp o en un email:<br><em>${esc(txt)}</em>`;
    }
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.cobrado !== undefined) { const f = D.facturas.find(x => x.id === el.closest("tr").dataset.fact); f.cobrado = vacioONum(el.value); guardar(); }
  });
  document.addEventListener("change", e => {
    if (e.target.id === "ver-cobradas") { D.verCobradas = e.target.checked; guardar(); return T.pintar.facturas(); }
    if (e.target.dataset.cobrado !== undefined) T.pintar.facturas();
  });
};

T.exportarCSV = function(){
  const f = [["Cliente","Concepto","N.º factura","Fecha","Vence","Importe con IVA","Cobrado","Falta","Estado"],
    ...D.facturas.map(x => [x.cliente, x.concepto, x.numero, fFecha(x.fecha), fFecha(x.vence), num(x.importe), num(x.cobrado), falta(x), estado(x).txt])];
  csv(f, CONFIG.archivo);
};
"""

CSS = """
.bloque h2{font-size:1.3rem;margin:0 0 4px}
.alta .grid-campos{grid-template-columns:repeat(4,minmax(0,1fr))}
.alta .ancho2{grid-column:span 2}
.alta-pie{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:flex-end;margin-top:14px}
.alta-pie p{margin:0;color:var(--gris);font-weight:600}
.cab-tabla{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between;margin-bottom:12px}
.cab-tabla h2{margin:0}
.periodo{display:flex;align-items:center;gap:8px;color:var(--gris);font-size:.92rem}
.tabla .chip{white-space:nowrap}
.chip.neutro{background:var(--sel);color:var(--gris)}
.acciones{white-space:nowrap}
.mini-btn{background:var(--papel);border:1px solid var(--linea);border-radius:8px;padding:5px 9px;font-size:.84rem;font-weight:600;cursor:pointer;margin-right:4px}
.mini-btn:hover{border-color:var(--tinta)}
#copiado em{display:block;margin-top:6px;padding:10px 12px;background:var(--sel);border-radius:8px;font-style:normal;color:var(--tinta)}
@media (max-width:820px){.alta .grid-campos{grid-template-columns:1fr 1fr}}
"""

html = pagina(
    archivo="cobros-pendientes", app="ref-cobros", clave="sam-ref-cobros-v1", nombre_corto="Cobros pendientes",
    titulo="Cobros pendientes",
    descripcion="Controla quién te debe dinero, desde cuándo y cuánto ha vencido, y copia un recordatorio de pago en un clic. Plantilla gratuita de Software a Medida.",
    sector="construcción y reformas", slug_sector="reformas",
    pestanas=[("facturas","Facturas"),("deudas","Quién me debe")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida persigue los cobros por ti",
        "La plantilla te enseña quién te debe y desde cuándo. Tu programa no espera a que entres a mirar: te avisa el día que vence cada factura y prepara el recordatorio para el cliente.",
        ["Apuntas cada factura a mano, aparte de tu programa de facturación.",
         "Tienes que entrar tú a mirar quién no ha pagado.",
         "El recordatorio lo copias y lo mandas tú, uno a uno.",
         "No ves qué obras y qué clientes pagan peor a lo largo del año."],
        ["Cada factura se apunta una vez y el seguimiento se hace solo.",
         "Aviso el día que vence cada factura y cuando pasan 30, 60 o 90 días.",
         "Recordatorios preparados por WhatsApp o email, con tu forma de escribir.",
         "Previsión de cobros: cuánto dinero va a entrar cada semana."],
        "control de certificaciones, retenciones de garantía, previsión de tesorería…"),
)
guardar("reformas", "cobros-pendientes", html)
