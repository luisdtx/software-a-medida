/* ===== Ajustes y módulos ===== */
let ajTab = "empresa", usr = {trab:"", rol:"jefe", margenes:false};
REINICIAR.push(() => { ajTab = "empresa"; usr = {trab:"", rol:"jefe", margenes:false}; });
/* Crea el enlace al programa de una persona (oficina o jefe de obra) y lo enseña para mandarlo */
async function crearEnlacePrograma(el, t, rol, margenes){
  el.disabled = true; el.textContent = "Creando…";
  const r = await crearAcceso(rol === "jefe" ? {rol, trabajador:t.id, margenes} : {rol, trabajador:t.id});
  if (r.error) { pintar(); return avisar(ERROR_ACCESO[r.error] || "No se ha podido crear el enlace. Inténtalo de nuevo."); }
  const url = enlacePrograma(r.token), neg = D.ajustes.negocio || "la empresa";
  enlaceNuevo = {donde:"usuarios", nombre:t.nombre, url, tel:t.telefono || "", intro:"Mándaselo: lo abre en el ordenador o en el móvil y entra con su acceso.",
    texto:`Hola, ${t.nombre.split(" ")[0]}. Este es tu enlace para entrar en el programa de ${neg}:\n${url}\nEs personal: no lo compartas.`};
  pintar(); requestAnimationFrame(() => $("#enlace-nuevo")?.scrollIntoView({block:"center"}));
}
MOD.ajustes = {
  render(){
    const tabs = UI.tabs([["empresa","Tu empresa"],["usuarios","Usuarios"],["modulos","Módulos"],["panel","Cuadro de mando"],["listas","Listas y campos"],["estructura","Gastos de estructura"],["clientes","Clientes"],["proveedores","Proveedores"]], ajTab, "aj-tab");
    return UI.cabecera("Configuración", "Ajustes y módulos", "Tus datos, tus objetivos y los módulos que quieres ver. Todo se puede cambiar cuando quieras.")
      + tabs + `<div class="bloques">${(this[ajTab] || this.empresa).call(this)}</div>`;
  },
  /* Quién más entra en el programa: la oficina y los jefes de obra, cada uno con su enlace */
  usuarios(){
    const nota = "Cada enlace es personal y lo puedes quitar cuando quieras: deja de funcionar al momento. Lo que ve y lo que cambia cada uno lo controla el servidor, no solo la pantalla.";
    if (ACCESOS === null) return UI.caja("Dar acceso a tu equipo", `<p class="vacio-msg">Cargando los accesos…</p>`, {completo:true, nota});
    const gente = D.trabajadores.filter(t => t.activo !== false && String(t.nombre || "").trim());
    if (!gente.some(t => t.id === usr.trab)) usr.trab = gente[0]?.id || "";
    const obrasJefe = id => D.obras.filter(o => o.jefe === id).length, prog = ACCESOS.filter(a => a.rol === "oficina" || a.rol === "jefe");
    const papel = a => a.rol === "oficina" ? "Oficina" : `Jefe de obra · ${a.margenes ? "ve precios y márgenes" : "sin precios"}`;
    const filas = prog.map(a => { const n = obrasJefe(a.trabajador), id = `data-id="${a.id}"`;
      return [`<strong>${esc(a.nombre || "—")}</strong>`, papel(a) + (a.rol === "jefe" ? `<span class="sub">${n ? `Jefe de ${pl(n, "obra")}` : "Todavía no es jefe de ninguna obra"}</span>` : ""), fFecha(String(a.creado).slice(0, 10)),
        soloLectura ? "" : `<span class="fila-btns">${UI.btn("Enlace nuevo", "usr-renovar", {sec:true, extra:id})}${UI.btn("Quitar acceso", "usr-quitar", {sec:true, extra:id})}</span>`]; });
    const sinObras = usr.rol === "jefe" && usr.trab && !obrasJefe(usr.trab);
    const form = !gente.length ? `<p class="vacio-msg">Primero añade a las personas de tu empresa en <a href="#" data-ir="personal">Personal</a>.</p>` : `<div class="form-g form-obra">
        <div class="fcampo"><label for="usr-trab">Persona</label><div class="fcampo-in"><select class="campo" id="usr-trab" data-ui="usr-trab">${gente.map(t => `<option value="${t.id}"${t.id === usr.trab ? " selected" : ""}>${esc(t.nombre)}${t.puesto ? ` · ${esc(t.puesto)}` : ""}</option>`).join("")}</select></div></div>
        <div class="fcampo"><label for="usr-rol">Qué puede hacer</label><div class="fcampo-in"><select class="campo" id="usr-rol" data-ui="usr-rol"><option value="oficina"${usr.rol === "oficina" ? " selected" : ""}>Oficina</option><option value="jefe"${usr.rol === "jefe" ? " selected" : ""}>Jefe de obra</option></select></div></div>
        ${usr.rol === "jefe" ? `<div class="fcampo ancho2"><label>Precios</label><div class="fcampo-in"><label class="chk" style="min-height:42px"><input type="checkbox" data-ui="usr-margenes"${usr.margenes ? " checked" : ""}> Ve los precios, los costes y los márgenes de sus obras</label></div></div>` : ""}</div>
      ${sinObras ? `<p class="caja-nota t-baja">Todavía no es jefe de ninguna obra: ponlo como «Jefe de obra» en Obras → Datos de la obra. Si no, entrará y no verá ninguna.</p>` : ""}
      ${soloLectura ? "" : `<div class="fila-btns" style="margin-top:12px">${UI.btn("Crear enlace", "usr-crear", {icono:"send"})}</div>`}`;
    const que = `<ul class="lista-roles">
        <li><strong>Oficina:</strong> todo el programa menos estos ajustes. No puede borrar obras, clientes, proveedores, personas, presupuestos, compras ni cobros.</li>
        <li><strong>Jefe de obra:</strong> solo sus obras (las que tienen su nombre en «Jefe de obra»): el avance de las partidas, los partes de horas, las compras y los repasos. No ve cobros ni pagos; sin «ve los precios», tampoco precios, costes ni márgenes.</li>
        <li><strong>Equipo de obra:</strong> sus partes de horas desde el móvil. Esos enlaces se dan en <a href="#" data-ir="personal">Personal</a>.</li></ul>`;
    return UI.caja("Dar acceso a tu equipo", que + form + panelEnlace("usuarios"), {completo:true, id:"usuarios", nota})
      + UI.caja(`Quién entra en tu programa (${prog.length})`, UI.tabla([{t:"Persona"},{t:"Acceso"},{t:"Desde"},{t:""}], filas, {vacio:"Por ahora solo entras tú."}), {completo:true});
  },
  despues(){ if (ajTab === "usuarios" && ACCESOS === null) cargarAccesos().then(() => { if (actual === "ajustes") pintarSinMolestar(); }); },
  ui(el){
    if (el.dataset.ui === "usr-trab") usr.trab = el.value;
    else if (el.dataset.ui === "usr-rol") usr.rol = el.value === "oficina" ? "oficina" : "jefe";
    else if (el.dataset.ui === "usr-margenes") usr.margenes = el.checked;
    else return;
    enlaceNuevo = null; pintar();
  },
  empresa(){
    const a = D.ajustes;
    return UI.caja("Tu empresa", `<div class="form-g form-obra">${UI.texto("Nombre de la empresa", "ajustes::negocio", a.negocio, {ancho2:true})}
        ${UI.campo("Dinero en el banco hoy", "ajustes::saldo", a.saldo, {sufijo:"€"})}${UI.campo("Margen que quieres ganar en cada obra", "ajustes::objetivoMargen", a.objetivoMargen, {sufijo:"%"})}
        ${UI.campo("Avisarme si una obra se desvía más de", "ajustes::avisoDesvio", a.avisoDesvio, {sufijo:"%"})}${UI.campo("Avisarme si hay obra hecha sin facturar de más de", "ajustes::avisoSinFacturar", a.avisoSinFacturar, {sufijo:"€"})}
        ${UI.campo("Horas de trabajo al mes por persona", "ajustes::horasMes", a.horasMes, {sufijo:"h"})}</div>`, {completo:true})
      + UI.caja("Para tus presupuestos y cobros", `<div class="form-g form-obra">${UI.campo("Costes indirectos", "ajustes::ci", a.ci, {sufijo:"%"})}${UI.campo("Gastos generales", "ajustes::gg", a.gg, {sufijo:"%"})}${UI.campo("Beneficio industrial", "ajustes::bi", a.bi, {sufijo:"%"})}
        ${UI.campo("IVA habitual", "ajustes::iva", a.iva, {sufijo:"%"})}${UI.campo("Retención de garantía habitual", "ajustes::retencion", a.retencion, {sufijo:"%"})}</div>`,
        {completo:true, nota:"Son los valores con los que empieza cada presupuesto nuevo; luego los puedes cambiar en cada uno. El IVA de una reforma de vivienda puede ser del 10 %: confírmalo con tu gestoría en cada caso."})
      + UI.caja("Datos que salen en tus documentos", `<div class="form-g form-obra">${UI.texto("CIF o NIF", "ajustes::cif", a.cif)}${UI.texto("Teléfono", "ajustes::telefono", a.telefono)}${UI.texto("Dirección", "ajustes::direccion", a.direccion, {ancho2:true})}${UI.texto("Email", "ajustes::email", a.email)}
          ${UI.campo("Avisarme de un presupuesto sin respuesta a los", "ajustes::avisoPresu", a.avisoPresu, {sufijo:"días"})}
          ${UI.campo("Avisarme de los precios del banco sin revisar en", "ajustes::mesesPrecios", a.mesesPrecios, {sufijo:"meses"})}
          ${UI.texto("Texto al pie de tus documentos", "ajustes::pieDoc", a.pieDoc, {ancho2:true, ph:"Inscrita en el Registro Mercantil de…, nº de REA…"})}
          <div class="fcampo ancho2"><label>Tu logo</label><div class="fcampo-in">${a.logo ? `<img src="${a.logo}" alt="Tu logo" style="max-height:44px;max-width:160px;object-fit:contain;margin-right:10px">` : ""}<input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" data-logo class="campo" style="max-width:280px"${soloLectura ? " disabled" : ""}>${a.logo ? `<button class="btn-sec btn-peq" type="button" data-accion="logo-quitar">Quitar</button>` : ""}</div></div></div>`,
        {completo:true, nota:"Salen en los presupuestos, las relaciones valoradas, las actas, las cartas y los informes que imprimes. El logo se reduce a un tamaño pequeño para que el programa siga siendo rápido."});
  },
  panel(){
    const sel = D.ajustes.panel?.length ? D.ajustes.panel : ajustesBase().panel, resto = Object.keys(KPIS).filter(k => !sel.includes(k));
    const fila = (k, on, i) => `<div class="kpi-op"><input type="checkbox" data-kpi="${k}" ${on ? "checked" : ""} aria-label="${esc(KPIS[k][0])}"><span>${esc(KPIS[k][0])}</span>${on ? `<span class="fila-btns" style="margin:0 0 0 auto">${i > 0 ? `<button class="btn-sec btn-peq" type="button" data-accion="kpi-subir" data-v="${k}" aria-label="Subir">↑</button>` : ""}${i < sel.length - 1 ? `<button class="btn-sec btn-peq" type="button" data-accion="kpi-bajar" data-v="${k}" aria-label="Bajar">↓</button>` : ""}</span>` : ""}</div>`;
    return UI.caja("Lo que ves arriba del todo en el cuadro de mando", `<div class="modulos-lista">${sel.map((k, i) => fila(k, true, i)).join("")}${resto.map(k => fila(k, false)).join("")}</div>`,
      {completo:true, nota:"Marca las cifras que quieres ver y ordénalas con las flechas. Lo mejor son 4 u 8, para que queden en filas completas."});
  },
  listas(){
    const L = [["tiposObra","Tipos de obra","Reforma integral, cocina, baño, obra nueva…"],["capitulos","Capítulos de tus presupuestos","Los que salen para elegir al añadir partidas."],["origenes","De dónde te llegan los clientes","Para saber qué canal te da más obras."],["motivos","Por qué pierdes un presupuesto","Precio, plazo, confianza…"]];
    const cajas = L.map(([k, t, d]) => UI.caja(t, `<p class="caja-nota" style="margin:0 0 8px">${d} Una por línea.</p><textarea class="campo lista-edit" data-lista="${k}"${soloLectura ? " disabled" : ""}>${esc(lista(k).join("\n"))}</textarea>`)).join("");
    const docs = UI.caja("Documentos de cada obra", `<p class="caja-nota" style="margin:0 0 8px">Los papeles que controlas en cada obra (licencia, contrato, seguro…). Uno por línea.</p><textarea class="campo lista-edit" data-lista="docsObra"${soloLectura ? " disabled" : ""}>${esc(lista("docsObra").map(d => d.nombre).join("\n"))}</textarea>`);
    const T = [["obras","Obras"],["clientes","Clientes"],["presupuestos","Presupuestos"]];
    const campos = T.map(([k, n]) => { const cs = D.campos?.[k] || [];
      return `<div style="margin-bottom:14px"><p><strong>${n}</strong></p>${cs.length ? `<div class="fila-btns" style="justify-content:flex-start;margin:4px 0 6px">${cs.map(c => `<span class="chip-campo"><input class="campo campo-tabla" data-b="campos.${k}:${c.id}:nombre" data-t="txt" value="${esc(c.nombre)}" style="width:180px">${UI.quitar("campo-quitar", `${k}:${c.id}`)}</span>`).join("")}</div>` : `<p class="caja-nota" style="margin:2px 0 6px">Sin campos propios.</p>`}
        <button class="btn-sec btn-peq" type="button" data-accion="campo-nuevo" data-v="${k}">${ico("plus")}Añadir un campo a ${n.toLowerCase()}</button></div>`; }).join("");
    return cajas + docs + UI.caja("Tus propios campos", campos, {completo:true, nota:"Añade los datos que tú necesitas y que el programa no trae: nº de expediente, referencia catastral, comercial que lo lleva, póliza… Salen en la ficha y en el archivo que descargas."});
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
    const filas = D.clientes.map(c => { const r = `clientes:${c.id}`; return [UI.txtT(`${r}:nombre`, c.nombre, {ancho:"260px"}) + `<br><button class="enlace-btn" type="button" data-ficha="cliente:${c.id}">Ver ficha</button>`, UI.sel(`${r}:tipo`, c.tipo, TIPOS_CLIENTE, {clase:"campo campo-tabla"}), UI.txtT(`${r}:nif`, c.nif, {ancho:"110px", ph:"NIF"}), UI.txtT(`${r}:telefono`, c.telefono, {ancho:"120px", ph:"Teléfono"}), UI.numT(`${r}:diasPago`, c.diasPago, {ancho:"60px"}), UI.quitar("cli-quitar", c.id)]; });
    return UI.caja("Clientes", UI.tabla([{t:"Nombre"},{t:"Tipo"},{t:"NIF"},{t:"Teléfono"},{t:"Paga a (días)", num:true},{t:""}], filas, {vacio:"Sin clientes."}) + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir cliente", "cli-nuevo", {icono:"plus", sec:true})}</div>`, {completo:true, nota:"Los días de pago se usan para prever cuándo cobrarás."});
  },
  proveedores(){
    const filas = D.proveedores.map(p => { const r = `proveedores:${p.id}`; return [UI.txtT(`${r}:nombre`, p.nombre, {ancho:"260px"}), UI.sel(`${r}:tipo`, p.tipo, [...TIPOS_COSTE], {clase:"campo campo-tabla"}), UI.txtT(`${r}:telefono`, p.telefono, {ancho:"120px", ph:"Teléfono"}), UI.numT(`${r}:diasPago`, p.diasPago, {ancho:"60px"}), UI.sel(`${r}:iva`, String(p.iva ?? 21), IVAS, {clase:"campo campo-tabla"}), `<button class="enlace-btn" type="button" data-ficha="proveedor:${p.id}">Ficha</button>`, UI.quitar("prov-quitar", p.id)]; });
    return UI.caja("Proveedores y subcontratas", UI.tabla([{t:"Nombre"},{t:"Tipo"},{t:"Teléfono"},{t:"Les pagas a (días)", num:true},{t:"IVA habitual"},{t:""},{t:""}], filas, {vacio:"Sin proveedores."}) + `<div class="fila-btns" style="margin-top:12px">${UI.btn("Añadir proveedor", "prov-nuevo-aj", {icono:"plus", sec:true})}</div>`, {completo:true});
  },
  acciones:{
    async "usr-crear"(el){
      const t = trab(usr.trab); if (!t) return avisar("Elige a la persona.");
      const ya = (ACCESOS || []).find(a => (a.rol === "oficina" || a.rol === "jefe") && a.trabajador === t.id);
      if (ya && !await confirmar(`${t.nombre} ya tiene un enlace al programa. Se crea uno nuevo con este acceso y el anterior deja de funcionar. ¿Seguimos?`)) return;
      return crearEnlacePrograma(el, t, usr.rol, usr.rol === "jefe" && usr.margenes);
    },
    async "usr-renovar"(el){
      const a = (ACCESOS || []).find(x => x.id === el.dataset.id), t = a && trab(a.trabajador); if (!t) return avisar("Esa persona ya no está en tu equipo.");
      if (!await confirmar(`Se crea un enlace nuevo para ${t.nombre} y el que tiene ahora deja de funcionar. ¿Seguimos?`)) return;
      return crearEnlacePrograma(el, t, a.rol, !!a.margenes);
    },
    async "usr-quitar"(el){
      const a = (ACCESOS || []).find(x => x.id === el.dataset.id); if (!a) return;
      if (!await confirmar(`¿Quitar el acceso de ${a.nombre}? Su enlace deja de funcionar al momento. Lo que ya ha apuntado se queda.`)) return;
      if (!await quitarAcceso(a.id)) return avisar("No se ha podido quitar. Revisa tu conexión y vuelve a intentarlo.");
      enlaceNuevo = null; pintar();
    },
    "acc-copiar"(el){ return MOD.personal.acciones["acc-copiar"](el); },
    "acc-cerrar"(){ enlaceNuevo = null; pintar(); },
    "aj-tab"(el){ ajTab = el.dataset.v; pintar(); },
    "logo-quitar"(){ D.ajustes.logo = ""; guardar(); pintar(); },
    "kpi-subir"(el){ moverKpi(el.dataset.v, -1); }, "kpi-bajar"(el){ moverKpi(el.dataset.v, 1); },
    async "campo-nuevo"(el){ const n = await pedir("¿Cómo se llama el campo?", "", {ph:"Nº de expediente, referencia catastral…"}); if (!n || !n.trim()) return;
      ((D.campos ||= {})[el.dataset.v] ||= []).push({id:uid(), nombre:n.trim()}); guardar(); pintar(); },
    async "campo-quitar"(el){ const [k, id] = el.dataset.id.split(":"); if (!await confirmar("Se quitará el campo y lo que hayas escrito en él. ¿Seguimos?")) return;
      D.campos[k] = D.campos[k].filter(c => c.id !== id); guardar(); pintar(); },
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
function moverKpi(k, d){ const xs = [...(D.ajustes.panel?.length ? D.ajustes.panel : ajustesBase().panel)], i = xs.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= xs.length) return; [xs[i], xs[j]] = [xs[j], xs[i]]; D.ajustes.panel = xs; guardar(); pintar(); }
document.addEventListener("change", e => {
  const el = e.target; if (!D || soloLectura) return;
  if (el.dataset.kpi) { let xs = [...(D.ajustes.panel?.length ? D.ajustes.panel : ajustesBase().panel)]; xs = el.checked ? [...xs.filter(k => k !== el.dataset.kpi), el.dataset.kpi] : xs.filter(k => k !== el.dataset.kpi); D.ajustes.panel = xs; guardar(); repintar(); return; }
  if (el.dataset.lista) { const xs = [...new Set(el.value.split("\n").map(x => x.trim()).filter(Boolean))], k = el.dataset.lista;
    D.listas ||= {}; D.listas[k] = k === "docsObra" ? xs.map(n => (lista("docsObra").find(d => d.nombre === n) || {k:"d" + uid().slice(0, 6), nombre:n})) : xs; guardar(); repintar(); return; }
  if (el.dataset.logo !== undefined && el.files?.[0]) { leerLogo(el.files[0]); return; }
});
/* El logo se guarda pequeño (máx. ~50 KB) para no llenar el espacio de la prueba */
function leerLogo(f){
  if (f.size > 5e6) return avisar("La imagen es demasiado grande. Usa una de menos de 5 MB.");
  const r = new FileReader();
  r.onload = () => { if (f.type === "image/svg+xml") { if (r.result.length > 60000) return avisar("El logo en SVG ocupa demasiado. Prueba con un PNG o JPG."); D.ajustes.logo = r.result; guardar(); return pintar(); }
    const img = new Image(); img.onload = () => { let w = img.width, h = img.height, k = Math.min(1, 320 / w, 120 / h); const c = document.createElement("canvas");
      let q = .85, url = ""; for (let i = 0; i < 6; i++) { c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        url = c.toDataURL("image/jpeg", q); if (url.length < 50000) break; k *= .8; q -= .1; }
      if (url.length >= 50000) return avisar("No hemos podido reducir el logo lo suficiente. Prueba con otra imagen.");
      D.ajustes.logo = url; guardar(); pintar(); };
    img.onerror = () => avisar("No hemos podido leer esa imagen."); img.src = r.result; };
  r.readAsDataURL(f);
}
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
          <li>${pl(DIAS_PRUEBA, "día")} y luego se cierra.</li><li>Partes desde el móvil y hasta ${MAX_LECTURAS_PRUEBA} albaranes leídos con foto.</li><li>Pantallas iguales para todas las empresas.</li><li>Una sola persona entra.</li></ul></div>
        <div><h3>Tu programa de Software a Medida</h3><ul>
          <li>Para siempre, con tus datos de la prueba ya cargados.</li><li>Partes desde el móvil, también con fichaje y ubicación si lo quieres. Albaranes con foto sin límite.</li>
          <li>Tus capítulos, tus tipos de obra, tus formatos de presupuesto y de certificación.</li><li>Accesos para encargados, oficina y dirección, cada uno con lo suyo.</li>
          <li><strong>Y lo que necesites:</strong> se añade a tu medida cuando lo pidas, sin pagar más: añadir, quitar o cambiar módulos va incluido en la cuota.</li></ul></div></div>`, {completo:true})
      + `</div><div class="oferta"><div class="precio-of num">100 € + 25 €/mes<small>Puesta en marcha y cuota mensual. Precios sin IVA.</small></div>
        <p>Cuéntanos qué te ha gustado y qué echas de menos, y te preparamos tu programa con tus datos de la prueba.</p>
        <a class="btn" href="/contacto/?tipo=empresa&amp;sector=reformas">Quiero mi programa a medida</a></div>`;
  }
};
