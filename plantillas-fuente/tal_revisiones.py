from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="llamar">
    <div class="bloque">
      <div class="destacado" id="hero" aria-live="polite"></div>
      <div class="kpis" id="kpis"></div>
      <div class="cab-tabla"><h2>A quién avisar</h2><label class="periodo">Mirar los próximos <select class="campo" id="ventana"><option value="15">15 días</option><option value="30">30 días</option><option value="60">60 días</option></select></label></div>
      <div class="scroll"><table class="tabla" style="min-width:820px"><thead><tr><th>Vehículo</th><th>Cliente</th><th>Qué le toca</th><th>Cuándo</th><th>Aviso</th><th class="dcha"></th></tr></thead><tbody id="cuerpo-avisos"></tbody></table></div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> cada mensaje lo mandas tú, uno a uno, y la fecha de la última revisión la pones a mano. En tu programa a medida el historial sale solo de las órdenes de trabajo, los avisos se envían solos por WhatsApp o SMS cuando toca y el cliente pide cita respondiendo al mensaje. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="vehiculos" hidden>
    <div class="bloque">
      <div class="cab-tabla"><h2>Clientes y vehículos</h2><label class="periodo">Buscar <input class="campo" id="buscar" placeholder="Matrícula o nombre" style="width:190px"></label></div>
      <p class="intro">La última revisión, los kilómetros que hacía entonces y cada cuánto le toca. La plantilla calcula cuándo vuelve, por fecha o por kilómetros, lo que llegue antes.</p>
      <div class="scroll"><table class="tabla" style="min-width:1180px"><thead><tr><th>Matrícula</th><th>Modelo</th><th>Cliente</th><th>Teléfono</th><th>Última revisión</th><th class="dcha">Km entonces</th><th class="dcha">Km al año</th><th class="dcha">Cada (meses)</th><th class="dcha">Cada (km)</th><th>Próxima ITV</th><th></th></tr></thead><tbody id="cuerpo-veh"></tbody></table></div>
      <button class="btn-linea" id="nuevo-veh" type="button" style="margin-top:10px">+ Añadir vehículo</button>
    </div>
  </section>

  <section class="vista" data-vista="mensaje" hidden>
    <div class="dos-col">
      <div class="bloque">
        <h2>Tu mensaje</h2>
        <p class="intro">El texto que se abre en WhatsApp. Las palabras entre llaves se cambian solas.</p>
        <div class="grid-campos" style="grid-template-columns:1fr">
          <div><label for="taller">Nombre de tu taller</label><input class="campo" id="taller" data-p="taller"></div>
          <div><label for="texto">Mensaje</label><textarea class="campo" id="texto" data-p="mensaje" rows="6" style="width:100%;resize:vertical"></textarea></div>
          <div><label for="ticket">Lo que te deja de media una revisión (€)</label><input class="campo dcha num" id="ticket" data-p="ticket" inputmode="decimal"></div>
        </div>
        <p class="nota">Puedes usar {nombre}, {matricula}, {modelo}, {motivo} y {taller}. Escribe solo a clientes que te hayan dado su teléfono para avisarles: es lo que pide la protección de datos.</p>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>Así lo verá tu cliente</h2>
        <div class="burbuja" id="vista-msg"></div>
      </div>
    </div>
  </section>
"""

JS = r"""
const T = {
  vistas: ["llamar","vehiculos","mensaje"],
  vistaImprimir: "llamar",
  ejemplo(){
    const d = n => { const f = new Date(); f.setDate(f.getDate() + n); return isoLocal(f); };
    const V = (matricula, modelo, cliente, telefono, hace, kmUlt, kmAnio, itvDias, avisado = "") => ({id:uid(), matricula, modelo, cliente, telefono, ultRev:d(-hace), kmUlt, kmAnio, cadaMeses:12, cadaKm:15000, itv:itvDias == null ? "" : d(itvDias), avisado:avisado ? d(-avisado) : ""});
    return {ejemplo:true, taller:"Taller Ejemplo", ticket:140, ventana:"30",
      mensaje:"Hola {nombre}, te escribimos de {taller}. A tu {modelo} ({matricula}) le toca {motivo}. ¿Te reservamos un hueco? Responde a este mensaje y te damos cita.",
      vehiculos:[
        V("4821 KLM","Seat León 1.6 TDI","Pilar Gómez","600111222",350,84200,16000,120),
        V("2290 JDF","Renault Clio 1.5 dCi","Carlos Sanz","600222333",300,121000,16000,9),
        V("5512 LMN","Volkswagen Golf 2.0 TDI","María López","600333444",380,64000,14000,200,6),
        V("1144 KZX","Citroën C4 1.6 HDi","Ana Ruiz","600444555",250,98000,20000,60),
        V("3376 JPL","Toyota Corolla híbrido","Javier Pérez","600555666",330,45000,12000,25),
        V("6620 FVB","Peugeot 308 1.2","Rosa Marín","600666777",120,37000,11000,300),
        V("7731 KJN","Ford Focus 1.0 EcoBoost","Silvia Romero","600777888",400,72000,13000,null),
        V("9024 FMS","Opel Astra 1.6 CDTi","Andrés Vela","600888999",140,150000,35000,140),
        V("5560 JRT","Kia Sportage 1.6","Lucía Moreno","600999000",355,52000,15000,21),
        V("2201 HDR","Dacia Sandero 1.0","Óscar Ferrer","611000111",90,23000,9000,400),
        V("8812 LCX","BMW Serie 1 118d","Nuria Blasco","611111222",345,88000,17000,170),
        V("4472 GNP","Hyundai Tucson 1.6 CRDi","Raquel Soler","611222333",60,41000,18000,250),
        V("6634 KDT","Fiat Ducato (furgoneta)","Fernando Gil","611333444",110,210000,45000,12),
        V("3110 HKL","Skoda Octavia 2.0 TDI","Marta Pina","611444555",370,133000,18000,90,20)]};
  },
  vacio(){ return {ejemplo:false, taller:"", ticket:"", ventana:"30", mensaje:"Hola {nombre}, te escribimos de {taller}. A tu {modelo} ({matricula}) le toca {motivo}. ¿Te reservamos un hueco? Responde a este mensaje y te damos cita.", vehiculos:[]}; },
  valido: d => d && Array.isArray(d.vehiculos),
  pintar: {},
};
const deIso = s => { const [a,m,d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
const sumaDias = (s, n) => { const f = deIso(s); f.setDate(f.getDate() + n); return isoLocal(f); };
const sumaMeses = (s, n) => { const f = deIso(s), d = f.getDate(); f.setDate(1); f.setMonth(f.getMonth() + n); const ult = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(); f.setDate(Math.min(d, ult)); return isoLocal(f); };
const dias = (a, b) => Math.round((deIso(b) - deIso(a)) / 864e5);
const fFecha = f => f ? (([a,m,d]) => `${d}/${m}/${a.slice(2)}`)(f.split("-")) : "—";
function proxima(v){
  if (!v.ultRev) return null;
  const porFecha = num(v.cadaMeses) > 0 ? sumaMeses(v.ultRev, num(v.cadaMeses)) : null;
  const porKm = num(v.cadaKm) > 0 && num(v.kmAnio) > 0 ? sumaDias(v.ultRev, Math.round(num(v.cadaKm) / num(v.kmAnio) * 365)) : null;
  const f = [porFecha, porKm].filter(Boolean).sort()[0];
  return f ? {fecha:f, motivo: f === porKm && porKm !== porFecha ? "km" : "fecha"} : null;
}
const kmHoy = v => num(v.kmUlt) + (v.ultRev ? Math.max(dias(v.ultRev, hoy()), 0) / 365 * num(v.kmAnio) : 0);
function avisos(){
  const h = hoy(), lim = sumaDias(h, num(D.ventana) || 30), out = [];
  D.vehiculos.forEach(v => {
    const p = proxima(v);
    if (p && p.fecha <= lim) out.push({v, tipo:"rev", fecha:p.fecha, que: p.motivo === "km" ? `la revisión (rondará los ${fNum(Math.round((num(v.kmUlt) + num(v.cadaKm)) / 1000) * 1000, 0)} km)` : "la revisión anual"});
    if (v.itv && v.itv <= lim) out.push({v, tipo:"itv", fecha:v.itv, que:"pasar la ITV"});
  });
  return out.sort((a,b) => a.fecha.localeCompare(b.fecha));
}
function textoMsg(v, motivo){
  return String(D.mensaje || "").replace(/\{nombre\}/g, (v.cliente || "").split(" ")[0]).replace(/\{matricula\}/g, v.matricula || "").replace(/\{modelo\}/g, v.modelo || "coche")
    .replace(/\{motivo\}/g, motivo).replace(/\{taller\}/g, D.taller || "tu taller");
}
const waLink = (tel, txt) => { let t = String(tel || "").replace(/\D/g, ""); if (t.length === 9) t = "34" + t; return t ? `https://wa.me/${t}?text=${encodeURIComponent(txt)}` : ""; };

T.pintar.llamar = function(){
  $("#ventana").value = D.ventana || "30";
  const xs = avisos(), h = hoy(), vencidas = xs.filter(x => x.fecha < h), pend = xs.filter(x => !x.v.avisado || x.v.avisado < sumaDias(h, -30));
  const revs = xs.filter(x => x.tipo === "rev").length;
  $("#hero").innerHTML = !D.vehiculos.length ? `<p class="frase">Añade tus clientes y sus coches en “Clientes y vehículos”.</p>`
    : xs.length ? `<p class="frase"><span class="num">${xs.length}</span> ${xs.length === 1 ? "coche tiene" : "coches tienen"} algo pendiente en los próximos ${D.ventana} días.</p>
      <p class="frase-sub" style="margin:0">${revs && num(D.ticket) ? `Si vienen a la revisión, son unos <strong>${fEur0(revs * num(D.ticket))}</strong> de trabajo. ` : ""}${pend.length ? `Te quedan <strong>${pend.length}</strong> por avisar.` : "Ya los has avisado a todos."}</p>`
    : `<p class="frase">Nadie tiene nada pendiente en los próximos ${D.ventana} días.</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi"><span>Revisiones que tocan</span><strong>${revs}</strong><small>En los próximos ${D.ventana} días</small></div>
    <div class="kpi"><span>ITV que vencen</span><strong>${xs.filter(x => x.tipo === "itv").length}</strong><small>Ofréceles pasarla por ellos</small></div>
    <div class="kpi ${vencidas.length ? "mal" : ""}"><span>Ya pasadas de fecha</span><strong>${vencidas.length}</strong><small>Sin venir al taller</small></div>
    <div class="kpi ${pend.length ? "" : "ok"}"><span>Por avisar</span><strong>${pend.length}</strong><small>${xs.length - pend.length} ya avisados</small></div>`;
  $("#cuerpo-avisos").innerHTML = xs.map(x => { const v = x.v, dd = dias(h, x.fecha), link = waLink(v.telefono, textoMsg(v, x.que));
    const cuando = dd < 0 ? `<span class="chip mal">Hace ${-dd} días</span>` : dd === 0 ? `<span class="chip justo">Hoy</span>` : `<span class="chip ${dd <= 7 ? "justo" : "ok"}">En ${dd} días</span>`;
    return `<tr><td><strong>${esc(v.matricula)}</strong><br><span class="nota" style="margin:0">${esc(v.modelo)} · unos ${fNum(Math.round(kmHoy(v) / 1000) * 1000, 0)} km</span></td>
      <td>${esc(v.cliente)}<br><span class="nota" style="margin:0">${esc(v.telefono)}</span></td><td>${x.tipo === "itv" ? "ITV" : "Revisión"}<br><span class="nota" style="margin:0">${fFecha(x.fecha)}</span></td><td>${cuando}</td>
      <td>${v.avisado ? `<span class="chip ok">Avisado el ${fFecha(v.avisado)}</span>` : "—"}</td>
      <td><div class="fila-acciones">${link ? `<a class="btn-mini" href="${link}" target="_blank" rel="noopener" data-avisar="${v.id}">WhatsApp</a>` : `<span class="nota" style="margin:0">Sin teléfono</span>`}
        <button class="btn-mini" type="button" data-avisado="${v.id}">Marcar avisado</button>${x.tipo === "rev" ? `<button class="btn-mini" type="button" data-vino="${v.id}">Ya ha venido</button>` : `<button class="btn-mini" type="button" data-itv="${v.id}">ITV pasada</button>`}</div></td></tr>`; }).join("")
    || `<tr><td colspan="6" class="vacio-msg">Nada pendiente en este plazo.</td></tr>`;
};

T.pintar.vehiculos = function(){
  const q = ($("#buscar").value || "").toLowerCase();
  const xs = D.vehiculos.filter(v => !q || `${v.matricula} ${v.cliente} ${v.modelo}`.toLowerCase().includes(q));
  $("#cuerpo-veh").innerHTML = xs.map(v => `<tr data-veh="${v.id}">
    <td><input class="campo" style="width:105px" data-f="matricula" value="${esc(v.matricula)}" aria-label="Matrícula"></td>
    <td><input class="campo" style="width:170px" data-f="modelo" value="${esc(v.modelo)}" aria-label="Modelo"></td>
    <td><input class="campo" style="width:140px" data-f="cliente" value="${esc(v.cliente)}" aria-label="Cliente"></td>
    <td><input class="campo" style="width:115px" data-f="telefono" value="${esc(v.telefono)}" inputmode="tel" aria-label="Teléfono"></td>
    <td><input class="campo" type="date" data-f="ultRev" value="${esc(v.ultRev)}" aria-label="Última revisión"></td>
    <td class="dcha"><input class="campo s dcha num" style="width:90px" data-f="kmUlt" inputmode="numeric" value="${enCampo(v.kmUlt)}" aria-label="Km en la última revisión"></td>
    <td class="dcha"><input class="campo s dcha num" style="width:80px" data-f="kmAnio" inputmode="numeric" value="${enCampo(v.kmAnio)}" aria-label="Km al año"></td>
    <td class="dcha"><input class="campo s dcha num" style="width:56px" data-f="cadaMeses" inputmode="numeric" value="${enCampo(v.cadaMeses)}" aria-label="Cada cuántos meses"></td>
    <td class="dcha"><input class="campo s dcha num" style="width:80px" data-f="cadaKm" inputmode="numeric" value="${enCampo(v.cadaKm)}" aria-label="Cada cuántos km"></td>
    <td><input class="campo" type="date" data-f="itv" value="${esc(v.itv)}" aria-label="Próxima ITV"></td>
    <td><button class="quitar" type="button" data-quitar-veh="${v.id}" aria-label="Quitar vehículo">✕</button></td></tr>`).join("")
    || `<tr><td colspan="11" class="vacio-msg">${q ? "Nada coincide con la búsqueda." : "Sin vehículos todavía."}</td></tr>`;
};

T.pintar.mensaje = function(){
  ["taller","mensaje","ticket"].forEach(k => { const el = $(`[data-p="${k}"]`); el.value = k === "ticket" ? enCampo(D[k]) : (D[k] || ""); });
  vistaMsg();
};
function vistaMsg(){
  const v = D.vehiculos[0] || {cliente:"Pilar Gómez", matricula:"1234 ABC", modelo:"Seat León"};
  $("#vista-msg").textContent = textoMsg(v, "la revisión anual");
}

T.init = function(){
  document.addEventListener("click", e => {
    const t = e.target.closest("button, a"); if (!t) return;
    const veh = id => D.vehiculos.find(v => v.id === id);
    if (t.dataset.avisar) { veh(t.dataset.avisar).avisado = hoy(); guardar(); setTimeout(T.pintar.llamar, 300); }
    if (t.dataset.avisado) { veh(t.dataset.avisado).avisado = hoy(); guardar(); T.pintar.llamar(); }
    if (t.dataset.vino) { const v = veh(t.dataset.vino), km = prompt(`¿Cuántos km tiene ahora el ${v.modelo || v.matricula}?`, String(Math.round(kmHoy(v))));
      if (km === null) return; v.kmUlt = num(km) || Math.round(kmHoy(v)); v.ultRev = hoy(); v.avisado = ""; guardar(); T.pintar.llamar(); }
    if (t.dataset.itv) { const v = veh(t.dataset.itv), f = prompt("Fecha de la próxima ITV (dd/mm/aaaa). Déjalo vacío si no la sabes:", ""); if (f === null) return;
      const m = f.match(/(\d{1,2})\D(\d{1,2})\D(\d{2,4})/); v.itv = m ? `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}` : ""; guardar(); T.pintar.llamar(); }
    if (t.id === "nuevo-veh") { D.vehiculos.unshift({id:uid(), matricula:"", modelo:"", cliente:"", telefono:"", ultRev:hoy(), kmUlt:"", kmAnio:15000, cadaMeses:12, cadaKm:15000, itv:"", avisado:""}); $("#buscar").value = ""; guardar(); T.pintar.vehiculos(); $("#cuerpo-veh input[data-f=matricula]")?.focus(); }
    if (t.dataset.quitarVeh) { if (!confirm("¿Quitar este vehículo?")) return; D.vehiculos = D.vehiculos.filter(v => v.id !== t.dataset.quitarVeh); guardar(); T.pintar.vehiculos(); }
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "buscar") return T.pintar.vehiculos();
    if (el.dataset.p) { D[el.dataset.p] = el.dataset.p === "ticket" ? vacioONum(el.value) : el.value; guardar(); vistaMsg(); return; }
    const tr = el.closest("tr[data-veh]");
    if (tr && el.dataset.f) { const v = D.vehiculos.find(x => x.id === tr.dataset.veh); v[el.dataset.f] = ["kmUlt","kmAnio","cadaMeses","cadaKm"].includes(el.dataset.f) ? vacioONum(el.value) : (el.dataset.f === "matricula" ? el.value.toUpperCase() : el.value); guardar(); }
  });
  document.addEventListener("change", e => { if (e.target.id === "ventana") { D.ventana = e.target.value; guardar(); T.pintar.llamar(); } });
};

T.exportarCSV = function(){
  csv([["Matrícula","Modelo","Cliente","Teléfono","Última revisión","Km entonces","Km al año","Próxima revisión","Próxima ITV","Avisado"],
    ...D.vehiculos.map(v => [v.matricula, v.modelo, v.cliente, v.telefono, fFecha(v.ultRev), num(v.kmUlt), num(v.kmAnio), fFecha(proxima(v)?.fecha), fFecha(v.itv), fFecha(v.avisado)])], CONFIG.archivo);
};
"""

CSS = CSS_COMUN + """
.burbuja{background:#DCF8C6;border-radius:12px 12px 12px 4px;padding:12px 14px;max-width:420px;white-space:pre-wrap;line-height:1.45;color:#1E1B18}
"""

html = pagina(
    archivo="proximas-revisiones", app="tal-revisiones", clave="sam-tal-revisiones-v1", nombre_corto="Aviso de próximas revisiones",
    titulo="Aviso de próximas revisiones",
    descripcion="Saca la lista de clientes a los que les toca revisión o ITV y avísales por WhatsApp con un clic. Plantilla gratuita de Software a Medida.",
    sector="talleres", slug_sector="talleres",
    pestanas=[("llamar","A quién avisar"),("vehiculos","Clientes y vehículos"),("mensaje","Tu mensaje")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida avisa a tus clientes solo",
        "La plantilla te dice a quién llamar si mantienes al día la lista. Tu programa la saca de las órdenes de trabajo y manda el aviso solo cuando toca, para que los coches vuelvan a tu taller y no al de la marca.",
        ["La última revisión y los km los pones a mano.",
         "Cada mensaje lo mandas tú, uno a uno.",
         "No sabe si el cliente ha pedido cita después.",
         "Un solo navegador; recepción no lo ve."],
        ["Historial de cada coche sacado de sus órdenes de trabajo.",
         "Avisos automáticos por WhatsApp o SMS cuando toca la revisión o la ITV.",
         "El cliente pide cita respondiendo y entra en tu agenda.",
         "Informe de cuántos clientes vuelven y cuántos se pierden."],
        "recordatorio de cambio de neumáticos, campañas de aire acondicionado o de invierno, valoraciones en Google…"),
)
guardar("talleres", "proximas-revisiones", html)
