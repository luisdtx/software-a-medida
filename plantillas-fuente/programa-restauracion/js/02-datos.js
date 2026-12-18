/* ===== Modelo de datos ===== */
const VERSION = 4;
const UNI = {kg:{uso:"g", f:1000, txt:"kg"}, l:{uso:"ml", f:1000, txt:"litros"}, ud:{uso:"ud", f:1, txt:"unidades"}};
const CATEGORIAS_PLATO = ["Raciones","Bocadillos","Principales","Postres","Bebidas"];
const CATEGORIAS_GASTO = ["Local","Suministros","Servicios","Financieros","Otros"];
const MOTIVOS = ["Caducado","En mal estado","Sobró del día","Error en cocina","Devuelto por un cliente","Rotura o caída","Otros"];
/* Los 14 alérgenos de declaración obligatoria (Reglamento UE 1169/2011, anexo II) */
const ALERGENOS = [["gluten","Gluten","Glu"],["crustaceos","Crustáceos","Cru"],["huevo","Huevo","Hue"],["pescado","Pescado","Pes"],["cacahuetes","Cacahuetes","Cac"],["soja","Soja","Soj"],["leche","Leche","Lác"],
  ["frutos","Frutos de cáscara","FCá"],["apio","Apio","Api"],["mostaza","Mostaza","Mos"],["sesamo","Sésamo","Sés"],["sulfitos","Sulfitos","Sul"],["altramuces","Altramuces","Alt"],["moluscos","Moluscos","Mol"]];
/* Puntos de partida orientativos por tipo de local (% de las ventas sin IVA) */
const TIPOS_LOCAL = {
  bar:{nombre:"Bar de tapas y raciones", food:26, personal:32, prime:60},
  cafeteria:{nombre:"Cafetería", food:25, personal:34, prime:60},
  menu:{nombre:"Restaurante de menú del día", food:30, personal:33, prime:63},
  carta:{nombre:"Restaurante a la carta", food:30, personal:32, prime:62},
  asador:{nombre:"Asador o marisquería", food:33, personal:30, prime:63},
  rapida:{nombre:"Comida rápida o para llevar", food:32, personal:28, prime:60}
};
/* TPV más usados en España. api: true = tiene API documentada; null = hay que comprobarlo con el fabricante */
const TPVS = [["revo","Cegid Revo XEF",true],["agora","Ágora",true],["square","Square",true],["glop","Glop",null],["lastapp","Last.app",null],["sumup","SumUp",null],["lightspeed","Lightspeed",null],["hiopos","Hiopos",null],["otro","Otro TPV",null],["caja","Caja registradora (solo importes)",false],["datafono","Solo datáfono para cobrar con tarjeta",false]];
/* Festivos que mueven las ventas: [mes-día, nombre, factor sobre un día normal (0 = cerrado)] */
const FESTIVOS = [["01-01","Año Nuevo",0],["01-06","Reyes",1.15],["05-01","Día del Trabajo",1.1],["08-15","La Asunción",1.1],["10-12","El Pilar",1.3],["11-01","Todos los Santos",1.1],
  ["12-06","Día de la Constitución",1.15],["12-08","La Inmaculada",1.15],["12-24","Nochebuena (solo mediodía)",.6],["12-25","Navidad",0],["12-31","Nochevieja (solo mediodía)",.5]];
const IVAS = [4, 10, 21];

function ajustesBase(){
  return {negocio:"", iva:10, abiertos:[true,true,true,true,true,true,true], comTarjeta:0.5, comDelivery:30, ss:32, diaNominas:30, ivaSoportado:10,
    regimen:"general", cuotaModulos:"", impTrimestral:"", aforo:"", tipoLocal:"", tpv:"", tpvMapa:{},
    plataformas:[{id:uid(), nombre:"Plataforma de delivery", comision:30}]};
}
/* Revisiones y documentos que suele pedir Sanidad o el seguro: nombre, cada cuántos meses (vacío = sin fecha fija) */
const DOCUMENTOS_BASE = [["Control de plagas (visita de la empresa)", 3], ["Revisión de extintores", 12], ["Limpieza de campana y conductos de humos", 6],
  ["Formación en higiene alimentaria del personal", ""], ["Seguro de responsabilidad civil", 12]];
const documentosBase = () => DOCUMENTOS_BASE.map(([nombre, cada]) => ({id:uid(), nombre, cada, ultima:"", nota:""}));
function vacio(){
  return {v:VERSION, ejemplo:false,
    ajustes:ajustesBase(),
    objetivos:{food:30, personal:32, prime:62, ebitda:10},
    proveedores:[], ingredientes:[], elaboraciones:[], platos:[], ventas:[], compras:[], recuentos:[], mermas:[], empleados:[],
    fijos:[["Alquiler","Local",1],["Luz","Suministros",10],["Agua","Suministros",15],["Seguros","Servicios",5],["Gestoría","Servicios",5],["Cuota de autónomo","Otros",30]].map(([nombre,categoria,dia]) => ({id:uid(), nombre, categoria, importe:"", dia})),
    tesoreria:{saldo:"", fecha:hoy(), movimientos:[]},
    appcc:{equipos:[["Cámara de cocina","frio",0,4],["Congelador","congelador",-25,-18]].map(([nombre,tipo,min,max]) => ({id:uid(), nombre, tipo, min, max})),
      tareas:[["Plancha, fogones y freidoras","diaria",""],["Suelos y superficies de cocina","diaria",""],["Baños","diaria",""],["Cámara por dentro","semanal",0]].map(([nombre,frecuencia,dia]) => ({id:uid(), nombre, frecuencia, dia})),
      registros:[], limpiezas:[], documentos:documentosBase()},
    fichajes:[], reservas:[], pedidos:[], eventos:[], grupos:[], lotes:[]
  };
}
/** Pone al día datos de versiones anteriores sin perder nada */
function normalizar(d){
  if (!d || typeof d !== "object" || !Array.isArray(d.platos) || !Array.isArray(d.ventas) || !d.ajustes || !d.objetivos) return null;
  if (d.v === 2) {
    d.ajustes = {...ajustesBase(), ...d.ajustes};
    const ivaDef = num(d.ajustes.ivaSoportado) || 10;
    d.ingredientes.forEach(i => { i.alergenos ||= []; if (i.iva == null) i.iva = ivaDef; });
    const b = vacio();
    ["elaboraciones","fichajes","reservas","pedidos","eventos"].forEach(k => d[k] ||= []);
    d.appcc ||= b.appcc;
    d.v = 3;
  }
  if (d.v === 3) {
    d.ajustes.plataformas ||= [{id:uid(), nombre:"Plataforma de delivery", comision:d.ajustes.comDelivery ?? 30}];
    d.grupos ||= []; d.lotes ||= [];
    if (d.appcc) d.appcc.documentos ||= documentosBase();
    d.v = 4;
  }
  return d.v === VERSION ? d : null;
}

/* Bar de ejemplo con tres meses de historia, coherente entre módulos */
function ejemplo(){
  const az = azarCon(11);
  const hoyS = hoy(), mes0 = mesActual(), inicio = mesMas(mes0, -3) + "-01";
  const Pv = (nombre, categoria, plazo) => ({id:uid(), nombre, categoria, plazo});
  const prov = {makro:Pv("Makro","Alimentación y limpieza",0), pesc:Pv("Pescados y Mariscos Ebro","Pescado",15), fruta:Pv("Frutas y Verduras La Huerta","Fruta y verdura",7),
    beb:Pv("Distribuciones Bebidas Aragón","Bebidas",30), pan:Pv("Panadería San Lorenzo","Pan",30), carne:Pv("Cárnicas del Jiloca","Carne",15)};
  // nombre, unidad, cantidad del paquete, precio del paquete, merma %, proveedor, stock mínimo (en kg/l/ud), [cambio de precio: días atrás, precio nuevo]
  const I = (nombre, unidad, cantidad, precio, merma, p, min, cambio) => ({id:uid(), nombre, unidad, cantidad, precio, merma, proveedor:prov[p].id, min, _cambio:cambio});
  const ing = {
    calamar:I("Calamar entero","kg",1,9.5,35,"pesc",4,[10,10.65]), merluza:I("Merluza en lomos","kg",1,12.8,5,"pesc",3),
    pan:I("Pan de bocadillo","ud",1,.35,0,"pan",30), harina:I("Harina de freír","kg",1,.9,0,"makro",3),
    girasol:I("Aceite de girasol","l",5,9,10,"makro",10), oliva:I("Aceite de oliva virgen extra","l",5,32,0,"makro",5,[38,34.5]),
    mayo:I("Mayonesa","kg",3.6,12.6,0,"makro",2), patata:I("Patata","kg",10,8,20,"fruta",20), huevo:I("Huevo","ud",30,6.3,0,"makro",60),
    cebolla:I("Cebolla","kg",5,4.5,10,"fruta",5), lechuga:I("Lechuga","ud",1,.8,25,"fruta",6), tomate:I("Tomate","kg",1,1.8,10,"fruta",5),
    atun:I("Atún en aceite","kg",1,11,0,"makro",2), jamon:I("Jamón serrano","kg",1,22,5,"carne",1.5), entrecot:I("Entrecot de ternera","kg",1,24,8,"carne",3),
    pollo:I("Pollo, contramuslo","kg",1,5.9,10,"carne",4), cafe:I("Café en grano","kg",1,16,0,"makro",3), leche:I("Leche entera","l",1,.95,0,"makro",12),
    cerveza:I("Cerveza de barril","l",30,63,0,"beb",30), refresco:I("Refresco en lata","ud",24,13.2,0,"beb",48), vino:I("Vino tinto D.O. Cariñena (botella)","ud",6,27,0,"beb",12),
    tarta:I("Tarta de queso casera (entera)","ud",1,9,0,"makro",1)
  };
  const AL = {calamar:["moluscos"], merluza:["pescado"], pan:["gluten"], harina:["gluten"], mayo:["huevo"], huevo:["huevo"], atun:["pescado"], leche:["leche"], cerveza:["gluten"], vino:["sulfitos"], tarta:["leche","huevo","gluten"]};
  const IV = {pan:4, harina:4, oliva:4, patata:4, huevo:4, cebolla:4, lechuga:4, tomate:4, leche:4, cerveza:21, refresco:21, vino:21};
  Object.entries(ing).forEach(([k,i]) => { i.alergenos = AL[k] || []; i.iva = IV[k] || 10; });
  // Elaboraciones intermedias (se hacen en cantidad y se usan en varios platos)
  const EL = (nombre, unidad, rinde, receta, vida) => ({id:uid(), nombre, unidad, rinde, vida, conservacion:"En cámara, entre 0 y 4 ºC", lineas:receta.map(([k,c]) => ({id:uid(), ing:ing[k].id, cantidad:c}))});
  const elab = {brava:EL("Salsa brava casera","kg",1,[["tomate",800],["cebolla",200],["oliva",100]],5), masa:EL("Masa de croquetas de jamón","kg",1.5,[["leche",1000],["harina",120],["jamon",250],["oliva",50]],3)};
  const L = (k, c) => ({id:uid(), ing:(ing[k] || elab[k]).id, cantidad:c});
  // nombre, categoría, precio con IVA, receta (cantidades en g, ml o ud), unidades al mes de base
  const P = (nombre, categoria, precio, receta, base) => ({id:uid(), nombre, categoria, precio, lineas:receta.map(([k,c]) => L(k,c)), vendidas:{}, _base:base});
  const platos = [
    P("Patatas bravas","Raciones",5,[["patata",250],["girasol",40],["brava",60],["mayo",20]],420),
    P("Ración de calamares","Raciones",11.5,[["calamar",200],["harina",30],["girasol",50]],160),
    P("Croquetas caseras de jamón","Raciones",8.5,[["masa",240],["harina",20],["huevo",1],["girasol",50]],220),
    P("Ensalada mixta","Raciones",8,[["lechuga",.5],["tomate",150],["atun",60],["cebolla",20],["huevo",1],["oliva",15]],130),
    P("Ración de tortilla de patata","Raciones",4,[["patata",150],["huevo",1.5],["cebolla",30],["oliva",25]],380),
    P("Huevos rotos con jamón","Raciones",9.5,[["patata",200],["huevo",2],["jamon",80],["girasol",40]],210),
    P("Bocadillo de calamares","Bocadillos",6.5,[["calamar",120],["pan",1],["harina",20],["girasol",30],["mayo",15]],300),
    P("Bocadillo de jamón y tomate","Bocadillos",5.5,[["pan",1],["jamon",60],["tomate",50],["oliva",10]],180),
    P("Entrecot a la brasa con patatas","Principales",19.5,[["entrecot",300],["patata",200],["girasol",40]],70),
    P("Merluza a la romana","Principales",15,[["merluza",180],["harina",30],["huevo",1],["girasol",50]],60),
    P("Pollo al ajillo","Principales",11,[["pollo",300],["oliva",30]],90),
    P("Tarta de queso casera","Postres",5,[["tarta",.1]],150),
    P("Caña de cerveza","Bebidas",2.2,[["cerveza",200]],1600),
    P("Refresco","Bebidas",2.5,[["refresco",1]],700),
    P("Copa de vino tinto","Bebidas",2.8,[["vino",.2]],500),
    P("Café con leche","Bebidas",1.6,[["cafe",8],["leche",120]],1100)
  ];
  const precioEn = (i, fecha) => i._cambio && fecha >= sumaDias(hoyS, -i._cambio[0]) ? i._cambio[1] : i.precio;
  Object.values(ing).forEach(i => { i.historial = [{fecha:inicio, precio:i.precio}]; if (i._cambio) { i.historial.push({fecha:sumaDias(hoyS, -i._cambio[0]), precio:i._cambio[1]}); i.precio = i._cambio[1]; } });

  // Ventas diarias (lunes cerrado), con estacionalidad por mes
  const baseDia = [0,600,620,720,1040,1320,950], temporada = {[mesMas(mes0,-3)]:1.02, [mesMas(mes0,-2)]:.97, [mesMas(mes0,-1)]:.95, [mes0]:1.0};
  const ventas = [];
  for (let f = inicio; f < hoyS; f = sumaDias(f, 1)) {
    const wd = diaSem(f); if (!baseDia[wd]) continue;
    const t = baseDia[wd] * (temporada[mesDe(f)] || 1) * (0.88 + az() * 0.24);
    const pc = wd >= 5 ? .40 + az() * .06 : .48 + az() * .08, delivery = Math.round(t * (.08 + az() * .04)), comida = Math.round((t - delivery) * pc), cena = Math.round(t - delivery) - comida, sala = comida + cena;
    const efectivo = Math.round(sala * (0.26 + az() * .08));
    let descuadre = az() < .15 ? -Math.round(2 + az() * 6) : 0;
    if (f === sumaDias(hoyS, -4) && wd) descuadre = -42;
    ventas.push({id:uid(), fecha:f, comida, cena, delivery, comensales:Math.round(sala / (13.5 + az() * 2)), efectivo:efectivo + descuadre, tarjeta:sala - efectivo});
  }
  // Unidades vendidas por plato y mes, proporcionales a lo vendido
  const totalBase = sum(platos, p => p._base * p.precio);
  for (let k = -3; k <= 0; k++) {
    const m = mesMas(mes0, k), vm = sum(ventas.filter(v => mesDe(v.fecha) === m), v => v.comida + v.cena + v.delivery);
    platos.forEach(p => { p.vendidas[m] = Math.round(p._base * vm / totalBase * (0.9 + az() * .2)); });
  }
  // Compras: lo consumido según recetas, +3,5 % de merma no apuntada, en albaranes semanales o quincenales
  const compras = [], porProv = {};
  Object.entries(ing).forEach(([k,i]) => { (porProv[i.proveedor] ||= []).push(i); });
  const ingPorId = Object.fromEntries(Object.values(ing).map(i => [i.id, i])), elabPorId = Object.fromEntries(Object.values(elab).map(e => [e.id, e]));
  const expandir = (id, cant, f) => { const e = elabPorId[id]; if (!e) return f(ingPorId[id], cant); e.lineas.forEach(x => expandir(x.ing, x.cantidad * cant / UNI[e.unidad].f / e.rinde, f)); };
  const consumoMes = m => { const c = {}; platos.forEach(p => p.lineas.forEach(l => expandir(l.ing, l.cantidad, (i, q) => { c[i.id] = (c[i.id] || 0) + (p.vendidas[m] || 0) * q / UNI[i.unidad].f / (1 - i.merma/100); }))); return c; };
  for (let k = -3; k <= 0; k++) {
    const m = mesMas(mes0, k), dm = diasDelMes(m), c = consumoMes(m);
    if (k === 0) { const f = dm / Math.max(+hoyS.slice(8, 10) - 1, 1); Object.keys(c).forEach(x => c[x] *= f); }  // mes en curso: se compra para el mes entero
    Object.values(prov).forEach(pv => {
      const entregas = ["pesc","fruta","pan"].some(x => prov[x].id === pv.id) ? [3,10,17,24] : [5,19];
      entregas.forEach(dia => {
        const fecha = `${m}-${String(Math.min(dia, dm)).padStart(2,"0")}`;
        if (fecha >= hoyS) return;
        const lineas = (porProv[pv.id] || []).map(i => {
          const cant = (c[i.id] || 0) * 1.035 / entregas.length;
          const paq = Math.max(cant > 0 ? Math.ceil(cant / i.cantidad) : 0, 0);
          return paq ? {id:uid(), ing:i.id, paquetes:paq, precio:precioEn(i, fecha)} : null;
        }).filter(Boolean);
        if (!lineas.length) return;
        const vence = sumaDias(fecha, pv.plazo);
        const frio = ["pesc","carne"].some(x => prov[x].id === pv.id);
        compras.push({id:uid(), fecha, proveedor:pv.id, numero:`A-${fecha.replace(/-/g,"").slice(2)}-${pv.nombre.slice(0,3).toUpperCase()}`, lineas, vence, pagada: vence < hoyS,
          recepcion: fecha >= sumaDias(hoyS, -30) ? {temp: frio ? Math.round((1.5 + az() * 2.5) * 10) / 10 : "", estado:"ok", nota:""} : null});
      });
    });
  }
  // Recuentos de inventario el día 1 de cada mes: unos 5 días de consumo
  const recuentos = [];
  for (let k = -3; k <= 0; k++) {
    const m = mesMas(mes0, k), c = consumoMes(k === 0 ? mesMas(mes0, -1) : m), dm = diasDelMes(m);
    const lineas = {}; Object.values(ing).forEach(i => { lineas[i.id] = Math.round((c[i.id] || 0) / dm * (4 + az() * 2) * 10) / 10; });
    recuentos.push({id:uid(), fecha:`${m}-01`, lineas});
  }
  // Mermas
  const mermas = [], prods = [["Pan de bocadillo","ud",.35,"Sobró del día"],["Tortilla de patata entera","ud",4.2,"Sobró del día"],["Leche entera","l",.95,"Caducado"],["Calamar entero","kg",10.65,"En mal estado"],
    ["Entrecot","rac",8.1,"Devuelto por un cliente"],["Croquetas caseras","rac",2,"Error en cocina"],["Lechuga","ud",.8,"En mal estado"],["Copa de vino","ud",4.5,"Rotura o caída"]];
  for (let f = inicio; f < hoyS; f = sumaDias(f, 1 + Math.floor(az() * 3))) {
    const [producto, unidad, coste, motivo] = prods[Math.floor(az() * prods.length)];
    mermas.push({id:uid(), fecha:f, producto, cantidad: unidad === "ud" && producto.startsWith("Pan") ? 6 + Math.floor(az()*10) : unidad === "kg" ? Math.round((.4 + az()) * 10)/10 : 1 + Math.floor(az()*3), unidad, coste, motivo});
  }
  const E = (nombre, puesto, bruto, pagas, horas, turnos) => ({id:uid(), nombre, puesto, bruto, pagas, horas, turnos});
  const F = (nombre, categoria, importe, dia) => ({id:uid(), nombre, categoria, importe, dia});
  Object.values(ing).forEach(i => delete i._cambio); platos.forEach(p => delete p._base);
  const empleados = [E("Ana","Camarera",1450,14,40,["","10-16","10-16","10-16/20-23","10-16/20-24","12-16/20-24",""]),
    E("Jorge","Cocinero",1750,14,40,["","11-16/20-23","11-16/20-23","11-16/20-23","11-16/20-24","11-16/20-24",""]),
    E("Lucía","Camarera de fin de semana",750,14,20,["","","","","20-24","11-16/20-24","11-17"]),
    E("Sergio","Ayudante de cocina",700,14,20,["","","","","12-16/20-24","12-16","11-17"])];
  // Fichajes de las dos últimas semanas, con los minutos de más o de menos de la vida real
  const hhmm = h => { const t = ((Math.round(h * 60) % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2,"0")}:${String(t % 60).padStart(2,"0")}`; };
  const fichajes = [];
  for (let f = sumaDias(hoyS, -14); f < hoyS; f = sumaDias(f, 1)) empleados.forEach(e => {
    const txt = e.turnos[diaSem(f)]; if (!txt) return;
    txt.split("/").forEach(tramo => { const [a, b] = tramo.split("-").map(Number); if (!isFinite(a) || !isFinite(b)) return;
      fichajes.push({id:uid(), emp:e.id, fecha:f, entrada:hhmm(a - 5/60 + az() * 8/60), salida:hhmm(b + az() * (e.nombre === "Jorge" ? 35 : 12) / 60)}); });
  });
  // APPCC: lecturas de temperatura y limpiezas del último mes (hoy está pendiente)
  const equipos = [["Cámara de cocina","frio",0,4],["Congelador","congelador",-25,-18],["Botellero de barra","frio",1,8]].map(([nombre,tipo,min,max]) => ({id:uid(), nombre, tipo, min, max}));
  const tareas = [["Plancha, fogones y freidoras","diaria",""],["Suelos y superficies de cocina","diaria",""],["Baños","diaria",""],["Cámara por dentro","semanal",1],["Campana y filtros","semanal",4]].map(([nombre,frecuencia,dia]) => ({id:uid(), nombre, frecuencia, dia}));
  const registros = [], limpiezas = [];
  for (let f = sumaDias(hoyS, -30); f < hoyS; f = sumaDias(f, 1)) {
    if (!diaSem(f)) continue;
    equipos.forEach(q => { let t = q.min + (q.max - q.min) * (.25 + az() * .5), accion = "";
      if (q.nombre === "Botellero de barra" && f === sumaDias(hoyS, -12)) { t = 9.5; accion = "Puerta mal cerrada. Se cierra y se revisa la goma; a las 2 horas, 5 ºC."; }
      registros.push({id:uid(), fecha:f, hora:hhmm(9.5 + az() * .4), equipo:q.id, temp:Math.round(t * 10) / 10, accion, quien:"Jorge"}); });
    tareas.forEach(t => { if (t.frecuencia === "semanal" && diaSem(f) !== t.dia) return; if (az() < .06) return; limpiezas.push({id:uid(), fecha:f, tarea:t.id, quien: az() < .5 ? "Ana" : "Jorge"}); });
  }
  // Reservas de los próximos días
  const nombresR = ["García","Martínez","López","Sánchez","Pérez","Gómez","Martín","Jiménez","Ruiz","Hernández","Díaz","Moreno","Álvarez","Romero"];
  const reservas = [];
  for (let k = 0; k < 8; k++) { const f = sumaDias(hoyS, k), wd = diaSem(f); if (!wd) continue;
    const n = wd >= 4 ? 3 + Math.floor(az() * 4) : Math.floor(az() * 2);
    for (let j = 0; j < n; j++) reservas.push({id:uid(), fecha:f, turno: j % 3 === 2 ? "comida" : "cena", hora: j % 3 === 2 ? "14:00" : ["21:00","21:30","22:00"][j % 3], nombre:nombresR[Math.floor(az() * nombresR.length)], personas:2 + Math.floor(az() * 5), telefono:"", nota: j === 1 ? "Cumpleaños" : ""}); }
  // Días especiales que vienen (festivos)
  const eventos = [];
  for (let k = 0; k < 100; k++) { const f = sumaDias(hoyS, k), fs = FESTIVOS.find(x => x[0] === f.slice(5)); if (fs) eventos.push({id:uid(), fecha:f, nombre:fs[1], factor:fs[2]}); }
  // Un pedido enviado ayer a la frutería, pendiente de llegar
  const pedidos = [{id:uid(), fecha:sumaDias(hoyS, -1), proveedor:prov.fruta.id, estado:"enviado", lineas:[{ing:ing.patata.id, paquetes:6},{ing:ing.tomate.id, paquetes:8},{ing:ing.lechuga.id, paquetes:10},{ing:ing.cebolla.id, paquetes:2}]}];
  // Grupos y eventos: una comunión con señal, un cumpleaños con un celíaco y una cena de empresa por cerrar
  const pid = n => platos.find(p => p.nombre === n).id, M = (n, r) => ({id:uid(), plato:pid(n), raciones:r});
  const primerDia = (k, wd) => { let f = sumaDias(hoyS, k); while (diaSem(f) !== wd || FESTIVOS.some(x => x[0] === f.slice(5))) f = sumaDias(f, 1); return f; };
  const grupos = [
    {id:uid(), fecha:primerDia(9, 6), turno:"comida", hora:"14:30", cliente:"Familia Lázaro", telefono:"", tipo:"Comunión", personas:34, estado:"confirmado", precio:55, extra:4.5, senal:300, senalCobrada:true, alergias:[], nota:"Mesa larga en el comedor. Tarta la traen ellos.",
      menu:[M("Croquetas caseras de jamón",.5), M("Ensalada mixta",.5), M("Ración de calamares",.5), M("Entrecot a la brasa con patatas",1), M("Tarta de queso casera",1)]},
    {id:uid(), fecha:primerDia(2, 5), turno:"cena", hora:"21:30", cliente:"Cumpleaños de Marta", telefono:"", tipo:"Cumpleaños", personas:12, estado:"confirmado", precio:28, extra:3, senal:60, senalCobrada:false, alergias:["gluten"], nota:"Una persona celíaca.",
      menu:[M("Patatas bravas",.5), M("Croquetas caseras de jamón",.5), M("Huevos rotos con jamón",.5), M("Pollo al ajillo",1), M("Tarta de queso casera",1)]},
    {id:uid(), fecha:primerDia(20, 4), turno:"cena", hora:"21:00", cliente:"Cena de empresa Talleres Ebro", telefono:"", tipo:"Cena de empresa", personas:22, estado:"presupuesto", precio:30, extra:5, senal:"", senalCobrada:false, alergias:[], nota:"Piden presupuesto con vino incluido.",
      menu:[M("Croquetas caseras de jamón",.5), M("Ración de calamares",.5), M("Ensalada mixta",.5), M("Merluza a la romana",1), M("Tarta de queso casera",1)]}
  ];
  // Lotes de elaboraciones en cámara (uno ya caducado, para que salte el aviso)
  const lotes = [
    {id:uid(), elab:elab.brava.id, fecha:sumaDias(hoyS, -6), cantidad:.6, quien:"Jorge", estado:"activo", codigo:`SB-${sumaDias(hoyS, -6).slice(8,10)}${sumaDias(hoyS, -6).slice(5,7)}`},
    {id:uid(), elab:elab.brava.id, fecha:sumaDias(hoyS, -1), cantidad:1, quien:"Jorge", estado:"activo", codigo:`SB-${sumaDias(hoyS, -1).slice(8,10)}${sumaDias(hoyS, -1).slice(5,7)}`},
    {id:uid(), elab:elab.masa.id, fecha:sumaDias(hoyS, -1), cantidad:.5, quien:"Sergio", estado:"activo", codigo:`MC-${sumaDias(hoyS, -1).slice(8,10)}${sumaDias(hoyS, -1).slice(5,7)}`}
  ];
  // Delivery: precio en la plataforma y coste del envase
  platos.forEach(p => { if (p.categoria === "Bebidas") return; p.envase = p.categoria === "Principales" ? .45 : .3; p.precioDelivery = p.nombre === "Patatas bravas" ? 6 : p.nombre === "Croquetas caseras de jamón" ? 9.9 : ""; });
  // Revisiones y documentos
  const documentos = documentosBase(), hace = (n, d) => { documentos[n].ultima = sumaDias(hoyS, -d); };
  hace(0, 80); hace(1, 356); hace(2, 200); hace(3, 400); hace(4, 120);
  documentos[0].nota = "Contrato con la empresa de control de plagas: visita cada 3 meses.";
  return {v:VERSION, ejemplo:true,
    ajustes:{...ajustesBase(), negocio:"Bar Ejemplo", abiertos:[false,true,true,true,true,true,true], aforo:60, tipoLocal:"bar", tpv:"revo", plataformas:[{id:uid(), nombre:"Glovo", comision:30}]},
    objetivos:{food:30, personal:32, prime:62, ebitda:10},
    proveedores:Object.values(prov).map(p => ({...p, telefono:""})), ingredientes:Object.values(ing), elaboraciones:Object.values(elab), platos, ventas, compras, recuentos, mermas, empleados,
    fijos:[F("Alquiler del local","Local",2100,1),F("SGAE y licencias","Local",45,1),F("Marketing y redes","Otros",80,3),F("Seguros","Servicios",110,5),F("Gestoría","Servicios",120,5),
           F("Internet y teléfono","Suministros",60,8),F("Luz","Suministros",520,10),F("Gas","Suministros",180,12),F("Agua","Suministros",70,15),
           F("Préstamo de la cocina","Financieros",280,20),F("Limpieza y mantenimiento","Servicios",150,25),F("Cuota de autónomo","Otros",315,30)],
    tesoreria:{saldo:6450, fecha:hoyS, movimientos:[{id:uid(), fecha:sumaDias(hoyS, 9), concepto:"Revisión anual de extintores", importe:-180}]},
    appcc:{equipos, tareas, registros, limpiezas, documentos}, fichajes, reservas, pedidos, eventos, grupos, lotes
  };
}
const valido = d => !!normalizar(d);
