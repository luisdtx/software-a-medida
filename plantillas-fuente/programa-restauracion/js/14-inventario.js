/* ===== Inventario ===== */
let recuento = null;   // borrador de un recuento nuevo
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
    const filasStock = stock.filter(x => isFinite(x.s)).sort((a,b) => (a.s / (num(a.i.min) || 1)) - (b.s / (num(b.i.min) || 1))).map(({i, s}) => {
      const bajo = num(i.min) > 0 && s < num(i.min), paq = bajo ? Math.ceil((num(i.min) * 2 - s) / (num(i.cantidad) || 1)) : 0;
      return [esc(i.nombre) + `<span class="sub">${esc(prov(i.proveedor)?.nombre || "")}</span>`, `${fNum(Math.max(s, 0), 1)} ${i.unidad}`, num(i.min) ? `${fNum(num(i.min), 1)} ${i.unidad}` : "—",
        bajo ? UI.estado("alto", "Bajo mínimos") : s < num(i.min) * 1.5 ? UI.estado("medio", "Justo") : UI.estado("ok", "Bien"), paq ? `<strong>${paq}</strong> ${paq === 1 ? "paquete" : "paquetes"}` : "—", fEur(Math.max(s, 0) * costeUnit(i))];
    });
    let formR = "";
    if (recuento) formR = UI.caja(`Recuento del ${fFecha(recuento.fecha)}`, `<p class="caja-nota sin-m" style="margin-bottom:10px">Cuenta lo que hay en cámara, almacén y barra. Te proponemos lo que debería haber; corrige lo que no cuadre.</p>
      <div class="fcampo" style="max-width:220px;margin-bottom:12px"><label>Fecha del recuento</label><input class="campo" type="date" data-rec-fecha value="${recuento.fecha}"></div>
      <div class="scroll"><table class="tabla-demo"><thead><tr><th>Producto</th><th class="dcha">Debería haber</th><th class="dcha">Hay</th></tr></thead><tbody>
      ${D.ingredientes.map(i => `<tr><td>${esc(i.nombre)}</td><td class="dcha num">${fNum(Math.max(stockTeorico(i), 0), 1)} ${i.unidad}</td><td class="dcha"><input class="campo campo-tabla dcha num" style="width:100px" data-rec="${i.id}" value="${ec(recuento.lineas[i.id])}" inputmode="decimal"> <span class="sub" style="display:inline">${i.unidad}</span></td></tr>`).join("")}
      </tbody></table></div><div class="form-pie"><button class="enlace-btn" type="button" data-accion="rec-cancelar">Cancelar</button>${UI.btn("Guardar recuento", "rec-guardar")}</div>`, {completo:true});
    return UI.cabecera("Inventario", "Inventario y control de consumo", `Stock calculado desde el último recuento${ult ? ` (${fFecha(ult.fecha)})` : ""}: suma lo que compras y resta lo que vendes según tus recetas.`, `${recuento ? "" : UI.btn("Hacer recuento", "rec-nuevo", {icono:"list-checks"})}<button class="btn-sec btn-peq" type="button" data-accion="exportar">${ico("download")}Exportar</button>`)
      + UI.pregunta("¿Se me está yendo género sin darme cuenta?", resp)
      + `<div class="kpis">${UI.kpi({etq:"Valor del almacén hoy", val:fEur0(valorHoy), per:"Calculado, a precio de compra"})}${UI.kpi({etq:"Último recuento", val:ult ? fEur0(valorRecuento(ult)) : "—", per:ult ? fFecha(ult.fecha) : "Sin recuentos"})}${UI.kpi({etq:"Merma oculta del último mes", val:uv ? fEur0(uv.dif) : "—", per:uv ? `${fPct(uv.pct)} sobre lo teórico` : "Necesita dos recuentos", mal:uv && uv.pct > .02})}${UI.kpi({etq:"Productos bajo mínimos", val:String(bajos.length), per:"Para pedir ya", mal:bajos.length > 0})}</div>`
      + `<div class="bloques">${formR}`
      + UI.caja("Stock y pedido sugerido", UI.tabla([{t:"Producto"},{t:"Stock calculado", num:true},{t:"Mínimo", num:true},{t:"Estado"},{t:"Pedir", num:true},{t:"Valor", num:true}], filasStock, {vacio:"Haz tu primer recuento para empezar a calcular el stock."}), {completo:true, nota:"Pedido sugerido: lo que falta para tener el doble del mínimo, en paquetes de tu proveedor."})
      + UI.caja("Consumo real frente a consumo según recetas", UI.tabla([{t:"Mes"},{t:"Inventario inicial", num:true},{t:"Compras", num:true},{t:"Inventario final", num:true},{t:"Consumo real", num:true},{t:"Según recetas", num:true},{t:"Diferencia", num:true}],
          vari.reverse().map(v => [mesAnio(v.m), fEur0(v.ini), fEur0(v.comp), fEur0(v.fin), fEur0(v.real), fEur0(v.teo), `<span class="${v.pct > .02 ? "t-baja" : ""}">${fEur0(v.dif)} (${fPct(v.pct)})</span>`]),
          {vacio:"Se necesitan recuentos el día 1 de dos meses seguidos."}), {completo:true, nota:"Consumo real = inventario inicial + compras − inventario final. Según recetas = lo que deberías haber gastado con lo que has vendido. La diferencia es género que se ha ido sin cobrarse."})
      + `</div>`;
  },
  acciones:{
    "rec-nuevo"(){ recuento = {fecha:hoy(), lineas:{}}; D.ingredientes.forEach(i => recuento.lineas[i.id] = Math.round(Math.max(stockTeorico(i) || 0, 0) * 10) / 10); pintar(); },
    "rec-cancelar"(){ recuento = null; pintar(); },
    "rec-guardar"(){
      const ex = D.recuentos.find(r => r.fecha === recuento.fecha);
      if (ex && !confirm(`Ya hay un recuento del ${fFecha(recuento.fecha)}. ¿Lo sustituimos?`)) return;
      D.recuentos = D.recuentos.filter(r => r.fecha !== recuento.fecha);
      D.recuentos.push({id:uid(), fecha:recuento.fecha, lineas:Object.fromEntries(Object.entries(recuento.lineas).map(([k,v]) => [k, num(v)]))});
      recuento = null; guardar(); pintar();
    }
  },
  exportar(){
    csv([["Producto","Stock calculado","Unidad","Mínimo","Valor"], ...D.ingredientes.map(i => { const s = stockTeorico(i); return [i.nombre, isFinite(s) ? Math.max(s, 0) : 0, i.unidad, num(i.min), Math.max(s || 0, 0) * costeUnit(i)]; })], "inventario");
  }
};
document.addEventListener("input", e => { const el = e.target; if (recuento && el.dataset.rec) recuento.lineas[el.dataset.rec] = vn(el.value); });
document.addEventListener("change", e => { const el = e.target; if (recuento && el.dataset.recFecha !== undefined) recuento.fecha = el.value || hoy(); });
