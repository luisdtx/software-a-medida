/* ===== Compras y proveedores ===== */
let albaran = null, comprasVista = "albaranes";
const nuevoAlbaran = () => ({fecha:hoy(), proveedor:D.proveedores[0]?.id || "", numero:"", lineas:[], pagada:false});
const estadoCompra = c => c.pagada ? ["ok","Pagada"] : c.vence < hoy() ? ["alto","Vencida"] : ["medio", `Vence ${fFecha(c.vence)}`];
function subidasPrecio(dias = 60){
  const desde = sumaDias(hoy(), -dias), out = [];
  D.ingredientes.forEach(i => {
    const h = [...(i.historial || [])].sort((a,b) => a.fecha.localeCompare(b.fecha));
    for (let k = 1; k < h.length; k++) if (h[k].fecha >= desde && num(h[k-1].precio) > 0) out.push({i, fecha:h[k].fecha, antes:num(h[k-1].precio), ahora:num(h[k].precio), cambio:num(h[k].precio) / num(h[k-1].precio) - 1});
  });
  return out.sort((a,b) => b.fecha.localeCompare(a.fecha));
}
MOD.compras = {
  render(){
    if (!albaran) albaran = nuevoAlbaran();
    const m = MES, cm = D.compras.filter(c => mesDe(c.fecha) === m).sort((a,b) => b.fecha.localeCompare(a.fecha));
    const tot = sum(cm, totalCompra), ventasN = sinIva(sum(ventasMes(m), totalV));
    const pend = D.compras.filter(c => !c.pagada), venc = pend.filter(c => c.vence < hoy());
    const tabs = `<div class="subnav">${[["albaranes","Albaranes"],["productos","Productos y precios"],["proveedores","Proveedores"]].map(([k,t]) => `<button type="button" class="subtab" aria-selected="${comprasVista === k}" data-accion="compras-vista" data-v="${k}">${t}</button>`).join("")}</div>`;
    let cuerpo = "";
    if (comprasVista === "albaranes") {
      const porProv = D.proveedores.map(p => ({etq:p.nombre, val:sum(cm.filter(c => c.proveedor === p.id), totalCompra)})).filter(x => x.val).sort((a,b) => b.val - a.val);
      porProv.forEach((x, i) => x.color = i === 0 ? "#F2540D" : "#D6CDBF");
      const sub = subidasPrecio(60);
      cuerpo = `<div class="bloques">`
        + UI.caja("Apuntar un albarán", this.formAlbaran(), {completo:true})
        + UI.caja("Subidas de precio de tus proveedores", UI.tabla([{t:"Producto"},{t:"Fecha"},{t:"Antes", num:true},{t:"Ahora", num:true},{t:"Cambio", num:true},{t:"Platos", num:true}],
            sub.map(x => [esc(x.i.nombre), fFecha(x.fecha), fEur(x.antes), fEur(x.ahora), `<span class="${x.cambio > 0 ? "t-baja" : "t-sube"}">${x.cambio > 0 ? "+" : "−"}${fPct(Math.abs(x.cambio))}</span>`, D.platos.filter(p => p.lineas.some(l => l.ing === x.i.id)).length]),
            {vacio:"Sin cambios de precio en los últimos 60 días."}), {nota:"Precio por paquete, sin IVA. Se detectan solas al apuntar los albaranes."})
        + UI.caja(`Gasto por proveedor en ${nombreMes(m).toLowerCase()}`, porProv.length ? G.barrasH(porProv) : `<p class="vacio-msg">Sin compras este mes.</p>`)
        + UI.caja(`Albaranes de ${nombreMes(m).toLowerCase()}`, UI.tabla([{t:"Fecha"},{t:"Proveedor"},{t:"Número"},{t:"Importe sin IVA", num:true},{t:"Estado"},{t:""}],
            cm.map(c => { const [n,t] = estadoCompra(c); return [fFecha(c.fecha), esc(prov(c.proveedor)?.nombre || "—"), esc(c.numero), fEur(totalCompra(c)), UI.estado(n, t),
              `<span class="acc-fila">${c.pagada ? "" : `<button class="btn-sec btn-mini" type="button" data-accion="pagar" data-id="${c.id}">Marcar pagada</button>`}<button class="quitar" type="button" data-accion="borrar-compra" data-id="${c.id}" aria-label="Borrar">${ico("x")}</button></span>`]; }),
            {vacio:"Sin albaranes este mes."}), {completo:true})
        + `</div>`;
    } else if (comprasVista === "productos") {
      const ops = D.proveedores.map(p => [p.id, p.nombre]);
      cuerpo = UI.caja("Productos que compras", `<div class="scroll"><table class="tabla-demo tabla-edit"><thead><tr><th>Producto</th><th>Proveedor</th><th>Se compra por</th><th class="dcha">Cantidad del paquete</th><th class="dcha">Precio del paquete (€)</th><th class="dcha">Merma (%)</th><th class="dcha">Coste real</th><th class="dcha">Stock mínimo</th><th></th></tr></thead><tbody>
        ${D.ingredientes.map(i => `<tr><td><input class="campo campo-tabla" style="min-width:180px" data-b="ingredientes:${i.id}:nombre" data-t="txt" value="${esc(i.nombre)}"></td>
          <td><select class="campo campo-tabla" data-b="ingredientes:${i.id}:proveedor" data-t="txt">${ops.map(([v,t]) => `<option value="${v}" ${v === i.proveedor ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></td>
          <td><select class="campo campo-tabla" data-b="ingredientes:${i.id}:unidad" data-t="txt">${Object.entries(UNI).map(([k,v]) => `<option value="${k}" ${k === i.unidad ? "selected" : ""}>${v.txt}</option>`).join("")}</select></td>
          <td><input class="campo campo-tabla dcha num" style="width:80px" data-b="ingredientes:${i.id}:cantidad" data-t="num" value="${ec(i.cantidad)}"></td>
          <td><input class="campo campo-tabla dcha num" style="width:90px" data-b="ingredientes:${i.id}:precio" data-t="num" data-hist="${i.id}" value="${ec2(i.precio)}"></td>
          <td><input class="campo campo-tabla dcha num" style="width:70px" data-b="ingredientes:${i.id}:merma" data-t="num" value="${ec(i.merma)}"></td>
          <td class="dcha num" data-real="${i.id}">${fEur(costeReal(i))}/${i.unidad}</td>
          <td><input class="campo campo-tabla dcha num" style="width:76px" data-b="ingredientes:${i.id}:min" data-t="num" value="${ec(i.min)}"></td>
          <td><button class="quitar" type="button" data-accion="borrar-ing" data-id="${i.id}" aria-label="Quitar">${ico("x")}</button></td></tr>`).join("")}
        </tbody></table></div><button class="btn-sec btn-peq" type="button" data-accion="nuevo-ing" style="margin-top:12px">${ico("plus")}Añadir producto</button>`,
        {nota:"Si cambias aquí un precio, se guarda en el histórico y se recalculan todos los platos. Lo normal es que se actualice solo al apuntar un albarán."});
    } else {
      cuerpo = UI.caja("Proveedores", `<div class="scroll"><table class="tabla-demo tabla-edit"><thead><tr><th>Proveedor</th><th>Qué te sirve</th><th class="dcha">Días para pagar</th><th class="dcha">Comprado en ${nombreMes(m).toLowerCase()}</th><th class="dcha">Pendiente de pago</th><th></th></tr></thead><tbody>
        ${D.proveedores.map(p => `<tr><td><input class="campo campo-tabla" style="min-width:200px" data-b="proveedores:${p.id}:nombre" data-t="txt" value="${esc(p.nombre)}"></td>
          <td><input class="campo campo-tabla" data-b="proveedores:${p.id}:categoria" data-t="txt" value="${esc(p.categoria)}"></td>
          <td><input class="campo campo-tabla dcha num" style="width:70px" data-b="proveedores:${p.id}:plazo" data-t="num" value="${ec(p.plazo)}"></td>
          <td class="dcha num">${fEur0(sum(cm.filter(c => c.proveedor === p.id), totalCompra))}</td><td class="dcha num">${fEur0(sum(pend.filter(c => c.proveedor === p.id), totalCompra))}</td>
          <td><button class="quitar" type="button" data-accion="borrar-prov" data-id="${p.id}" aria-label="Quitar">${ico("x")}</button></td></tr>`).join("")}
        </tbody></table></div><button class="btn-sec btn-peq" type="button" data-accion="nuevo-prov" style="margin-top:12px">${ico("plus")}Añadir proveedor</button>`);
    }
    return UI.cabecera("Compras y proveedores", "Compras y proveedores", "Cada albarán actualiza el precio de tus productos y el coste de tus platos. Si un proveedor sube un precio, lo ves al momento.", `${UI.mesSelect(m)}<button class="btn-sec btn-peq" type="button" data-accion="exportar">${ico("download")}Exportar</button>`)
      + `<div class="kpis">${UI.kpi({etq:"Compras del mes (sin IVA)", val:fEur0(tot), per:`${cm.length} albaranes`})}${UI.kpi({etq:"Compras sobre ventas", val:fPct(ventasN ? tot / ventasN : NaN), per:m === mesActual() ? "Hasta hoy: sube a principio de mes" : "Sin IVA"})}${UI.kpi({etq:"Pendiente de pagar", val:fEur0(sum(pend, totalCompra)), per:`${pend.length} albaranes`})}${UI.kpi({etq:"Vencido sin pagar", val:fEur0(sum(venc, totalCompra)), per:`${venc.length} albaranes`, mal:venc.length > 0})}</div>`
      + tabs + cuerpo;
  },
  formAlbaran(){
    const a = albaran, ingsProv = D.ingredientes.filter(i => !a.proveedor || i.proveedor === a.proveedor), otros = D.ingredientes.filter(i => a.proveedor && i.proveedor !== a.proveedor);
    const opsIng = sel => `<optgroup label="De este proveedor">${ingsProv.map(i => `<option value="${i.id}" ${i.id === sel ? "selected" : ""}>${esc(i.nombre)}</option>`).join("")}</optgroup>${otros.length ? `<optgroup label="Otros">${otros.map(i => `<option value="${i.id}" ${i.id === sel ? "selected" : ""}>${esc(i.nombre)}</option>`).join("")}</optgroup>` : ""}`;
    return `<div class="form-g">
      <div class="fcampo"><label>Proveedor</label><select class="campo" data-alb="proveedor">${D.proveedores.map(p => `<option value="${p.id}" ${p.id === a.proveedor ? "selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select></div>
      <div class="fcampo"><label>Fecha</label><input class="campo" type="date" data-alb="fecha" value="${a.fecha}"></div>
      <div class="fcampo"><label>Número de albarán o factura</label><input class="campo" data-alb="numero" value="${esc(a.numero)}" placeholder="Opcional"></div>
      <div class="fcampo"><label>¿Pagado ya?</label><select class="campo" data-alb="pagada"><option value="no" ${!a.pagada ? "selected" : ""}>No, a plazo</option><option value="si" ${a.pagada ? "selected" : ""}>Sí, al contado</option></select></div>
    </div>
    ${a.lineas.length ? `<div class="scroll" style="margin-top:12px"><table class="tabla-demo"><thead><tr><th>Producto</th><th class="dcha">Paquetes</th><th class="dcha">Precio del paquete (€)</th><th class="dcha">Importe</th><th></th></tr></thead><tbody>
      ${a.lineas.map((l, k) => { const i = ing(l.ing), antes = i ? num(i.precio) : 0, cambio = antes && num(l.precio) ? num(l.precio) / antes - 1 : 0; return `<tr><td><select class="campo campo-tabla" data-albl="${k}:ing">${opsIng(l.ing)}</select>${i ? `<span class="sub">Paquete de ${ec(i.cantidad)} ${UNI[i.unidad].txt}</span>` : ""}</td>
        <td><input class="campo campo-tabla dcha num" style="width:80px" data-albl="${k}:paquetes" value="${ec(l.paquetes)}" inputmode="decimal"></td>
        <td><input class="campo campo-tabla dcha num" style="width:100px" data-albl="${k}:precio" value="${ec2(l.precio)}" inputmode="decimal">${Math.abs(cambio) >= .005 ? `<span class="sub ${cambio > 0 ? "t-baja" : "t-sube"}">${cambio > 0 ? "Sube" : "Baja"} ${fPct(Math.abs(cambio))}</span>` : ""}</td>
        <td class="dcha num" data-albimp="${k}">${fEur(num(l.paquetes) * num(l.precio))}</td><td><button class="quitar" type="button" data-accion="alb-quitar" data-k="${k}" aria-label="Quitar">${ico("x")}</button></td></tr>`; }).join("")}
    </tbody></table></div>` : `<p class="vacio-msg" style="margin-top:12px">Añade los productos del albarán.</p>`}
    <div class="form-pie"><button class="btn-sec btn-peq" type="button" data-accion="alb-linea" style="margin-right:auto">${ico("plus")}Añadir producto</button><p id="alb-total" class="num">Total sin IVA: <strong>${fEur(sum(a.lineas, l => num(l.paquetes) * num(l.precio)))}</strong></p>${UI.btn("Guardar albarán", "alb-guardar")}</div>`;
  },
  refrescar(el){
    if (el?.dataset.hist) { const i = ing(el.dataset.hist); $(`[data-real="${i.id}"]`).textContent = `${fEur(costeReal(i))}/${i.unidad}`; }
  },
  acciones:{
    "compras-vista"(el){ comprasVista = el.dataset.v; pintar(); },
    "alb-linea"(){ const i = D.ingredientes.find(x => x.proveedor === albaran.proveedor) || D.ingredientes[0]; if (!i) return alert("Primero añade productos en “Productos y precios”."); albaran.lineas.push({ing:i.id, paquetes:"", precio:num(i.precio)}); pintar(); },
    "alb-quitar"(el){ albaran.lineas.splice(+el.dataset.k, 1); pintar(); },
    "alb-guardar"(){
      const ls = albaran.lineas.filter(l => num(l.paquetes) > 0);
      if (!albaran.proveedor || !ls.length) return alert("Elige el proveedor y añade al menos un producto con cantidad.");
      const pv = prov(albaran.proveedor), c = {id:uid(), fecha:albaran.fecha || hoy(), proveedor:albaran.proveedor, numero:albaran.numero || `A-${albaran.fecha.replace(/-/g,"").slice(2)}`, lineas:ls.map(l => ({id:uid(), ing:l.ing, paquetes:num(l.paquetes), precio:num(l.precio)})), pagada:!!albaran.pagada};
      c.vence = sumaDias(c.fecha, num(pv?.plazo)); D.compras.push(c);
      // Actualiza el precio de cada producto y guarda el cambio en el histórico
      c.lineas.forEach(l => { const i = ing(l.ing); if (i && Math.abs(num(i.precio) - l.precio) >= .005 && c.fecha >= (i.historial?.at(-1)?.fecha || "")) { (i.historial ||= []).push({fecha:c.fecha, precio:l.precio}); i.precio = l.precio; } });
      guardar(); albaran = nuevoAlbaran(); MES = mesDe(c.fecha); pintar();
    },
    "pagar"(el){ const c = porId(D.compras, el.dataset.id); c.pagada = true; guardar(); pintar(); },
    "borrar-compra"(el){ borrarDe("compras", el.dataset.id, "¿Borrar este albarán? No cambia los precios ya actualizados."); },
    "nuevo-ing"(){ D.ingredientes.push({id:uid(), nombre:"", unidad:"kg", cantidad:1, precio:"", merma:0, proveedor:D.proveedores[0]?.id || "", min:"", historial:[]}); guardar(); pintar(); },
    "borrar-ing"(el){ const u = D.platos.filter(p => p.lineas.some(l => l.ing === el.dataset.id)).length; if (u) return alert(`Este producto se usa en ${u} ${u === 1 ? "plato" : "platos"}. Quítalo antes de sus recetas.`); borrarDe("ingredientes", el.dataset.id, "¿Quitar este producto?"); },
    "nuevo-prov"(){ D.proveedores.push({id:uid(), nombre:"", categoria:"", plazo:30}); guardar(); pintar(); },
    "borrar-prov"(el){ if (D.ingredientes.some(i => i.proveedor === el.dataset.id) || D.compras.some(c => c.proveedor === el.dataset.id)) return alert("Este proveedor tiene productos o albaranes. Cámbialos de proveedor antes de borrarlo."); borrarDe("proveedores", el.dataset.id, "¿Quitar este proveedor?"); }
  },
  exportar(){
    csv([["Fecha","Proveedor","Número","Producto","Paquetes","Precio paquete","Importe","Pagada"], ...[...D.compras].sort((a,b) => a.fecha.localeCompare(b.fecha)).flatMap(c => c.lineas.map(l => [fFecha(c.fecha), prov(c.proveedor)?.nombre || "", c.numero, ing(l.ing)?.nombre || "", String(num(l.paquetes)), num(l.precio), num(l.paquetes) * num(l.precio), c.pagada ? "Sí" : "No"]))], "compras");
  }
};
/* Formulario de albarán (borrador fuera de los datos guardados) */
document.addEventListener("input", e => {
  const el = e.target; if (!albaran) return;
  if (el.dataset.albl) { const [k, campo] = el.dataset.albl.split(":"); if (campo === "ing") return; albaran.lineas[+k][campo] = vn(el.value); $(`[data-albimp="${k}"]`).textContent = fEur(num(albaran.lineas[+k].paquetes) * num(albaran.lineas[+k].precio)); $("#alb-total").innerHTML = `Total sin IVA: <strong>${fEur(sum(albaran.lineas, l => num(l.paquetes) * num(l.precio)))}</strong>`; }
  else if (el.dataset.alb === "numero") albaran.numero = el.value;
});
document.addEventListener("change", e => {
  const el = e.target; if (!albaran) return;
  if (el.dataset.alb && el.dataset.alb !== "numero") { albaran[el.dataset.alb] = el.dataset.alb === "pagada" ? el.value === "si" : el.value; if (el.dataset.alb === "proveedor") albaran.lineas = []; repintar(); }
  if (el.dataset.albl) { const [k, campo] = el.dataset.albl.split(":"); if (campo === "ing") { const i = ing(el.value); albaran.lineas[+k] = {ing:el.value, paquetes:albaran.lineas[+k].paquetes, precio:num(i?.precio)}; repintar(); } }
});
/* Si se cambia a mano el precio de un producto, se guarda en el histórico (al salir del campo) */
document.addEventListener("change", e => {
  const el = e.target; if (!el.dataset.hist || soloLectura) return;
  const i = ing(el.dataset.hist); if (!i) return;
  const ult = i.historial?.at(-1);
  if (!ult || Math.abs(num(ult.precio) - num(i.precio)) >= .005) { if (ult && ult.fecha === hoy()) ult.precio = num(i.precio); else (i.historial ||= []).push({fecha:hoy(), precio:num(i.precio)}); guardar(); }
});
