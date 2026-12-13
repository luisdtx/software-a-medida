from comun import pagina, venta, guardar

VISTAS = r"""
  <section class="vista" data-vista="numeros">
    <div class="bloque">
      <div class="destacado" id="resultado" aria-live="polite"></div>
      <div class="dos-col">
        <div>
          <h3 class="sub">Gastos fijos de cada mes</h3>
          <p class="nota" style="margin:0 0 10px">Lo que pagas aunque no entre ni un cliente.</p>
          <div class="scroll"><table class="tabla">
            <thead><tr><th>Gasto</th><th class="dcha">€ al mes</th><th></th></tr></thead>
            <tbody id="cuerpo-fijos"></tbody>
            <tfoot><tr><td>Total gastos fijos</td><td class="dcha num" id="total-fijos"></td><td></td></tr></tfoot>
          </table></div>
          <button class="btn-linea" id="nuevo-fijo" type="button" style="margin-top:10px">+ Añadir gasto</button>
        </div>
        <div>
          <h3 class="sub">Cómo funciona tu local</h3>
          <div class="grid-campos">
            <div><label for="v-ing">Ingredientes y bebida, en % de lo que vendes (sin IVA)</label><input class="campo dcha num" id="v-ing" data-campo="ingredientes" inputmode="decimal"></div>
            <div><label for="v-otros">Otros gastos que suben con las ventas: comisiones de tarjeta, delivery, desechables (%)</label><input class="campo dcha num" id="v-otros" data-campo="otros" inputmode="decimal"></div>
            <div><label for="v-ticket">Gasto medio por cliente, con IVA (€)</label><input class="campo dcha num" id="v-ticket" data-campo="ticket" inputmode="decimal"></div>
            <div><label for="v-dias">Días que abres al mes</label><input class="campo dcha num" id="v-dias" data-campo="dias" inputmode="decimal"></div>
            <div><label for="v-iva">IVA que cobras (%)</label><input class="campo dcha num" id="v-iva" data-campo="iva" inputmode="decimal"></div>
            <div><label for="v-real">Lo que facturas ahora al mes, con IVA (€)</label><input class="campo dcha num" id="v-real" data-campo="real" inputmode="decimal"></div>
          </div>
          <p class="nota">El % de ingredientes lo puedes sacar de la plantilla de escandallo: es el “coste medio de ingredientes” de tu carta.</p>
        </div>
      </div>
      <h3 class="sub">Dónde empiezas a ganar dinero</h3>
      <div id="grafico"></div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> calcula con un mes tipo y un % de ingredientes medio para toda la carta, así que no ve los meses flojos ni los platos que más venden. En tu programa a medida el punto de equilibrio sale de tus ventas reales de cada día y te avisa a mitad de mes si vas por debajo. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="simulador" hidden>
    <div class="bloque">
      <h2>¿Y si…?</h2>
      <p class="intro">Mueve las barras y mira qué pasaría con tu beneficio. Parte de lo que facturas ahora.</p>
      <div class="grid-campos" style="grid-template-columns:1fr;max-width:640px">
        <div><label for="s-precio">Subo los precios de la carta</label><div class="rango"><input type="range" id="s-precio" min="0" max="20" step="1" value="0"><output id="o-precio" class="num">0 %</output></div></div>
        <div><label for="s-clientes">Consigo más clientes al día</label><div class="rango"><input type="range" id="s-clientes" min="0" max="40" step="1" value="0"><output id="o-clientes" class="num">+0</output></div></div>
        <div><label for="s-ing">Bajo el coste de ingredientes (renegociando con proveedores o ajustando raciones)</label><div class="rango"><input type="range" id="s-ing" min="0" max="8" step="0.5" value="0"><output id="o-ing" class="num">−0 puntos</output></div></div>
      </div>
      <div class="destacado" id="sim-resultado" style="margin-top:24px" aria-live="polite"></div>
      <p class="nota">Supone que, al subir precios, vienen los mismos clientes. En la realidad alguno puede dejar de venir: úsalo como orientación.</p>
    </div>
  </section>
"""

JS = r"""
const FIJOS_EJ = [["Alquiler",1200],["Luz, agua y gas",450],["Sueldos y Seguridad Social",6500],["Tu cuota de autónomo",310],["Seguros",120],["Gestoría",90],["Préstamos y renting (cafetera, cámara…)",180],["Otros (limpieza, música, mantenimiento)",150]];
const T = {
  vistas: ["numeros","simulador"],
  vistaImprimir: "numeros",
  ejemplo(){ return {ejemplo:true, fijos:FIJOS_EJ.map(([n,i]) => ({id:uid(), nombre:n, importe:i})), v:{ingredientes:30, otros:3, ticket:12, dias:26, iva:10, real:18000}}; },
  vacio(){ return {ejemplo:false, fijos:["Alquiler","Luz, agua y gas","Sueldos y Seguridad Social","Tu cuota de autónomo","Seguros","Gestoría"].map(n => ({id:uid(), nombre:n, importe:""})), v:{ingredientes:30, otros:3, ticket:"", dias:26, iva:10, real:""}}; },
  valido: d => d && Array.isArray(d.fijos) && d.v,
  pintar: {},
};

function calc(extra = {}){
  const v = D.v;
  const fijos = D.fijos.reduce((s,f) => s + num(f.importe), 0);
  const iva = num(v.iva)/100, ing = num(v.ingredientes)/100, otros = num(v.otros)/100;
  const ticket = num(v.ticket), dias = num(v.dias), real = num(v.real);
  const m = 1 - ing - otros;                        // lo que queda de cada euro sin IVA para pagar fijos
  const eqNeto = m > 0 ? fijos / m : NaN;
  const eqIva = eqNeto * (1 + iva);
  const eqDia = dias > 0 ? eqIva / dias : NaN;
  const eqClientes = ticket > 0 ? eqDia / ticket : NaN;
  const realNeto = real / (1 + iva);
  const beneficio = realNeto * m - fijos;
  const seguridad = real > 0 ? (real - eqIva) / real : NaN;
  const clientesReal = ticket > 0 && dias > 0 ? real / ticket / dias : NaN;
  return {fijos, iva, ing, otros, ticket, dias, real, m, eqNeto, eqIva, eqDia, eqClientes, realNeto, beneficio, seguridad, clientesReal};
}

T.pintar.numeros = function(){
  $("#cuerpo-fijos").innerHTML = D.fijos.map(f => `<tr data-fijo="${f.id}">
    <td><input class="campo w" data-f="nombre" value="${esc(f.nombre)}" aria-label="Gasto"></td>
    <td class="dcha"><input class="campo n dcha num" data-f="importe" inputmode="decimal" value="${enCampo(f.importe)}" aria-label="Euros al mes"></td>
    <td><button class="quitar" type="button" data-quitar-fijo="${f.id}" aria-label="Quitar gasto">✕</button></td></tr>`).join("");
  $$("[data-campo]").forEach(el => { if (document.activeElement !== el) el.value = enCampo(D.v[el.dataset.campo]); });
  actualizar();
};

function actualizar(){
  const c = calc();
  $("#total-fijos").textContent = fEur0(c.fijos);
  const r = $("#resultado");
  if (!(c.fijos > 0) || !(c.m > 0)) {
    r.innerHTML = `<p class="frase">Apunta tus gastos fijos y el % de ingredientes para ver cuánto necesitas vender.</p>`;
    $("#grafico").innerHTML = ""; return;
  }
  let real = "";
  if (c.real > 0) {
    real = c.beneficio >= 0
      ? `<p class="frase-sub" style="margin:14px 0 0;color:var(--tinta)">Con lo que facturas ahora (<span class="num">${fEur0(c.real)}</span>) ganas unos <strong class="num" style="color:var(--margen)">${fEur0(c.beneficio)} al mes</strong> antes de impuestos.</p>`
      : `<p class="frase-sub" style="margin:14px 0 0;color:var(--tinta)">Con lo que facturas ahora (<span class="num">${fEur0(c.real)}</span>) <strong style="color:var(--coste)">pierdes unos <span class="num">${fEur0(-c.beneficio)}</span> al mes</strong>. Te faltan <span class="num">${fEur0(c.eqIva - c.real)}</span> de ventas al mes.</p>`;
  }
  r.innerHTML = `
    <p class="frase">Para no perder dinero necesitas facturar <span class="num">${fEur0(c.eqIva)}</span> al mes.</p>
    <div class="cifras" style="margin:14px 0 0">
      <div><span>Cada día que abres</span><strong class="num">${isFinite(c.eqDia) ? fEur0(c.eqDia) : "—"}</strong></div>
      <div><span>Clientes al día</span><strong class="num">${isFinite(c.eqClientes) ? fNum(Math.ceil(c.eqClientes),0) : "—"}</strong></div>
      <div><span>De cada euro sin IVA te queda para fijos</span><strong class="num">${fEur(c.m)}</strong></div>
      <div><span>Margen de seguridad</span><strong class="num" style="color:${c.seguridad < 0 ? "var(--coste)" : "inherit"}">${c.real > 0 ? fPct(c.seguridad) : "—"}</strong></div>
    </div>${real}`;
  grafico(c);
}

function grafico(c){
  if (!(c.ticket > 0 && c.dias > 0)) { $("#grafico").innerHTML = `<p class="vacio-msg">Pon el gasto medio por cliente y los días que abres para ver el gráfico.</p>`; return; }
  const ancho = $("#grafico").clientWidth || 760, estrecho = ancho < 560;
  const W = Math.max(340, Math.min(760, ancho)), H = estrecho ? 280 : 300, L = estrecho ? 58 : 70, R = 14, Tp = 16, B = 42;
  const maxX = Math.max(10, Math.ceil(Math.max(c.eqClientes * 1.8, (c.clientesReal || 0) * 1.25) / 10) * 10);
  const ingresos = x => x * c.ticket / (1 + c.iva) * c.dias;
  const costes = x => c.fijos + ingresos(x) * (c.ing + c.otros);
  const maxY = Math.max(ingresos(maxX), costes(maxX)) * 1.05;
  const X = x => L + x / maxX * (W - L - R), Y = y => Tp + (1 - y / maxY) * (H - Tp - B);
  const ticksX = []; for (let i = 0; i <= 5; i++) ticksX.push(Math.round(maxX / 5 * i));
  const pasoY = Math.pow(10, Math.floor(Math.log10(maxY / 4))); const nY = Math.ceil(maxY / 4 / pasoY) * pasoY;
  const ticksY = []; for (let y = 0; y <= maxY; y += nY) ticksY.push(y);
  const eqX = c.eqClientes, eqY = ingresos(eqX);
  const perdida = `${X(0)},${Y(ingresos(0))} ${X(eqX)},${Y(eqY)} ${X(0)},${Y(costes(0))}`;
  const ganancia = `${X(eqX)},${Y(eqY)} ${X(maxX)},${Y(ingresos(maxX))} ${X(maxX)},${Y(costes(maxX))}`;
  let tu = "";
  if (c.clientesReal > 0 && c.clientesReal <= maxX) {
    const xr = X(c.clientesReal);
    tu = `<line x1="${xr}" x2="${xr}" y1="${Tp}" y2="${H-B}" stroke="var(--accion)" stroke-dasharray="4 4"/>
      <text x="${xr + 6}" y="${H - B - 8}" style="fill:var(--accion);font-weight:700">Tú ahora: ${fNum(c.clientesReal,0)}${estrecho ? "" : " clientes/día"}</text>`;
  }
  $("#grafico").innerHTML = `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico: empiezas a ganar dinero a partir de ${fNum(Math.ceil(eqX),0)} clientes al día">
    ${ticksY.map(y => `<line x1="${L}" x2="${W-R}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--linea-suave)"/><text x="${L-8}" y="${Y(y)+4}" text-anchor="end">${fEur0(y)}</text>`).join("")}
    ${ticksX.map(x => `<text x="${X(x)}" y="${H-B+18}" text-anchor="middle">${x}</text>`).join("")}
    <text x="${(L + W - R)/2}" y="${H-6}" text-anchor="middle">Clientes al día</text>
    <polygon points="${perdida}" fill="var(--coste)" opacity=".13"/>
    <polygon points="${ganancia}" fill="var(--margen)" opacity=".16"/>
    <line x1="${X(0)}" y1="${Y(costes(0))}" x2="${X(maxX)}" y2="${Y(costes(maxX))}" stroke="var(--coste)" stroke-width="3"/>
    <line x1="${X(0)}" y1="${Y(ingresos(0))}" x2="${X(maxX)}" y2="${Y(ingresos(maxX))}" stroke="var(--margen)" stroke-width="3"/>
    <circle cx="${X(eqX)}" cy="${Y(eqY)}" r="6" fill="var(--tinta)"/>
    <text x="${X(eqX) + 10}" y="${Y(eqY) + 22}" style="fill:var(--tinta);font-weight:700">${estrecho ? "Ganas desde " + fNum(Math.ceil(eqX),0) + "/día" : "A partir de " + fNum(Math.ceil(eqX),0) + " clientes/día ganas dinero"}</text>
    <text x="${X(maxX) - 4}" y="${Y(ingresos(maxX)) - 8}" text-anchor="end" style="fill:var(--margen);font-weight:650">${estrecho ? "Ingresos" : "Lo que ingresas (sin IVA)"}</text>
    <text x="${X(maxX) - 4}" y="${Y(costes(maxX)) + 18}" text-anchor="end" style="fill:var(--coste);font-weight:650">${estrecho ? "Gastos" : "Lo que gastas"}</text>
    ${tu}
  </svg>`;
}

T.pintar.simulador = function(){
  const c = calc();
  const p = num($("#s-precio").value)/100, extra = num($("#s-clientes").value), baja = num($("#s-ing").value)/100;
  $("#o-precio").textContent = `+${Math.round(p*100)} %`;
  $("#o-clientes").textContent = `+${extra}`;
  $("#o-ing").textContent = `−${fNum(baja*100)} puntos`;
  const out = $("#sim-resultado");
  if (!(c.real > 0 && c.ticket > 0 && c.dias > 0)) { out.innerHTML = `<p class="frase">Rellena en “Mis números” lo que facturas, el gasto medio por cliente y los días que abres.</p>`; return; }
  const clientes = c.clientesReal + extra;
  const volumen = clientes / c.clientesReal;
  const neto = c.realNeto * volumen * (1 + p);
  const ingredientes = c.realNeto * volumen * Math.max(c.ing - baja, 0);   // mismo coste por ración: subir precio no lo cambia
  const otros = neto * c.otros;
  const nuevo = neto - ingredientes - otros - c.fijos;
  const dif = nuevo - c.beneficio;
  out.innerHTML = `
    <p class="frase">Ganarías <span class="num ${nuevo < 0 ? "mal" : "ok"}">${fEur0(nuevo)}</span> al mes.</p>
    <div class="cifras" style="margin:14px 0 0">
      <div><span>Ahora</span><strong class="num">${fEur0(c.beneficio)}</strong></div>
      <div><span>Diferencia al mes</span><strong class="num" style="color:${dif < 0 ? "var(--coste)" : "var(--margen)"}">${dif >= 0 ? "+" : ""}${fEur0(dif)}</strong></div>
      <div><span>Diferencia al año</span><strong class="num" style="color:${dif < 0 ? "var(--coste)" : "var(--margen)"}">${dif >= 0 ? "+" : ""}${fEur0(dif*12)}</strong></div>
      <div><span>Facturarías al mes (con IVA)</span><strong class="num">${fEur0(neto*(1+c.iva))}</strong></div>
    </div>`;
};

T.init = function(){
  let tR; window.addEventListener("resize", () => { clearTimeout(tR); tR = setTimeout(() => { if (vistaActual === "numeros") grafico(calc()); }, 150); });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.campo) { D.v[el.dataset.campo] = vacioONum(el.value); guardar(); return actualizar(); }
    const tr = el.closest("tr[data-fijo]");
    if (tr && el.dataset.f) {
      const f = D.fijos.find(x => x.id === tr.dataset.fijo);
      f[el.dataset.f] = el.dataset.f === "nombre" ? el.value : vacioONum(el.value);
      guardar(); return actualizar();
    }
    if (el.type === "range") T.pintar.simulador();
  });
  document.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "nuevo-fijo") { D.fijos.push({id:uid(), nombre:"", importe:""}); guardar(); T.pintar.numeros(); $$("#cuerpo-fijos input[data-f=nombre]").pop()?.focus(); }
    if (t.dataset.quitarFijo) { D.fijos = D.fijos.filter(f => f.id !== t.dataset.quitarFijo); guardar(); T.pintar.numeros(); }
  });
};

T.exportarCSV = function(){
  const c = calc();
  const f = [["Gasto fijo","€ al mes"], ...D.fijos.map(x => [x.nombre, num(x.importe)]), ["Total gastos fijos", c.fijos], [],
    ["Dato","Valor"],
    ["Ingredientes y bebida (% ventas sin IVA)", num(D.v.ingredientes)], ["Otros gastos variables (%)", num(D.v.otros)],
    ["Gasto medio por cliente con IVA (€)", c.ticket], ["Días abiertos al mes", c.dias], ["IVA (%)", num(D.v.iva)],
    ["Facturación actual al mes con IVA (€)", c.real], [],
    ["Resultado","Valor"],
    ["Facturación para no perder dinero al mes (con IVA)", c.eqIva], ["Al día", c.eqDia], ["Clientes al día", Math.ceil(c.eqClientes)],
    ["Beneficio actual estimado al mes", c.beneficio], ["Margen de seguridad (%)", c.seguridad*100]];
  csv(f, CONFIG.archivo);
};
"""

CSS = """
#resultado .cifras,#sim-resultado .cifras{border-bottom:0;border-top:1px solid var(--linea)}
@media (max-width:520px){.tabla input.n{width:78px}}
"""

html = pagina(
    archivo="punto-de-equilibrio", app="equilibrio", clave="sam-equilibrio-v1", nombre_corto="Punto de equilibrio",
    titulo="Punto de equilibrio",
    descripcion="Calcula cuánto necesita facturar tu bar o restaurante para no perder dinero y cuántos clientes al día te hacen falta. Plantilla gratuita de Software a Medida.",
    sector="restauración", slug_sector="restauracion",
    pestanas=[("numeros","Mis números"),("simulador","¿Y si…?")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida sabe cada día si vas bien, y lo que tú quieras",
        "La plantilla te dice cuánto necesitas vender en un mes tipo. Pero ningún mes es igual: hay agostos, puentes y lunes vacíos. Tu programa lo calcula con tus ventas de verdad, día a día.",
        ["Un mes tipo: no distingue temporadas ni días flojos.",
         "Un % de ingredientes medio para toda la carta.",
         "Metes las ventas a mano y no guarda histórico.",
         "Te dice dónde está el punto de equilibrio, pero no si este mes vas a llegar."],
        ["Ves cada día cuánto llevas vendido y cuánto te falta para cubrir el mes.",
         "Te avisa a mitad de mes si vas por debajo, cuando aún hay tiempo de reaccionar.",
         "Conectado con tu escandallo: el coste de ingredientes sale de lo que vendes de verdad.",
         "Comparativa mes a mes y con el año anterior, desde el móvil."],
        "previsión de compras, control de caja, comparativa entre locales…"),
)
guardar("restauracion", "punto-de-equilibrio", html)
