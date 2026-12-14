/* ===== Modelo de datos ===== */
const VERSION = 2;
const UNI = {kg:{uso:"g", f:1000, txt:"kg"}, l:{uso:"ml", f:1000, txt:"litros"}, ud:{uso:"ud", f:1, txt:"unidades"}};
const CATEGORIAS_PLATO = ["Raciones","Bocadillos","Principales","Postres","Bebidas"];
const CATEGORIAS_GASTO = ["Local","Suministros","Servicios","Financieros","Otros"];
const MOTIVOS = ["Caducado","En mal estado","Sobró del día","Error en cocina","Devuelto por un cliente","Rotura o caída","Otros"];

function vacio(){
  return {v:VERSION, ejemplo:false,
    ajustes:{negocio:"", iva:10, abiertos:[true,true,true,true,true,true,true], comTarjeta:0.5, comDelivery:30, ss:32, diaNominas:30, ivaSoportado:10},
    objetivos:{food:30, personal:32, prime:62, ebitda:10},
    proveedores:[], ingredientes:[], platos:[], ventas:[], compras:[], recuentos:[], mermas:[], empleados:[],
    fijos:[["Alquiler","Local",1],["Luz","Suministros",10],["Agua","Suministros",15],["Seguros","Servicios",5],["Gestoría","Servicios",5],["Cuota de autónomo","Otros",30]].map(([nombre,categoria,dia]) => ({id:uid(), nombre, categoria, importe:"", dia})),
    tesoreria:{saldo:"", fecha:hoy(), movimientos:[]}
  };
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
    pollo:I("Pollo, contramuslo","kg",1,5.9,10,"carne",4), cafe:I("Café en grano","kg",1,16,0,"makro",2), leche:I("Leche entera","l",1,.95,0,"makro",12),
    cerveza:I("Cerveza de barril","l",30,63,0,"beb",30), refresco:I("Refresco en lata","ud",24,13.2,0,"beb",48), vino:I("Vino tinto D.O. Cariñena (botella)","ud",6,27,0,"beb",12),
    tarta:I("Tarta de queso casera (entera)","ud",1,9,0,"makro",1)
  };
  const L = (k, c) => ({id:uid(), ing:ing[k].id, cantidad:c});
  // nombre, categoría, precio con IVA, receta (cantidades en g, ml o ud), unidades al mes de base
  const P = (nombre, categoria, precio, receta, base) => ({id:uid(), nombre, categoria, precio, lineas:receta.map(([k,c]) => L(k,c)), vendidas:{}, _base:base});
  const platos = [
    P("Patatas bravas","Raciones",5,[["patata",250],["girasol",40],["mayo",30]],420),
    P("Ración de calamares","Raciones",11.5,[["calamar",200],["harina",30],["girasol",50]],160),
    P("Croquetas caseras de jamón","Raciones",8.5,[["jamon",60],["leche",250],["harina",60],["girasol",50],["huevo",1]],220),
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
  const consumoMes = m => { const c = {}; platos.forEach(p => p.lineas.forEach(l => { const i = Object.values(ing).find(x => x.id === l.ing); c[i.id] = (c[i.id] || 0) + (p.vendidas[m] || 0) * l.cantidad / UNI[i.unidad].f / (1 - i.merma/100); })); return c; };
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
        compras.push({id:uid(), fecha, proveedor:pv.id, numero:`A-${fecha.replace(/-/g,"").slice(2)}-${pv.nombre.slice(0,3).toUpperCase()}`, lineas, vence, pagada: vence < hoyS});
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
  return {v:VERSION, ejemplo:true,
    ajustes:{negocio:"Bar Ejemplo", iva:10, abiertos:[false,true,true,true,true,true,true], comTarjeta:0.5, comDelivery:30, ss:32, diaNominas:30, ivaSoportado:10},
    objetivos:{food:30, personal:32, prime:62, ebitda:10},
    proveedores:Object.values(prov), ingredientes:Object.values(ing), platos, ventas, compras, recuentos, mermas,
    empleados:[E("Ana","Camarera",1450,14,40,["","10-16","10-16","10-16/20-23","10-16/20-24","12-16/20-24",""]),
               E("Jorge","Cocinero",1750,14,40,["","11-16/20-23","11-16/20-23","11-16/20-23","11-16/20-24","11-16/20-24",""]),
               E("Lucía","Camarera de fin de semana",750,14,20,["","","","","20-24","11-16/20-24","11-17"]),
               E("Sergio","Ayudante de cocina",700,14,20,["","","","","12-16/20-24","12-16","11-17"])],
    fijos:[F("Alquiler del local","Local",2100,1),F("SGAE y licencias","Local",45,1),F("Marketing y redes","Otros",80,3),F("Seguros","Servicios",110,5),F("Gestoría","Servicios",120,5),
           F("Internet y teléfono","Suministros",60,8),F("Luz","Suministros",520,10),F("Gas","Suministros",180,12),F("Agua","Suministros",70,15),
           F("Préstamo de la cocina","Financieros",280,20),F("Limpieza y mantenimiento","Servicios",150,25),F("Cuota de autónomo","Otros",315,30)],
    tesoreria:{saldo:6450, fecha:hoyS, movimientos:[{id:uid(), fecha:sumaDias(hoyS, 9), concepto:"Revisión anual de extintores", importe:-180}]}
  };
}
const valido = d => d && d.v === VERSION && Array.isArray(d.platos) && Array.isArray(d.ventas) && d.ajustes && d.objetivos;
