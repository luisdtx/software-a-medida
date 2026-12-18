/* ===== Datos: constantes, empresa vacía y empresa de ejemplo ===== */
const VERSION = 1;
let D = null;

const TIPOS_OBRA = ["Reforma integral","Reforma parcial","Obra nueva","Rehabilitación","Obra pública","Local comercial","Mantenimiento"];
const ESTADOS_OBRA = [["preparacion","En preparación"],["curso","En curso"],["parada","Parada"],["terminada","Terminada"],["cerrada","Cerrada"]];
const TIPOS_CLIENTE = [["particular","Particular"],["comunidad","Comunidad de propietarios"],["empresa","Empresa"],["publica","Administración pública"]];
const TIPOS_COSTE = [["mat","Materiales"],["sub","Subcontrata"],["maq","Maquinaria y alquileres"],["otros","Otros gastos de obra"]];
const NATURALEZAS = [["mo","Mano de obra"],["mat","Materiales"],["sub","Subcontratas"],["maq","Maquinaria"],["otros","Otros"]];
const ESTADOS_PRESU = [["borrador","Borrador"],["enviado","Enviado"],["aceptado","Aceptado"],["rechazado","Rechazado"]];
const ESTADOS_EXTRA = [["pendiente","Pendiente de aprobar"],["aprobado","Aprobado"],["facturado","Facturado"],["rechazado","Rechazado"]];
const IVAS = [["21","21 %"],["10","10 % (reducido)"],["4","4 %"],["0","Sin IVA (inversión del sujeto pasivo)"]];
const ORIGENES_BASE = ["Cliente que repite","Recomendación","Web o Google","Redes sociales","Arquitecto o promotor","Licitación","Otro"];
const MOTIVOS_BASE = ["Precio","Plazo","Confianza","No se hizo la obra","Otro"];
const DOCS_OBRA_BASE = [["licencia","Licencia o comunicación de obra"],["contrato","Contrato firmado con el cliente"],["seguro","Seguro de la obra"],["plan","Plan de seguridad y salud"],["apertura","Apertura del centro de trabajo"],["libro","Libro de subcontratación"],["acta","Acta de replanteo o de inicio"]];
const CAPITULOS_BASE = ["Actuaciones previas y demoliciones","Movimiento de tierras","Cimentación y estructura","Albañilería","Cubiertas","Fontanería y saneamiento","Electricidad","Climatización","Alicatados y solados","Carpintería","Pintura","Fachadas","Urbanización","Gestión de residuos","Seguridad y salud"];

/* Módulos: el cliente decide cuáles ve (Ajustes → Módulos). Los perfiles son un punto de partida. */
const MODULOS = [
  ["obras","Obras","El corazón: presupuesto frente a coste real, avance, extras y cobros de cada obra."],
  ["presupuestos","Presupuestos y banco de precios","Presupuestos por capítulos con su coste descompuesto, importación desde Presto o Arquímedes (BC3)."],
  ["mediciones","Mediciones detalladas","Medir cada partida por líneas (unidades × largo × ancho × alto) en presupuestos y obras."],
  ["planificacion","Planificación","Fases de cada obra en el calendario y quién va a qué obra cada semana."],
  ["partes","Partes de horas","Las horas de cada trabajador, imputadas a su obra y a su capítulo."],
  ["compras","Compras y pagos","Albaranes y facturas de proveedores cargados a cada obra, y lo que tienes que pagar."],
  ["pedidos","Pedidos y comparativos","Pedidos a proveedores, coste comprometido de cada obra y comparativo de ofertas antes de comprar o subcontratar."],
  ["subcontratas","Subcontratas","Contratos, lo certificado, lo pagado, retenciones y su documentación."],
  ["maquinaria","Maquinaria y vehículos","Coste de tus máquinas en cada obra, ITV, revisiones y seguros."],
  ["certificaciones","Certificaciones y cobros","Hitos y certificaciones, retenciones de garantía y lo que te deben."],
  ["tesoreria","Tesorería","El dinero que entra y sale en los próximos 90 días, semana a semana."],
  ["resultados","Resultados","Margen por obra, por tipo de obra y por cliente, y el resultado de la empresa."],
  ["personal","Personal","Coste por hora, productividad y horas sin imputar de tu equipo."],
  ["prl","PRL y documentación","Formación, reconocimientos, EPIs, documentos de la empresa y de cada obra."],
  ["postventa","Calidad y garantías","Repasos antes de entregar, acta de recepción, garantías e incidencias."],
  ["conectar","Importar datos","Presupuestos de Presto o Arquímedes (BC3) y tablas de Excel."]
];
const PERFILES = {
  pequena:{nombre:"Autónomo o empresa pequeña de reformas", quitar:["subcontratas","maquinaria","planificacion","prl","conectar","pedidos","mediciones"]},
  mediana:{nombre:"Empresa mediana (de 500.000 € a 2 millones)", quitar:["pedidos","mediciones"]},
  constructora:{nombre:"Constructora (obra nueva y obra pública)", quitar:[]}
};

function ajustesBase(){
  return {negocio:"", tamano:"mediana", modulos:{}, ci:3, gg:13, bi:6, iva:21, retencion:5, objetivoMargen:15, avisoDesvio:5, diasCobro:30,
    saldo:"", horasMes:160, avisoSinFacturar:10000, avisoPresu:10, mesesPrecios:12, cif:"", direccion:"", telefono:"", email:"", logo:"", pieDoc:"",
    panel:["cartera","margen","deben","banco30","financias","costeHora","carga","facturarMes"]};
}
/* Listas que cada cliente adapta a su manera (Ajustes → Listas y campos) */
function listasBase(){
  return {tiposObra:[...TIPOS_OBRA], capitulos:[...CAPITULOS_BASE], origenes:[...ORIGENES_BASE], motivos:[...MOTIVOS_BASE],
    docsObra:DOCS_OBRA_BASE.map(([k, nombre]) => ({k, nombre}))};
}
const lista = nombre => (D?.listas?.[nombre]?.length ? D.listas[nombre] : listasBase()[nombre]);
function vacio(){
  return {v:VERSION, ejemplo:false, ajustes:ajustesBase(), trabajadores:[], clientes:[], proveedores:[], obras:[], partes:[], costes:[], usos:[],
    subcontratos:[], extras:[], facturas:[], presupuestos:[], precios:[], maquinas:[], incidencias:[], estructura:[
      {id:uid(), concepto:"Alquiler de oficina y nave", mensual:""}, {id:uid(), concepto:"Personal de oficina y dirección", mensual:""},
      {id:uid(), concepto:"Vehículos, seguros y gestoría", mensual:""}, {id:uid(), concepto:"Programas, teléfono y otros", mensual:""}],
    documentos:[
      {id:uid(), nombre:"Inscripción en el Registro de Empresas Acreditadas (REA)", vence:"", nota:"Se renueva cada 3 años."},
      {id:uid(), nombre:"Seguro de responsabilidad civil", vence:"", nota:""},
      {id:uid(), nombre:"Concierto con el servicio de prevención", vence:"", nota:""},
      {id:uid(), nombre:"Certificado de estar al corriente con Hacienda", vence:"", nota:""},
      {id:uid(), nombre:"Certificado de estar al corriente con la Seguridad Social", vence:"", nota:""}],
    cuadrante:{}, semanas:{}, ausencias:[], pedidos:[], comparativos:[], polizas:[], repasos:[], listas:listasBase(), campos:{obras:[], clientes:[], presupuestos:[]}};
}
function normalizar(d){
  if (!d || typeof d !== "object" || !Array.isArray(d.obras)) return null;
  const b = vacio();
  for (const k of Object.keys(b)) if (d[k] === undefined) d[k] = b[k];
  d.ajustes = {...ajustesBase(), ...d.ajustes};
  d.listas = {...listasBase(), ...d.listas}; d.campos = {obras:[], clientes:[], presupuestos:[], ...d.campos};
  return d.v === VERSION ? d : null;
}
const valido = d => !!normalizar(d);

/* ===== Empresa de ejemplo: Construcciones y Reformas Ebro ===== */
function ejemplo(){
  const az = azarCon(20261218), h = hoy(), hace = n => sumaDias(h, -n), en = n => sumaDias(h, n);
  const W = (nombre, puesto, costeHora, prl, rec, epi) => ({id:uid(), nombre, puesto, costeHora, activo:true, prl:sumaDias(h, prl), reconocimiento:sumaDias(h, rec), epis:hace(epi), telefono:""});
  const trab = [{...W("Javier Gracia","Encargado de obra",29,600,120,40), enObra:false}, W("Miguel Lahoz","Oficial 1ª albañil",24,300,200,40), W("Raúl Bernal","Oficial 1ª albañil",24,-20,90,200),
    W("David Ruiz","Oficial 2ª albañil",22,700,300,40), W("Sergio Marco","Fontanero",25,400,-10,90), W("Pablo Asín","Electricista",25,800,150,90), W("Adrián Lázaro","Peón",19,650,30,40)];
  const ALIAS = {"Óscar":"Raúl", "Iván":"David", "Hugo":"Adrián", "Marcos":"Adrián", "Jorge":"Raúl"};
  const T = n => trab.find(t => t.nombre.startsWith(ALIAS[n] || n)).id;
  const C = (nombre, tipo, diasPago, nif = "") => ({id:uid(), nombre, tipo, diasPago, nif, telefono:"", email:""});
  const cli = [C("Laura y Daniel (c/ Delicias 32)","particular",0), C("Farmacia Romareda, S.L.","empresa",30), C("Comunidad de Propietarios Pza. San Francisco 7","comunidad",30),
    C("Ayuntamiento de La Almunia de Doña Godina","publica",60), C("Familia Navarro Pérez","particular",0), C("Carmen Ibáñez","particular",0), C("Inmobiliaria Moncayo","empresa",45)];
  const P = (nombre, tipo) => ({id:uid(), nombre, tipo, telefono:"", diasPago:60});
  const prov = [P("Saneamientos Aragón","mat"), P("Materiales Ebro","mat"), P("Cerámicas Huerva","mat"), P("Electricidad Delicias","mat"), P("Hormigones Jalón","mat"),
    P("Cubiertas Moncayo, S.L.","sub"), P("Instalaciones Jalón, S.L.","sub"), P("Pinturas Huerva","sub"), P("Andamios Aragón","maq"), P("Carpintería Cinco Villas","sub"), P("Gestión de Residuos Zaragoza","otros")];
  const PV = n => prov.find(p => p.nombre.startsWith(n)).id;
  /* Partidas: [capítulo, código, descripción, ud, medición, precio venta, mo, mat, maq, sub, avance %] */
  const obraDe = (o, partidas) => {
    const caps = {}; partidas.forEach(p => { caps[p[0]] ||= {id:uid(), nombre:p[0]}; });
    o.capitulos = Object.values(caps);
    o.partidas = partidas.map(([cap, codigo, desc, ud, med, pv, mo, mat, maq, sub, av]) => ({id:uid(), cap:caps[cap].id, codigo, desc, ud, med, pv, mo, mat, maq, sub, av}));
    return o;
  };
  const O = (codigo, nombre, cliente, direccion, tipo, estado, inicio, fin, cobro, jefe, equipo) => ({id:uid(), codigo, nombre, cliente:cli[cliente].id, direccion, tipo, estado,
    inicio:hace(inicio), fin:fin == null ? "" : en(fin), finReal:"", cobro, retencion:cobro === "certificaciones" ? 5 : 0, jefe:T(jefe), equipo:[...new Set(equipo.map(T))], fases:[], docs:{}, nota:""});
  const obras = [
    obraDe(O("O-26-014","Reforma integral de vivienda en c/ Delicias 32, 3º B",0,"C/ Delicias 32, 3º B, Zaragoza","Reforma integral","curso",48,38,"hitos","Javier",["Miguel","David","Sergio","Pablo","Iván","Adrián"]), [
      ["Actuaciones previas y demoliciones","01.01","Demolición de tabiquería y retirada de alicatados","m²",86,18,11,0,1.5,0,100],
      ["Albañilería","02.01","Tabique de ladrillo hueco doble, enlucido","m²",64,42,24,9,0,0,100],
      ["Fontanería y saneamiento","03.01","Instalación completa de fontanería de baño y cocina","ud",2,1850,620,540,0,0,80],
      ["Fontanería y saneamiento","03.02","Red de saneamiento en PVC","ml",28,38,14,9,0,0,100],
      ["Electricidad","04.01","Instalación eléctrica completa de vivienda","ud",1,4200,1650,1300,0,0,60],
      ["Alicatados y solados","05.01","Solado de gres porcelánico 60×60","m²",92,58,22,20,0,0,40],
      ["Alicatados y solados","05.02","Alicatado de baños y cocina","m²",48,52,24,14,0,0,50],
      ["Carpintería","06.01","Puertas interiores lacadas","ud",7,420,0,0,0,310,0],
      ["Pintura","07.01","Pintura plástica lisa en paredes y techos","m²",310,9.5,4.6,1.4,0,0,0],
      ["Gestión de residuos","08.01","Contenedores y gestión de residuos","ud",1,780,0,0,0,560,100]]),
    obraDe(O("O-26-017","Reforma de local para farmacia en Av. Madrid 112",1,"Av. Madrid 112, Zaragoza","Local comercial","curso",30,58,"hitos","Javier",["Óscar","Raúl","Pablo","Marcos"]), [
      ["Actuaciones previas y demoliciones","01.01","Demolición de falsos techos y solados","m²",140,14,9,0,1,0,100],
      ["Albañilería","02.01","Trasdosados y tabiques de pladur","m²",180,36,16,12,0,0,70],
      ["Electricidad","03.01","Instalación eléctrica y cuadro de local","ud",1,9800,3200,3900,0,0,40],
      ["Climatización","04.01","Climatización por conductos","ud",1,12400,0,0,0,9300,10],
      ["Alicatados y solados","05.01","Pavimento vinílico técnico","m²",140,46,12,22,0,0,0],
      ["Carpintería","06.01","Mostrador y mobiliario a medida","ud",1,14800,0,0,0,11200,0],
      ["Pintura","07.01","Pintura y techos registrables","m²",320,22,8,7,0,0,0]]),
    obraDe(O("O-26-009","Rehabilitación de fachada en Pza. San Francisco 7",2,"Pza. San Francisco 7, Zaragoza","Rehabilitación","curso",95,42,"certificaciones","Javier",["Miguel","Raúl","Óscar","Jorge","Hugo"]), [
      ["Seguridad y salud","01.01","Andamio tubular y protecciones","mes",4,2600,0,0,1900,0,75],
      ["Fachadas","02.01","Picado y reparación de frentes de forjado","ml",210,68,34,12,0,0,90],
      ["Fachadas","02.02","Revestimiento de mortero monocapa","m²",860,38,15,9,0,0,70],
      ["Fachadas","02.03","Sustitución de bajantes y canalones","ml",120,44,14,18,0,0,60],
      ["Cubiertas","03.01","Impermeabilización de terraza comunitaria","m²",180,52,16,22,0,0,100],
      ["Pintura","04.01","Pintura de fachada al silicato","m²",860,16,0,0,0,11.5,40],
      ["Gestión de residuos","05.01","Gestión de residuos de obra","ud",1,1800,0,0,0,1300,70]]),
    obraDe(O("O-26-005","Pabellón municipal: nueva cubierta y vestuarios",3,"Pabellón municipal, La Almunia de Doña Godina","Obra pública","curso",130,105,"certificaciones","Javier",["Óscar","David","Raúl","Adrián","Jorge","Marcos"]), [
      ["Actuaciones previas y demoliciones","01.01","Desmontaje de cubierta de fibrocemento (empresa RERA)","m²",1450,24,0,0,0,19,100],
      ["Cimentación y estructura","02.01","Refuerzo de estructura metálica","kg",8600,3.4,1.1,1.5,0,0,100],
      ["Cubiertas","03.01","Cubierta de panel sándwich 80 mm","m²",1450,62,0,0,0,47,60],
      ["Albañilería","04.01","Fábrica de bloque y particiones de vestuarios","m²",420,46,22,11,2,0,70],
      ["Fontanería y saneamiento","05.01","Instalación de fontanería y ACS de vestuarios","ud",1,38500,0,0,0,29500,25],
      ["Electricidad","06.01","Instalación eléctrica y alumbrado","ud",1,31200,0,0,0,23800,15],
      ["Alicatados y solados","07.01","Solado y alicatado de vestuarios","m²",640,48,20,16,0,0,0],
      ["Carpintería","08.01","Carpintería de aluminio y puertas","ud",1,24600,0,0,0,18900,0],
      ["Seguridad y salud","09.01","Seguridad y salud","ud",1,9800,2400,3100,1200,0,45]]),
    obraDe(O("O-26-021","Vivienda unifamiliar en Épila",4,"Urb. Los Almendros 14, Épila","Obra nueva","curso",22,210,"hitos","Javier",["Miguel","Óscar","Adrián","Marcos"]), [
      ["Movimiento de tierras","01.01","Excavación de zanjas y pozos","m³",95,32,6,0,14,0,100],
      ["Cimentación y estructura","02.01","Hormigón armado en cimentación","m³",48,185,48,105,6,0,100],
      ["Cimentación y estructura","02.02","Estructura de hormigón armado","m²",210,96,38,42,5,0,15],
      ["Albañilería","03.01","Cerramientos de fachada","m²",280,64,28,22,1,0,0],
      ["Cubiertas","04.01","Cubierta inclinada de teja","m²",160,78,26,32,2,0,0],
      ["Fontanería y saneamiento","05.01","Instalaciones de fontanería y saneamiento","ud",1,14200,5200,5100,0,0,0],
      ["Electricidad","06.01","Instalación eléctrica y telecomunicaciones","ud",1,11800,4600,4100,0,0,0],
      ["Carpintería","07.01","Carpintería exterior de aluminio","ud",1,18600,0,0,0,14200,0],
      ["Alicatados y solados","08.01","Solados y alicatados","m²",240,54,22,18,0,0,0],
      ["Pintura","09.01","Pintura interior","m²",620,9,4.5,1.4,0,0,0]]),
    obraDe(O("O-26-011","Reforma de baño en c/ Corona de Aragón 18",5,"C/ Corona de Aragón 18, 5º A, Zaragoza","Reforma parcial","terminada",75,-35,"hitos","Javier",["Iván","Sergio","Jorge"]), [
      ["Actuaciones previas y demoliciones","01.01","Demolición de baño completo","ud",1,650,420,0,40,0,100],
      ["Fontanería y saneamiento","02.01","Fontanería de baño","ud",1,1350,620,410,0,0,100],
      ["Alicatados y solados","03.01","Alicatado y solado de baño","m²",32,62,30,20,0,0,100],
      ["Carpintería","04.01","Mampara y mueble de baño","ud",1,1900,0,0,0,1350,100],
      ["Electricidad","05.01","Puntos de luz y extractor","ud",1,520,220,150,0,0,100]])
  ];
  obras[5].finReal = hace(35);
  const OB = i => obras[i].id;
  /* Factores de coste real sobre lo previsto (por naturaleza) para que haya de todo: obras que se desvían y obras que van bien */
  const fac = [{mo:1.24, mat:1.06, sub:1, maq:1, otros:1}, {mo:.98, mat:1.02, sub:1, maq:1, otros:1}, {mo:1.04, mat:.97, sub:1.03, maq:1.08, otros:1}, {mo:1.01, mat:1.01, sub:1.02, maq:1, otros:1}, {mo:.96, mat:1.04, sub:1, maq:1.1, otros:1}, {mo:1.12, mat:1.05, sub:1, maq:1, otros:1}];
  const subDe = [{"Carpintería":PV("Carpintería"), "Gestión de residuos":PV("Gestión de Residuos")}, {"Climatización":PV("Instalaciones"), "Carpintería":PV("Carpintería")},
    {"Pintura":PV("Pinturas"), "Gestión de residuos":PV("Gestión de Residuos")}, {"Actuaciones previas y demoliciones":PV("Cubiertas"), "Cubiertas":PV("Cubiertas"), "Fontanería y saneamiento":PV("Instalaciones"), "Electricidad":PV("Instalaciones"), "Carpintería":PV("Carpintería")},
    {"Carpintería":PV("Carpintería")}, {"Carpintería":PV("Carpintería")}];
  const matDe = {"Fontanería y saneamiento":PV("Saneamientos"), "Electricidad":PV("Electricidad"), "Alicatados y solados":PV("Cerámicas"), "Cimentación y estructura":PV("Hormigones")};
  const laborables = (a, b) => { const r = []; for (let f = a; f <= b; f = sumaDias(f, 1)) if (diaSem(f) < 5) r.push(f); return r; };
  const ocupado = {}, partes = [], costes = [], usos = [];
  const ayer = hace(1);
  obras.forEach((o, i) => {
    const fin = o.estado === "terminada" ? o.finReal : ayer, dias = laborables(o.inicio, fin);
    const capNom = id => o.capitulos.find(c => c.id === id).nombre;
    o.capitulos.forEach(cap => {
      const ps = o.partidas.filter(p => p.cap === cap.id), ej = k => sum(ps, p => num(p.med) * num(p[k]) * num(p.av) / 100);
      // Mano de obra: partes de 8 h repartidos entre el equipo, sin pasar de 8 h por persona y día
      let horas = Math.round(ej("mo") * fac[i].mo / 23.5);
      let intentos = 0;
      while (horas > 0 && intentos++ < 30000 && dias.length) {
        const f = dias[Math.floor(az() * dias.length)], t = o.equipo[Math.floor(az() * o.equipo.length)], k = t + f, libre = 8 - (ocupado[k] || 0);
        if (libre <= 0) continue;
        const hh = Math.min(libre, horas, 8); ocupado[k] = (ocupado[k] || 0) + hh; horas -= hh;
        const ya = partes.find(p => p.fecha === f && p.trabajador === t && p.obra === o.id && p.cap === cap.id);
        if (ya) ya.horas += hh; else partes.push({id:uid(), fecha:f, trabajador:t, obra:o.id, cap:cap.id, horas:hh, nota:""});
      }
      // Materiales: 1 a 3 albaranes
      const mat = ej("mat") * fac[i].mat;
      if (mat > 0) { const n = mat > 6000 ? 3 : mat > 1500 ? 2 : 1;
        for (let j = 0; j < n; j++) { const f = dias[Math.floor((j + .5) / n * dias.length)] || o.inicio;
          costes.push({id:uid(), fecha:f, obra:o.id, cap:cap.id, tipo:"mat", proveedor:matDe[capNom(cap.id)] || (j % 2 ? PV("Materiales") : PV("Materiales")), concepto:`Material de ${capNom(cap.id).toLowerCase()}`, doc:`ALB-${1000 + costes.length}`, importe:Math.round(mat / n * 100) / 100, vence:sumaDias(f, 60), pagado:sumaDias(f, 60) < h}); } }
      const sb = ej("sub") * fac[i].sub;
      if (sb > 0) { const n = sb > 20000 ? 3 : sb > 5000 ? 2 : 1, pv = subDe[i][capNom(cap.id)] || PV("Instalaciones");
        for (let j = 0; j < n; j++) { const f = dias[Math.floor((j + .7) / n * dias.length) - 1] || o.inicio;
          costes.push({id:uid(), fecha:f, obra:o.id, cap:cap.id, tipo:"sub", proveedor:pv, concepto:`Certificación ${j + 1}: ${capNom(cap.id).toLowerCase()}`, doc:`CERT-${j + 1}`, importe:Math.round(sb / n * 100) / 100, vence:sumaDias(f, 60), pagado:sumaDias(f, 60) < h}); } }
      const mq = ej("maq") * fac[i].maq;
      if (mq > 0) { const f = dias[Math.floor(dias.length / 2)] || o.inicio;
        costes.push({id:uid(), fecha:f, obra:o.id, cap:cap.id, tipo:"maq", proveedor:PV("Andamios"), concepto:`Alquiler para ${capNom(cap.id).toLowerCase()}`, doc:`FRA-A${200 + costes.length}`, importe:Math.round(mq * 100) / 100, vence:sumaDias(f, 30), pagado:sumaDias(f, 30) < h}); }
    });
    // Contenedores y otros gastos generales de obra
    costes.push({id:uid(), fecha:dias[Math.floor(dias.length / 3)] || o.inicio, obra:o.id, cap:"", tipo:"otros", proveedor:PV("Gestión de Residuos"), concepto:"Contenedor y transporte", doc:"", importe:Math.round(180 + az() * 260), vence:sumaDias(o.inicio, 40), pagado:true});
  });
  // Un pago a proveedor ya vencido para que salga en tesorería
  const pend = costes.filter(c => !c.pagado).sort((a, b) => a.vence.localeCompare(b.vence));
  if (pend[0]) pend[0].vence = hace(4);

  /* Maquinaria propia y su uso en obra */
  const M = (nombre, tipo, costeHora, itv, revision, seguro) => ({id:uid(), nombre, tipo, costeHora, itv:itv == null ? "" : en(itv), revision:revision == null ? "" : en(revision), seguro:seguro == null ? "" : en(seguro), nota:""});
  const maquinas = [M("Miniexcavadora Kubota KX019","propia",22,null,35,150), M("Furgoneta Ford Transit 1234 KLM","vehiculo",9,18,60,200), M("Furgoneta Renault Master 5678 JKL","vehiculo",9,240,-8,90),
    M("Camión pluma 3 ejes","vehiculo",38,120,90,45), M("Hormigonera y vibrador","propia",4,null,null,null)];
  [[0,4,30],[0,4,24],[3,4,8],[3,3,10],[0,3,16],[3,0,4],[4,4,40]].forEach(([m, o, horas], j) => usos.push({id:uid(), fecha:sumaDias(obras[o].inicio, 3 + j * 3), maquina:maquinas[m].id, obra:OB(o), horas}));

  /* Subcontratos con su documentación */
  const S = (obra, proveedor, trabajo, importe, rea, seguro, tc, prl) => ({id:uid(), obra:OB(obra), proveedor:PV(proveedor), trabajo, importe, retencion:5, rea:en(rea), seguro:en(seguro), tc:mesMas(mesActual(), tc), prl, nota:""});
  const subcontratos = [S(3,"Cubiertas","Desmontaje de fibrocemento y nueva cubierta de panel",95700,20,200,-1,true), S(3,"Instalaciones","Fontanería, ACS y electricidad de vestuarios",53300,400,-6,-1,true),
    S(2,"Pinturas","Pintura de fachada al silicato",9890,300,150,-2,false), S(1,"Instalaciones","Climatización por conductos",9300,400,-6,-1,true), S(0,"Carpintería","Puertas interiores",2170,500,260,-1,true)];
  /* Capítulo de la obra al que va cada contrato (para comparar lo que certifica con lo que lleva hecho la obra) */
  const CAPN = (i, n) => obras[i].capitulos.find(c => c.nombre === n)?.id || "";
  [[0,3,"Cubiertas"],[2,2,"Pintura"],[3,1,"Climatización"],[4,0,"Carpintería"]].forEach(([k, i, n]) => { subcontratos[k].cap = CAPN(i, n); });
  subcontratos[0].ampliaciones = [{id:uid(), desc:"Refuerzo de correas en el faldón norte", importe:3800, fecha:hace(20)}];
  subcontratos[2].lineas = [{id:uid(), desc:"Pintura al silicato en fachada", ud:"m²", med:860, precio:11.5}];
  /* La climatización del local certifica por delante de lo que lleva hecho */
  costes.push({id:uid(), fecha:hace(4), obra:OB(1), cap:subcontratos[3].cap, tipo:"sub", proveedor:subcontratos[3].proveedor, sub:subcontratos[3].id, concepto:"Certificación 2: climatización por conductos", doc:"CERT-2", importe:3100, iva:0, vence:en(56), pagado:""});

  /* Extras (trabajos fuera de presupuesto) */
  const extras = [
    {id:uid(), obra:OB(0), fecha:hace(12), desc:"Cambio a alicatado de gran formato en baño principal", venta:1450, coste:980, estado:"pendiente", firmado:false},
    {id:uid(), obra:OB(0), fecha:hace(26), desc:"Toma de agua y desagüe para lavadero", venta:380, coste:190, estado:"aprobado", firmado:true},
    {id:uid(), obra:OB(1), fecha:hace(9), desc:"Puntos de luz adicionales y alimentación del rótulo", venta:640, coste:350, estado:"aprobado", firmado:true},
    {id:uid(), obra:OB(2), fecha:hace(40), desc:"Reparación de cornisa en mal estado no prevista", venta:3200, coste:2100, estado:"facturado", firmado:true},
    {id:uid(), obra:OB(3), fecha:hace(18), desc:"Refuerzo adicional de correas por orden de la dirección facultativa", venta:6800, coste:4900, estado:"pendiente", firmado:false}];

  /* Facturación prevista y cobros (no son facturas oficiales: es el seguimiento interno) */
  const F = (obra, concepto, fecha, importe, iva, ret, dias, cobrado) => ({id:uid(), obra:OB(obra), concepto, fecha, importe:Math.round(importe * 100) / 100, iva, retencion:ret, vence:sumaDias(fecha, dias), cobrado:cobrado === true ? sumaDias(fecha, dias) : cobrado || "", devuelta:""});
  const venta = o => sum(o.partidas, p => num(p.med) * num(p.pv));
  const facturas = [
    F(0,"Hito 1: firma del contrato (30 %)",obras[0].inicio,venta(obras[0]) * .3,10,0,0,true),
    F(0,"Hito 2: instalaciones terminadas (30 %)",hace(6),venta(obras[0]) * .3,10,0,7,""),
    F(0,"Extra: toma de agua para lavadero",hace(20),380,10,0,7,true),
    F(1,"Hito 1: inicio de obra (25 %)",obras[1].inicio,venta(obras[1]) * .25,21,0,30,true),
    F(1,"Hito 2: demoliciones y tabiquería (25 %)",hace(40),venta(obras[1]) * .25,21,0,30,""),
    F(4,"Hito 1: firma y replanteo (15 %)",obras[4].inicio,venta(obras[4]) * .15,10,0,0,true),
    F(4,"Hito 2: cimentación terminada (10 %)",hace(3),venta(obras[4]) * .1,10,0,15,""),
    F(5,"Pago único a la entrega",obras[5].finReal,venta(obras[5]),10,0,15,true)];
  // Certificaciones mensuales de la fachada y del pabellón
  [[2, [.2, .25, .2], 30], [3, [.08, .12, .12, .1], 90]].forEach(([i, partes_, dias]) => {
    const o = obras[i], v = venta(o); let n = 0;
    partes_.forEach((pct, j) => { n++; const f = sumaDias(mesMas(mesActual(), -(partes_.length - j)) + "-01", 27);
      const cobrado = j < partes_.length - (i === 3 ? 3 : 2) ? true : j === partes_.length - 2 && i === 2 ? true : "";
      facturas.push(F(i, `Certificación nº ${n}`, f, v * pct, i === 3 ? 21 : 10, 5, dias, cobrado)); });
  });
  facturas.push(F(2,"Extra: reparación de cornisa",hace(35),3200,10,5,30,true));

  /* Presupuestos (ofertas) y banco de precios */
  const BP = (codigo, desc, ud, mo, mat, maq, sub) => ({id:uid(), codigo, desc, ud, mo, mat, maq, sub});
  const precios = [BP("DEM010","Demolición de tabiquería de ladrillo","m²",9,0,1.5,0), BP("ALB020","Tabique de ladrillo hueco doble enlucido","m²",22,9,0,0), BP("ALI030","Alicatado cerámico recibido con cemento cola","m²",23,14,0,0),
    BP("SOL040","Solado de gres porcelánico","m²",21,20,0,0), BP("PIN050","Pintura plástica lisa","m²",4.4,1.4,0,0), BP("FON060","Fontanería completa de baño","ud",600,520,0,0),
    BP("ELE070","Instalación eléctrica de vivienda (por estancia)","ud",260,190,0,0), BP("PLA080","Trasdosado de placa de yeso laminado","m²",14,11,0,0), BP("CAR090","Puerta interior lacada","ud",0,0,0,300), BP("RES100","Contenedor de residuos 6 m³","ud",0,0,0,190)];
  const L = (cap, codigo, desc, ud, med, mo, mat, maq, sub) => ({id:uid(), cap, codigo, desc, ud, med, mo, mat, maq, sub});
  const Pr = (codigo, cliente, nombre, fecha, tipo, estado, lineas, motivo = "", obra = "") => ({id:uid(), codigo, cliente:cli[cliente].id, nombre, fecha:hace(fecha), tipo, estado, ci:3, gg:13, bi:6, iva:tipo === "Obra pública" || tipo === "Local comercial" ? 21 : 10, validez:30, motivo, obra, lineas, nota:""});
  const presupuestos = [
    Pr("P-26-031",6,"Reforma de 4 viviendas para alquiler en c/ Unceta",6,"Reforma integral","enviado",[
      L("Actuaciones previas y demoliciones","DEM010","Demolición de tabiquería","m²",320,9,0,1.5,0), L("Albañilería","ALB020","Tabique de ladrillo hueco doble","m²",260,22,9,0,0),
      L("Fontanería y saneamiento","FON060","Fontanería completa de baño","ud",4,600,520,0,0), L("Electricidad","ELE070","Instalación eléctrica por estancia","ud",20,260,190,0,0),
      L("Alicatados y solados","SOL040","Solado de gres porcelánico","m²",290,21,20,0,0), L("Pintura","PIN050","Pintura plástica","m²",1100,4.4,1.4,0,0)]),
    Pr("P-26-029",4,"Ampliación de garaje en Épila",19,"Obra nueva","enviado",[L("Cimentación y estructura","","Estructura de hormigón armado","m²",40,38,42,5,0), L("Albañilería","","Cerramiento de bloque","m²",90,24,14,1,0)]),
    Pr("P-26-027",5,"Reforma de cocina en c/ Corona de Aragón 18",30,"Reforma parcial","rechazado",[L("Actuaciones previas y demoliciones","DEM010","Demolición de cocina","ud",1,380,0,40,0), L("Carpintería","","Muebles de cocina","ud",1,0,0,0,5400)],"Precio: eligió otra empresa 12 % más barata"),
    Pr("P-26-024",6,"Mantenimiento de 12 locales comerciales",45,"Mantenimiento","rechazado",[L("Pintura","PIN050","Pintura de locales","m²",1800,4.4,1.4,0,0)],"Plazo: necesitaban empezar antes"),
    Pr("P-26-020",4,"Vivienda unifamiliar en Épila",60,"Obra nueva","aceptado",[L("Cimentación y estructura","","Estructura de hormigón armado","m²",210,38,42,5,0)],"",OB(4)),
    Pr("P-26-033",1,"Segunda fase de la farmacia: almacén y aseos",2,"Local comercial","borrador",[L("Albañilería","PLA080","Trasdosado de pladur","m²",90,14,11,0,0), L("Fontanería y saneamiento","FON060","Aseo adaptado","ud",1,600,520,0,0)])];

  /* Fases de obra para la planificación */
  /* Las fases se reparten entre el inicio y el fin de la obra; las ya pasadas se dan por hechas salvo las marcadas como retrasadas */
  const fases = (o, lista) => { const total = lista.reduce((s, x) => s + x[1], 0), plazo = o.fin ? Math.max(10, Math.round((deIso(o.fin) - deIso(o.inicio)) / 864e5)) : total, k = plazo / total;
    let f = o.inicio; o.fases = lista.map(([nombre, dur, pct, tarde]) => { const d = Math.max(2, Math.round(dur * k)), x = {id:uid(), nombre, inicio:f, fin:sumaDias(f, d), pct};
      if (x.fin < hoy() && !tarde) x.pct = 100; if (x.inicio > hoy()) x.pct = 0; f = x.fin; return x; });
    const ult = o.fases.at(-1); if (o.fin && ult.fin > o.fin) ult.fin = o.fin; };
  fases(obras[0], [["Demoliciones",8,100],["Instalaciones",24,80,true],["Alicatados y solados",20,45],["Carpintería y pintura",16,0],["Limpieza y entrega",5,0]]);
  fases(obras[1], [["Demoliciones",6,100],["Tabiquería y techos",20,70],["Instalaciones",25,30],["Acabados y mobiliario",22,0]]);
  fases(obras[2], [["Andamio",6,100],["Reparación de frentes",40,90],["Revestimiento",45,70],["Pintura",30,40],["Desmontaje y entrega",8,0]]);
  fases(obras[3], [["Desmontaje de fibrocemento",25,100],["Refuerzo de estructura",30,100],["Nueva cubierta",50,60],["Vestuarios",80,25],["Remates y entrega",20,0]]);
  fases(obras[4], [["Movimiento de tierras",8,100],["Cimentación",16,100],["Estructura",40,15],["Cerramientos y cubierta",50,0],["Instalaciones",45,0],["Acabados",60,0]]);
  fases(obras[5], [["Demolición",3,100],["Instalaciones",6,100],["Alicatado",8,100],["Montaje y entrega",4,100]]);
  /* Documentos de cada obra: hecho o no, y cuándo caduca */
  const Dc = (ok, vence = "") => ({ok, vence, nota:""});
  obras.forEach(o => { const ya = o.estado !== "preparacion";
    o.docs = {licencia:Dc(true), contrato:Dc(true), seguro:Dc(["Obra nueva","Obra pública","Rehabilitación"].includes(o.tipo), ["Obra nueva","Obra pública","Rehabilitación"].includes(o.tipo) ? en(200) : ""),
      plan:Dc(ya), apertura:Dc(ya), libro:Dc(subcontratos.some(s => s.obra === o.id)), acta:Dc(ya)}; });
  obras[4].docs.libro = Dc(false); obras[1].docs.apertura = Dc(false); obras[2].docs.licencia = Dc(true, en(16)); obras[1].docs.contrato = Dc(false);
  /* Historial de avance: cómo iba cada obra hace 60 y 30 días (para la producción por mes y las certificaciones) */
  obras.forEach(o => { if (o.estado === "terminada") { o.avances = [{id:uid(), fecha:o.finReal, nota:"Obra terminada", valores:Object.fromEntries(o.partidas.map(p => [p.id, 100]))}]; return; }
    const dur = Math.max(1, (deIso(h) - deIso(o.inicio)) / 864e5);
    o.avances = [60, 30, 0].filter(d => d < dur).map(d => { const f = 1 - d / dur; return {id:uid(), fecha:hace(d), nota:d ? "Avance del mes" : "Avance de hoy", valores:Object.fromEntries(o.partidas.map(p => [p.id, Math.round(num(p.av) * Math.min(1, f * 1.05))]))}; }); });
  /* Seguimiento comercial de los presupuestos */
  const seg = {"P-26-031":["Recomendación", en(2), "Llamar para resolver dudas de los baños"], "P-26-029":["Cliente que repite", hace(3), "Enviar versión con cubierta de panel"], "P-26-027":["Web o Google", "", ""],
    "P-26-024":["Arquitecto o promotor", "", ""], "P-26-020":["Recomendación", "", ""], "P-26-033":["Cliente que repite", en(5), "Terminar mediciones y enviar"]};
  presupuestos.forEach(p => { const [origen, proxima, accion] = seg[p.codigo] || ["", "", ""]; Object.assign(p, {origen, proxima, accion}); });
  presupuestos.find(p => p.codigo === "P-26-027").motivo = "Precio"; presupuestos.find(p => p.codigo === "P-26-024").motivo = "Plazo";
  /* Repasos antes de entregar y acta de recepción */
  const R = (obra, desc, quien, estado, dias) => ({id:uid(), obra:OB(obra), desc, quien, estado, fecha:hace(dias)});
  const repasos = [R(0,"Rejuntar esquina del plato de ducha","David Ruiz","pendiente",3), R(0,"Ajustar puerta del armario de la cocina","Carpintería Cinco Villas","pendiente",2), R(0,"Repasar pintura del pasillo tras la mudanza de muebles","Adrián Lázaro","hecho",6),
    R(5,"Silicona de la bañera","David Ruiz","hecho",38), R(5,"Cambiar embellecedor del grifo","Sergio Marco","hecho",37)];
  obras[5].recepcion = obras[5].finReal;

  /* Cuadrante: quién va a qué obra esta semana y las tres siguientes */
  const cuadrante = {}, semanas = {}, lunes0 = sumaDias(h, -diaSem(h));
  obras.filter(o => o.estado === "curso").forEach(o => o.equipo.forEach(t => { if (!cuadrante[t]) cuadrante[t] = [0,1,2,3,4].map(() => o.id); }));
  [0,1,2,3].forEach(k => { const sm = {}; Object.entries(cuadrante).forEach(([t, ds]) => { sm[t] = [...ds]; }); semanas[sumaDias(lunes0, k * 7)] = sm; });
  /* Vacaciones y bajas */
  const ausencias = [{id:uid(), trabajador:trab[4].id, tipo:"Vacaciones", desde:sumaDias(lunes0, 7), hasta:sumaDias(lunes0, 11), nota:""},
    {id:uid(), trabajador:trab[6].id, tipo:"Baja", desde:hace(2), hasta:en(5), nota:"Esguince"}];
  Object.entries(semanas).forEach(([l, sm]) => ausencias.forEach(a => { if (!sm[a.trabajador]) return; [0,1,2,3,4].forEach(i => { const d = sumaDias(l, i); if (d >= a.desde && d <= a.hasta) sm[a.trabajador][i] = ""; }); }));

  /* Pedidos a proveedores pendientes de facturar y comparativo de ofertas */
  const CAPO = (i, n) => obras[i].capitulos.find(c => c.nombre === n)?.id || "";
  const PD = (dias, obra, cap, tipo, proveedor, desc, importe, entrega, estado) => ({id:uid(), fecha:hace(dias), obra:OB(obra), cap:CAPO(obra, cap), tipo, proveedor:PV(proveedor), desc, importe, entrega:en(entrega), estado});
  const pedidos = [PD(6,4,"Cimentación y estructura","mat","Hormigones","Hormigón HA-25 para forjado de planta baja (42 m³)",4180,3,"pedido"),
    PD(9,4,"Cimentación y estructura","mat","Materiales Ebro","Acero corrugado B500S y mallazo",3260,-2,"recibido"),
    PD(4,1,"Alicatados y solados","mat","Cerámicas","Porcelánico 60×60 y rodapié (78 m²)",2390,6,"pedido"),
    PD(12,3,"Fontanería y saneamiento","mat","Saneamientos","Platos de ducha, grifería y termos de vestuarios",5640,-4,"recibido"),
    PD(3,0,"Fontanería y saneamiento","mat","Saneamientos","Mampara y accesorios de baño",610,4,"pedido")];
  const OF = (proveedor, importe, plazo, nota = "") => ({id:uid(), proveedor:PV(proveedor), importe, plazo, nota});
  const comparativos = [
    {id:uid(), obra:OB(4), cap:CAPO(4, "Carpintería"), tipo:"sub", desc:"Carpintería exterior de aluminio con rotura de puente térmico", fecha:hace(5), estado:"abierto", elegida:"",
      ofertas:[OF("Carpintería",18900,"5 semanas","Incluye persianas motorizadas"), OF("Instalaciones",21400,"4 semanas",""), OF("Cubiertas",19750,"6 semanas","Sin persianas")]},
    {id:uid(), obra:OB(1), cap:CAPO(1, "Alicatados y solados"), tipo:"mat", desc:"Porcelánico 60×60 y rodapié", fecha:hace(8), estado:"adjudicado", elegida:"",
      ofertas:[OF("Cerámicas",2390,"1 semana",""), OF("Materiales Ebro",2655,"2 semanas","")]}];
  comparativos[1].elegida = comparativos[1].ofertas[0].id;

  /* Póliza de crédito */
  const polizas = [{id:uid(), banco:"Ibercaja", limite:60000, dispuesto:18000, interes:4.5, vence:en(48), nota:"Se renueva cada año"}];

  const incidencias = [
    {id:uid(), obra:OB(5), fecha:hace(10), desc:"Gotea el sifón del lavabo", estado:"abierta", coste:60, nota:""},
    {id:uid(), obra:OB(5), fecha:hace(25), desc:"Ajuste de la mampara", estado:"resuelta", coste:45, nota:""}];
  const estructura = [{id:uid(), concepto:"Alquiler de oficina y nave", mensual:1900}, {id:uid(), concepto:"Personal de oficina, técnico y dirección", mensual:9800},
    {id:uid(), concepto:"Vehículos, seguros y gestoría", mensual:2600}, {id:uid(), concepto:"Programas, teléfono y otros", mensual:700}];
  const documentos = vacio().documentos; documentos[0].vence = en(210); documentos[1].vence = en(95); documentos[2].vence = en(20); documentos[3].vence = en(-12); documentos[4].vence = en(140);

  /* Fecha de la última revisión de cada precio del banco: algunos llevan más de un año sin tocar */
  precios.forEach((x, i) => { x.rev = hace(i % 3 === 0 ? 420 + i * 5 : 40 + i * 12); });
  /* Mediciones detalladas de ejemplo en un presupuesto y en una obra */
  const medEj = l => { const m = num(l.med); if (!m) return; const r2 = v => Math.round(v * 100) / 100;
    l.mediciones = [{id:uid(), desc:"Salón y pasillo", uds:1, l:r2(m * .6 / 2.5), a:2.5, h:""}, {id:uid(), desc:"Dormitorios", uds:2, l:r2(m * .2 / 2.5), a:2.5, h:""}];
    l.med = r2(sum(l.mediciones, x => num(x.uds || 1) * (num(x.l) || 1) * (num(x.a) || 1) * (num(x.h) || 1))); };
  const lPres = presupuestos[0]?.lineas.find(l => l.ud === "m²"); if (lPres) medEj(lPres);
  const pObra = obras[1].partidas.find(p => p.ud === "m²" && num(p.av) < 100); if (pObra) medEj(pObra);

  /* Un campo propio de ejemplo: el número de expediente de las obras públicas */
  const campos = {obras:[{id:"exp", nombre:"Nº de expediente"}], clientes:[{id:"com", nombre:"Quién nos lo trajo"}], presupuestos:[]};
  obras[3].extra = {exp:"EXP-2026/184"}; cli[1].extra = {com:"Arquitecta Elena Sanz"};
  return {v:VERSION, ejemplo:true, ajustes:{...ajustesBase(), negocio:"Construcciones y Reformas Ebro", tamano:"mediana", saldo:48000, cif:"B-50123456", direccion:"Pol. Ind. Malpica, calle E, nave 12 · 50016 Zaragoza", telefono:"976 000 000", email:"oficina@reformasebro.es"},
    trabajadores:trab, clientes:cli, proveedores:prov, obras, partes, costes, usos, subcontratos, extras, facturas, presupuestos, precios, maquinas, incidencias, estructura, documentos, cuadrante, semanas, ausencias, pedidos, comparativos, polizas,
    repasos, listas:listasBase(), campos};
}
