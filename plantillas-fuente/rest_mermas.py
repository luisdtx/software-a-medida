from comun import pagina, venta, guardar

PERIODO = """<label class="periodo">Periodo
        <select class="campo" data-periodo>
          <option value="30">Últimos 30 días</option>
          <option value="mes">Este mes</option>
          <option value="pasado">Mes pasado</option>
          <option value="todo">Todo</option>
        </select></label>"""

VISTAS = f"""
  <section class="vista" data-vista="registro">
    <div class="bloque">
      <h2>Apuntar lo que se tira</h2>
      <p class="intro">Cada vez que algo acabe en la basura, apúntalo aquí. Tarda diez segundos y a final de mes sabrás cuánto dinero se va por el cubo.</p>
      <form id="form-merma" class="alta" autocomplete="off">
        <div class="grid-campos">
          <div><label for="m-fecha">Fecha</label><input class="campo" type="date" id="m-fecha" required></div>
          <div class="ancho2"><label for="m-producto">Producto</label><input class="campo" id="m-producto" list="lista-productos" placeholder="Ej. Pan de bocadillo" required></div>
          <div><label for="m-cantidad">Cantidad</label><input class="campo dcha num" id="m-cantidad" inputmode="decimal" placeholder="0" required></div>
          <div><label for="m-unidad">Unidad</label><select class="campo" id="m-unidad"><option value="ud">unidades</option><option value="kg">kg</option><option value="l">litros</option><option value="rac">raciones</option></select></div>
          <div><label for="m-coste">Coste por unidad, sin IVA (€)</label><input class="campo dcha num" id="m-coste" inputmode="decimal" placeholder="0,00" required></div>
          <div><label for="m-motivo">Motivo</label><select class="campo" id="m-motivo"></select></div>
        </div>
        <datalist id="lista-productos"></datalist>
        <div class="alta-pie">
          <p id="m-preview" class="num" aria-live="polite"></p>
          <button class="btn" type="submit">Apuntar merma</button>
        </div>
      </form>
    </div>
    <div class="bloque">
      <div class="cab-tabla"><h2>Lo apuntado</h2>{PERIODO}</div>
      <div class="scroll"><table class="tabla" style="min-width:620px">
        <thead><tr><th>Fecha</th><th>Producto</th><th class="dcha">Cantidad</th><th>Motivo</th><th class="dcha">Dinero perdido</th><th></th></tr></thead>
        <tbody id="cuerpo-reg"></tbody>
        <tfoot><tr><td colspan="4">Total del periodo</td><td class="dcha num" id="total-reg"></td><td></td></tr></tfoot>
      </table></div>
    </div>
  </section>

  <section class="vista" data-vista="analisis" hidden>
    <div class="bloque">
      <div class="cab-tabla"><h2>Cuánto se va a la basura</h2>{PERIODO}</div>
      <div class="destacado" id="hero-mermas" aria-live="polite"></div>
      <div class="grid-campos" style="max-width:420px;margin-bottom:6px">
        <div><label for="m-compras">Lo que compras de comida y bebida en un mes, sin IVA (€)</label><input class="campo dcha num" id="m-compras" inputmode="decimal"></div>
      </div>
      <div class="dos-col" style="margin-top:20px">
        <div><h3 class="sub">Por motivo</h3><div class="barras" id="por-motivo"></div></div>
        <div><h3 class="sub">Los productos que más dinero te cuestan</h3><div class="barras" id="por-producto"></div></div>
      </div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> lo apuntas todo a mano y no está conectado con tu almacén ni con tus compras, así que no sabe qué se va a caducar antes de que pase. En tu programa a medida las mermas se descuentan solas del stock y te avisa de lo que caduca esta semana. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>
"""

JS = r"""
const MOTIVOS = ["Caducado","En mal estado","Sobró del día","Error en cocina","Devuelto por un cliente","Rotura o caída","Otros"];
const UD = {ud:"ud", kg:"kg", l:"l", rac:"rac."};
function ejemploRegistros(){
  const d = n => { const f = new Date(); f.setDate(f.getDate() - n); return isoLocal(f); };
  const R = (n, producto, cantidad, unidad, coste, motivo) => ({id:uid(), fecha:d(n), producto, cantidad:Math.round(cantidad*2*10)/10, unidad, coste, motivo});
  return [
    R(0,"Pan de bocadillo",8,"ud",0.35,"Sobró del día"), R(1,"Tortilla de patata entera",1,"ud",4.2,"Sobró del día"),
    R(1,"Leche entera",3,"l",0.95,"Caducado"), R(2,"Croquetas caseras",2,"rac",1.1,"Error en cocina"),
    R(3,"Calamar entero",0.8,"kg",9.5,"En mal estado"), R(4,"Pan de bocadillo",12,"ud",0.35,"Sobró del día"),
    R(5,"Lechuga",3,"ud",0.8,"En mal estado"), R(6,"Entrecot",1,"rac",7.5,"Devuelto por un cliente"),
    R(8,"Tarta de queso",3,"rac",1.4,"Caducado"), R(9,"Botella de vino tinto",1,"ud",6.5,"Rotura o caída"),
    R(10,"Ensaladilla rusa",1.5,"kg",4,"Sobró del día"), R(12,"Tomate",2,"kg",1.8,"En mal estado"),
    R(13,"Pan de bocadillo",10,"ud",0.35,"Sobró del día"), R(15,"Nata para cocinar",2,"l",2.6,"Caducado"),
    R(17,"Tortilla de patata entera",2,"ud",4.2,"Sobró del día"), R(19,"Calamar entero",0.6,"kg",9.5,"En mal estado"),
    R(22,"Croquetas caseras",4,"rac",1.1,"Error en cocina"), R(25,"Fruta variada",3,"kg",2.1,"En mal estado")
  ];
}
const T = {
  vistas: ["registro","analisis"],
  vistaImprimir: "analisis",
  ejemplo(){ return {ejemplo:true, periodo:"30", compras:6500, registros:ejemploRegistros()}; },
  vacio(){ return {ejemplo:false, periodo:"30", compras:"", registros:[]}; },
  valido: d => d && Array.isArray(d.registros),
  pintar: {},
};
const importe = r => num(r.cantidad) * num(r.coste);

function rango(){
  const hoyD = new Date(); hoyD.setHours(0,0,0,0);
  const iso = isoLocal;
  if (D.periodo === "mes") { const ini = new Date(hoyD.getFullYear(), hoyD.getMonth(), 1); return {desde:iso(ini), hasta:iso(hoyD), dias:hoyD.getDate(), nombre:"este mes"}; }
  if (D.periodo === "pasado") { const ini = new Date(hoyD.getFullYear(), hoyD.getMonth()-1, 1), fin = new Date(hoyD.getFullYear(), hoyD.getMonth(), 0); return {desde:iso(ini), hasta:iso(fin), dias:fin.getDate(), nombre:"el mes pasado"}; }
  if (D.periodo === "todo") {
    const fs = D.registros.map(r => r.fecha).sort();
    if (!fs.length) return {desde:"0000", hasta:"9999", dias:1, nombre:"todo lo apuntado"};
    const dias = Math.round((new Date(fs[fs.length-1]) - new Date(fs[0])) / 864e5) + 1;
    return {desde:fs[0], hasta:fs[fs.length-1], dias:Math.max(dias, 1), nombre:"todo lo apuntado"};
  }
  const ini = new Date(hoyD); ini.setDate(ini.getDate() - 29);
  return {desde:iso(ini), hasta:iso(hoyD), dias:30, nombre:"los últimos 30 días"};
}
const enRango = () => { const r = rango(); return D.registros.filter(x => x.fecha >= r.desde && x.fecha <= r.hasta); };
const fFecha = f => { const [a,m,d] = f.split("-"); return `${d}/${m}/${a.slice(2)}`; };
function sincronizarPeriodo(){ $$("[data-periodo]").forEach(s => s.value = D.periodo); }

T.pintar.registro = function(){
  sincronizarPeriodo();
  const filas = enRango().sort((a,b) => b.fecha.localeCompare(a.fecha));
  $("#cuerpo-reg").innerHTML = filas.map(r => `<tr>
    <td class="num">${fFecha(r.fecha)}</td><td>${esc(r.producto)}</td>
    <td class="dcha num">${fNum(num(r.cantidad),2)} ${UD[r.unidad] || ""}</td>
    <td>${esc(r.motivo)}</td><td class="dcha num" style="font-weight:650">${fEur(importe(r))}</td>
    <td><button class="quitar" type="button" data-quitar-reg="${r.id}" aria-label="Borrar apunte">✕</button></td></tr>`).join("")
    || `<tr><td colspan="6" class="vacio-msg">No hay nada apuntado en este periodo. Usa el formulario de arriba.</td></tr>`;
  $("#total-reg").textContent = fEur(filas.reduce((s,r) => s + importe(r), 0));
  const prods = [...new Set(D.registros.map(r => r.producto))].sort();
  $("#lista-productos").innerHTML = prods.map(p => `<option value="${esc(p)}">`).join("");
  if (!$("#m-fecha").value) $("#m-fecha").value = hoy();
  previsualizar();
};

function barras(cont, pares, total){
  const max = Math.max(...pares.map(p => p[1]), 0.01);
  $(cont).innerHTML = pares.length ? pares.map(([n,v]) => `<div class="fila"><span class="nom">${esc(n)}</span>
    <div class="pista"><div class="relleno" style="width:${v/max*100}%"></div></div>
    <span class="val num">${fEur(v)}<small style="display:block;color:var(--gris);font-weight:400">${fPct(v/total)}</small></span></div>`).join("")
    : `<p class="vacio-msg">Sin datos en este periodo.</p>`;
}
function agrupar(lista, clave){
  const m = new Map(); lista.forEach(r => m.set(r[clave], (m.get(r[clave]) || 0) + importe(r)));
  return [...m.entries()].sort((a,b) => b[1] - a[1]);
}

T.pintar.analisis = function(){
  sincronizarPeriodo();
  const r = rango(), lista = enRango(), total = lista.reduce((s,x) => s + importe(x), 0);
  const anual = total / r.dias * 365, compras = num(D.compras);
  const porMotivo = agrupar(lista, "motivo"), porProd = agrupar(lista, "producto");
  if (document.activeElement !== $("#m-compras")) $("#m-compras").value = enCampo(D.compras);
  const pctCompras = compras > 0 ? (total / r.dias * 30.4) / compras : NaN;
  $("#hero-mermas").innerHTML = lista.length ? `
    <p class="frase">En ${r.nombre} has tirado <span class="num mal">${fEur(total)}</span>.</p>
    <p class="frase-sub" style="margin:0">A este ritmo son <strong class="num" style="color:var(--tinta)">${fEur0(anual)} al año</strong> que acaban en la basura.</p>
    <div class="cifras" style="margin:16px 0 0">
      <div><span>Apuntes</span><strong class="num">${lista.length}</strong></div>
      <div><span>Sobre lo que compras</span><strong class="num">${isFinite(pctCompras) ? fPct(pctCompras) : "—"}</strong></div>
      <div><span>El motivo que más te cuesta</span><strong style="font-size:1.1rem">${esc(porMotivo[0][0])}</strong></div>
      <div><span>El producto que más te cuesta</span><strong style="font-size:1.1rem">${esc(porProd[0][0])}</strong></div>
    </div>` : `<p class="frase">Todavía no hay mermas apuntadas en ${r.nombre}.</p><p class="frase-sub">Empieza a apuntarlas en “Apuntar mermas” y aquí verás cuánto dinero se va y por qué.</p>`;
  barras("#por-motivo", porMotivo, total);
  barras("#por-producto", porProd.slice(0, 6), total);
};

function previsualizar(){
  const v = num($("#m-cantidad").value) * num($("#m-coste").value);
  $("#m-preview").textContent = v > 0 ? `Esto son ${fEur(v)} a la basura.` : "";
}

T.init = function(){
  $("#m-motivo").innerHTML = MOTIVOS.map(m => `<option>${m}</option>`).join("");
  $("#form-merma").addEventListener("submit", e => {
    e.preventDefault();
    const reg = {id:uid(), fecha:$("#m-fecha").value || hoy(), producto:$("#m-producto").value.trim(), cantidad:num($("#m-cantidad").value),
      unidad:$("#m-unidad").value, coste:num($("#m-coste").value), motivo:$("#m-motivo").value};
    if (!reg.producto || !(reg.cantidad > 0)) { $("#m-preview").textContent = "Pon el producto y la cantidad para apuntarlo."; return; }
    D.registros.push(reg); guardar();
    $("#m-producto").value = ""; $("#m-cantidad").value = ""; $("#m-coste").value = "";
    T.pintar.registro(); $("#m-producto").focus();
    $("#m-preview").textContent = `Apuntado: ${reg.producto}, ${fEur(importe(reg))}.`;
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "m-cantidad" || el.id === "m-coste") return previsualizar();
    if (el.id === "m-compras") { D.compras = vacioONum(el.value); guardar(); return T.pintar.analisis(); }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.matches("[data-periodo]")) { D.periodo = el.value; guardar(); return repintar(); }
    if (el.id === "m-producto") {   // rellena unidad y coste con el último apunte del mismo producto
      const prev = [...D.registros].reverse().find(r => r.producto.toLowerCase() === el.value.trim().toLowerCase());
      if (prev) { $("#m-unidad").value = prev.unidad; $("#m-coste").value = enCampo(prev.coste); previsualizar(); }
    }
  });
  document.addEventListener("click", e => {
    const t = e.target.closest("button[data-quitar-reg]"); if (!t) return;
    D.registros = D.registros.filter(r => r.id !== t.dataset.quitarReg); guardar(); T.pintar.registro();
  });
};

T.exportarCSV = function(){
  const f = [["Fecha","Producto","Cantidad","Unidad","Coste por unidad","Motivo","Dinero perdido"],
    ...[...D.registros].sort((a,b) => a.fecha.localeCompare(b.fecha)).map(r => [fFecha(r.fecha), r.producto, num(r.cantidad), UD[r.unidad], num(r.coste), r.motivo, importe(r)]),
    [], ["Motivo","Dinero perdido (todo)"], ...agrupar(D.registros, "motivo")];
  csv(f, CONFIG.archivo);
};
"""

CSS = """
.alta .grid-campos{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}
.alta .ancho2{grid-column:span 2}
.alta-pie{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:flex-end;margin-top:14px}
.alta-pie p{margin:0;color:var(--coste);font-weight:650}
.cab-tabla{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between;margin-bottom:12px}
.cab-tabla h2{font-size:1.3rem;margin:0}
.periodo{display:flex;align-items:center;gap:8px;color:var(--gris);font-size:.92rem}
.bloque h2{font-size:1.3rem;margin:0 0 4px}
#hero-mermas .cifras{border-bottom:0;border-top:1px solid var(--linea)}
@media (max-width:520px){.alta .ancho2,.alta div:has(#m-fecha){grid-column:1/-1}}
"""

html = pagina(
    archivo="control-de-mermas", app="mermas", clave="sam-mermas-v1", nombre_corto="Control de mermas",
    titulo="Control de mermas",
    descripcion="Apunta lo que se tira en tu cocina y descubre cuánto dinero pierdes al mes y por qué. Plantilla gratuita de Software a Medida.",
    sector="restauración", slug_sector="restauracion",
    pestanas=[("registro","Apuntar mermas"),("analisis","Cuánto pierdo")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida evita que se tire, no solo lo apunta",
        "La plantilla te enseña cuánto dinero se va a la basura. Tu programa va un paso antes: sabe lo que tienes en la cámara y te avisa antes de que se estropee.",
        ["Lo apuntas todo a mano, y lo que no se apunta no existe.",
         "No sabe lo que tienes en el almacén ni lo que caduca.",
         "No está conectado con tus compras ni con tu escandallo.",
         "Una sola persona en un solo navegador."],
        ["Inventario conectado: lo que se tira se descuenta solo del stock.",
         "Aviso de lo que caduca esta semana, para sacarlo como sugerencia antes de tirarlo.",
         "Ves qué proveedor, qué plato o qué turno genera más merma.",
         "El encargado lo apunta desde el móvil en la misma cocina."],
        "pedidos a proveedores según lo que gastas, control de cámaras, inventario mensual…"),
)
guardar("restauracion", "mermas", html)
