// Datos FICTICIOS de la demo por puesto (página para trabajadores).
// Igual que la demo por sectores: las cifras de cada pantalla cuadran entre sí.
// Los nombres de obras, clientes y referencias son inventados.
import { eur, pct, num, formatear } from '../lib/formato';
import { PERIODO, MESES, estado, type SectorDemo } from './demo';

// Nombre completo de cada uno de los 12 meses de la demo (los mismos que MESES)
const hoy = new Date();
const mesLargo = (i: number) => new Date(hoy.getFullYear(), hoy.getMonth() - 12 + i, 1).toLocaleDateString('es-ES', { month: 'long' });

const pedir = (puesto: string) => `/contacto/?tipo=trabajador&puesto=${encodeURIComponent(puesto)}`;
const redondear1 = (n: number) => Math.round(n * 10) / 10;
const signo = (n: number, dec = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n), dec)}`;

// =====================================================================
//  JEFE DE OBRA
// =====================================================================
const obras = [
  { n: 'Bloque de 12 viviendas', previstas: 4800, avance: 0.62, reales: 3105 },
  { n: 'Nave logística', previstas: 2600, avance: 0.8, reales: 2050 },
  { n: 'Reforma de oficinas', previstas: 1200, avance: 0.55, reales: 812 },
  { n: 'Local comercial', previstas: 650, avance: 0.9, reales: 602 },
  { n: 'Chalet unifamiliar', previstas: 2100, avance: 0.35, reales: 838 },
  { n: 'Rehabilitación de fachada', previstas: 900, avance: 0.2, reales: 171 },
].map((o) => {
  const tocaban = Math.round(o.previstas * o.avance);
  const desv = (o.reales / tocaban - 1) * 100;
  const alAcabar = Math.round(o.reales / o.avance);
  return { ...o, tocaban, desv, alAcabar, deMas: o.reales - tocaban };
});
const oReales = obras.reduce((a, o) => a + o.reales, 0);
const oTocaban = obras.reduce((a, o) => a + o.tocaban, 0);
const oDesvMedia = (oReales / oTocaban - 1) * 100;
const oPeor = [...obras].sort((a, b) => b.desv - a.desv);
const oVigilar = obras.filter((o) => o.desv > 10);
const estadoObra = (d: number) => (d > 10 ? estado('alto', 'Revisar') : d > 3 ? estado('medio', 'Vigilar') : estado('ok', 'En lo previsto'));

const materiales = [
  { m: 'Ladrillo cerámico (palés)', obra: 'Bloque de 12 viviendas', necesito: 18, tengo: 6, pedido: false },
  { m: 'Tubo multicapa 20 mm (m)', obra: 'Reforma de oficinas', necesito: 350, tengo: 120, pedido: false },
  { m: 'Mallazo (paneles)', obra: 'Chalet unifamiliar', necesito: 60, tengo: 15, pedido: false },
  { m: 'Hormigón HA-25 (m³)', obra: 'Nave logística', necesito: 45, tengo: 0, pedido: true },
  { m: 'Cemento (sacos)', obra: 'Chalet unifamiliar', necesito: 120, tengo: 40, pedido: true },
  { m: 'Mortero monocapa (sacos)', obra: 'Rehabilitación de fachada', necesito: 160, tengo: 0, pedido: true },
  { m: 'Placa de yeso (uds.)', obra: 'Reforma de oficinas', necesito: 210, tengo: 210, pedido: false },
  { m: 'Perfil de aluminio (barras)', obra: 'Local comercial', necesito: 24, tengo: 24, pedido: false },
].map((x) => ({ ...x, falta: Math.max(0, x.necesito - x.tengo) }));
const pendientePorObra = [
  { nombre: 'Bloque de 12 viviendas', valor: 4320 },
  { nombre: 'Nave logística', valor: 3780 },
  { nombre: 'Chalet unifamiliar', valor: 1950 },
  { nombre: 'Reforma de oficinas', valor: 1130 },
  { nombre: 'Rehabilitación de fachada', valor: 1040 },
];

const jefeObra: SectorDemo = {
  id: 'jefe-de-obra',
  nombre: 'Jefe de obra',
  paraQuien: 'un jefe de obra',
  empresa: 'Mis obras',
  buscar: 'Buscar obra, material…',
  avisos: 5,
  pedir: pedir('Jefe de obra'),
  masModulos: [
    { nombre: 'Certificaciones', icono: 'receipt' },
    { nombre: 'Seguridad y EPIs', icono: 'shield-check' },
    { nombre: 'Maquinaria y alquileres', icono: 'truck' },
    { nombre: 'Horas por persona', icono: 'user-check' },
    { nombre: 'Lista de entrega de obra', icono: 'list-checks' },
    { nombre: 'Informe para mi jefe', icono: 'printer' },
  ],
  modulos: [
    {
      id: 'obras', nombre: 'Obras y horas', icono: 'hard-hat',
      vista: {
        pagina: 'Horas por obra',
        meta: `${PERIODO} · ${obras.length} obras en curso · ${num(oReales)} h trabajadas`,
        pregunta: '¿Qué obra se está comiendo más horas de las previstas?',
        respuesta: `La ${oPeor[0].n.toLowerCase()}: va al ${pct(oPeor[0].avance * 100)} y ya lleva ${num(oPeor[0].reales)} h, cuando para ese avance tocaban ${num(oPeor[0].tocaban)}. Son ${num(oPeor[0].deMas)} h de más (un ${pct(Math.round(oPeor[0].desv))}). El ${oPeor[1].n.toLowerCase()} también se desvía un ${pct(Math.round(oPeor[1].desv))}; el resto va según lo previsto.`,
        kpis: [
          { etiqueta: 'Obras en curso', valor: num(obras.length), delta: '+1', direccion: 'sube', bueno: true,
            serie: [4, 4, 5, 5, 6, 6, 5, 4, 5, 5, 5, 6] },
          { etiqueta: 'Horas del mes', valor: formatear(1284, 'h'), delta: '+6,1 %', direccion: 'sube', bueno: true,
            serie: [1080, 1050, 1150, 1190, 1240, 1260, 1210, 820, 1180, 1220, 1210, 1284] },
          { etiqueta: 'Desviación de horas', valor: `${signo(oDesvMedia)} %`, delta: '+1,2 pts', direccion: 'sube', bueno: false,
            serie: [2.1, 2.6, 2.4, 3.1, 3.3, 2.9, 3.5, 3.6, 3.4, 3.9, 3.8, redondear1(oDesvMedia)] },
          { etiqueta: 'Obras desviadas (+10 %)', valor: num(oVigilar.length), delta: '+1', direccion: 'sube', bueno: false,
            serie: [0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, oVigilar.length] },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Desviación de horas por obra', formato: 'pct', destacar: 'ninguno', negativoMalo: false,
            referencia: { valor: 10, nombre: 'Tu límite' },
            datos: oPeor.map((o) => ({ etiqueta: o.n, valor: redondear1(o.desv), malo: o.desv > 10 })),
            nota: 'Horas gastadas frente a las que tocaban según el avance. En rojo, las que pasan de tu límite.' },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: `${oPeor[0].n}: ${num(oPeor[0].deMas)} h de más`, detalle: `Si sigue así, acabará en ${num(oPeor[0].alAcabar)} h; tenías previstas ${num(oPeor[0].previstas)}.` },
            { nivel: 'medio', titulo: `${oPeor[1].n}: ${signo(oPeor[1].desv, 0)} % de horas`, detalle: `Previsión al acabar: ${num(oPeor[1].alAcabar - oPeor[1].previstas)} h por encima de lo previsto.` },
            { nivel: 'info', titulo: 'Local comercial: entrega en 9 días', detalle: 'Va al 90 %. Quedan remates y limpieza.' },
            { nivel: 'info', titulo: '2 partes de trabajo sin firmar', detalle: 'De ayer, en la nave logística.' },
          ] },
          { tipo: 'tabla', titulo: 'Detalle por obra', ancho: 'completo',
            columnas: [
              { titulo: 'Obra' }, { titulo: 'Avance', num: true }, { titulo: 'Horas previstas', num: true, ocultarMovil: true },
              { titulo: 'Horas gastadas', num: true, ocultarMovil: true }, { titulo: 'Previsión al acabar', num: true, ocultarMovil: true },
              { titulo: 'Desviación', num: true }, { titulo: 'Estado' },
            ],
            filas: obras.map((o) => [
              o.n, pct(o.avance * 100), formatear(o.previstas, 'h'), formatear(o.reales, 'h'), formatear(o.alAcabar, 'h'),
              `${signo(o.desv)} %`, estadoObra(o.desv),
            ]),
            pie: `Mostrando las ${obras.length} obras en curso` },
        ],
      },
    },
    {
      id: 'material', nombre: 'Material', icono: 'package',
      vista: {
        pagina: 'Material para la semana que viene',
        meta: `Próxima semana · 24 materiales · ${obras.length} obras`,
        pregunta: '¿Qué material me falta para la semana que viene?',
        respuesta: `Te faltan 9 de los 24 materiales que vas a necesitar, y 4 todavía no están pedidos. El más urgente es el ladrillo del bloque: faltan ${materiales[0].falta} palés y, si no se piden hoy, la cuadrilla se queda parada el jueves.`,
        kpis: [
          { etiqueta: 'Materiales que necesitas', valor: '24', periodo: 'Para la próxima semana' },
          { etiqueta: 'Te faltan', valor: '9', delta: '−3', direccion: 'baja', bueno: true, periodo: 'vs. semana pasada' },
          { etiqueta: 'Sin pedir todavía', valor: '4', delta: '+1', direccion: 'sube', bueno: false, periodo: 'vs. semana pasada' },
          { etiqueta: 'Material pendiente', valor: eur(pendientePorObra.reduce((a, p) => a + p.valor, 0)), periodo: 'Pedido o por pedir' },
        ],
        bloques: [
          { tipo: 'segmentos', titulo: 'Material pendiente de recibir, por obra', partes: pendientePorObra },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: `Ladrillo para el bloque: faltan ${materiales[0].falta} palés`, detalle: 'Sin pedir. Si no llega el miércoles, se para la cuadrilla.' },
            { nivel: 'alto', titulo: `Tubo multicapa sin pedir: faltan ${materiales[1].falta} m`, detalle: 'Para la reforma de oficinas.' },
            { nivel: 'medio', titulo: `Mallazo del chalet: faltan ${materiales[2].falta} paneles`, detalle: 'El proveedor tarda 3 días.' },
            { nivel: 'info', titulo: 'El hormigón de la nave llega el lunes', detalle: 'Confirma la bomba con el proveedor.' },
          ] },
          { tipo: 'tabla', titulo: 'Material por obra', ancho: 'completo',
            columnas: [
              { titulo: 'Material' }, { titulo: 'Obra', ocultarMovil: true }, { titulo: 'Necesito', num: true, ocultarMovil: true },
              { titulo: 'En obra', num: true, ocultarMovil: true }, { titulo: 'Falta', num: true }, { titulo: 'Estado' },
            ],
            filas: materiales.map((x) => [
              x.m, x.obra, num(x.necesito), num(x.tengo), x.falta ? num(x.falta) : '—',
              !x.falta ? estado('ok', 'Completo') : x.pedido ? estado('info', 'Pedido') : estado('alto', 'Sin pedir'),
            ]),
            pie: 'Mostrando 8 de 24 materiales' },
        ],
      },
    },
    { id: 'partes', nombre: 'Partes de trabajo', icono: 'file-text' },
    { id: 'calendario', nombre: 'Calendario de obras', icono: 'calendar-days' },
    { id: 'subcontratas', nombre: 'Subcontratas', icono: 'users' },
  ],
};

// =====================================================================
//  COMERCIAL
// =====================================================================
const LIMITE_VISITA = 45;
const clientes = [
  { n: 'Distribuciones Norte', dias: 62, compras: 18400, tendencia: -12 },
  { n: 'Hotel Los Arcos', dias: 51, compras: 9800, tendencia: -4 },
  { n: 'Talleres Gómez', dias: 48, compras: 6150, tendencia: 2 },
  { n: 'Panadería San Juan', dias: 47, compras: 3200, tendencia: -18 },
  { n: 'Construcciones Ríos', dias: 46, compras: 5900, tendencia: 6 },
  { n: 'Ferretería del Centro', dias: 33, compras: 14600, tendencia: 9 },
  { n: 'Supermercado El Sol', dias: 12, compras: 22300, tendencia: 15 },
  { n: 'Bar Restaurante La Plaza', dias: 8, compras: 4700, tendencia: 3 },
];
const sinVisita = clientes.filter((c) => c.dias > LIMITE_VISITA);
const sinVisitaCompras = sinVisita.reduce((a, c) => a + c.compras, 0);
const estadoCliente = (d: number) => (d > LIMITE_VISITA ? estado('alto', 'Visitar ya') : d > 30 ? estado('medio', 'Esta semana') : estado('ok', 'Al día'));

const ventasMes = [33800, 35200, 38900, 41600, 39400, 42800, 44100, 40200, 28600, 43500, 39700, 41250];
const OBJ_MES = 40000;
const ventas12 = ventasMes.reduce((a, v) => a + v, 0);
const objetivo12 = OBJ_MES * 12;
const faltaObjetivo = objetivo12 - ventas12;
const pedidosMes = 33;
const pedidoMedio = Math.round(ventasMes[11] / pedidosMes);
const mesesEncima = ventasMes.filter((v) => v >= OBJ_MES).length;
const iFlojo = ventasMes.indexOf(Math.min(...ventasMes));
const ofertasAbiertas = 7840;
const familias = [
  { nombre: 'Línea profesional', valor: 168900 },
  { nombre: 'Recambios', valor: 121400 },
  { nombre: 'Consumibles', valor: 94300 },
  { nombre: 'Maquinaria', valor: 58200 },
  { nombre: 'Servicios', valor: 26250 },
];

const comercial: SectorDemo = {
  id: 'comercial',
  nombre: 'Comercial',
  paraQuien: 'un comercial',
  empresa: 'Mi cartera',
  buscar: 'Buscar cliente, producto…',
  avisos: 4,
  pedir: pedir('Comercial'),
  masModulos: [
    { nombre: 'Comisiones', icono: 'hand-coins' },
    { nombre: 'Precios y descuentos', icono: 'tags' },
    { nombre: 'Mapa de clientes', icono: 'map' },
    { nombre: 'Gastos de viaje', icono: 'car' },
    { nombre: 'Muestras entregadas', icono: 'gift' },
    { nombre: 'Informe para mi jefe', icono: 'printer' },
  ],
  modulos: [
    {
      id: 'clientes', nombre: 'Clientes y visitas', icono: 'users',
      vista: {
        pagina: 'Clientes y visitas',
        meta: `${PERIODO} · 64 clientes activos · 46 visitas`,
        pregunta: '¿A qué clientes llevo tiempo sin visitar?',
        respuesta: `${sinVisita.length} clientes llevan más de ${LIMITE_VISITA} días sin tu visita, y entre todos te compraron ${eur(sinVisitaCompras)} el último año. Empieza por ${clientes[0].n}: es el que más compra de los ${sinVisita.length} y ya ha bajado un ${Math.abs(clientes[0].tendencia)} %.`,
        kpis: [
          { etiqueta: 'Clientes activos', valor: '64', delta: '+2', direccion: 'sube', bueno: true,
            serie: [58, 58, 59, 60, 60, 61, 61, 62, 61, 62, 62, 64] },
          { etiqueta: `Sin visita (+${LIMITE_VISITA} días)`, valor: num(sinVisita.length), delta: '+2', direccion: 'sube', bueno: false,
            serie: [4, 3, 3, 2, 3, 2, 3, 6, 4, 3, 3, sinVisita.length] },
          { etiqueta: 'Visitas del mes', valor: '46', delta: '−4', direccion: 'baja', bueno: false,
            serie: [48, 51, 54, 52, 50, 55, 53, 31, 49, 52, 50, 46] },
          { etiqueta: 'Ventas del mes', valor: eur(ventasMes[11]), delta: '+3,9 %', direccion: 'sube', bueno: true,
            serie: ventasMes.map((v) => v / 1000) },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Días sin visita, por cliente', formato: 'dias', destacar: 'ninguno',
            referencia: { valor: LIMITE_VISITA, nombre: 'Tu límite' },
            datos: clientes.map((c) => ({ etiqueta: c.n, valor: c.dias, malo: c.dias > LIMITE_VISITA })) },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: `${clientes[0].n}: ${clientes[0].dias} días sin visita`, detalle: `Sus compras han bajado un ${Math.abs(clientes[0].tendencia)} % este año.` },
            { nivel: 'medio', titulo: '3 ofertas sin respuesta desde hace más de 10 días', detalle: `Suman ${eur(ofertasAbiertas)}.` },
            { nivel: 'info', titulo: `${clientes[6].n} sube un ${clientes[6].tendencia} %`, detalle: 'Buen momento para enseñarle la línea nueva.' },
          ] },
          { tipo: 'tabla', titulo: 'Detalle por cliente', ancho: 'completo',
            columnas: [
              { titulo: 'Cliente' }, { titulo: 'Última visita', num: true }, { titulo: 'Compras 12 meses', num: true, ocultarMovil: true },
              { titulo: 'Tendencia', num: true, ocultarMovil: true }, { titulo: 'Estado' },
            ],
            filas: clientes.map((c) => [
              c.n, `Hace ${c.dias} días`, eur(c.compras), `${signo(c.tendencia, 0)} %`, estadoCliente(c.dias),
            ]),
            pie: 'Mostrando 8 de 64 clientes' },
        ],
      },
    },
    {
      id: 'objetivos', nombre: 'Objetivos', icono: 'target',
      vista: {
        pagina: 'Ventas frente a objetivo',
        meta: `Últimos 12 meses · objetivo: ${eur(OBJ_MES)} al mes`,
        pregunta: '¿Cómo voy frente a mi objetivo de ventas?',
        respuesta: `En los últimos 12 meses has vendido ${eur(ventas12)}, el ${formatear(redondear1((ventas12 / objetivo12) * 100), 'pct')} de tu objetivo. Has llegado al objetivo en ${mesesEncima} de los 12 meses y te faltan ${eur(faltaObjetivo)}: unos ${Math.round(faltaObjetivo / pedidoMedio)} pedidos como los tuyos.`,
        kpis: [
          { etiqueta: 'Ventas 12 meses', valor: eur(ventas12), delta: '+6,1 %', direccion: 'sube', bueno: true, periodo: 'vs. año anterior' },
          { etiqueta: 'Objetivo cumplido', valor: formatear(redondear1((ventas12 / objetivo12) * 100), 'pct'), delta: '+4,8 pts', direccion: 'sube', bueno: true, periodo: 'vs. año anterior' },
          { etiqueta: 'Pedido medio', valor: eur(pedidoMedio), delta: '+2,4 %', direccion: 'sube', bueno: true,
            serie: [1180, 1190, 1205, 1210, 1198, 1222, 1230, 1215, 1170, 1236, 1221, pedidoMedio] },
          { etiqueta: 'Margen medio', valor: pct(23.4, 1), delta: '+0,6 pts', direccion: 'sube', bueno: true,
            serie: [22.1, 22.4, 22.2, 22.6, 22.9, 22.7, 23.1, 22.8, 22.5, 23, 22.8, 23.4] },
        ],
        bloques: [
          { tipo: 'linea', titulo: 'Ventas por mes', formato: 'eur', ancho: 'completo',
            etiquetas: MESES, valores: ventasMes, referencia: { valor: OBJ_MES, nombre: 'Objetivo' },
            nota: `Tu mes más flojo fue ${mesLargo(iFlojo)}.` },
          { tipo: 'segmentos', titulo: 'Ventas por familia (12 meses)', partes: familias },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'medio', titulo: `Te faltan ${eur(faltaObjetivo)} para el objetivo`, detalle: `Unos ${Math.round(faltaObjetivo / pedidoMedio)} pedidos medios.` },
            { nivel: 'info', titulo: `Ofertas abiertas: ${eur(ofertasAbiertas)}`, detalle: `Si cierras la mitad, llegas al ${formatear(redondear1(((ventas12 + ofertasAbiertas / 2) / objetivo12) * 100), 'pct')}.` },
            { nivel: 'info', titulo: 'La línea profesional tira del año', detalle: `${pct(Math.round((familias[0].valor / ventas12) * 100))} de lo que vendes.` },
          ] },
        ],
      },
    },
    { id: 'ofertas', nombre: 'Ofertas abiertas', icono: 'file-text' },
    { id: 'pedidos', nombre: 'Pedidos', icono: 'shopping-cart' },
    { id: 'rutas', nombre: 'Rutas de visitas', icono: 'route' },
  ],
};

// =====================================================================
//  JEFE DE ALMACÉN
// =====================================================================
const referencias = [
  { r: 'Rodamiento 6205', stock: 240, consumo: 38, plazo: 10 },
  { r: 'Correa trapecial A-42', stock: 96, consumo: 11, plazo: 7 },
  { r: 'Filtro de aceite FO-118', stock: 310, consumo: 24, plazo: 5 },
  { r: 'Tornillo DIN 933 M8 (cajas)', stock: 42, consumo: 7, plazo: 3 },
  { r: 'Junta tórica 40×3', stock: 1150, consumo: 120, plazo: 14 },
  { r: 'Aceite hidráulico 20 L', stock: 58, consumo: 4, plazo: 6 },
  { r: 'Guante de nitrilo (cajas)', stock: 30, consumo: 3, plazo: 4 },
  { r: 'Cadena de rodillos 08B (m)', stock: 75, consumo: 6, plazo: 21 },
].map((x) => {
  const dias = x.stock / x.consumo;
  return { ...x, dias, margen: dias - x.plazo };
});
const refUrgentes = referencias.filter((x) => x.margen < 0);
const estadoRef = (m: number) => (m < 0 ? estado('alto', 'Pedir ya') : m < 5 ? estado('medio', 'Pedir esta semana') : estado('ok', 'Bien'));
const refPeor = [...referencias].sort((a, b) => a.margen - b.margen)[0];

const tiposPedido = [
  { t: 'Pequeño (1–5 líneas)', pedidos: 980, min: 8 },
  { t: 'Mediano (6–20 líneas)', pedidos: 540, min: 17 },
  { t: 'Grande (más de 20 líneas)', pedidos: 142, min: 38 },
  { t: 'Palé completo', pedidos: 120, min: 22 },
  { t: 'Urgente', pedidos: 80, min: 11 },
];
const pedidosTot = tiposPedido.reduce((a, t) => a + t.pedidos, 0);
const minMedio = tiposPedido.reduce((a, t) => a + t.pedidos * t.min, 0) / pedidosTot;
const fueraHora = 23, fueraHoraGrandes = 17;
const errores = Math.round(pedidosTot * 0.009);

const jefeAlmacen: SectorDemo = {
  id: 'jefe-de-almacen',
  nombre: 'Jefe de almacén',
  paraQuien: 'un jefe de almacén',
  empresa: 'Mi almacén',
  buscar: 'Buscar referencia, ubicación…',
  avisos: 6,
  pedir: pedir('Jefe de almacén'),
  masModulos: [
    { nombre: 'Caducidades y lotes', icono: 'calendar-clock' },
    { nombre: 'Mermas y roturas', icono: 'trash-2' },
    { nombre: 'Pedidos a proveedores', icono: 'shopping-cart' },
    { nombre: 'Stock sin movimiento', icono: 'hourglass' },
    { nombre: 'Productividad por turno', icono: 'gauge' },
    { nombre: 'Incidencias de transporte', icono: 'triangle-alert' },
  ],
  modulos: [
    {
      id: 'stock', nombre: 'Stock y roturas', icono: 'boxes',
      vista: {
        pagina: 'Stock frente a plazo de reposición',
        meta: `${PERIODO} · 1.240 referencias activas`,
        pregunta: '¿Qué referencias se me quedan sin stock antes?',
        respuesta: `${refPeor.r.replace(/ \(.*\)$/, '')}: te queda para ${Math.floor(refPeor.dias)} días y el proveedor tarda ${refPeor.plazo}, así que te quedarás sin ella aunque la pidas hoy. Lo mismo pasa con el rodamiento 6205 y la junta tórica 40×3. En total, 14 referencias hay que pedirlas ya.`,
        kpis: [
          { etiqueta: 'Referencias activas', valor: num(1240), delta: '+18', direccion: 'sube', bueno: true,
            serie: [1180, 1185, 1192, 1196, 1201, 1205, 1210, 1214, 1219, 1222, 1222, 1240] },
          { etiqueta: 'Hay que pedir ya', valor: '14', delta: '+5', direccion: 'sube', bueno: false,
            serie: [8, 10, 7, 9, 11, 8, 6, 12, 9, 8, 9, 14] },
          { etiqueta: 'Días de stock (media)', valor: formatear(23, 'dias'), delta: '−2 días', direccion: 'baja', bueno: true,
            serie: [31, 30, 29, 29, 28, 27, 27, 26, 26, 25, 25, 23] },
          { etiqueta: 'Valor del stock', valor: eur(186400), delta: '−3,1 %', direccion: 'baja', bueno: true },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Días de margen antes de quedarte sin stock', formato: 'dias', destacar: 'ninguno',
            datos: [...referencias].sort((a, b) => a.margen - b.margen).map((x) => ({ etiqueta: x.r, valor: Math.round(x.margen) })),
            nota: 'Días de stock menos lo que tarda el proveedor. En rojo, las que se acaban antes de que llegue el pedido.' },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: `${refUrgentes.length} referencias se acaban antes de que llegue el pedido`, detalle: refUrgentes.map((x) => x.r.replace(/ \(.*\)$/, '')).join(', ') + '.' },
            { nivel: 'medio', titulo: '22 referencias sin movimiento en 6 meses', detalle: `Tienen ${eur(9870)} parados.` },
            { nivel: 'info', titulo: 'Toca inventario de la zona C', detalle: 'Programado para esta semana.' },
          ] },
          { tipo: 'tabla', titulo: 'Detalle por referencia', ancho: 'completo',
            columnas: [
              { titulo: 'Referencia' }, { titulo: 'Stock', num: true, ocultarMovil: true }, { titulo: 'Consumo al día', num: true, ocultarMovil: true },
              { titulo: 'Días de stock', num: true }, { titulo: 'Plazo proveedor', num: true, ocultarMovil: true }, { titulo: 'Estado' },
            ],
            filas: [...referencias].sort((a, b) => a.margen - b.margen).map((x) => [
              x.r, num(x.stock), num(x.consumo), num(x.dias, 1), formatear(x.plazo, 'dias'), estadoRef(x.margen),
            ]),
            pie: 'Mostrando 8 de 1.240 referencias' },
        ],
      },
    },
    {
      id: 'pedidos', nombre: 'Preparación de pedidos', icono: 'timer',
      vista: {
        pagina: 'Preparación de pedidos',
        meta: `${PERIODO} · ${num(pedidosTot)} pedidos preparados`,
        pregunta: '¿Cuánto tardamos en preparar cada pedido?',
        respuesta: `De media, ${Math.round(minMedio)} minutos por pedido, uno menos que el mes pasado. Los pedidos grandes son el cuello de botella: ${tiposPedido[2].min} minutos cada uno, y de ellos son ${fueraHoraGrandes} de las ${fueraHora} salidas fuera de hora.`,
        kpis: [
          { etiqueta: 'Pedidos preparados', valor: num(pedidosTot), delta: '+5,3 %', direccion: 'sube', bueno: true,
            serie: [1610, 1590, 1680, 1720, 1700, 1750, 1790, 1540, 1730, 1780, 1768, pedidosTot] },
          { etiqueta: 'Minutos por pedido', valor: formatear(Math.round(minMedio), 'min'), delta: '−1 min', direccion: 'baja', bueno: true,
            serie: [16.8, 16.5, 16.1, 15.9, 15.4, 15.6, 15.1, 14.8, 14.9, 14.6, 14.9, redondear1(minMedio)] },
          { etiqueta: 'Pedidos con error', valor: pct(0.9, 1), delta: '−0,3 pts', direccion: 'baja', bueno: true,
            serie: [1.6, 1.5, 1.5, 1.4, 1.3, 1.4, 1.2, 1.3, 1.1, 1.2, 1.2, 0.9] },
          { etiqueta: 'Salidas fuera de hora', valor: num(fueraHora), delta: '+4', direccion: 'sube', bueno: false,
            serie: [31, 29, 26, 27, 24, 22, 21, 25, 20, 18, 19, fueraHora] },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Minutos por pedido, según el tipo', formato: 'min',
            datos: [...tiposPedido].sort((a, b) => b.min - a.min).map((t) => ({ etiqueta: t.t, valor: t.min })) },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: `${fueraHora} pedidos salieron fuera de hora`, detalle: `${fueraHoraGrandes} eran pedidos grandes preparados por la tarde.` },
            { nivel: 'medio', titulo: `${errores} pedidos con error`, detalle: 'La mayoría, referencias cambiadas de ubicación.' },
            { nivel: 'info', titulo: 'Mañana entran 3 camiones de proveedor', detalle: 'Reserva el muelle 2 de 8:00 a 11:00.' },
          ] },
          { tipo: 'linea', titulo: 'Minutos por pedido, últimos 12 meses', formato: 'min', ancho: 'completo',
            etiquetas: MESES, valores: [16.8, 16.5, 16.1, 15.9, 15.4, 15.6, 15.1, 14.8, 14.9, 14.6, 14.9, redondear1(minMedio)],
            nota: `Un minuto menos por pedido son unas ${Math.round(pedidosTot / 60)} horas de trabajo al mes.` },
        ],
      },
    },
    { id: 'entradas', nombre: 'Entradas de mercancía', icono: 'truck' },
    { id: 'ubicaciones', nombre: 'Ubicaciones', icono: 'layout-grid' },
    { id: 'inventarios', nombre: 'Inventarios', icono: 'list-checks' },
  ],
};

// =====================================================================
//  ENCARGADO DE PRODUCCIÓN
// =====================================================================
const HORAS_MAQUINA = 3 * 8 * 21; // 3 turnos de 8 h, 21 días
const maquinas = [
  { n: 'Inyectora 2', h: 68, paradas: 24 },
  { n: 'Línea de montaje', h: 46, paradas: 19 },
  { n: 'Envasadora', h: 35, paradas: 16 },
  { n: 'Inyectora 1', h: 29, paradas: 13 },
  { n: 'Prensa 3', h: 21, paradas: 10 },
  { n: 'Horno de secado', h: 12, paradas: 5 },
];
const hParada = maquinas.reduce((a, m) => a + m.h, 0);
const nParadas = maquinas.reduce((a, m) => a + m.paradas, 0);
const disponibilidad = (1 - hParada / (HORAS_MAQUINA * maquinas.length)) * 100;
const causas = [
  { nombre: 'Cambio de molde', valor: 79 },
  { nombre: 'Avería', valor: 58 },
  { nombre: 'Falta de material', valor: 37 },
  { nombre: 'Limpieza y ajustes', valor: 23 },
  { nombre: 'Otras', valor: 14 },
];

const turnos = [
  { t: 'Mañana', parada: 52, piezas: 61200, rechazo: 1.4 },
  { t: 'Tarde', parada: 71, piezas: 57400, rechazo: 2.1 },
  { t: 'Noche', parada: 88, piezas: 51900, rechazo: 3.6 },
].map((x) => {
  const horas = (HORAS_MAQUINA * maquinas.length) / 3 - x.parada; // horas de producción de las 6 máquinas en ese turno
  return { ...x, horas, porHora: x.piezas / horas, buenas: Math.round(x.piezas * (1 - x.rechazo / 100)) };
});
const piezasTot = turnos.reduce((a, x) => a + x.piezas, 0);
const buenasTot = turnos.reduce((a, x) => a + x.buenas, 0);
const horasProdTot = turnos.reduce((a, x) => a + x.horas, 0);
const rechazoTot = (1 - buenasTot / piezasTot) * 100;
const PLAN = 172000;
const OBJ_RECHAZO = 2.5;

const produccion: SectorDemo = {
  id: 'encargado-de-produccion',
  nombre: 'Encargado de producción',
  paraQuien: 'un encargado de producción',
  empresa: 'Mi planta',
  buscar: 'Buscar máquina, orden…',
  avisos: 5,
  pedir: pedir('Encargado de producción'),
  masModulos: [
    { nombre: 'Órdenes de fabricación', icono: 'list-checks' },
    { nombre: 'Coste por pieza', icono: 'calculator' },
    { nombre: 'Consumo de material', icono: 'boxes' },
    { nombre: 'Personal por línea', icono: 'users' },
    { nombre: 'Trazabilidad de lotes', icono: 'route' },
    { nombre: 'Informe semanal', icono: 'printer' },
  ],
  modulos: [
    {
      id: 'paradas', nombre: 'Paradas de máquina', icono: 'gauge',
      vista: {
        pagina: 'Paradas de máquina',
        meta: `${PERIODO} · ${maquinas.length} máquinas · 3 turnos`,
        pregunta: '¿Dónde se paran las máquinas y cuánto?',
        respuesta: `La ${maquinas[0].n.toLowerCase()} es la que más se para: ${maquinas[0].h} h este mes, el ${pct(Math.round((maquinas[0].h / hParada) * 100))} de todas las paradas. La causa que más pesa son los cambios de molde (${causas[0].valor} h): agrupando las órdenes que usan el mismo molde, se ahorran cambios.`,
        kpis: [
          { etiqueta: 'Disponibilidad', valor: formatear(redondear1(disponibilidad), 'pct'), delta: '+1,2 pts', direccion: 'sube', bueno: true,
            serie: [90.4, 90.9, 91.2, 90.8, 91.5, 91.9, 92.1, 89.8, 91.4, 91.6, 91.8, redondear1(disponibilidad)] },
          { etiqueta: 'Horas de parada', valor: formatear(hParada, 'h'), delta: '−22 h', direccion: 'baja', bueno: true,
            serie: [290, 276, 266, 278, 257, 245, 239, 309, 260, 254, 233, hParada] },
          { etiqueta: 'Número de paradas', valor: num(nParadas), delta: '−6', direccion: 'baja', bueno: true,
            serie: [112, 108, 104, 106, 101, 98, 96, 118, 99, 97, 93, nParadas] },
          { etiqueta: 'Duración media', valor: formatear(redondear1(hParada / nParadas), 'h1'), delta: '−0,1 h', direccion: 'baja', bueno: true,
            serie: [2.6, 2.6, 2.6, 2.6, 2.5, 2.5, 2.5, 2.6, 2.6, 2.6, 2.5, redondear1(hParada / nParadas)] },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Horas de parada por máquina', formato: 'h', destacar: 'ninguno',
            datos: maquinas.map((m) => ({ etiqueta: m.n, valor: m.h, malo: m.h >= 40 })),
            nota: 'En rojo, las que pasan de 40 h al mes.' },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: `${maquinas[0].n}: ${maquinas[0].h} h parada`, detalle: '31 h en cambios de molde.' },
            { nivel: 'medio', titulo: 'Envasadora: 4 averías este mes', detalle: 'Revisa su plan de mantenimiento.' },
            { nivel: 'info', titulo: `Falta de material: ${causas[2].valor} h`, detalle: 'Casi todas por granza que llegó tarde.' },
          ] },
          { tipo: 'segmentos', titulo: 'Horas de parada por causa', formato: 'h', ancho: 'completo', partes: causas },
        ],
      },
    },
    {
      id: 'turnos', nombre: 'Rendimiento por turno', icono: 'clock',
      vista: {
        pagina: 'Rendimiento por turno',
        meta: `${PERIODO} · ${num(piezasTot)} piezas fabricadas`,
        pregunta: '¿Qué turno rinde más y por qué?',
        respuesta: `El de mañana: ${num(turnos[0].porHora, 1)} piezas por hora y solo un ${pct(turnos[0].rechazo, 1)} de rechazo. El de noche hace un ${pct(Math.round((1 - turnos[2].porHora / turnos[0].porHora) * 100))} menos por hora y rechaza más del doble (${pct(turnos[2].rechazo, 1)}). También es el que más se para: ${turnos[2].parada} h, frente a ${turnos[0].parada} h de mañana.`,
        kpis: [
          { etiqueta: 'Piezas buenas', valor: num(buenasTot), delta: '+3,1 %', direccion: 'sube', bueno: true,
            serie: [151, 153, 156, 155, 158, 160, 161, 139, 158, 162, 161.6, buenasTot / 1000] },
          { etiqueta: 'Piezas por hora', valor: num(piezasTot / horasProdTot, 1), delta: '+1,4', direccion: 'sube', bueno: true,
            serie: [56.2, 56.8, 57.1, 57.4, 57.9, 58.3, 58.8, 57.2, 58.6, 59, 59.2, redondear1(piezasTot / horasProdTot)] },
          { etiqueta: 'Rechazo', valor: formatear(redondear1(rechazoTot), 'pct'), delta: '−0,2 pts', direccion: 'baja', bueno: true,
            serie: [2.9, 2.8, 2.8, 2.7, 2.7, 2.6, 2.6, 2.7, 2.5, 2.5, 2.5, redondear1(rechazoTot)] },
          { etiqueta: 'Plan cumplido', valor: formatear(redondear1((buenasTot / PLAN) * 100), 'pct'), delta: '+1,9 pts', direccion: 'sube', bueno: true,
            serie: [92.4, 93.1, 94, 93.6, 94.4, 95.1, 95.3, 90.2, 94.6, 95.2, 94.9, redondear1((buenasTot / PLAN) * 100)] },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Piezas por hora, por turno', formato: 'num1',
            datos: turnos.map((x) => ({ etiqueta: x.t, valor: redondear1(x.porHora) })) },
          { tipo: 'barras', titulo: 'Rechazo por turno', formato: 'pct', destacar: 'ninguno',
            referencia: { valor: OBJ_RECHAZO, nombre: 'Objetivo' },
            datos: turnos.map((x) => ({ etiqueta: x.t, valor: x.rechazo, malo: x.rechazo > OBJ_RECHAZO })) },
          { tipo: 'tabla', titulo: 'Detalle por turno', ancho: 'completo',
            columnas: [
              { titulo: 'Turno' }, { titulo: 'Horas de parada', num: true, ocultarMovil: true }, { titulo: 'Piezas fabricadas', num: true, ocultarMovil: true },
              { titulo: 'Piezas buenas', num: true, ocultarMovil: true }, { titulo: 'Piezas por hora', num: true }, { titulo: 'Rechazo', num: true }, { titulo: 'Estado' },
            ],
            filas: turnos.map((x) => [
              x.t, formatear(x.parada, 'h'), num(x.piezas), num(x.buenas), num(x.porHora, 1), pct(x.rechazo, 1),
              x.rechazo > OBJ_RECHAZO ? estado('alto', 'Revisar') : estado('ok', 'En objetivo'),
            ]),
            pie: 'Mostrando los 3 turnos' },
        ],
      },
    },
    { id: 'plan', nombre: 'Plan de producción', icono: 'calendar-days' },
    { id: 'calidad', nombre: 'Calidad y rechazos', icono: 'circle-check' },
    { id: 'mantenimiento', nombre: 'Mantenimiento', icono: 'wrench' },
  ],
};

/** Programas de ejemplo por puesto, para la página de trabajadores */
export const puestosDemo: SectorDemo[] = [jefeObra, comercial, jefeAlmacen, produccion];
