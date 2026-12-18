from comun import pagina, venta, guardar

VISTAS = r"""
  <section class="vista" data-vista="presupuestos">
    <div class="platos">
      <nav class="lista" aria-label="Lista de presupuestos">
        <h2>Tus presupuestos</h2>
        <ul id="lista-pres"></ul>
        <button class="btn-linea" id="nuevo-pres" type="button">+ Nuevo presupuesto</button>
      </nav>
      <article class="ficha" id="ficha"></article>
    </div>
  </section>

  <section class="vista" data-vista="cliente" hidden>
    <div class="bloque hoja" id="hoja"></div>
    <p class="nota no-imprimir">Esto es lo que ve tu cliente: precios finales, sin tus costes ni tu margen. Pulsa “Imprimir” para sacarlo en papel o guardarlo como PDF.</p>
  </section>
"""

JS = r"""
const UNIDADES = ["m²","ml","ud","h","global"];
const T = {
  vistas: ["presupuestos","cliente"],
  vistaImprimir: "cliente",
  ejemplo(){
    const L = (concepto, unidad, cantidad, material, mano) => ({id:uid(), concepto, unidad, cantidad, material, mano});
    return {ejemplo:true, empresa:{nombre:"Reformas Ejemplo", contacto:"600 000 000 · hola@reformasejemplo.es"}, presupuestos:[
      {id:uid(), nombre:"Reforma de baño completo", cliente:"Familia López", fecha:hoy(), superficie:5, gg:10, beneficio:15, iva:21, validez:"30 días", lineas:[
        L("Demolición y retirada de escombros","global",1,60,380), L("Fontanería nueva (tomas y desagües)","global",1,420,520),
        L("Electricidad e iluminación","global",1,180,260), L("Alicatado de paredes","m²",18,22,24),
        L("Solado","m²",5,25,26), L("Plato de ducha y mampara, colocados","ud",1,480,120),
        L("Inodoro y lavabo con mueble, colocados","ud",1,520,110), L("Pintura de techo","m²",5,3,8)]},
      {id:uid(), nombre:"Pintura de piso de 90 m²", cliente:"Ana Ruiz", fecha:hoy(), superficie:90, gg:8, beneficio:18, iva:21, validez:"30 días", lineas:[
        L("Protección de suelos y muebles","global",1,45,90), L("Pintura plástica en paredes (2 manos)","m²",240,1.6,4.2),
        L("Pintura de techos","m²",90,1.4,4.8), L("Lacado de puertas","ud",7,12,38)]}
    ]};
  },
  vacio(){ return {ejemplo:false, empresa:{nombre:"", contacto:""}, presupuestos:[]}; },
  valido: d => d && Array.isArray(d.presupuestos),
  pintar: {},
};
let presActual = null;
const nuevoPres = () => ({id:uid(), nombre:"", cliente:"", fecha:hoy(), superficie:"", gg:10, beneficio:15, iva:21, validez:"30 días", lineas:[{id:uid(), concepto:"", unidad:"m²", cantidad:"", material:"", mano:""}]});

function calc(p){
  const fGG = 1 + num(p.gg)/100, fB = 1 + num(p.beneficio)/100;
  const lineas = p.lineas.map(l => {
    const coste = num(l.cantidad) * (num(l.material) + num(l.mano));
    const precio = coste * fGG * fB;
    return {l, coste, precio, unit: num(l.cantidad) > 0 ? precio / num(l.cantidad) : (num(l.material) + num(l.mano)) * fGG * fB};
  });
  const coste = lineas.reduce((s,x) => s + x.coste, 0);
  const material = p.lineas.reduce((s,l) => s + num(l.cantidad) * num(l.material), 0);
  const mano = p.lineas.reduce((s,l) => s + num(l.cantidad) * num(l.mano), 0);
  const gg = coste * (fGG - 1), base = coste * fGG * fB, beneficio = base - coste * fGG;
  const iva = base * num(p.iva)/100, total = base + iva, sup = num(p.superficie);
  return {lineas, coste, material, mano, gg, base, beneficio, iva, total, porM2: sup > 0 ? base / sup : NaN};
}

function pintarLista(){
  $("#lista-pres").innerHTML = D.presupuestos.map(p => { const c = calc(p); return `<li><button class="item-plato" type="button" data-pres="${p.id}" aria-current="${p.id === presActual}">
    <span class="nom">${esc(p.nombre) || "Sin nombre"}</span><span class="pct num">${c.base > 0 ? fEur0(c.base) : ""}</span></button></li>`; }).join("")
    || `<li style="padding:8px;color:var(--gris)">Aún no hay presupuestos.</li>`;
}

T.pintar.presupuestos = function(){
  if (!D.presupuestos.find(p => p.id === presActual)) presActual = D.presupuestos[0]?.id ?? null;
  pintarLista();
  const f = $("#ficha"), p = D.presupuestos.find(x => x.id === presActual);
  if (!p) { f.innerHTML = `<p style="margin:0 0 12px;font-size:1.15rem;font-weight:650">Haz tu primer presupuesto.</p><p class="nota" style="margin:0 0 16px">Pon lo que te cuesta cada partida en material y en mano de obra. La plantilla le suma tus gastos generales y tu beneficio y te dice el precio para el cliente.</p><button class="btn" type="button" data-accion="nuevo-pres">Nuevo presupuesto</button>`; return; }
  f.innerHTML = `
    <div class="ficha-cab cab-pres">
      <div class="ancho"><label for="p-nombre">Trabajo</label><input class="campo nombre" id="p-nombre" data-p="nombre" value="${esc(p.nombre)}" placeholder="Ej. Reforma de baño completo"></div>
      <div><label for="p-cliente">Cliente</label><input class="campo" id="p-cliente" data-p="cliente" value="${esc(p.cliente)}" style="width:100%"></div>
      <div><label for="p-sup">Superficie (m²)</label><input class="campo dcha num" id="p-sup" data-p="superficie" inputmode="decimal" value="${enCampo(p.superficie)}" style="width:100%"></div>
      <div><label for="p-gg">Gastos generales (%)</label><input class="campo dcha num" id="p-gg" data-p="gg" inputmode="decimal" value="${enCampo(p.gg)}" style="width:100%"></div>
      <div><label for="p-ben">Tu beneficio (%)</label><input class="campo dcha num" id="p-ben" data-p="beneficio" inputmode="decimal" value="${enCampo(p.beneficio)}" style="width:100%"></div>
      <div><label for="p-iva">IVA</label><select class="campo" id="p-iva" data-p="iva" style="width:100%"><option value="21" ${num(p.iva)==21?"selected":""}>21 %</option><option value="10" ${num(p.iva)==10?"selected":""}>10 %</option></select></div>
    </div>
    <div class="reparto" id="hero-pres" aria-live="polite"></div>
    <div class="lineas">
      <h3>Partidas (a precio de coste)</h3>
      <div class="scroll"><table class="tabla-lineas tabla-pres">
        <thead><tr><th>Partida</th><th>Unidad</th><th class="dcha">Cantidad</th><th class="dcha">Material por unidad (€)</th><th class="dcha">Mano de obra por unidad (€)</th><th class="dcha">Precio al cliente</th><th></th></tr></thead>
        <tbody>${p.lineas.map(l => `<tr data-linea="${l.id}">
          <td><input class="campo w" data-l="concepto" value="${esc(l.concepto)}" placeholder="Ej. Alicatado de paredes" aria-label="Partida"></td>
          <td><select class="campo" data-l="unidad" aria-label="Unidad">${UNIDADES.map(u => `<option ${l.unidad===u?"selected":""}>${u}</option>`).join("")}</select></td>
          <td class="dcha"><input class="campo s dcha num" data-l="cantidad" inputmode="decimal" value="${enCampo(l.cantidad)}" placeholder="Cantidad" aria-label="Cantidad"></td>
          <td class="dcha"><input class="campo s dcha num" data-l="material" inputmode="decimal" value="${enCampo(l.material)}" placeholder="Material €" aria-label="Material por unidad"></td>
          <td class="dcha"><input class="campo s dcha num" data-l="mano" inputmode="decimal" value="${enCampo(l.mano)}" placeholder="Mano de obra €" aria-label="Mano de obra por unidad"></td>
          <td class="dcha num" data-precio style="font-weight:650"></td>
          <td><button class="quitar" type="button" data-quitar-linea="${l.id}" aria-label="Quitar partida">✕</button></td></tr>`).join("")}</tbody>
      </table></div>
      <button class="btn-linea" type="button" data-accion="nueva-linea">+ Añadir partida</button>
      <p class="nota">Gastos generales: lo que te cuesta tener la empresa en marcha y no va a ninguna obra concreta (furgoneta, seguros, gestoría, herramienta). El 10 % de IVA solo se aplica en algunas reformas de vivienda particular y con condiciones; si dudas, pregunta a tu gestoría.</p>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> los precios de material y de mano de obra los metes tú cada vez y no se guarda cuánto acabó costando cada obra. En tu programa a medida tienes tu propio banco de precios, que se actualiza con tus facturas, y cada presupuesto aprende de lo que te costaron de verdad las obras anteriores. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
    <div class="ficha-pie"><button class="btn-linea" type="button" data-ir-link="cliente" style="margin-right:auto">Ver lo que ve el cliente</button><button class="btn-borrar" type="button" data-accion="borrar-pres">Borrar este presupuesto</button></div>`;
  actualizarPres();
};

function actualizarPres(){
  const p = D.presupuestos.find(x => x.id === presActual); if (!p) return;
  const c = calc(p);
  c.lineas.forEach(x => { const td = $(`tr[data-linea="${x.l.id}"] [data-precio]`); if (td) td.textContent = fEur(x.precio); });
  const h = $("#hero-pres");
  if (!(c.base > 0)) { h.innerHTML = `<p class="reparto-frase">Añade las partidas para calcular el precio.</p>`; }
  else {
    const w = v => v / c.base * 100;
    h.innerHTML = `<p class="reparto-frase">Este trabajo sale a <span class="num">${fEur0(c.base)}</span> + IVA${isFinite(c.porM2) ? `: <span class="num">${fEur0(c.porM2)}</span> el m²` : ""}. Ganas <span class="q num">${fEur0(c.beneficio)}</span>.</p>
      <div class="barra" role="img" aria-label="Reparto del precio: material ${fEur0(c.material)}, mano de obra ${fEur0(c.mano)}, gastos generales ${fEur0(c.gg)}, beneficio ${fEur0(c.beneficio)}">
        <div style="flex-basis:${w(c.material)}%;background:#E0A100"></div><div style="flex-basis:${w(c.mano)}%;background:#2D6FB0"></div><div class="b-iva" style="flex-basis:${w(c.gg)}%"></div><div class="b-margen" style="flex-basis:${w(c.beneficio)}%"></div>
      </div>
      <div class="leyenda leyenda4 num">
        <div style="border-color:#E0A100"><span>Material</span><strong>${fEur0(c.material)}</strong></div>
        <div style="border-color:#2D6FB0"><span>Mano de obra</span><strong>${fEur0(c.mano)}</strong></div>
        <div class="l-iva"><span>Gastos generales</span><strong>${fEur0(c.gg)}</strong></div>
        <div class="l-margen"><span>Tu beneficio</span><strong>${fEur0(c.beneficio)}</strong></div>
      </div>
      <p class="nota" style="margin:12px 0 0">Total con IVA (${enCampo(num(p.iva))} %): <strong class="num" style="color:var(--tinta)">${fEur(c.total)}</strong></p>`;
  }
  pintarLista();
}

T.pintar.cliente = function(){
  const p = D.presupuestos.find(x => x.id === presActual) || D.presupuestos[0];
  const h = $("#hoja");
  if (!p) { h.innerHTML = `<p class="vacio-msg">Haz primero un presupuesto en “Mis presupuestos”.</p>`; return; }
  presActual = p.id;
  const c = calc(p), E = D.empresa || {};
  const fF = f => { if (!f) return ""; const [a,m,d] = f.split("-"); return `${d}/${m}/${a}`; };
  h.innerHTML = `
    <div class="hoja-cab">
      <div><input class="campo-limpio grande" data-e="nombre" value="${esc(E.nombre)}" placeholder="Nombre de tu empresa" aria-label="Nombre de tu empresa">
        <input class="campo-limpio" data-e="contacto" value="${esc(E.contacto)}" placeholder="Teléfono y email" aria-label="Contacto"></div>
      <div class="dcha"><p class="hoja-tit">Presupuesto</p><p class="num">Fecha: ${fF(p.fecha)}</p></div>
    </div>
    <p><strong>Cliente:</strong> ${esc(p.cliente) || "—"}<br><strong>Trabajo:</strong> ${esc(p.nombre) || "—"}${num(p.superficie) ? ` (${fNum(num(p.superficie))} m²)` : ""}</p>
    <table class="tabla tabla-hoja">
      <thead><tr><th>Partida</th><th class="dcha">Cantidad</th><th class="dcha">Precio unidad</th><th class="dcha">Importe</th></tr></thead>
      <tbody>${c.lineas.filter(x => x.l.concepto || x.precio).map(x => `<tr><td>${esc(x.l.concepto)}</td><td class="dcha num">${fNum(num(x.l.cantidad),2)} ${x.l.unidad}</td><td class="dcha num">${fEur(x.unit)}</td><td class="dcha num">${fEur(x.precio)}</td></tr>`).join("")}</tbody>
      <tfoot>
        <tr><td colspan="3">Base imponible</td><td class="dcha num">${fEur(c.base)}</td></tr>
        <tr><td colspan="3">IVA (${enCampo(num(p.iva))} %)</td><td class="dcha num">${fEur(c.iva)}</td></tr>
        <tr class="total"><td colspan="3">Total</td><td class="dcha num">${fEur(c.total)}</td></tr>
      </tfoot>
    </table>
    <p class="nota">Validez del presupuesto: <input class="campo-limpio corto" data-pv="validez" value="${esc(p.validez)}" aria-label="Validez"></p>`;
};

T.init = function(){
  document.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    const p = D.presupuestos.find(x => x.id === presActual);
    if (t.dataset.pres) { presActual = t.dataset.pres; return T.pintar.presupuestos(); }
    if (t.id === "nuevo-pres" || t.dataset.accion === "nuevo-pres") { const n = nuevoPres(); D.presupuestos.push(n); presActual = n.id; guardar(); T.pintar.presupuestos(); $("#p-nombre")?.focus(); return; }
    if (t.dataset.accion === "nueva-linea") { p.lineas.push({id:uid(), concepto:"", unidad:"m²", cantidad:"", material:"", mano:""}); guardar(); T.pintar.presupuestos(); $$("tr[data-linea] input[data-l=concepto]").pop()?.focus(); return; }
    if (t.dataset.quitarLinea) { p.lineas = p.lineas.filter(l => l.id !== t.dataset.quitarLinea); guardar(); return T.pintar.presupuestos(); }
    if (t.dataset.accion === "borrar-pres") {
      if (!(await confirmar(`¿Borrar “${p.nombre || "este presupuesto"}”? No se puede deshacer.`))) return;
      D.presupuestos = D.presupuestos.filter(x => x.id !== presActual); presActual = null; guardar(); T.pintar.presupuestos();
    }
  });
  document.addEventListener("input", e => {
    const el = e.target, p = D.presupuestos.find(x => x.id === presActual);
    if (el.dataset.e) { D.empresa[el.dataset.e] = el.value; guardar(); return; }
    if (!p) return;
    if (el.dataset.pv) { p[el.dataset.pv] = el.value; guardar(); return; }
    if (el.dataset.p) { p[el.dataset.p] = ["nombre","cliente"].includes(el.dataset.p) ? el.value : vacioONum(el.value); guardar(); return el.dataset.p === "nombre" || el.dataset.p === "cliente" ? pintarLista() : actualizarPres(); }
    const tr = el.closest("tr[data-linea]");
    if (tr && el.dataset.l) { const l = p.lineas.find(x => x.id === tr.dataset.linea); l[el.dataset.l] = ["concepto","unidad"].includes(el.dataset.l) ? el.value : vacioONum(el.value); guardar(); actualizarPres(); }
  });
};

T.exportarCSV = function(){
  const f = [];
  D.presupuestos.forEach(p => { const c = calc(p);
    f.push([p.nombre, p.cliente], ["Partida","Unidad","Cantidad","Material por unidad","Mano de obra por unidad","Coste","Precio al cliente"]);
    c.lineas.forEach(x => f.push([x.l.concepto, x.l.unidad, num(x.l.cantidad), num(x.l.material), num(x.l.mano), x.coste, x.precio]));
    f.push(["Base imponible","","","","","",c.base], ["IVA","","","","","",c.iva], ["Total","","","","","",c.total], ["Tu beneficio","","","","","",c.beneficio], []);
  });
  csv(f, CONFIG.archivo);
};
"""

CSS = """
.platos{grid-template-columns:260px minmax(0,1fr)}
@media (max-width:820px){.platos{grid-template-columns:minmax(0,1fr)}}
.cab-pres{grid-template-columns:repeat(5,minmax(0,1fr))}
.cab-pres .ancho{grid-column:1/-1}
.tabla-pres .w{width:100%;min-width:200px}
.tabla-pres select.campo{width:84px}
.tabla-pres .s{width:84px}
.leyenda4{grid-template-columns:repeat(4,1fr)}
.lineas .btn-linea{margin-top:10px}
.hoja{max-width:820px;margin:0 auto}
.hoja-cab{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid var(--tinta);padding-bottom:14px;margin-bottom:16px}
.hoja-tit{font-size:1.6rem;font-weight:800;letter-spacing:-.03em;margin:0}
.hoja-cab p{margin:0}
.campo-limpio{border:0;border-bottom:1px dashed var(--linea);background:transparent;padding:2px 0;display:block;width:100%;max-width:360px}
.campo-limpio.grande{font-size:1.25rem;font-weight:750;margin-bottom:4px}
.campo-limpio.corto{display:inline-block;width:120px}
.tabla-hoja td{padding:9px 6px}
.tabla-hoja tfoot td{font-weight:500;border-top:1px solid var(--linea)}
.tabla-hoja tfoot tr.total td{font-weight:800;font-size:1.1rem;border-top:2px solid var(--tinta)}
@media (max-width:520px){
  .tabla-pres tbody tr{grid-template-columns:1fr 1fr !important}
  .tabla-pres tbody td:first-child{grid-column:1/-1}
  .tabla-pres .s,.tabla-pres select.campo{width:100% !important}
  .tabla-pres td[data-precio]{text-align:left}
  .tabla-pres td[data-precio]::before{content:"Precio al cliente: ";font-weight:400;color:var(--gris)}
}
@media (max-width:820px){.cab-pres{grid-template-columns:1fr 1fr}.leyenda4{grid-template-columns:1fr 1fr}}
@media print{
  .vista[data-vista="cliente"]{display:block !important}
  .vista[data-vista="presupuestos"],.no-imprimir{display:none !important}
  .hoja{border:0;padding:0;max-width:none}
  .campo-limpio{border:0}
  footer{display:none}
  .cabecera{display:none}
}
"""

html = pagina(
    archivo="calculadora-presupuestos", app="ref-calculadora", clave="sam-ref-calculadora-v1", nombre_corto="Calculadora de presupuestos",
    titulo="Calculadora de presupuestos",
    descripcion="Calcula el precio de tus presupuestos de reforma con tus costes, gastos generales y beneficio, y saca la hoja para el cliente. Plantilla gratuita de Software a Medida.",
    sector="construcción y reformas", slug_sector="reformas",
    pestanas=[("presupuestos","Mis presupuestos"),("cliente","Lo que ve el cliente")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida presupuesta con tus precios de verdad",
        "La plantilla te ayuda a no olvidarte de los gastos generales ni de tu beneficio. Tu programa va más allá: guarda tus precios, aprende de lo que te costaron las obras anteriores y convierte el presupuesto aceptado en obra con un clic.",
        ["Metes los precios de material y mano de obra cada vez, de memoria.",
         "No sabe lo que te costaron de verdad las obras parecidas.",
         "Una hoja sencilla, sin tu logo ni tus condiciones.",
         "Cuando el cliente acepta, empiezas de cero para controlar la obra."],
        ["Tu banco de precios, actualizado con las facturas de tus proveedores.",
         "Te dice cuánto te costó de verdad la última obra parecida.",
         "Presupuesto con tu logo, tus condiciones y firma del cliente.",
         "Presupuesto aceptado, obra creada: sigues el coste real desde el primer día."],
        "capítulos y mediciones, versiones del presupuesto, seguimiento de presupuestos enviados…"),
)
guardar("reformas", "calculadora-m2", html)
