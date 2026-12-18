from comun import pagina, venta, guardar
from estilos_comunes import CSS as CSS_COMUN

VISTAS = r"""
  <section class="vista" data-vista="seva">
    <div class="bloque">
      <div class="destacado" id="hero" aria-live="polite"></div>
      <div class="kpis" id="kpis"></div>
      <div class="dos-col">
        <div>
          <h3 class="sub">Tus clientes, según cuándo vinieron por última vez</h3>
          <div class="barras" id="barras-estado"></div>
          <h3 class="sub">Quién vuelve, según la edad del coche</h3>
          <div class="barras" id="barras-edad"></div>
          <p class="nota" id="nota-edad"></p>
        </div>
        <div>
          <h3 class="sub">Por qué se van los que sabes</h3>
          <div class="barras" id="barras-motivo"></div>
          <p class="nota">Apunta el motivo cuando lo sepas (en «Recuperar» o en «Clientes»). Con unos cuantos verás si se van por precio, al concesionario o porque algo salió mal.</p>
          <div class="tarjeta" id="decision" style="margin-top:14px"></div>
        </div>
      </div>
      <p class="limite"><strong>Límite de la versión de prueba:</strong> la fecha de la última visita y lo que gasta cada cliente los apuntas tú. En tu programa a medida salen solos de las órdenes de trabajo, el aviso de revisión se manda solo y ves cada mes quién ha dejado de venir antes de perderlo. <a href="#" data-ir-link="automatico">Ver la versión a medida</a></p>
    </div>
  </section>

  <section class="vista" data-vista="recuperar" hidden>
    <div class="bloque">
      <div class="destacado" id="hero-rec" aria-live="polite"></div>
      <div class="cab-tabla"><h2>Llama primero a estos</h2><select class="campo" id="filtro-rec" style="max-width:260px"><option value="riesgo">En riesgo (aún estás a tiempo)</option><option value="perdido">Perdidos</option><option value="toca">Les toca la revisión pronto</option><option value="contactados">Ya contactados</option></select></div>
      <div class="scroll"><table class="tabla" style="min-width:1020px">
        <thead><tr><th>Cliente y coche</th><th>Última visita</th><th class="dcha">Te dejaba al año</th><th>Por qué no viene</th><th>Contacto</th><th></th></tr></thead>
        <tbody id="cuerpo-rec"></tbody></table></div>
      <p class="nota">Ordenados por lo que te dejaban al año: recuperar a uno de arriba vale más que a cinco de abajo. Escribe solo a clientes que te hayan dado su teléfono para avisarles de su coche.</p>
    </div>
  </section>

  <section class="vista" data-vista="clientes" hidden>
    <form class="bloque alta" id="f-cli" autocomplete="off">
      <h2>Añadir un cliente</h2>
      <p class="intro">Lo básico de cada cliente y su coche. Lo que gasta es lo que te ha pagado en total (sin IVA) desde que viene; si no lo sabes, pon una cifra aproximada.</p>
      <div class="grid-campos">
        <div><label for="c-nom">Cliente</label><input class="campo" id="c-nom" placeholder="Nombre"></div>
        <div><label for="c-tel">Teléfono</label><input class="campo" id="c-tel" inputmode="tel" placeholder="600 000 000"></div>
        <div><label for="c-mat">Matrícula</label><input class="campo" id="c-mat" placeholder="1234 ABC"></div>
        <div><label for="c-mod">Coche</label><input class="campo" id="c-mod" placeholder="Seat León 1.6 TDI"></div>
        <div><label for="c-anio">Año del coche</label><input class="campo dcha num" id="c-anio" inputmode="numeric" placeholder="2016"></div>
        <div><label for="c-pri">Primera visita</label><input class="campo" type="date" id="c-pri"></div>
        <div><label for="c-ult">Última visita</label><input class="campo" type="date" id="c-ult"></div>
        <div><label for="c-gasto">Te ha pagado en total (€)</label><input class="campo dcha num" id="c-gasto" inputmode="decimal" placeholder="0,00"></div>
      </div>
      <div class="alta-pie"><p id="c-msg" aria-live="polite"></p><button class="btn" type="submit">Añadir cliente</button></div>
    </form>
    <div class="bloque">
      <div class="cab-tabla"><h2>Tus clientes</h2><input class="campo" id="buscar" placeholder="Buscar cliente, matrícula, coche…" style="max-width:280px"></div>
      <div class="scroll"><table class="tabla" style="min-width:1120px">
        <thead><tr><th>Cliente</th><th>Teléfono</th><th>Matrícula y coche</th><th class="dcha">Año</th><th>Primera visita</th><th>Última visita</th><th class="dcha">Pagado en total (€)</th><th>Estado</th><th></th></tr></thead>
        <tbody id="cuerpo-cli"></tbody></table></div>
      <p class="nota" id="nota-cli"></p>
    </div>
  </section>

  <section class="vista" data-vista="ajustes" hidden>
    <div class="dos-col">
      <div class="bloque">
        <h2>Cuándo das a un cliente por perdido</h2>
        <div class="grid-campos" style="grid-template-columns:1fr">
          <div><label for="a-riesgo">En riesgo si no viene en</label><div class="campo-unidad"><input class="campo dcha num" id="a-riesgo" data-p="mesesRiesgo" inputmode="numeric"><span>meses</span></div></div>
          <div><label for="a-perdido">Perdido si no viene en</label><div class="campo-unidad"><input class="campo dcha num" id="a-perdido" data-p="mesesPerdido" inputmode="numeric"><span>meses</span></div></div>
          <div><label for="a-rev">La revisión toca cada</label><div class="campo-unidad"><input class="campo dcha num" id="a-rev" data-p="mesesRevision" inputmode="numeric"><span>meses</span></div></div>
        </div>
        <p class="nota">Un coche normal pasa por el taller al menos una vez al año (revisión, ITV, neumáticos). Si en 12 meses no ha venido, lo más probable es que esté yendo a otro sitio.</p>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>El mensaje de WhatsApp</h2>
        <div class="grid-campos" style="grid-template-columns:1fr">
          <div><label for="a-taller">Nombre de tu taller</label><input class="campo" id="a-taller" data-t="taller"></div>
          <div><label for="a-msg">Mensaje para los que no vuelven</label><textarea class="campo" id="a-msg" data-t="mensaje" rows="5"></textarea></div>
          <div><label for="a-msg2">Mensaje para los que les toca la revisión</label><textarea class="campo" id="a-msg2" data-t="mensajeRev" rows="4"></textarea></div>
        </div>
        <p class="nota">Las palabras entre llaves se cambian solas: {nombre}, {coche}, {matricula}, {taller} y {meses} (los meses que hace que no viene).</p>
      </div>
    </div>
  </section>
"""

JS = r"""
const MOTIVOS = ["","Precio","Se fue al concesionario","Cambió de coche","Se mudó","Algo salió mal","Otro"];
const T = {
  vistas: ["seva","recuperar","clientes","ajustes"],
  vistaImprimir: "seva",
  ejemplo(){
    let sem = 23; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const hace = d => { const f = new Date(); f.setDate(f.getDate() - Math.round(d)); return isoLocal(f); }, anioHoy = new Date().getFullYear();
    const NOM = ["Javier","Lucía","Carlos","Marta","Antonio","Elena","Pedro","Ana","Jorge","Pilar","Sergio","Rosa","Miguel","Carmen","David","Laura","Pablo","Isabel","Raúl","Teresa","Alberto","Silvia","Fernando","Cristina"];
    const APE = ["García","Martínez","López","Sánchez","Pérez","Gómez","Navarro","Ruiz","Lahoz","Gracia","Royo","Lafuente","Sanz","Pardo","Gil","Aznar","Bernal","Moreno"];
    const MOD = ["Seat León 1.6 TDI","Renault Clio 1.5 dCi","Peugeot 308 1.6 HDi","Volkswagen Golf 2.0 TDI","Citroën C4 Picasso","Ford Focus 1.0","Opel Astra 1.6","Toyota Auris híbrido","Dacia Sandero","Kia Sportage","Seat Ibiza 1.0 TSI","Nissan Qashqai 1.5 dCi"];
    const L = "BCDFGHJKLMNPRSTVWXYZ", clientes = [];
    for (let i = 0; i < 240; i++) {
      const anio = anioHoy - Math.floor(rnd() * 16), edad = anioHoy - anio;
      const desdeCoche = Math.max(60, (new Date() - new Date(anio, 2, 1)) / 864e5);
      const antig = Math.min(200 + rnd() * 2400, desdeCoche);                     // días desde la primera visita (nunca antes que el coche)
      /* Los coches jóvenes se van más al concesionario; los que gastan más vuelven más */
      const p = edad <= 4 ? .55 : edad <= 9 ? .78 : .7, sigue = rnd() < p || antig < 420;
      const ult = sigue ? rnd() * 330 : 365 + rnd() * Math.max(antig - 365, 60);
      const pri = Math.max(antig, ult + 30), anios = Math.max(1, (pri - ult) / 365 + 1);
      const gasto = Math.round((220 + rnd() * 520) * anios * (edad > 9 ? 1.25 : 1) / 10) * 10;
      const motivo = !sigue && rnd() < .45 ? (edad <= 4 ? (rnd() < .6 ? "Se fue al concesionario" : "Precio") : MOTIVOS[1 + Math.floor(rnd() * 6)]) : "";
      clientes.push({id:uid(), cliente:`${NOM[Math.floor(rnd() * NOM.length)]} ${APE[Math.floor(rnd() * APE.length)]}`, telefono:`6${String(Math.floor(rnd() * 1e8)).padStart(8, "0")}`,
        matricula:`${1000 + Math.floor(rnd() * 8999)} ${L[Math.floor(rnd() * 20)]}${L[Math.floor(rnd() * 20)]}${L[Math.floor(rnd() * 20)]}`, modelo:MOD[Math.floor(rnd() * MOD.length)], anio,
        primera:hace(pri), ultima:hace(ult), gasto, motivo, contactado:"", resultado:""});
    }
    clientes.slice(0, 6).filter(c => dias(c.ultima) > 365).forEach((c, i) => { c.contactado = hace(3 + i * 4); c.resultado = i % 3 === 0 ? "vuelve" : ""; });
    return {ejemplo:true, mesesRiesgo:12, mesesPerdido:18, mesesRevision:12, taller:"Talleres Ebro", clientes,
      mensaje:"Hola {nombre}, somos {taller}. Hace {meses} meses que no vemos tu {coche} y queríamos saber si todo va bien. Si quieres, te hacemos una revisión y te decimos si necesita algo. ¿Te va bien esta semana?",
      mensajeRev:"Hola {nombre}, somos {taller}. A tu {coche} ({matricula}) le toca la revisión. ¿Te reservamos un hueco esta semana?"};
  },
  vacio(){ const e = T.ejemplo(); return {ejemplo:false, mesesRiesgo:12, mesesPerdido:18, mesesRevision:12, taller:"", clientes:[], mensaje:e.mensaje, mensajeRev:e.mensajeRev}; },
  valido: d => d && Array.isArray(d.clientes),
  pintar: {},
};
const fFecha = f => f ? (([a,m,d]) => `${d}/${m}/${a.slice(2)}`)(f.split("-")) : "—";
const dias = f => f ? Math.round((new Date(hoy()) - new Date(f)) / 864e5) : Infinity;
const meses = f => Math.round(dias(f) / 30.4);
/* Lo que te deja un cliente al año: lo que ha pagado entre los años que ha venido */
const alAnio = c => num(c.gasto) / Math.max(1, (dias(c.primera) - dias(c.ultima)) / 365 + 1);
function estado(c){
  const m = dias(c.ultima) / 30.4;
  if (!c.ultima) return {k:"nuevo", txt:"Sin visitas"};
  if (m >= num(D.mesesPerdido)) return {k:"perdido", txt:"Perdido"};
  if (m >= num(D.mesesRiesgo)) return {k:"riesgo", txt:"En riesgo"};
  return {k:"activo", txt:"Viene"};
}
const tocaRev = c => { const m = dias(c.ultima) / 30.4, r = num(D.mesesRevision) || 12; return estado(c).k === "activo" && m >= r - 1; };
function msg(c, plantilla){
  return String(plantilla || "").replace(/\{nombre\}/g, (c.cliente || "").split(" ")[0]).replace(/\{coche\}/g, c.modelo || "coche").replace(/\{matricula\}/g, c.matricula || "")
    .replace(/\{taller\}/g, D.taller || "tu taller").replace(/\{meses\}/g, String(meses(c.ultima)));
}
const waLink = (tel, txt) => { let t = String(tel || "").replace(/\D/g, ""); if (t.length === 9) t = "34" + t; return t ? `https://wa.me/${t}?text=${encodeURIComponent(txt)}` : ""; };
const chipEstado = e => `<span class="chip ${e.k === "activo" ? "ok" : e.k === "riesgo" ? "justo" : "mal"}">${e.txt}</span>`;

T.pintar.seva = function(){
  const cs = D.clientes, h = $("#hero");
  if (!cs.length) { h.innerHTML = `<p class="frase">Añade tus clientes en «Clientes» y verás cuántos has dejado de ver y cuánto dinero es.</p>`; ["#kpis","#barras-estado","#barras-edad","#barras-motivo","#decision"].forEach(s => $(s).innerHTML = ""); $("#nota-edad").textContent = ""; return; }
  const G = {activo:[], riesgo:[], perdido:[]}; cs.forEach(c => { const k = estado(c).k; if (G[k]) G[k].push(c); });
  const suma = xs => xs.reduce((s,c) => s + alAnio(c), 0);
  const viejos = cs.filter(c => dias(c.primera) > 365), ret = viejos.length ? viejos.filter(c => dias(c.ultima) <= 365).length / viejos.length : NaN;
  h.innerHTML = `<p class="frase"><span class="num mal">${G.perdido.length}</span> clientes han dejado de venir. Te dejaban <span class="num mal">${fEur0(suma(G.perdido))}</span> al año.</p>
    <p class="frase-sub" style="margin:0">Y otros <strong>${G.riesgo.length}</strong> llevan más de ${fNum(num(D.mesesRiesgo), 0)} meses sin venir: <strong>${fEur0(suma(G.riesgo))}</strong> al año que aún estás a tiempo de no perder. Recuperar a un cliente que ya te conoce cuesta mucho menos que conseguir uno nuevo.</p>`;
  $("#kpis").innerHTML = `
    <div class="kpi ${ret < .7 ? "mal" : "ok"}"><span>Clientes que vuelven cada año</span><strong>${fPct(ret)}</strong><small>De los que ya venían hace un año</small></div>
    <div class="kpi"><span>Clientes que vienen</span><strong>${G.activo.length}</strong><small>${fEur0(suma(G.activo))} al año</small></div>
    <div class="kpi ${G.riesgo.length ? "mal" : ""}"><span>En riesgo</span><strong>${G.riesgo.length}</strong><small>Entre ${fNum(num(D.mesesRiesgo), 0)} y ${fNum(num(D.mesesPerdido), 0)} meses sin venir</small></div>
    <div class="kpi mal"><span>Perdidos</span><strong>${G.perdido.length}</strong><small>Más de ${fNum(num(D.mesesPerdido), 0)} meses</small></div>`;
  const B = [["Vienen (último año)", G.activo.length, "verde"], ["En riesgo", G.riesgo.length, "ambar"], ["Perdidos", G.perdido.length, ""]], mx = Math.max(...B.map(b => b[1]), 1);
  $("#barras-estado").innerHTML = B.map(([n, v, c]) => `<div class="fila"><span class="nom">${n}</span><div class="pista"><div class="relleno ${c}" style="width:${v / mx * 100}%"></div></div><span class="val num">${v}</span></div>`).join("");
  const anioHoy = new Date().getFullYear(), tramos = [["Coches de hasta 4 años", c => anioHoy - num(c.anio) <= 4], ["De 5 a 9 años", c => anioHoy - num(c.anio) >= 5 && anioHoy - num(c.anio) <= 9], ["De 10 años o más", c => anioHoy - num(c.anio) >= 10]];
  const rs = tramos.map(([n, f]) => { const xs = cs.filter(c => num(c.anio) && f(c)), v = xs.filter(c => estado(c).k === "activo").length; return [n, xs.length ? v / xs.length : NaN, xs.length]; });
  $("#barras-edad").innerHTML = rs.map(([n, r, k]) => `<div class="fila"><span class="nom">${n}</span><div class="pista"><div class="relleno ${r >= .7 ? "verde" : r >= .55 ? "ambar" : ""}" style="width:${isFinite(r) ? r * 100 : 0}%"></div></div><span class="val num">${fPct(r)}</span></div>`).join("");
  const peor = rs.filter(r => isFinite(r[1]) && r[2] >= 5).sort((a,b) => a[1] - b[1])[0];
  $("#nota-edad").textContent = peor ? `De cada 10 clientes con ${peor[0].toLowerCase()}, vuelven ${fNum(peor[1] * 10, 0)}. ${peor[0].includes("4") ? "Suelen irse al concesionario mientras dura la garantía. Explícaselo: en la UE, hacer el mantenimiento en un taller independiente no hace perder la garantía del fabricante si se siguen sus indicaciones y se usan recambios de calidad equivalente." : ""}` : "";
  const mot = {}; cs.filter(c => c.motivo && estado(c).k !== "activo").forEach(c => mot[c.motivo] = (mot[c.motivo] || 0) + 1);
  const ms = Object.entries(mot).sort((a,b) => b[1] - a[1]), mm = Math.max(...ms.map(m => m[1]), 1);
  $("#barras-motivo").innerHTML = ms.map(([n, v]) => `<div class="fila"><span class="nom">${esc(n)}</span><div class="pista"><div class="relleno" style="width:${v / mm * 100}%"></div></div><span class="val num">${v}</span></div>`).join("") || `<p class="vacio-msg">Aún no has apuntado ningún motivo.</p>`;
  const top = [...G.riesgo].sort((a,b) => alAnio(b) - alAnio(a)).slice(0, 10), contact = cs.filter(c => c.contactado), vuelven = contact.filter(c => c.resultado === "vuelve").length;
  $("#decision").innerHTML = `<h3>Esta semana, haz esto</h3><ol class="lista-dec">
    ${top.length ? `<li>Escribe a los <strong>${top.length} clientes en riesgo que más te dejaban</strong>: juntos son ${fEur0(suma(top))} al año. <a href="#" data-ir-link="recuperar">Ver la lista</a></li>` : ""}
    ${ms[0] ? `<li>El motivo que más se repite es <strong>${esc(ms[0][0].toLowerCase())}</strong>. ${ms[0][0] === "Precio" ? "Revisa si tus presupuestos se entienden: muchas veces no es el precio, es que el cliente no ve qué paga." : ms[0][0] === "Algo salió mal" ? "Llámales tú: un cliente que se va enfadado se lo cuenta a otros." : ""}</li>` : ""}
    ${contact.length ? `<li>De los ${contact.length} que has contactado, han vuelto <strong>${vuelven}</strong>. Apunta el resultado de cada llamada para saber si merece la pena.</li>` : ""}</ol>`;
};

let filtroRec = "riesgo";
T.pintar.recuperar = function(){
  $("#filtro-rec").value = filtroRec;
  const cs = D.clientes, est = c => estado(c).k;
  const xs = (filtroRec === "toca" ? cs.filter(tocaRev) : filtroRec === "contactados" ? cs.filter(c => c.contactado) : cs.filter(c => est(c) === filtroRec && !c.contactado)).sort((a,b) => alAnio(b) - alAnio(a));
  const tot = xs.reduce((s,c) => s + alAnio(c), 0);
  $("#hero-rec").innerHTML = filtroRec === "toca" ? `<p class="frase"><span class="num">${xs.length}</span> clientes tienen la revisión al caer.</p><p class="frase-sub" style="margin:0">Avísales antes de que se la haga otro: es la forma más fácil de no perderlos.</p>`
    : filtroRec === "contactados" ? `<p class="frase">Has contactado a <span class="num">${xs.length}</span> clientes. Han vuelto <span class="num ok">${xs.filter(c => c.resultado === "vuelve").length}</span>.</p>`
    : `<p class="frase">${xs.length} clientes ${filtroRec === "riesgo" ? "en riesgo" : "perdidos"} sin contactar: <span class="num ${filtroRec === "riesgo" ? "" : "mal"}">${fEur0(tot)}</span> al año.</p><p class="frase-sub" style="margin:0">Empieza por arriba. Un mensaje corto y personal funciona mejor que una oferta.</p>`;
  $("#cuerpo-rec").innerHTML = xs.slice(0, 60).map(c => { const link = waLink(c.telefono, msg(c, filtroRec === "toca" ? D.mensajeRev : D.mensaje));
    return `<tr><td><strong>${esc(c.cliente)}</strong><span class="nota" style="margin:2px 0 0;display:block">${esc(c.modelo)} · ${esc(c.matricula)}${num(c.anio) ? ` · ${c.anio}` : ""}</span></td>
      <td>${fFecha(c.ultima)}<span class="nota" style="margin:2px 0 0;display:block">Hace ${meses(c.ultima)} meses</span></td><td class="dcha num"><strong>${fEur0(alAnio(c))}</strong></td>
      <td><select class="campo" data-motivo="${c.id}" aria-label="Motivo">${MOTIVOS.map(m => `<option value="${m}" ${m === (c.motivo || "") ? "selected" : ""}>${m || "No lo sé"}</option>`).join("")}</select></td>
      <td>${c.contactado ? `<span class="chip ${c.resultado === "vuelve" ? "ok" : c.resultado === "no" ? "mal" : "justo"}">${c.resultado === "vuelve" ? "Vuelve" : c.resultado === "no" ? "No vuelve" : "Contactado"} · ${fFecha(c.contactado)}</span>` : "—"}</td>
      <td><div class="fila-acciones">${link ? `<a class="btn-mini" href="${link}" target="_blank" rel="noopener" data-contactar="${c.id}">WhatsApp</a>` : `<span class="nota" style="margin:0">Sin teléfono</span>`}
        ${c.contactado ? `<button class="btn-mini" type="button" data-res="${c.id}:vuelve">Ha vuelto</button><button class="btn-mini" type="button" data-res="${c.id}:no">No vuelve</button>` : `<button class="btn-mini" type="button" data-contactado="${c.id}">Ya le he llamado</button>`}</div></td></tr>`; }).join("")
    || `<tr><td colspan="6" class="vacio-msg">Nadie en esta lista.</td></tr>`;
};

T.pintar.clientes = function(){
  const q = ($("#buscar").value || "").toLowerCase();
  const xs = D.clientes.filter(c => !q || `${c.cliente} ${c.matricula} ${c.modelo} ${c.telefono}`.toLowerCase().includes(q)).sort((a,b) => (b.ultima || "").localeCompare(a.ultima || ""));
  $("#cuerpo-cli").innerHTML = xs.slice(0, 80).map(c => `<tr data-cli="${c.id}">
    <td><input class="campo" style="width:160px" data-f="cliente" value="${esc(c.cliente)}" aria-label="Cliente"></td><td><input class="campo" style="width:115px" data-f="telefono" value="${esc(c.telefono)}" aria-label="Teléfono"></td>
    <td><span class="ref-pieza"><input class="campo" style="width:100px" data-f="matricula" value="${esc(c.matricula)}" aria-label="Matrícula"><input class="campo" style="width:170px" data-f="modelo" value="${esc(c.modelo)}" aria-label="Coche"></span></td>
    <td class="dcha"><input class="campo s dcha num" data-f="anio" value="${enCampo(c.anio)}" inputmode="numeric" aria-label="Año"></td>
    <td><input class="campo" type="date" data-f="primera" value="${esc(c.primera || "")}" aria-label="Primera visita"></td><td><input class="campo" type="date" data-f="ultima" value="${esc(c.ultima || "")}" aria-label="Última visita"></td>
    <td class="dcha"><input class="campo s dcha num" data-f="gasto" value="${enCampo(c.gasto)}" inputmode="decimal" aria-label="Pagado en total"></td><td>${chipEstado(estado(c))}</td>
    <td><span class="fila-acciones"><button class="btn-mini" type="button" data-vino="${c.id}">Ha venido hoy</button><button class="quitar" type="button" data-quitar-cli="${c.id}" aria-label="Quitar">✕</button></span></td></tr>`).join("")
    || `<tr><td colspan="9" class="vacio-msg">${q ? "Nada coincide." : "Aún no has añadido clientes."}</td></tr>`;
  $("#nota-cli").textContent = xs.length > 80 ? `Se ven los 80 que vinieron más recientemente de ${xs.length}. Busca para encontrar el resto, o descárgalos con «Descargar para Excel».` : "";
};

T.pintar.ajustes = function(){
  ["mesesRiesgo","mesesPerdido","mesesRevision"].forEach(k => { $(`[data-p="${k}"]`).value = enCampo(D[k]); });
  ["taller","mensaje","mensajeRev"].forEach(k => { $(`[data-t="${k}"]`).value = D[k] || ""; });
};

T.init = function(){
  $("#f-cli").addEventListener("submit", e => {
    e.preventDefault();
    const v = id => $(id).value.trim(), c = {id:uid(), cliente:v("#c-nom"), telefono:v("#c-tel"), matricula:v("#c-mat").toUpperCase(), modelo:v("#c-mod"), anio:vacioONum(v("#c-anio")),
      primera:v("#c-pri") || v("#c-ult") || hoy(), ultima:v("#c-ult") || hoy(), gasto:vacioONum(v("#c-gasto")), motivo:"", contactado:"", resultado:""};
    if (!c.cliente && !c.matricula) { $("#c-msg").textContent = "Pon al menos el nombre o la matrícula."; return; }
    D.clientes.push(c); guardar(); ["#c-nom","#c-tel","#c-mat","#c-mod","#c-anio","#c-pri","#c-ult","#c-gasto"].forEach(s => $(s).value = ""); $("#c-msg").textContent = "Añadido."; T.pintar.clientes(); $("#c-nom").focus();
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "buscar") return T.pintar.clientes();
    if (el.dataset.p) { D[el.dataset.p] = vacioONum(el.value); guardar(); return; }
    if (el.dataset.t) { D[el.dataset.t] = el.value; guardar(); return; }
    const tr = el.closest("tr[data-cli]");
    if (tr && el.dataset.f && el.type !== "date") { const c = D.clientes.find(x => x.id === tr.dataset.cli); c[el.dataset.f] = ["anio","gasto"].includes(el.dataset.f) ? vacioONum(el.value) : el.value; guardar(); }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.id === "filtro-rec") { filtroRec = el.value; return T.pintar.recuperar(); }
    if (el.dataset.motivo) { D.clientes.find(c => c.id === el.dataset.motivo).motivo = el.value; guardar(); return; }
    const tr = el.closest("tr[data-cli]");
    if (tr && el.dataset.f) { const c = D.clientes.find(x => x.id === tr.dataset.cli); if (el.type === "date") c[el.dataset.f] = el.value; guardar(); T.pintar.clientes(); }
  });
  document.addEventListener("click", async e => {
    const a = e.target.closest("[data-contactar]");
    if (a) { const c = D.clientes.find(x => x.id === a.dataset.contactar); if (!c.contactado) { c.contactado = hoy(); guardar(); setTimeout(() => T.pintar.recuperar(), 300); } return; }
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.contactado) { D.clientes.find(c => c.id === t.dataset.contactado).contactado = hoy(); guardar(); T.pintar.recuperar(); }
    if (t.dataset.res) { const [id, r] = t.dataset.res.split(":"), c = D.clientes.find(x => x.id === id); c.resultado = r; if (r === "vuelve") { c.ultima = hoy(); c.motivo = ""; } guardar(); T.pintar.recuperar(); }
    if (t.dataset.vino) { const c = D.clientes.find(x => x.id === t.dataset.vino); c.ultima = hoy(); if (!c.primera) c.primera = hoy(); if (c.contactado && !c.resultado) c.resultado = "vuelve"; guardar(); T.pintar.clientes(); }
    if (t.dataset.quitarCli) { if (!(await confirmar("¿Quitar este cliente?"))) return; D.clientes = D.clientes.filter(c => c.id !== t.dataset.quitarCli); guardar(); T.pintar.clientes(); }
  });
};

T.exportarCSV = function(){
  csv([["Cliente","Teléfono","Matrícula","Coche","Año","Primera visita","Última visita","Pagado en total","Te deja al año","Estado","Motivo","Contactado","Resultado"],
    ...D.clientes.map(c => [c.cliente, c.telefono, c.matricula, c.modelo, num(c.anio) || "", fFecha(c.primera), fFecha(c.ultima), num(c.gasto), alAnio(c), estado(c).txt, c.motivo, fFecha(c.contactado), c.resultado === "vuelve" ? "Vuelve" : c.resultado === "no" ? "No vuelve" : ""])], CONFIG.archivo);
};
"""

CSS = CSS_COMUN + """
.relleno.ambar{background:var(--ambar)}.relleno.verde{background:var(--margen)}
.lista-dec{margin:0 0 4px;padding-left:20px}
.lista-dec li{margin-bottom:10px;line-height:1.45}
.lista-dec a{color:var(--tinta);text-decoration-color:var(--naranja);text-decoration-thickness:2px;font-weight:600}
.ref-pieza{display:flex;gap:6px}
#cuerpo-rec .chip,#cuerpo-cli .chip{white-space:nowrap}
textarea.campo{min-height:96px;resize:vertical;line-height:1.45}
#barras-estado .fila,#barras-edad .fila,#barras-motivo .fila{grid-template-columns:minmax(120px,200px) 1fr 70px}
@media (max-width:520px){#barras-estado .fila,#barras-edad .fila,#barras-motivo .fila{grid-template-columns:1fr 70px}}
"""

html = pagina(
    archivo="clientes-que-no-vuelven", app="tal-clientes", clave="sam-tal-clientes-v1", nombre_corto="Clientes que no vuelven",
    titulo="Clientes que no vuelven",
    descripcion="Cuántos clientes ha dejado de ver tu taller, cuánto dinero te dejaban al año, por qué se van y a quién escribir primero para recuperarlo. Plantilla gratuita de Software a Medida.",
    sector="talleres", slug_sector="talleres",
    pestanas=[("seva","Quién se te va"),("recuperar","Recuperar"),("clientes","Clientes"),("ajustes","Ajustes")],
    vistas_html=VISTAS, js=JS, css=CSS,
    venta_html=venta(
        "Esto es solo una prueba. Tu programa a medida no deja que se vayan",
        "La plantilla te enseña cuántos clientes has perdido y cuánto dinero son con lo que apuntas tú. Tu programa lo sabe solo por las órdenes de trabajo y avisa a cada cliente antes de que se vaya a otro taller.",
        ["La última visita y lo que gasta cada cliente los apuntas a mano.",
         "Te enteras de que un cliente se ha ido cuando ya lleva un año sin venir.",
         "Cada mensaje lo mandas tú, uno a uno.",
         "Un solo navegador; no lo ve nadie más del taller."],
        ["El historial de cada cliente y cada coche sale solo de las órdenes de trabajo.",
         "Aviso de revisión, ITV y neumáticos enviado solo en el momento justo.",
         "Lista mensual de clientes en riesgo, ordenada por lo que te dejan.",
         "Encuesta corta después de cada reparación para saber quién se va contento."],
        "citas en línea, neumáticos en depósito, valoraciones en Google…"),
)
guardar("talleres", "clientes-que-no-vuelven", html)
