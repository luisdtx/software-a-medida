/* ===== Inventario ===== */
let recuento = null;   // borrador de un recuento nuevo
let pedidoBorr = null; // borrador de un pedido a un proveedor
/** Productos que más dinero mueven: los que se cuentan cada semana en el recuento rápido */
const productosClave = (n = 12) => [...D.ingredientes].map(i => ({i, v:consumoMensual(i) * costeUnit(i) || num(i.precio)})).sort((a,b) => b.v - a.v).slice(0, n).map(x => x.i);
const paqueteTxt = i => `${ec(num(i.cantidad))} ${i.unidad}`;
function textoPedido(pd){
  const pv = prov(pd.proveedor);
  return `Hola${pv?.nombre ? ", " + pv.nombre : ""}. Soy ${D.ajustes.negocio || "tu cliente"}. Os hago este pedido:\n` + pd.lineas.filter(l => num(l.paquetes) > 0).map(l => { const i = ing(l.ing); return `- ${fNum(num(l.paquetes), 1)} × ${i?.nombre || "?"} (${i ? paqueteTxt(i) : ""})`; }).join("\n") + "\nGracias.";
}
MOD.inventario = {
  render(){
    const ult = ultimoRecuento(), hoyS = hoy();
    const stock = D.ingredientes.map(i => ({i, s:stockTeorico(i)}));
    const valorHoy = sum(stock, x => Math.max(x.s, 0) * costeUnit(x.i));
    const bajos = stock.filter(x => isFinite(x.s) && num(x.i.min) > 0 && x.s < num(x.i.min));
    // Varianza mes a mes (meses con recuento al principio y al final)
    const meses = mesesDisponibles().filter(m => m < mesActual()).sort();
    const vari = meses.map(m => { const ini = recuentoEn(`${m}-01`), fin = recuentoEn(`${mesMas(m,1)}-01`); if (!ini || !fin) return null;
      const comp = sum(comprasEntre(`${m}-01`, `${m}-${diasDelMes(m)}`), totalCompra), real = valorRecuento(ini) + comp - valorRecuento(fin), teo = materiaTeorica(`${m}-01`, `${m}-${diasDelMes(m)}`);
      return {m, ini:valorRecuento(ini), comp, fin:valorRecuento(fin), real, teo, dif:real - teo, pct: teo ? real / teo - 1 : NaN}; }).filter(Boolean);
    const uv = vari.at(-1);
    const resp = uv ? (uv.pct > .02 ? `En ${nombreMes(uv.m).toLowerCase()} gastaste <strong class="num">${fEur0(uv.real)}</strong> de materia prima, pero tus recetas y lo que vendiste dicen que deberían haber sido <strong class="num">${fEur0(uv.teo)}</strong>. Hay <strong class="t-baja num">${fEur0(uv.dif)}</strong> (${fPct(uv.pct)}) que se han ido sin vender: mermas sin apuntar, raciones más grandes, invitaciones o errores.`
        : `En ${nombreMes(uv.m).toLowerCase()} lo gastado en materia prima cuadra con lo vendido: la diferencia es de ${fEur0(uv.dif)} (${fPct(uv.pct)}). Buen control.`)
      : "Haz un recuento de inventario el día 1 de cada mes y aquí verás si se te va género sin darte cuenta.";
    const sugerido = (i, s) => num(i.min) > 0 && s < num(i.min) ? Math.ceil((num(i.min) * 2 - s) / (num(i.cantidad) || 1)) : 0;
    const filasStock = stock.filter(x => isFinite(x.s)).sort((a,b) => (a.s / (num(a.i.min) || 1)) - (b.s / (num(b.i.min) || 1))).map(({i, s}) => {
      const bajo = num(i.min) > 0 && s < num(i.min), paq = sugerido(i, s);
      return [esc(i.nombre) + `<span class="sub">${esc(prov(i.proveedor)?.nombre || "")}</span>`, `${fNum(Math.max(s, 0), 1)} ${i.unidad}`, num(i.min) ? `${fNum(num(i.min), 1)} ${i.unidad}` : "—",
        bajo ? UI.estado("alto", "Bajo mínimos") : s < num(i.min) * 1.5 ? UI.estado("medio", "Justo") : UI.estado("ok", "Bien"), paq ? `<strong>${paq}</strong> ${paq === 1 ? "paquete" : "paquetes"}` : "—", fEur(Math.max(s, 0) * costeUnit(i))];
    });
    let formR = "";
    const listaRec = recuento ? (recuento.parcial ? recuento.ids.map(ing).filter(Boolean) : D.ingredientes) : [];
    if (recuento) formR = UI.caja(`${recuento.parcial ? "Recuento rápido" : "Recuento completo"} del ${fFecha(recuento.fecha)}`, `<p class="caja-nota sin-m" style="margin-bottom:10px">${recuento.parcial ? "Solo los productos que más dinero mueven: cinco minutos cada semana y ves enseguida si algo se va." : "Cuenta lo que hay en cámara, almacén y barra. Hazlo el día 1 de cada mes."} Te proponemos lo que debería haber; corrige lo que no cuadre.</p>
      <div class="fcampo" style="max-width:220px;margin-bottom:12px"><label>Fecha del recuento</label><input class="campo" type="date" data-rec-fecha value="${recuento.fecha}"></div>
      <div class="scroll"><table class="tabla-demo"><thead><tr><th>Producto</th><th class="dcha">Debería haber</th><th class="dcha">Hay</th></tr></thead><tbody>
      ${listaRec.map(i => `<tr><td>${esc(i.nombre)}</td><td class="dcha num">${fNum(Math.max(stockTeorico(i), 0), 1)} ${i.unidad}</td><td class="dcha"><input class="campo campo-tabla dcha num" style="width:100px" data-rec="${i.id}" value="${ec(recuento.lineas[i.id])}" inputmode="decimal"> <span class="sub" style="display:inline">${i.unidad}</span></td></tr>`).join("")}
      </tbody></table></div><div class="form-pie"><button class="enlace-btn" type="button" data-accion="rec-cancelar">Cancelar</button>${UI.btn("Guardar recuento", "rec-guardar")}</div>`, {completo:true});
    // Pedidos: lo que hay que pedir, agrupado por proveedor
    const aPedir = {}; stock.forEach(({i, s}) => { const q = isFinite(s) ? sugerido(i, s) : 0; if (q) (aPedir[i.proveedor] ||= []).push({ing:i.id, paquetes:q}); });
    const yaPedido = pid => (D.pedidos || []).some(x => x.estado === "enviado" && x.proveedor === pid);
    const filasPed = Object.entries(aPedir).map(([pid, ls]) => [esc(prov(pid)?.nombre || "Sin proveedor"), ls.map(l => esc(ing(l.ing)?.nombre)).join(", "), yaPedido(pid) ? UI.estado("info", "Ya hay un pedido enviado") : "", `<button class="btn-sec btn-mini" type="button" data-accion="ped-preparar" data-id="${pid}">Preparar pedido</button>`]);
    let formP = "";
    if (pedidoBorr) { const pv = prov(pedidoBorr.proveedor);
      formP = UI.caja(`Pedido a ${esc(pv?.nombre || "proveedor")}`, `<div class="scroll"><table class="tabla-demo"><thead><tr><th>Producto</th><th>Formato</th><th class="dcha">Paquetes</th><th></th></tr></thead><tbody>${pedidoBorr.lineas.map((l, k) => { const i = ing(l.ing); return `<tr><td>${esc(i?.nombre)}</td><td class="sub">${i ? paqueteTxt(i) : ""}</td><td class="dcha"><input class="campo campo-tabla dcha num" style="width:80px" data-pedl="${k}" value="${ec(l.paquetes)}" inputmode="decimal"></td><td><button class="quitar" type="button" data-accion="ped-quitar" data-k="${k}" aria-label="Quitar">${ico("x")}</button></td></tr>`; }).join("")}</tbody></table></div>
        <div class="form-pie"><button class="enlace-btn" type="button" data-accion="ped-cancelar" style="margin-right:auto">Cancelar</button><button class="btn-sec btn-peq" type="button" data-accion="ped-copiar">${ico("copy")}Copiar texto</button>${UI.btn("Enviar por WhatsApp", "ped-enviar", {icono:"whatsapp"})}</div>
        <p class="caja-nota">${pv?.telefono ? `Se abre WhatsApp con el pedido escrito para ${esc(pv.telefono)}.` : "Pon el teléfono del proveedor en «Compras y proveedores» para que el pedido le llegue directo."} Al llegar la mercancía, carga el pedido en el albarán y verás si falta algo.</p>`, {completo:true}); }
    const peds = (D.pedidos || []).slice().sort((a,b) => b.fecha.localeCompare(a.fecha)).slice(0, 8);
    return UI.cabecera("Inventario", "Inventario y pedidos", `Stock calculado desde el último recuento de cada producto: suma lo que compras y resta lo que vendes según tus recetas. Pide a tus proveedores desde aquí.`, `${recuento ? "" : `${UI.btn("Recuento rápido", "rec-rapido", {icono:"timer"})}<button class="btn-sec btn-peq" type="button" data-accion="rec-nuevo">${ico("list-checks")}Recuento completo</button>`}<button class="btn-sec btn-peq" type="button" data-accion="exportar">${ico("download")}Exportar</button>`)
      + UI.pregunta("¿Se me está yendo género sin darme cuenta?", resp)
      + `<div class="kpis">${UI.kpi({etq:"Valor del almacén hoy", val:fEur0(valorHoy), per:"Calculado, a precio de compra"})}${UI.kpi({etq:"Último recuento", val:ult ? fEur0(valorRecuento(ult)) : "—", per:ult ? fFecha(ult.fecha) : "Sin recuentos"})}${UI.kpi({etq:"Merma oculta del último mes", val:uv ? fEur0(uv.dif) : "—", per:uv ? `${fPct(uv.pct)} sobre lo teórico` : "Necesita dos recuentos", mal:uv && uv.pct > .02})}${UI.kpi({etq:"Productos bajo mínimos", val:String(bajos.length), per:"Para pedir ya", mal:bajos.length > 0})}</div>`
      + `<div class="bloques">${formR}${formP}`
      + UI.caja("Qué pedir y a quién", UI.tabla([{t:"Proveedor"},{t:"Productos bajo mínimos"},{t:""},{t:""}], filasPed, {vacio:"No hace falta pedir nada: todo está por encima de su mínimo."}), {completo:true})
      + UI.caja("Stock y pedido sugerido", UI.tabla([{t:"Producto"},{t:"Stock calculado", num:true},{t:"Mínimo", num:true},{t:"Estado"},{t:"Pedir", num:true},{t:"Valor", num:true}], filasStock, {vacio:"Haz tu primer recuento para empezar a calcular el stock."}), {completo:true, nota:"Pedido sugerido: lo que falta para tener el doble del mínimo, en paquetes de tu proveedor."})
      + UI.caja("Consumo real frente a consumo según recetas", UI.tabla([{t:"Mes"},{t:"Inventario inicial", num:true},{t:"Compras", num:true},{t:"Inventario final", num:true},{t:"Consumo real", num:true},{t:"Según recetas", num:true},{t:"Diferencia", num:true}],
          vari.reverse().map(v => [mesAnio(v.m), fEur0(v.ini), fEur0(v.comp), fEur0(v.fin), fEur0(v.real), fEur0(v.teo), `<span class="${v.pct > .02 ? "t-baja" : ""}">${fEur0(v.dif)} (${fPct(v.pct)})</span>`]),
          {vacio:"Se necesitan recuentos el día 1 de dos meses seguidos."}), {completo:true, nota:"Consumo real = inventario inicial + compras − inventario final. Según recetas = lo que deberías haber gastado con lo que has vendido. La diferencia es género que se ha ido sin cobrarse."})
      + UI.caja("Pedidos enviados", UI.tabla([{t:"Fecha"},{t:"Proveedor"},{t:"Productos", num:true},{t:"Estado"}], peds.map(x => [fFecha(x.fecha), esc(prov(x.proveedor)?.nombre || "—"), x.lineas.length, x.estado === "recibido" ? UI.estado("ok", "Recibido") : UI.estado("medio", "Pendiente de llegar")]), {vacio:"Aún no has enviado pedidos desde el programa."}), {completo:true, nota:"Cuando llegue, apunta el albarán en «Compras» y carga el pedido: verás si falta algo."})
      + `</div>`;
  },
  acciones:{
    "rec-nuevo"(){ recuento = {fecha:hoy(), lineas:{}, parcial:false}; D.ingredientes.forEach(i => recuento.lineas[i.id] = Math.round(Math.max(stockTeorico(i) || 0, 0) * 10) / 10); pintar(); },
    "rec-rapido"(){ const ids = productosClave().map(i => i.id); recuento = {fecha:hoy(), lineas:{}, parcial:true, ids}; ids.forEach(id => recuento.lineas[id] = Math.round(Math.max(stockTeorico(ing(id)) || 0, 0) * 10) / 10); pintar(); },
    "ped-preparar"(el){ const pid = el.dataset.id; const stock = D.ingredientes.filter(i => i.proveedor === pid).map(i => ({i, s:stockTeorico(i)}));
      pedidoBorr = {proveedor:pid, lineas:stock.filter(({i, s}) => isFinite(s) && num(i.min) > 0 && s < num(i.min)).map(({i, s}) => ({ing:i.id, paquetes:Math.ceil((num(i.min) * 2 - s) / (num(i.cantidad) || 1))}))}; pintar(); },
    "ped-quitar"(el){ pedidoBorr.lineas.splice(+el.dataset.k, 1); pintar(); },
    "ped-cancelar"(){ pedidoBorr = null; pintar(); },
    async "ped-copiar"(){ const t = textoPedido(pedidoBorr); navigator.clipboard?.writeText(t).then(() => avisar("Pedido copiado. Pégalo en un mensaje o un email a tu proveedor."), () => prompt("Copia el pedido:", t)); },
    "ped-enviar"(){
      const ls = pedidoBorr.lineas.filter(l => num(l.paquetes) > 0); if (!ls.length) return avisar("El pedido está vacío.");
      const pv = prov(pedidoBorr.proveedor), tel = String(pv?.telefono || "").replace(/\D/g, ""), t = textoPedido(pedidoBorr);
      window.open(`https://wa.me/${tel ? (tel.length === 9 ? "34" + tel : tel) : ""}?text=${encodeURIComponent(t)}`, "_blank", "noopener");
      (D.pedidos ||= []).push({id:uid(), fecha:hoy(), proveedor:pedidoBorr.proveedor, estado:"enviado", lineas:ls.map(l => ({ing:l.ing, paquetes:num(l.paquetes)}))});
      pedidoBorr = null; guardar(); pintar();
    },
    "rec-cancelar"(){ recuento = null; pintar(); },
    async "rec-guardar"(){
      const ex = D.recuentos.find(r => r.fecha === recuento.fecha), lineas = Object.fromEntries(Object.entries(recuento.lineas).map(([k,v]) => [k, num(v)]));
      if (recuento.parcial && ex) Object.assign(ex.lineas, lineas);
      else {
        if (ex && !await confirmar(`Ya hay un recuento del ${fFecha(recuento.fecha)}. ¿Lo sustituimos?`)) return;
        D.recuentos = D.recuentos.filter(r => r.fecha !== recuento.fecha);
        D.recuentos.push({id:uid(), fecha:recuento.fecha, lineas, parcial:!!recuento.parcial});
      }
      recuento = null; guardar(); pintar();
    }
  },
  exportar(){
    csv([["Producto","Stock calculado","Unidad","Mínimo","Valor"], ...D.ingredientes.map(i => { const s = stockTeorico(i); return [i.nombre, isFinite(s) ? Math.max(s, 0) : 0, i.unidad, num(i.min), Math.max(s || 0, 0) * costeUnit(i)]; })], "inventario");
  }
};
document.addEventListener("input", e => { const el = e.target; if (recuento && el.dataset.rec) recuento.lineas[el.dataset.rec] = vn(el.value); });
document.addEventListener("change", e => { const el = e.target; if (recuento && el.dataset.recFecha !== undefined) recuento.fecha = el.value || hoy(); });
document.addEventListener("input", e => { const el = e.target; if (pedidoBorr && el.dataset.pedl) pedidoBorr.lineas[+el.dataset.pedl].paquetes = vn(el.value); });
