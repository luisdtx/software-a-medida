/* ===== Objetivos y ajustes ===== */
MOD.ajustes = {
  render(){
    const A = D.ajustes, O = D.objetivos;
    const dias = `<div class="dias-sel">${DIAS.map((d, i) => `<label class="dia-chk"><input type="checkbox" data-b="ajustes::abiertos#${i}" data-t="bool" ${A.abiertos[i] ? "checked" : ""}> ${DIAS_C[i]}</label>`).join("")}</div>`;
    const filasF = D.fijos.map(f => [
      `<input class="campo campo-tabla" style="min-width:180px" data-b="fijos:${f.id}:nombre" data-t="txt" value="${esc(f.nombre)}">`,
      `<select class="campo campo-tabla" data-b="fijos:${f.id}:categoria" data-t="txt">${CATEGORIAS_GASTO.map(c => `<option ${c === f.categoria ? "selected" : ""}>${c}</option>`).join("")}</select>`,
      `<input class="campo campo-tabla dcha num" style="width:100px" data-b="fijos:${f.id}:importe" data-t="num" value="${ec(f.importe)}">`,
      `<input class="campo campo-tabla dcha num" style="width:64px" data-b="fijos:${f.id}:dia" data-t="num" value="${ec(f.dia)}">`,
      `<button class="quitar" type="button" data-accion="fijo-borrar" data-id="${f.id}" aria-label="Quitar">${ico("x")}</button>`]);
    const tl = TIPOS_LOCAL[A.tipoLocal];
    return UI.cabecera("Objetivos y ajustes", "Objetivos y ajustes", "Cómo funciona tu local y qué quieres conseguir. Todo el programa se calcula con estos datos.")
      + `<div class="bloques">`
      + UI.caja("Tus objetivos", `<div class="form-g" style="grid-template-columns:1fr 1fr;margin-bottom:12px"><div class="fcampo"><label>Tipo de local</label><select class="campo" data-b="ajustes::tipoLocal" data-t="txt" data-r="1"><option value="">Elige…</option>${Object.entries(TIPOS_LOCAL).map(([k,v]) => `<option value="${k}" ${k === A.tipoLocal ? "selected" : ""}>${v.nombre}</option>`).join("")}</select></div>
          <div class="fcampo"><label>&nbsp;</label>${tl ? `<button class="btn-sec btn-peq" type="button" data-accion="aplicar-tipo">Usar los objetivos de ${tl.nombre.toLowerCase()}</button>` : ""}</div></div>
        <div class="form-g" style="grid-template-columns:1fr 1fr">${UI.campo("Materia prima, máximo", "objetivos::food", O.food, {sufijo:"% de ventas"})}${UI.campo("Personal, máximo", "objetivos::personal", O.personal, {sufijo:"% de ventas"})}${UI.campo("Prime cost, máximo", "objetivos::prime", O.prime, {sufijo:"% de ventas"})}${UI.campo("Resultado, mínimo", "objetivos::ebitda", O.ebitda, {sufijo:"% de ventas"})}</div>`, {nota:`Referencias habituales en hostelería: materia prima 25–32 % (bar de tapas 22–28 %, asador 30–36 %), personal 30–35 %, prime cost por debajo del 65 %.${tl ? ` Para ${tl.nombre.toLowerCase()}, un buen punto de partida: materia prima ${tl.food} %, personal ${tl.personal} %, prime cost ${tl.prime} %.` : ""}`})
      + UI.caja("Tu local", `<div class="form-g" style="grid-template-columns:1fr 1fr">${UI.campo("Nombre del local", "ajustes::negocio", A.negocio, {tipo:"txt"})}${UI.campo("IVA que cobras", "ajustes::iva", A.iva, {sufijo:"%"})}${UI.campo("Comisión de tu TPV", "ajustes::comTarjeta", A.comTarjeta, {sufijo:"% de lo cobrado con tarjeta"})}${UI.campo("Comisión de las plataformas de delivery", "ajustes::comDelivery", A.comDelivery, {sufijo:"%"})}${UI.campo("Seguridad Social de la empresa", "ajustes::ss", A.ss, {sufijo:"% del bruto"})}${UI.campo("Día de pago de las nóminas", "ajustes::diaNominas", A.diaNominas)}${UI.campo("Aforo", "ajustes::aforo", A.aforo, {sufijo:"plazas"})}</div>
          <p class="caja-tit" style="margin-top:16px">Días que abres</p>${dias}`)
      + UI.caja("Impuestos", `<div class="form-g" style="grid-template-columns:1fr 1fr"><div class="fcampo"><label>Cómo tributas</label><select class="campo" data-b="ajustes::regimen" data-t="txt" data-r="1"><option value="general" ${A.regimen !== "modulos" ? "selected" : ""}>Régimen general (IVA por facturas)</option><option value="modulos" ${A.regimen === "modulos" ? "selected" : ""}>Módulos (estimación objetiva)</option></select></div>
          ${A.regimen === "modulos" ? UI.campo("Lo que pagas cada trimestre (IVA + IRPF)", "ajustes::cuotaModulos", A.cuotaModulos, {sufijo:"€"}) : UI.campo("Pago a cuenta de IRPF o Sociedades cada trimestre", "ajustes::impTrimestral", A.impTrimestral, {sufijo:"€", ph:"Opcional"})}</div>`,
          {nota: A.regimen === "modulos" ? "En módulos el IVA no sale de tus facturas: pagas una cuota fija que calcula tu gestoría. Pon aquí lo que pagas cada trimestre y la tesorería lo tendrá en cuenta los días 20 de abril, julio y octubre y el 30 de enero." : "El IVA del trimestre se calcula con lo que vendes y el IVA de cada producto que compras (en «Compras», columna IVA). Es aproximado: tu gestoría tiene la cifra exacta. Si no sabes cómo tributas, pregúntale."})
      + UI.caja("Gastos fijos de cada mes", UI.tabla([{t:"Gasto"},{t:"Tipo"},{t:"€ al mes", num:true},{t:"Día de pago", num:true},{t:""}], filasF, {vacio:"Añade tus gastos fijos."})
          + `<div class="fila-btns"><button class="btn-sec btn-peq" type="button" data-accion="fijo-nuevo">${ico("plus")}Añadir gasto</button><p class="num caja-nota sin-m" id="total-fijos">Total: <strong>${fEur0(fijosMes())}</strong> al mes</p></div>`, {completo:true, nota:"Sin sueldos: el personal sale de “Personal y turnos”. El día de pago se usa en la previsión de tesorería."})
      + `</div>`;
  },
  refrescar(){ const t = $("#total-fijos"); if (t) t.innerHTML = `Total: <strong>${fEur0(fijosMes())}</strong> al mes`; },
  acciones:{
    "fijo-nuevo"(){ D.fijos.push({id:uid(), nombre:"", categoria:"Otros", importe:"", dia:1}); guardar(); pintar(); },
    "fijo-borrar"(el){ borrarDe("fijos", el.dataset.id); },
    "aplicar-tipo"(){ const t = TIPOS_LOCAL[D.ajustes.tipoLocal]; if (!t) return; Object.assign(D.objetivos, {food:t.food, personal:t.personal, prime:t.prime}); guardar(); pintar(); }
  }
};

/* ===== Tu programa a medida ===== */
const SUELTOS = [["Escandallos, compras e inventario con lectura de albaranes","44 – 248 €"],["Registros de higiene (APPCC)","20 – 25 €"],["Turnos y fichaje del personal","59 – 99 €"],["Cuadro de mando, tesorería y reservas","Aparte, o en Excel"]];
MOD.medida = {
  render(){
    return UI.cabecera("Tu programa a medida", "Todo lo que pagarías por separado, en un solo programa", "Las cadenas usan un programa para cada cosa. Tú tienes todo junto, hecho a tu medida, por menos de lo que cuesta uno solo de ellos.")
      + `<div class="bloques">`
      + UI.caja("Lo que cuesta tenerlo por separado", UI.tabla([{t:"Programa"},{t:"Precio habitual al mes", num:true}], SUELTOS) + `<p class="ahorro num">Por separado: <strong>entre 120 y 370 € al mes</strong>. Tu programa a medida: <strong>25 € al mes</strong>.</p>`, {completo:true, nota:"Precios publicados por los principales programas para hostelería en España en 2026, sin IVA. Cada uno cubre solo una parte."})
      + UI.caja("Qué cambia frente a la prueba", `<div class="comparar comparar-v"><div><h3>Prueba gratis</h3><ul>
          <li>${DIAS_PRUEBA} días y luego se cierra.</li>
          <li>Fotos de albaranes y tickets: hasta 40.</li>
          <li>Ventas del TPV: importando su informe.</li>
          <li>Pantallas iguales para todos los locales.</li>
          <li>Un local y una persona.</li></ul></div>
        <div><h3>Tu programa de Software a Medida</h3><ul>
          <li>Para siempre, con tus datos de la prueba ya cargados.</li>
          <li>Fotos de albaranes y tickets sin límite.</li>
          <li>Conexión directa con tu TPV si lo permite: las ventas entran solas.</li>
          <li>Tus pantallas, tus informes y tus avisos al móvil.</li>
          <li>Encargados y cocina con su propio acceso, y varios locales.</li>
          <li><strong>Y lo que necesites:</strong> se añade a tu medida cuando lo pidas (las ampliaciones grandes se presupuestan aparte).</li></ul></div></div>`, {completo:true})
      + `</div><div class="oferta"><div class="precio-of num">100 € + 25 €/mes<small>Puesta en marcha y cuota mensual. Precios sin IVA.</small></div>
        <p>Cuéntanos qué te ha gustado y qué echas de menos, y te preparamos tu programa con tus datos de la prueba.</p>
        <a class="btn" href="/contacto/?tipo=empresa&amp;sector=restauracion">Quiero mi programa a medida</a></div>`;
  }
};
