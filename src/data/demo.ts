// Datos FICTICIOS de las pantallas de ejemplo (demo de la portada y de /demo).
// Las cifras de cada sector cuadran entre sí (tabla, barras e indicadores).
import type { Formato } from '../lib/formato';

export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export interface SectorDemo {
  id: string;
  nombre: string;
  pregunta: string;
  seccion: string;
  menu: string[];
  menuActivo: number;
  kpis: { etiqueta: string; valor: string; delta: string; direccion: 'sube' | 'baja'; bueno: boolean }[];
  barras: { titulo: string; formato: Formato; datos: { etiqueta: string; valor: number }[]; nota: string };
  linea: { titulo: string; formato: Formato; valores: number[]; referencia?: { valor: number; nombre: string } };
  tabla: { titulo: string; columnas: { titulo: string; num?: boolean; ocultarMovil?: boolean }[]; filas: string[][] };
}

export const sectoresDemo: SectorDemo[] = [
  {
    id: 'restaurante',
    nombre: 'Restaurante',
    pregunta: '¿Qué plato me deja más margen?',
    seccion: 'Carta y márgenes',
    menu: ['Panel', 'Ventas', 'Carta y márgenes', 'Compras', 'Personal y turnos', 'Informes'],
    menuActivo: 2,
    kpis: [
      { etiqueta: 'Ventas del mes', valor: '38.420 €', delta: '+6,1 %', direccion: 'sube', bueno: true },
      { etiqueta: 'Ticket medio', valor: '23,40 €', delta: '+3,5 %', direccion: 'sube', bueno: true },
      { etiqueta: 'Coste de materia prima', valor: '29 %', delta: '−1,4 pts', direccion: 'baja', bueno: true },
    ],
    barras: {
      titulo: 'Margen ganado este mes, por plato',
      formato: 'eur',
      datos: [
        { etiqueta: 'Arroz negro', valor: 2940 },
        { etiqueta: 'Entrecot a la brasa', valor: 2610 },
        { etiqueta: 'Menú del día', valor: 2380 },
        { etiqueta: 'Croquetas caseras', valor: 1720 },
        { etiqueta: 'Tarta de queso', valor: 1150 },
      ],
      nota: 'El menú del día es lo que más se vende, pero solo deja un 29 % de margen.',
    },
    linea: {
      titulo: 'Margen bruto por mes',
      formato: 'eur',
      valores: [18200, 17600, 19800, 21400, 23100, 24800, 27900, 29400, 24600, 23800, 24900, 25700],
      referencia: { valor: 24000, nombre: 'Objetivo' },
    },
    tabla: {
      titulo: 'Detalle por plato',
      columnas: [
        { titulo: 'Plato' }, { titulo: 'Vendidos', num: true }, { titulo: 'Precio', num: true },
        { titulo: 'Coste', num: true, ocultarMovil: true }, { titulo: 'Margen', num: true },
      ],
      filas: [
        ['Arroz negro', '210', '18,50 €', '4,50 €', '76 %'],
        ['Entrecot a la brasa', '145', '26,00 €', '8,00 €', '69 %'],
        ['Menú del día', '595', '14,00 €', '10,00 €', '29 %'],
        ['Croquetas caseras', '430', '9,00 €', '5,00 €', '44 %'],
        ['Tarta de queso', '230', '6,50 €', '1,50 €', '77 %'],
      ],
    },
  },
  {
    id: 'taller',
    nombre: 'Taller',
    pregunta: '¿Qué trabajos me dejan más beneficio por hora?',
    seccion: 'Órdenes de trabajo',
    menu: ['Panel', 'Órdenes de trabajo', 'Clientes', 'Recambios', 'Mecánicos', 'Informes'],
    menuActivo: 1,
    kpis: [
      { etiqueta: 'Facturado este mes', valor: '52.300 €', delta: '+4,8 %', direccion: 'sube', bueno: true },
      { etiqueta: 'Horas facturadas', valor: '412 h', delta: '+4,6 %', direccion: 'sube', bueno: true },
      { etiqueta: 'Horas sin facturar', valor: '37 h', delta: '−9 h', direccion: 'baja', bueno: true },
    ],
    barras: {
      titulo: 'Beneficio por hora de mecánico',
      formato: 'eurh',
      datos: [
        { etiqueta: 'Diagnosis electrónica', valor: 46 },
        { etiqueta: 'Mantenimiento', valor: 34 },
        { etiqueta: 'Frenos', valor: 29 },
        { etiqueta: 'Chapa y pintura', valor: 22 },
        { etiqueta: 'Neumáticos', valor: 15 },
      ],
      nota: 'Los neumáticos llenan el taller, pero son lo que menos deja por hora.',
    },
    linea: {
      titulo: 'Horas facturadas por mes',
      formato: 'h',
      valores: [352, 340, 371, 384, 395, 360, 398, 270, 389, 401, 394, 412],
      referencia: { valor: 400, nombre: 'Objetivo' },
    },
    tabla: {
      titulo: 'Detalle por tipo de trabajo',
      columnas: [
        { titulo: 'Trabajo' }, { titulo: 'Órdenes', num: true, ocultarMovil: true }, { titulo: 'Horas', num: true },
        { titulo: 'Beneficio', num: true }, { titulo: 'Por hora', num: true },
      ],
      filas: [
        ['Diagnosis electrónica', '38', '57 h', '2.622 €', '46 €/h'],
        ['Mantenimiento', '96', '118 h', '4.012 €', '34 €/h'],
        ['Frenos', '41', '74 h', '2.146 €', '29 €/h'],
        ['Chapa y pintura', '12', '96 h', '2.112 €', '22 €/h'],
        ['Neumáticos', '88', '67 h', '1.005 €', '15 €/h'],
      ],
    },
  },
  {
    id: 'transporte',
    nombre: 'Transporte',
    pregunta: '¿Qué camión me da beneficio?',
    seccion: 'Flota',
    menu: ['Panel', 'Flota', 'Chóferes', 'Viajes', 'Gastos', 'Tesorería'],
    menuActivo: 1,
    kpis: [
      { etiqueta: 'Margen de la flota', valor: '23 %', delta: '+1,1 pts', direccion: 'sube', bueno: true },
      { etiqueta: 'Coste por kilómetro', valor: '1,17 €/km', delta: '+0,04 €', direccion: 'sube', bueno: false },
      { etiqueta: 'Kilómetros del mes', valor: '48.900', delta: '+3,2 %', direccion: 'sube', bueno: true },
    ],
    barras: {
      titulo: 'Margen del mes, por camión',
      formato: 'eur',
      datos: [
        { etiqueta: 'Camión 4 · góndola', valor: 6420 },
        { etiqueta: 'Camión 2 · tráiler', valor: 5180 },
        { etiqueta: 'Camión 1 · tráiler', valor: 3960 },
        { etiqueta: 'Camión 5 · rígido', valor: 2110 },
        { etiqueta: 'Camión 3 · rígido', valor: -640 },
      ],
      nota: 'El camión 3 pierde dinero este mes: le cuesta más de lo que factura.',
    },
    linea: {
      titulo: 'Margen de la flota por mes',
      formato: 'eur',
      valores: [12400, 11800, 13900, 15200, 16800, 15900, 17300, 12100, 16200, 17900, 16400, 17030],
      referencia: { valor: 15000, nombre: 'Objetivo' },
    },
    tabla: {
      titulo: 'Detalle por camión',
      columnas: [
        { titulo: 'Camión' }, { titulo: 'Km', num: true, ocultarMovil: true }, { titulo: 'Ingresos', num: true },
        { titulo: 'Costes', num: true }, { titulo: 'Margen', num: true },
      ],
      filas: [
        ['Camión 4 · góndola', '9.800', '21.300 €', '14.880 €', '6.420 €'],
        ['Camión 2 · tráiler', '12.100', '18.900 €', '13.720 €', '5.180 €'],
        ['Camión 1 · tráiler', '11.400', '16.200 €', '12.240 €', '3.960 €'],
        ['Camión 5 · rígido', '7.900', '9.850 €', '7.740 €', '2.110 €'],
        ['Camión 3 · rígido', '7.700', '7.920 €', '8.560 €', '−640 €'],
      ],
    },
  },
  {
    id: 'tienda',
    nombre: 'Tienda',
    pregunta: '¿Cuánto dinero tengo parado en el almacén?',
    seccion: 'Stock',
    menu: ['Panel', 'Ventas', 'Stock', 'Proveedores', 'Pedidos', 'Informes'],
    menuActivo: 2,
    kpis: [
      { etiqueta: 'Stock valorado', valor: '64.200 €', delta: '−2,3 %', direccion: 'baja', bueno: true },
      { etiqueta: 'Días medios en almacén', valor: '38 días', delta: '−4 días', direccion: 'baja', bueno: true },
      { etiqueta: 'Artículos sin vender en 90 días', valor: '47', delta: '+6', direccion: 'sube', bueno: false },
    ],
    barras: {
      titulo: 'Valor sin vender en 90 días, por familia',
      formato: 'eur',
      datos: [
        { etiqueta: 'Calzado', valor: 8940 },
        { etiqueta: 'Abrigos', valor: 6310 },
        { etiqueta: 'Bolsos', valor: 3880 },
        { etiqueta: 'Complementos', valor: 1720 },
        { etiqueta: 'Camisetas', valor: 960 },
      ],
      nota: 'Casi 22.000 € parados: candidatos a promoción o a devolver al proveedor.',
    },
    linea: {
      titulo: 'Stock valorado por mes',
      formato: 'eur',
      valores: [58300, 61200, 66800, 63400, 60100, 57900, 55200, 59800, 68900, 71300, 65700, 64200],
      referencia: { valor: 60000, nombre: 'Objetivo' },
    },
    tabla: {
      titulo: 'Detalle por familia',
      columnas: [
        { titulo: 'Familia' }, { titulo: 'Artículos', num: true }, { titulo: 'Unidades', num: true, ocultarMovil: true },
        { titulo: 'Valor parado', num: true }, { titulo: 'Días sin venta', num: true },
      ],
      filas: [
        ['Calzado', '14', '96', '8.940 €', '134'],
        ['Abrigos', '9', '41', '6.310 €', '121'],
        ['Bolsos', '11', '52', '3.880 €', '108'],
        ['Complementos', '8', '86', '1.720 €', '97'],
        ['Camisetas', '5', '64', '960 €', '93'],
      ],
    },
  },
];
