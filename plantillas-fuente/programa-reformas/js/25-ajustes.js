/* ===== Ajustes y módulos ===== */
let ajTab = "empresa";
REINICIAR.push(() => { ajTab = "empresa"; });
MOD.ajustes = {
  render(){
    const tabs = UI.tabs([["empresa","Tu empresa"],["modulos","Módulos"],["estructura","Gastos de estructura"],["clientes","Clientes"],["proveedores","Proveedores"]], ajTab, "aj-tab");
    return UI.cabecera("Configuración", "Ajustes y módulos", "Tus datos, tus objetivos y los módulos que quieres ver. Todo se puede cambiar cuando quieras.")
      + tabs + `<div class="bloques">${(this[ajTab] || this.empresa).call(this)}</div>`;
  },
  empresa(){
    const a = D.ajustes;
    return UI.caja("Tu empresa", `<div class="form-g form-obra">${UI.texto("Nombre de la empresa", "ajustes::negocio", a.negocio, {ancho2:true})}
        ${UI.campo("Dinero en el banco hoy", "ajustes::saldo", a.saldo, {sufijo:"€"})}${UI.campo("Margen que quieres ganar en cada obra", "ajustes::objetivoMargen", a.objetivoMargen, {sufijo:"%"})}
        ${UI.campo("Avisarme si una obra se desvía más de", "ajustes::avisoDesvio", a.avisoDesvio, {sufijo:"%"})}${UI.campo("Avisarme si hay obra hecha sin facturar de más de", "ajustes::avisoSinFacturar", a.avisoSinFacturar, {sufijo:"€"})}
        ${UI.campo("Horas de trabajo al mes por persona", "ajustes::horasMes", a.horasMes, {sufijo:"h"})}</div>`, {completo:true})
      + UI.caja("Para tus presupuestos y cobros", `<div class="form-g form-obra">${UI.campo("Costes indirectos", "ajustes::ci", a.ci, {sufijo:"%"})}${UI.campo("Gastos generales", "ajustes::gg", a.gg, {sufijo:"%"})}${UI.campo("Beneficio industrial", "ajustes::bi", a.bi, {sufijo:"%"})}
        ${UI.campo("IVA habitual", "ajustes::iva", a.iva, {sufijo:"%"})}${UI.campo("Retención de garantía habitual", "ajustes::retencion", a.retencion, {sufijo:"%"})}</div>`,
        {completo:true, nota:"Son los valores con los que empieza cada presupuesto nuevo; luego los puedes cambiar en cada uno. El IVA de una reforma de vivienda puede ser del 10 %: confírmalo con tu gestoría en cada caso."});
  },
  modulos(){
    const a = D.ajustes;
    const lista = MODULOS.map(([id, n, d]) => `<label class="modulo-op"><input type="checkbox" data-modulo="${id}" ${activo(id) ? "checked" : ""}><span><strong>${n}</strong><small>${d}</small></span></label>`).join("");
    return UI.caja("Qué tamaño tiene tu empresa", `<p>Elige un punto de partida y luego activa o quita los módulos que quieras.</p><div class="fila-btns" style="margin-top:10px;justify-content:flex-start">${Object.entries(PERFILES).map(([k, p]) => `<button type="button" class="${a.tamano === k ? "btn" : "btn-sec"}" data-accion="perfil" data-v="${k}">${p.nombre}</button>`).join("")}</div>`, {completo:true})
      + UI.caja("Tus módulos", `<div class="modulos-lista">${lista}</div>`, {completo:true, nota:"Los que quites desaparecen del menú, pero sus datos se guardan: si los vuelves a activar, siguen ahí. El cuadro de mando y los ajustes siempre están."})
      + UI.caja("Todo se adapta a ti", `<ul class="texto-tpv"><li><strong>Cada módulo se puede cambiar:</strong> si te sobra un campo, se quita; si te falta uno (una certificación con otro formato, un dato que te pide tu cliente), se añade.</li>
          <li><strong>Módulos nuevos:</strong> fichaje con ubicación, control de calidad, alquiler de tu maquinaria a terceros, varias delegaciones, conexión con tu banco o tu programa de facturación…</li>
          <li><strong>Tus pantallas y tus informes:</strong> con tus nombres de capítulos, tus tipos de obra y tus formatos de presupuesto.</li></ul>
          <div class="fila-btns" style="margin-top:12px"><a class="btn" href="/contacto/?tipo=empresa&amp;sector=reformas">Pedir un cambio o un módulo</a></div>`, {completo:true});
  },
  estructura(){
    const filas = D.estructura.map(e => [UI.txtT(`estructura:${e.id}:concepto`, e.concepto, {ancho:"300px"}), UI.numT(`estructura:${e.id}:mensual`, e.mensual, {re:true, ancho:"100px"}), UI.quitar("estr-quitar", e.id)]);
    return UI.caja("Gastos de estructura al mes", UI.tabla([{t:"Concepto"},{t:"Al mes (€)", num:true},{t:""}], filas) + `<p class="ahorro num">Total: <strong>${fEur0(estructuraMes())}</strong> al mes</p><div class="fila-btns">${UI.btn("Añadir gasto", "estr-nuevo", {icono:"plus", sec:true})}</div>`,
      {completo:true, nota:"Todo lo que pagas aunque no tengas obra: oficina, nave, personal de oficina y técnico, vehículos que no se cargan a obra, seguros, gestoría, programas… Sin IVA. Sirve para calcular el resultado de la empresa y cuánto tienes que facturar para cubrirlo."});
  },
  clientes(){
    const filas = D.clientes.map(c => { const r = `clientes:${c.id}`; return [UI.txtT(`${r}:nombre`, c.nombre, {ancho:"260px"}), UI.sel(`${r}:tipo`, c.tipo, TIPOS_CLIENTE, {clase:"campo campo-tabla"}), UI.txtT(`${r}:nif`, c.nif, {ancho:"110px", ph:"NIF"}), UI.txtT(`${r}:telefono`, c.telefono, {ancho:"120px", ph:"Teléfono"}), UI.numT(`${r}:diasPago`, c.diasPago, {ancho:"60px"}), UI.quitar("cli-quitar", c.id)]; });
    return UI.caja("Clientes", UI.tabla([{t:"Nombre"},{t:"Tipo"},{t:"NIF"},{t:"Teléfono"},{t:"Paga a (días)", num:true},{t:""}], filas, {vacio:"Sin clientes."}) + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir cliente", "cli-nuevo", {icono:"plus", sec:true})}</div>`, {completo:true, nota:"Los días de pago se usan para prever cuándo cobrarás."});
  },
  proveedores(){
    const filas = D.proveedores.map(p => { const r = `proveedores:${p.id}`; return [UI.txtT(`${r}:nombre`, p.nombre, {ancho:"260px"}), UI.sel(`${r}:tipo`, p.tipo, [...TIPOS_COSTE], {clase:"campo campo-tabla"}), UI.txtT(`${r}:telefono`, p.telefono, {ancho:"120px", ph:"Teléfono"}), UI.numT(`${r}:diasPago`, p.diasPago, {ancho:"60px"}), UI.quitar("prov-quitar", p.id)]; });
    return UI.caja("Proveedores y subcontratas", UI.tabla([{t:"Nombre"},{t:"Tipo"},{t:"Teléfono"},{t:"Les pagas a (días)", num:true},{t:""}], filas, {vacio:"Sin proveedores."}) + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir proveedor", "prov-nuevo-aj", {icono:"plus", sec:true})}</div>`, {completo:true});
  },
  acciones:{
    "aj-tab"(el){ ajTab = el.dataset.v; pintar(); },
    async "perfil"(el){ const k = el.dataset.v; if (!await confirmar(`Se activarán los módulos de «${PERFILES[k].nombre}». Luego puedes cambiarlos uno a uno. ¿Seguimos?`)) return;
      D.ajustes.tamano = k; D.ajustes.modulos = Object.fromEntries(MODULOS.map(([id]) => [id, !PERFILES[k].quitar.includes(id)])); guardar(); pintar(); },
    "estr-nuevo"(){ D.estructura.push({id:uid(), concepto:"", mensual:""}); guardar(); pintar(); },
    "estr-quitar"(el){ D.estructura = D.estructura.filter(e => e.id !== el.dataset.id); guardar(); pintar(); },
    "cli-nuevo"(){ D.clientes.push({id:uid(), nombre:"", tipo:"particular", diasPago:30, nif:"", telefono:"", email:""}); guardar(); pintar(); },
    "cli-quitar"(el){ if ([...D.obras, ...D.presupuestos].some(o => o.cliente === el.dataset.id)) return avisar("Este cliente tiene obras o presupuestos."); D.clientes = D.clientes.filter(c => c.id !== el.dataset.id); guardar(); pintar(); },
    "prov-nuevo-aj"(){ D.proveedores.push({id:uid(), nombre:"", tipo:"mat", telefono:"", diasPago:60}); guardar(); pintar(); },
    "prov-quitar"(el){ if (D.costes.some(c => c.proveedor === el.dataset.id) || D.subcontratos.some(s => s.proveedor === el.dataset.id)) return avisar("Este proveedor tiene compras o contratos apuntados."); D.proveedores = D.proveedores.filter(p => p.id !== el.dataset.id); guardar(); pintar(); }
  }
};
document.addEventListener("change", e => {
  const el = e.target; if (!D || soloLectura || !el.dataset.modulo) return;
  (D.ajustes.modulos ||= {})[el.dataset.modulo] = el.checked; guardar(); aplicarModulos();
});

/* ===== Tu programa a medida ===== */
MOD.medida = {
  render(){
    const SUELTOS = [["Presupuestos y mediciones", "Programas de presupuestos y mediciones"], ["Seguimiento de obra y costes", "Programas de gestión de obras"], ["Partes de horas y fichaje", "Aplicaciones de fichaje (se pagan por trabajador)"],
      ["Documentación de subcontratas y PRL", "Plataformas de coordinación de actividades empresariales"], ["Tesorería y previsión de cobros", "Hojas de cálculo que alguien tiene que mantener"]];
    return UI.cabecera("Tu programa a medida", "Todo lo que pagarías por separado, en un solo programa", "Las grandes constructoras usan un programa para cada cosa. Tú tienes todo junto, conectado y hecho a tu medida.")
      + `<div class="bloques">`
      + UI.caja("Lo que normalmente se paga por separado", UI.tabla([{t:"Para qué"},{t:"Con qué se suele hacer"}], SUELTOS) + `<p class="ahorro num">Tu programa a medida lo junta todo por <strong>25 € al mes</strong>.</p>`, {completo:true, nota:"Cada uno de esos programas tiene su cuota, sus usuarios y sus datos por separado. Aquí, un parte de horas o un albarán actualizan solos el coste de la obra, la tesorería y los resultados."})
      + UI.caja("Qué cambia frente a la prueba", `<div class="comparar comparar-v"><div><h3>Prueba gratis</h3><ul>
          <li>${pl(DIAS_PRUEBA, "día")} y luego se cierra.</li><li>Los partes y los albaranes se apuntan desde aquí.</li><li>Pantallas iguales para todas las empresas.</li><li>Una sola persona entra.</li></ul></div>
        <div><h3>Tu programa de Software a Medida</h3><ul>
          <li>Para siempre, con tus datos de la prueba ya cargados.</li><li>Cada trabajador apunta sus horas desde el móvil y los albaranes se leen con una foto.</li>
          <li>Tus capítulos, tus tipos de obra, tus formatos de presupuesto y de certificación.</li><li>Accesos para encargados, oficina y dirección, cada uno con lo suyo.</li>
          <li><strong>Y lo que necesites:</strong> se añade a tu medida cuando lo pidas (las ampliaciones grandes se presupuestan aparte).</li></ul></div></div>`, {completo:true})
      + `</div><div class="oferta"><div class="precio-of num">100 € + 25 €/mes<small>Puesta en marcha y cuota mensual. Precios sin IVA.</small></div>
        <p>Cuéntanos qué te ha gustado y qué echas de menos, y te preparamos tu programa con tus datos de la prueba.</p>
        <a class="btn" href="/contacto/?tipo=empresa&amp;sector=reformas">Quiero mi programa a medida</a></div>`;
  }
};
