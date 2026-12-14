/* ===== Tesorería ===== */
let horizonte = 30;
MOD.tesoreria = {
  render(){
    const T = D.tesoreria, t = tesoreria(horizonte), hoyS = hoy();
    const prox7 = t.movs.filter(x => x.importe < 0 && x.fecha <= sumaDias(hoyS, 7));
    const sinSaldo = String(T.saldo ?? "").trim() === "";
    const resp = sinSaldo ? `Pon abajo cuánto tienes hoy en el banco. Con eso, lo que prevés vender y lo que tienes que pagar, el programa te dice qué día vas a estar más justo de dinero en los próximos ${horizonte} días.` : `Hoy tienes <strong class="num">${fEur0(num(T.saldo))}</strong> en el banco. Con lo que prevés vender y lo que tienes que pagar, el punto más bajo de los próximos ${horizonte} días será el <strong>${fFechaLarga(t.min.fecha)}</strong>, con <strong class="num ${t.min.saldo < 0 ? "t-baja" : ""}">${fEur0(t.min.saldo)}</strong>, y acabarás con <strong class="num">${fEur0(t.final)}</strong>.${t.min.saldo < 0 ? " Te quedarías en negativo: adelanta cobros, aplaza algún pago o habla con tu banco antes de que pase." : t.min.saldo < 1500 ? " Vas justo: evita gastos extra esos días." : ""}`;
    const etq = t.filas.map(f => +f.fecha.slice(8, 10) === 1 || f === t.filas[0] ? `${+f.fecha.slice(8,10)} ${nombreMes(mesDe(f.fecha), true).toLowerCase()}` : String(+f.fecha.slice(8, 10)));
    const graf = G.linea({etq, series:[{nombre:"Saldo previsto", color:"#2D6FB0", vals:t.filas.map(f => f.saldo), area:true}], cadaEtq:Math.ceil(t.filas.length / 10), cero:true});
    // Pagos uno a uno; cobros y compras previstas agrupados por semana
    const grupos = {}, sueltos = [];
    t.movs.forEach(x => {
      if (x.tipo === "cobro" && x.concepto.startsWith("Cobros en sala") || x.tipo === "compraPrev") { const lunes = sumaDias(x.fecha, -diaSem(x.fecha)), desde = lunes < hoy() ? hoy() : lunes, k = `${x.tipo}|${lunes}`; (grupos[k] ||= {fecha:desde, concepto:x.tipo === "cobro" ? `Cobros en sala previstos, semana del ${fFecha(lunes)}` : `Compras a proveedores previstas, semana del ${fFecha(lunes)}`, importe:0, tipo:x.tipo}).importe += x.importe; }
      else sueltos.push(x);
    });
    const lista = [...sueltos, ...Object.values(grupos)].sort((a,b) => a.fecha.localeCompare(b.fecha) || a.importe - b.importe);
    const tipoTxt = {cobro:["ok","Cobro"], fijo:["info","Gasto fijo"], nomina:["medio","Nóminas"], proveedor:["info","Proveedor"], vencido:["alto","Vencido"], compraPrev:["info","Compras"], impuesto:["medio","Impuestos"], manual:["info","Otro"]};
    const movs = (T.movimientos || []).sort((a,b) => a.fecha.localeCompare(b.fecha));
    return UI.cabecera("Tesorería", "Tesorería y previsión de caja", "Cómo estará tu banco los próximos días, con lo que prevés vender y lo que tienes que pagar.", `<select class="campo campo-mes" data-ui="horizonte">${[30,60,90].map(n => `<option value="${n}" ${n === horizonte ? "selected" : ""}>Próximos ${n} días</option>`).join("")}</select>`)
      + UI.pregunta("¿Voy a tener dinero para pagarlo todo?", resp)
      + `<div class="kpis">${UI.kpi({etq:"Saldo hoy", val:fEur0(num(T.saldo)), per:"Lo que tienes en el banco"})}${UI.kpi({etq:"Saldo más bajo", val:fEur0(t.min.saldo), per:fFechaLarga(t.min.fecha), mal:!sinSaldo && t.min.saldo < 1000})}${UI.kpi({etq:`Saldo dentro de ${horizonte} días`, val:fEur0(t.final), per:"Previsión"})}${UI.kpi({etq:"Pagos de los próximos 7 días", val:fEur0(-sum(prox7, x => x.importe)), per:`${prox7.length} pagos`})}</div>`
      + `<div class="bloques">`
      + UI.caja("Saldo previsto día a día", graf, {completo:true, nota:`Incluye ventas previstas, liquidaciones de delivery (los lunes), gastos fijos en su día, nóminas, albaranes pendientes, compras previstas (a ${t.plazoMedio} días de media) y el IVA trimestral aproximado.`})
      + UI.caja("Tu saldo", `<div class="form-g" style="grid-template-columns:1fr 1fr">${UI.campo("Saldo en el banco hoy (€)", "tesoreria::saldo", T.saldo, {re:true})}<div class="fcampo"><label>Fecha del saldo</label><input class="campo" type="date" data-b="tesoreria::fecha" data-t="txt" data-r="1" value="${T.fecha || hoyS}"></div></div>
          <p class="caja-tit" style="margin-top:18px">Otros cobros y pagos que conozcas</p>
          ${UI.tabla([{t:"Fecha"},{t:"Concepto"},{t:"Importe (€)", num:true},{t:""}], movs.map(x => [`<input class="campo campo-tabla" type="date" data-b="tesoreria.movimientos:${x.id}:fecha" data-t="txt" data-r="1" value="${x.fecha}">`, `<input class="campo campo-tabla" style="min-width:160px" data-b="tesoreria.movimientos:${x.id}:concepto" data-t="txt" value="${esc(x.concepto)}">`, `<input class="campo campo-tabla dcha num" style="width:100px" data-b="tesoreria.movimientos:${x.id}:importe" data-t="num" data-r="1" value="${ec(x.importe)}">`, `<button class="quitar" type="button" data-accion="mov-borrar" data-id="${x.id}" aria-label="Quitar">${ico("x")}</button>`]), {vacio:"Ninguno. Añade aquí un préstamo, una devolución, una inversión…"})}
          <button class="btn-sec btn-peq" type="button" data-accion="mov-nuevo" style="margin-top:10px">${ico("plus")}Añadir cobro o pago</button>`, {nota:"Pagos en negativo (−180) y cobros en positivo."})
      + UI.caja("Próximos movimientos", UI.tabla([{t:"Fecha"},{t:"Concepto"},{t:"Tipo"},{t:"Importe", num:true}], lista.slice(0, 40).map(x => [fFecha(x.fecha), esc(x.concepto), UI.estado(...tipoTxt[x.tipo]), `<span class="${x.importe < 0 ? "" : "t-sube"}">${x.importe < 0 ? "−" : "+"}${fEur0(Math.abs(x.importe))}</span>`]), {vacio:"Sin movimientos previstos."}))
      + `</div>`;
  },
  ui(el){ if (el.dataset.ui === "horizonte") { horizonte = +el.value; pintar(); } },
  acciones:{
    "mov-nuevo"(){ (D.tesoreria.movimientos ||= []).push({id:uid(), fecha:sumaDias(hoy(), 7), concepto:"", importe:""}); guardar(); pintar(); },
    "mov-borrar"(el){ D.tesoreria.movimientos = D.tesoreria.movimientos.filter(x => x.id !== el.dataset.id); guardar(); pintar(); }
  }
};
