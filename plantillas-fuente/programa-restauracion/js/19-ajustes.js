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
    return UI.cabecera("Objetivos y ajustes", "Objetivos y ajustes", "Cómo funciona tu local y qué quieres conseguir. Todo el programa se calcula con estos datos.")
      + `<div class="bloques">`
      + UI.caja("Tus objetivos", `<div class="form-g" style="grid-template-columns:1fr 1fr">${UI.campo("Materia prima, máximo", "objetivos::food", O.food, {sufijo:"% de ventas"})}${UI.campo("Personal, máximo", "objetivos::personal", O.personal, {sufijo:"% de ventas"})}${UI.campo("Prime cost, máximo", "objetivos::prime", O.prime, {sufijo:"% de ventas"})}${UI.campo("Resultado, mínimo", "objetivos::ebitda", O.ebitda, {sufijo:"% de ventas"})}</div>`, {nota:"Referencias habituales en hostelería: materia prima 28–32 %, personal 30–35 %, prime cost por debajo del 65 %. Ponlos según tu negocio."})
      + UI.caja("Tu local", `<div class="form-g" style="grid-template-columns:1fr 1fr">${UI.campo("Nombre del local", "ajustes::negocio", A.negocio, {tipo:"txt"})}${UI.campo("IVA que cobras", "ajustes::iva", A.iva, {sufijo:"%"})}${UI.campo("Comisión de tu TPV", "ajustes::comTarjeta", A.comTarjeta, {sufijo:"% de lo cobrado con tarjeta"})}${UI.campo("Comisión de las plataformas de delivery", "ajustes::comDelivery", A.comDelivery, {sufijo:"%"})}${UI.campo("Seguridad Social de la empresa", "ajustes::ss", A.ss, {sufijo:"% del bruto"})}${UI.campo("Día de pago de las nóminas", "ajustes::diaNominas", A.diaNominas)}${UI.campo("IVA medio de tus compras", "ajustes::ivaSoportado", A.ivaSoportado, {sufijo:"%"})}</div>
          <p class="caja-tit" style="margin-top:16px">Días que abres</p>${dias}`)
      + UI.caja("Gastos fijos de cada mes", UI.tabla([{t:"Gasto"},{t:"Tipo"},{t:"€ al mes", num:true},{t:"Día de pago", num:true},{t:""}], filasF, {vacio:"Añade tus gastos fijos."})
          + `<div class="fila-btns"><button class="btn-sec btn-peq" type="button" data-accion="fijo-nuevo">${ico("plus")}Añadir gasto</button><p class="num caja-nota sin-m" id="total-fijos">Total: <strong>${fEur0(fijosMes())}</strong> al mes</p></div>`, {completo:true, nota:"Sin sueldos: el personal sale de “Personal y turnos”. El día de pago se usa en la previsión de tesorería."})
      + `</div>`;
  },
  refrescar(){ const t = $("#total-fijos"); if (t) t.innerHTML = `Total: <strong>${fEur0(fijosMes())}</strong> al mes`; },
  acciones:{
    "fijo-nuevo"(){ D.fijos.push({id:uid(), nombre:"", categoria:"Otros", importe:"", dia:1}); guardar(); pintar(); },
    "fijo-borrar"(el){ borrarDe("fijos", el.dataset.id); }
  }
};

/* ===== Tu programa a medida ===== */
MOD.medida = {
  render(){
    return UI.cabecera("Tu programa a medida", "Esta es la base. Tu programa se hace a tu medida.", "Has visto lo que usan las cadenas grandes. El tuyo parte de aquí, con lo que te sirva, sin lo que no, y con todo lo que necesites.")
      + `<div class="comparar"><div><h3>Prueba gratis</h3><ul>
          <li>${DIAS_PRUEBA} días y luego se cierra.</li>
          <li>Las ventas, las compras y los recuentos los metes tú a mano.</li>
          <li>Las unidades vendidas de cada plato, una vez al mes.</li>
          <li>Pantallas iguales para todos los bares y restaurantes.</li>
          <li>Un local y una persona.</li></ul></div>
        <div><h3>Tu programa de Software a Medida</h3><ul>
          <li>Para siempre, con tus datos de la prueba ya cargados.</li>
          <li>Tus pantallas, tus informes y tus indicadores: lo que tú quieras ver.</li>
          <li>Avisos al móvil: un descuadre, una subida de precio, un mes que no llega.</li>
          <li>Varios locales, encargados con su acceso y cada empleado con su horario.</li>
          <li><strong>Y lo que necesites:</strong> reservas, fichaje, conexión con tu TPV, escandallos con subrecetas, pedidos automáticos… Se añade a tu medida cuando lo pidas (las ampliaciones grandes se presupuestan aparte).</li></ul></div></div>
      <div class="oferta"><div class="precio-of num">100 € + 25 €/mes<small>Puesta en marcha y cuota mensual. Precios sin IVA.</small></div>
        <p>Cuéntanos qué te ha gustado y qué echas de menos, y te preparamos tu programa con tus datos de la prueba.</p>
        <a class="btn" href="/contacto/?tipo=empresa&amp;sector=restauracion">Quiero mi programa a medida</a></div>`;
  }
};
