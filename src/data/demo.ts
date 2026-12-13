// Datos FICTICIOS de las pantallas de ejemplo (demo de la portada y de cada sector).
// Las cifras de cada pantalla cuadran entre sí: tabla, gráficos, indicadores y respuesta.
// El mes que se muestra es siempre el anterior al día en que se publica la web.
import { eur, pct, num, formatear, type Formato } from '../lib/formato';

// ---------- Periodo ----------
const hoy = new Date();
const fin = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
const nombreMes = (d: Date, corto = false) => {
  const s = d.toLocaleDateString('es-ES', { month: corto ? 'short' : 'long' }).replace('.', '');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
/** Ej.: "Noviembre 2026" */
export const PERIODO = `${nombreMes(fin)} ${fin.getFullYear()}`;
/** Los 12 últimos meses, terminando en el del periodo. Ej.: ["Dic", "Ene", …, "Nov"] */
export const MESES = Array.from({ length: 12 }, (_, i) => nombreMes(new Date(fin.getFullYear(), fin.getMonth() - 11 + i, 1), true));
const mm = String(fin.getMonth() + 1).padStart(2, '0');
const fecha = (d: number) => `${String(d).padStart(2, '0')}/${mm}`;

// ---------- Tipos ----------
export type Nivel = 'alto' | 'medio' | 'ok' | 'info';
export type Celda = string | { estado: Nivel; texto: string };
export interface KpiDemo {
  etiqueta: string; valor: string; delta?: string; direccion?: 'sube' | 'baja'; bueno?: boolean; serie?: number[];
  /** Texto tras la variación (por defecto, "vs. mes anterior") o, sin variación, debajo de la cifra */
  periodo?: string;
}
type Ancho = 'medio' | 'completo';
export type Bloque =
  | { tipo: 'barras'; titulo: string; formato: Formato; datos: { etiqueta: string; valor: number; malo?: boolean }[];
      destacar?: 'max' | 'ninguno'; referencia?: { valor: number; nombre: string }; negativoMalo?: boolean; nota?: string; ancho?: Ancho }
  | { tipo: 'linea'; titulo: string; formato: Formato; etiquetas: string[]; valores: number[];
      referencia?: { valor: number; nombre: string }; cadaEtiqueta?: number; etiquetasEje?: string[]; nota?: string; ancho?: Ancho }
  | { tipo: 'segmentos'; titulo: string; partes: { nombre: string; valor: number }[]; formato?: Formato; nota?: string; ancho?: Ancho }
  | { tipo: 'avisos'; titulo: string; lista: { nivel: Nivel; titulo: string; detalle: string }[]; ancho?: Ancho }
  | { tipo: 'tabla'; titulo: string; columnas: { titulo: string; num?: boolean; ocultarMovil?: boolean }[];
      filas: Celda[][]; pie?: string; ancho?: Ancho };
export interface VistaDemo {
  pagina: string; meta: string; pregunta: string; respuesta: string; kpis: KpiDemo[]; bloques: Bloque[];
}
export interface ModuloDemo { id: string; nombre: string; icono: string; vista?: VistaDemo }
export interface SectorDemo {
  id: string; nombre: string; empresa: string; buscar: string; avisos: number; modulos: ModuloDemo[];
  /** Otros módulos que se pueden pedir (se ven en el menú, sin pantalla) */
  masModulos: { nombre: string; icono: string }[];
  /** Enlace del botón "Añadir más módulos" (por defecto, el contacto de empresa con su sector) */
  pedir?: string;
  /** Para quién es el programa, en el texto alternativo (por defecto, el nombre del sector) */
  paraQuien?: string;
}

export const estado = (estado: Nivel, texto: string): Celda => ({ estado, texto });

// =====================================================================
//  RESTAURACIÓN · los 4 módulos son las 4 plantillas gratis del sector
// =====================================================================
const R = {
  ventas: 38420, ventasAnt: 36210, comensales: 1642,
  materia: 11140, personal: 12680, alquiler: 4230, mantenimiento: 1150, otros: 1320,
  diasAbiertos: 25,
};
const rFijos = R.personal + R.alquiler + R.mantenimiento + R.otros; // 19.380
const rPctMateria = R.materia / R.ventas; // 0,29
const rEquilibrio = Math.round(rFijos / (1 - rPctMateria)); // 27.296
const rBeneficio = R.ventas - R.materia - rFijos; // 7.900
// Ventas de cada día abierto (de martes a domingo; el fin de semana se vende más)
const patron = [0.72, 0.78, 0.92, 1.3, 1.42, 1.1];
const pesos = Array.from({ length: R.diasAbiertos }, (_, i) => patron[i % 6]);
const sumaPesos = pesos.reduce((a, b) => a + b, 0);
const rDiarias = pesos.map((p) => Math.round((p / sumaPesos) * R.ventas));
const rAcumuladas = rDiarias.reduce<number[]>((acc, v) => [...acc, (acc.at(-1) ?? 0) + v], []);
const rDiaCubierto = rAcumuladas.findIndex((v) => v >= rEquilibrio) + 1;
const rFijosAnt = 19150, rPctMateriaAnt = 0.304;
const rSeguridad = (R.ventas - rEquilibrio) / R.ventas;
const rSeguridadAnt = (R.ventasAnt - rFijosAnt / (1 - rPctMateriaAnt)) / R.ventasAnt;

const platos = [
  { n: 'Arroz negro', coste: 4.1, pvp: 16.5, vendidos: 186 },
  { n: 'Entrecot a la brasa', coste: 9.8, pvp: 22, vendidos: 142 },
  { n: 'Hamburguesa de la casa', coste: 4.95, pvp: 13.5, vendidos: 168 },
  { n: 'Tarta de queso', coste: 1.6, pvp: 6.5, vendidos: 203 },
  { n: 'Ensalada de temporada', coste: 2.3, pvp: 10.5, vendidos: 121 },
  { n: 'Bacalao al pil pil', coste: 7.9, pvp: 18, vendidos: 88 },
  { n: 'Croquetas caseras (6 uds.)', coste: 3.35, pvp: 6, vendidos: 264 },
  { n: 'Pulpo a la gallega', coste: 9.1, pvp: 16, vendidos: 97 },
].map((p) => {
  const margen = p.pvp - p.coste;
  return { ...p, margen, pctM: (margen / p.pvp) * 100, total: Math.round(margen * p.vendidos) };
});
const OBJ = 55;

const restauracion: SectorDemo = {
  id: 'restauracion',
  nombre: 'Restauración',
  empresa: 'Tu restaurante',
  buscar: 'Buscar plato, proveedor…',
  avisos: 4,
  masModulos: [
    { nombre: 'Compras y proveedores', icono: 'shopping-cart' },
    { nombre: 'Ventas por día y turno', icono: 'chart-no-axes-column' },
    { nombre: 'Reservas y ocupación', icono: 'calendar-check' },
    { nombre: 'Inventario de almacén', icono: 'warehouse' },
    { nombre: 'Caja y tesorería', icono: 'banknote' },
    { nombre: 'Qué platos promocionar', icono: 'book-open-text' },
  ],
  modulos: [
    {
      id: 'escandallo', nombre: 'Escandallo', icono: 'chef-hat',
      vista: {
        pagina: 'Escandallo de platos',
        meta: `${PERIODO} · 24 platos en carta · objetivo de margen: ${OBJ} %`,
        pregunta: '¿Qué plato me deja más dinero y cuál me lo está quitando?',
        respuesta: `El arroz negro es tu plato estrella: ${eur(platos[0].total)} de margen este mes. Las croquetas y el pulpo no llegan a tu objetivo del ${OBJ} %: subiendo 1,45 € las croquetas, ganarías unos 380 € más al mes.`,
        kpis: [
          { etiqueta: 'Margen de cocina', valor: eur(R.ventas - R.materia), delta: '+8,2 %', direccion: 'sube', bueno: true,
            serie: [21.2, 20.8, 23.3, 24.3, 26.2, 28.8, 31.5, 32.4, 27.4, 25.7, 25.2, 27.3] },
          { etiqueta: 'Coste de materia prima', valor: pct(rPctMateria * 100), delta: '−1,4 pts', direccion: 'baja', bueno: true,
            serie: [31.8, 31.5, 31.2, 30.9, 30.6, 30.1, 29.8, 29.9, 30.5, 30.8, 30.4, 29] },
          { etiqueta: 'Ticket medio', valor: formatear(R.ventas / R.comensales, 'eur2'), delta: '+3,5 %', direccion: 'sube', bueno: true,
            serie: [21.6, 21.4, 21.9, 22.1, 22.4, 22.9, 23.5, 23.8, 23, 22.7, 22.61, 23.4] },
          { etiqueta: 'Platos bajo objetivo', valor: '3 de 24', delta: '−2', direccion: 'baja', bueno: true,
            serie: [7, 7, 6, 6, 5, 5, 4, 4, 5, 5, 5, 3] },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Margen por plato', formato: 'pct', destacar: 'ninguno',
            referencia: { valor: OBJ, nombre: 'Objetivo' },
            datos: [...platos].sort((a, b) => b.pctM - a.pctM).map((p) => ({ etiqueta: p.n, valor: Math.round(p.pctM * 10) / 10, malo: p.pctM < OBJ })),
            nota: 'En rojo, los platos que no llegan a tu objetivo.' },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: 'Croquetas y pulpo, por debajo del objetivo', detalle: 'Dejan un 44 % y un 43 % de margen. Tu objetivo es el 55 %.' },
            { nivel: 'medio', titulo: 'El aceite de oliva ha subido un 14 %', detalle: 'Afecta a 11 platos. Sus costes ya están recalculados.' },
            { nivel: 'info', titulo: '3 albaranes sin registrar', detalle: 'Todos del proveedor de pescado.' },
          ] },
          { tipo: 'tabla', titulo: 'Coste y margen por plato', ancho: 'completo',
            columnas: [
              { titulo: 'Plato' }, { titulo: 'Coste ración', num: true, ocultarMovil: true }, { titulo: 'Precio sin IVA', num: true, ocultarMovil: true },
              { titulo: 'Margen', num: true }, { titulo: 'Vendidos', num: true, ocultarMovil: true }, { titulo: 'Margen del mes', num: true }, { titulo: 'Estado' },
            ],
            filas: [...platos].sort((a, b) => b.total - a.total).map((p) => [
              p.n, formatear(p.coste, 'eur2'), formatear(p.pvp, 'eur2'), formatear(Math.round(p.pctM * 10) / 10, 'pct'), num(p.vendidos), eur(p.total),
              p.pctM >= OBJ ? estado('ok', 'Rentable') : estado('alto', 'Revisar precio'),
            ]),
            pie: 'Mostrando 8 de 24 platos' },
        ],
      },
    },
    {
      id: 'equilibrio', nombre: 'Punto de equilibrio', icono: 'scale',
      vista: {
        pagina: 'Punto de equilibrio',
        meta: `${PERIODO} · ${R.diasAbiertos} días abiertos`,
        pregunta: '¿Cuánto tengo que vender para no perder dinero?',
        respuesta: `Necesitas vender ${eur(rEquilibrio)} al mes para cubrir gastos: unos ${eur(rEquilibrio / R.diasAbiertos)} cada día que abres. Este mes los cubriste el día ${rDiaCubierto} de ${R.diasAbiertos}; desde ahí, todo fue beneficio: ${eur(rBeneficio)}.`,
        kpis: [
          { etiqueta: 'Gastos fijos del mes', valor: eur(rFijos), delta: `+${num(((rFijos / rFijosAnt) - 1) * 100, 1)} %`, direccion: 'sube', bueno: false,
            serie: [18.9, 18.9, 19, 19.1, 19.4, 20.6, 21.3, 21.4, 19.6, 19.2, 19.15, 19.38] },
          { etiqueta: 'Ventas para cubrir gastos', valor: eur(rEquilibrio) },
          { etiqueta: 'Mínimo por día abierto', valor: eur(rEquilibrio / R.diasAbiertos) },
          { etiqueta: 'Margen de seguridad', valor: pct(Math.round(rSeguridad * 1000) / 10), delta: `+${num((rSeguridad - rSeguridadAnt) * 100, 1)} pts`, direccion: 'sube', bueno: true,
            serie: [12.1, 10.4, 17.2, 19.6, 22.8, 25.4, 29.1, 30.2, 24.7, 22.3, 24, 29] },
        ],
        bloques: [
          { tipo: 'linea', titulo: 'Ventas acumuladas en el mes', formato: 'eur', ancho: 'completo',
            etiquetas: rAcumuladas.map((_, i) => `día ${i + 1}`), etiquetasEje: rAcumuladas.map((_, i) => `Día ${i + 1}`), valores: rAcumuladas, cadaEtiqueta: 4,
            referencia: { valor: rEquilibrio, nombre: 'Gastos cubiertos' },
            nota: `Cuando la línea cruza la raya, has cubierto los gastos del mes: este mes, el día ${rDiaCubierto}.` },
          { tipo: 'segmentos', titulo: 'En qué se van tus gastos',
            partes: [
              { nombre: 'Personal', valor: R.personal }, { nombre: 'Materia prima', valor: R.materia },
              { nombre: 'Alquiler y suministros', valor: R.alquiler }, { nombre: 'Otros', valor: R.otros },
              { nombre: 'Mantenimiento y limpieza', valor: R.mantenimiento },
            ],
            nota: 'Fijos: todo menos la materia prima, que sube y baja con lo que vendes.' },
          { tipo: 'tabla', titulo: 'Semana a semana',
            columnas: [{ titulo: 'Semana' }, { titulo: 'Ventas', num: true }, { titulo: 'Acumulado', num: true }, { titulo: 'Gastos' }],
            filas: [6, 12, 18, 24, 25].map((d, i, arr) => {
              const ini = i ? arr[i - 1] : 0;
              const v = rDiarias.slice(ini, d).reduce((a, b) => a + b, 0);
              return [i < 4 ? `Semana ${i + 1}` : 'Último día', eur(v), eur(rAcumuladas[d - 1]),
                rAcumuladas[d - 1] >= rEquilibrio ? estado('ok', 'Cubiertos') : estado('info', 'Por cubrir')];
            }) },
        ],
      },
    },
    {
      id: 'mermas', nombre: 'Mermas', icono: 'trash-2',
      vista: {
        pagina: 'Control de mermas',
        meta: `${PERIODO} · 41 registros`,
        pregunta: '¿Cuánto dinero estoy tirando a la basura?',
        respuesta: 'Este mes se han tirado 612 € de género, un 22 % menos que el mes pasado. El pescado fresco es lo que más se pierde (184 €), casi siempre lo que sobra del fin de semana: pedir un 20 % menos los viernes te ahorraría unos 90 € al mes.',
        kpis: [
          { etiqueta: 'Mermas del mes', valor: eur(612), delta: '−22 %', direccion: 'baja', bueno: true,
            serie: [905, 880, 860, 840, 870, 950, 1010, 990, 860, 820, 782, 612] },
          { etiqueta: 'Sobre lo comprado', valor: pct(5.5), delta: '−1,6 pts', direccion: 'baja', bueno: true,
            serie: [8.4, 8.2, 8, 7.8, 7.6, 7.5, 7.4, 7.3, 7.2, 7.1, 7.1, 5.5] },
          { etiqueta: 'Ahorro frente al mes pasado', valor: eur(170) },
          { etiqueta: 'Registros este mes', valor: '41', delta: '+6', direccion: 'sube', bueno: true },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Mermas por producto', formato: 'eur',
            datos: [
              { etiqueta: 'Pescado fresco', valor: 184 }, { etiqueta: 'Verdura y fruta', valor: 142 }, { etiqueta: 'Pan', valor: 96 },
              { etiqueta: 'Carne', valor: 88 }, { etiqueta: 'Lácteos', valor: 54 }, { etiqueta: 'Otros', valor: 48 },
            ] },
          { tipo: 'segmentos', titulo: 'Por qué se tira',
            partes: [
              { nombre: 'Caducado', valor: 248 }, { nombre: 'Sobra de producción', valor: 196 },
              { nombre: 'Rotura o manipulación', valor: 102 }, { nombre: 'Devuelto de sala', valor: 66 },
            ] },
          { tipo: 'tabla', titulo: 'Últimos registros', ancho: 'completo',
            columnas: [{ titulo: 'Fecha' }, { titulo: 'Producto' }, { titulo: 'Motivo', ocultarMovil: true }, { titulo: 'Cantidad', num: true, ocultarMovil: true }, { titulo: 'Coste', num: true }],
            filas: [
              [fecha(24), 'Lubina', 'Caducado', '2,4 kg', '31,20 €'],
              [fecha(24), 'Pan de hogaza', 'Sobra de producción', '6 uds.', '9,00 €'],
              [fecha(23), 'Masa de croquetas', 'Sobra de producción', '1,5 kg', '7,80 €'],
              [fecha(22), 'Lechuga y brotes', 'Caducado', '1,8 kg', '6,30 €'],
              [fecha(22), 'Entrecot', 'Devuelto de sala', '1 ración', '9,80 €'],
              [fecha(21), 'Copas de vino', 'Rotura o manipulación', '3 uds.', '12,60 €'],
            ],
            pie: 'Mostrando 6 de 41 registros' },
        ],
      },
    },
    {
      id: 'plantilla', nombre: 'Plantilla y cuadrante', icono: 'calendar-clock',
      vista: {
        pagina: 'Coste de plantilla y cuadrante',
        meta: `${PERIODO} · 7 personas · 256 h a la semana`,
        pregunta: '¿Cuánto me cuesta cada turno y cuál no compensa abrir?',
        respuesta: `Tu plantilla te cuesta ${eur(R.personal)} al mes, el ${pct(Math.round((R.personal / R.ventas) * 100))} de lo que vendes. El martes por la noche pierdes dinero: pagas 640 € de personal y vendes 590 €. Con 2 personas en lugar de 3 en ese turno ahorrarías unos 210 € al mes.`,
        kpis: [
          { etiqueta: 'Coste de personal', valor: eur(R.personal), delta: '+1,4 %', direccion: 'sube', bueno: false,
            serie: [11.9, 11.9, 12, 12.1, 12.4, 13.6, 14.2, 14.3, 12.6, 12.5, 12.5, 12.68] },
          { etiqueta: 'Personal sobre ventas', valor: pct(Math.round((R.personal / R.ventas) * 1000) / 10), delta: '−1,5 pts', direccion: 'baja', bueno: true,
            serie: [38.1, 39.1, 35.4, 34.5, 32.8, 33, 31.6, 30.9, 32, 33.7, 34.5, 33] },
          { etiqueta: 'Coste por hora', valor: formatear(11.41, 'eur2') },
          { etiqueta: 'Turnos que pierden dinero', valor: '1', delta: '−1', direccion: 'baja', bueno: true },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Coste de personal sobre ventas, por turno', formato: 'pct', destacar: 'ninguno',
            referencia: { valor: 33, nombre: 'Media' },
            datos: [
              { etiqueta: 'Martes noche', valor: 108, malo: true }, { etiqueta: 'Miércoles noche', valor: 52 },
              { etiqueta: 'Jueves noche', valor: 38 }, { etiqueta: 'Miércoles mediodía', valor: 34 },
              { etiqueta: 'Jueves mediodía', valor: 33 }, { etiqueta: 'Martes mediodía', valor: 31 },
              { etiqueta: 'Viernes mediodía', valor: 30 }, { etiqueta: 'Viernes noche', valor: 24 },
            ],
            nota: 'Por encima del 100 %, el turno cuesta más de lo que vende.' },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: 'Martes noche: cuesta más de lo que vende', detalle: '640 € de personal frente a 590 € de ventas este mes.' },
            { nivel: 'medio', titulo: 'Camarero de media jornada: 4 h extra', detalle: 'Esta semana suma 36 h de 32 contratadas.' },
            { nivel: 'info', titulo: 'Cuadrante de la semana que viene', detalle: 'Falta cubrir el domingo a mediodía.' },
          ] },
          { tipo: 'tabla', titulo: 'Cuadrante de esta semana', ancho: 'completo',
            columnas: [
              { titulo: 'Puesto' }, ...['Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => ({ titulo: d, ocultarMovil: true })),
              { titulo: 'Horas', num: true }, { titulo: 'Coste', num: true },
            ],
            filas: [
              ['Jefe de cocina', 'M+N', 'M+N', 'M+N', 'M+N', 'M+N', '—', '40 h', '560 €'],
              ['Cocinero', '—', 'M+N', 'M+N', 'M+N', 'M+N', 'M+N', '40 h', '470 €'],
              ['Ayudante de cocina', 'M+N', 'M', 'N', 'M+N', 'M+N', 'M+N', '40 h', '400 €'],
              ['Encargado de sala', 'M+N', 'M+N', 'M+N', 'M+N', 'M+N', '—', '40 h', '500 €'],
              ['Camarero', '—', 'M+N', 'M+N', 'M+N', 'M+N', 'M+N', '40 h', '410 €'],
              ['Camarero (media jornada)', 'M', 'N', 'M', 'N', 'M+N', 'M+N', '32 h', '328 €'],
              ['Extra de fin de semana', '—', '—', '—', 'M+N', 'M+N', 'M+N', '24 h', '252 €'],
            ],
            pie: 'M: mediodía · N: noche · Lunes, cerrado' },
        ],
      },
    },
  ],
};

// =====================================================================
//  TALLERES
// =====================================================================
const tiposTaller = [
  { n: 'Mantenimiento', ordenes: 132, horas: 118, ingresos: 15840, coste: 11100 },
  { n: 'Neumáticos', ordenes: 61, horas: 48, ingresos: 9020, coste: 7700 },
  { n: 'Mecánica', ordenes: 58, horas: 104, ingresos: 11280, coste: 9300 },
  { n: 'Diagnosis', ordenes: 10, horas: 46, ingresos: 5130, coste: 4550 },
  { n: 'Chapa y pintura', ordenes: 14, horas: 96, ingresos: 11030, coste: 12050 },
].map((t) => ({ ...t, beneficio: t.ingresos - t.coste, porHora: (t.ingresos - t.coste) / t.horas }));

const talleres: SectorDemo = {
  id: 'talleres',
  nombre: 'Talleres',
  empresa: 'Tu taller',
  buscar: 'Buscar matrícula, cliente…',
  avisos: 4,
  masModulos: [
    { nombre: 'Presupuestos aceptados', icono: 'file-text' },
    { nombre: 'Productividad por mecánico', icono: 'user-check' },
    { nombre: 'Clientes y vehículos', icono: 'car' },
    { nombre: 'Cobros pendientes', icono: 'hand-coins' },
    { nombre: 'Compras a proveedores', icono: 'shopping-cart' },
    { nombre: 'Garantías y reclamaciones', icono: 'shield-alert' },
  ],
  modulos: [
    { id: 'hora', nombre: 'Coste de la hora', icono: 'clock' },
    {
      id: 'reparaciones', nombre: 'Rentabilidad por reparación', icono: 'wrench',
      vista: {
        pagina: 'Rentabilidad por tipo de trabajo',
        meta: `${PERIODO} · 275 órdenes de trabajo · 412 h facturadas`,
        pregunta: '¿Qué trabajos me dejan más beneficio por hora?',
        respuesta: 'El mantenimiento es lo que más te deja: 40 € de beneficio por hora. La chapa y pintura te hace perder 11 € por hora: este mes se le fueron 96 h a trabajos presupuestados en 70.',
        kpis: [
          { etiqueta: 'Ingresos del mes', valor: eur(52300), delta: '+4,8 %', direccion: 'sube', bueno: true,
            serie: [44.1, 43.2, 46.8, 47.5, 48.9, 50.2, 51.4, 41.8, 49.6, 50.8, 49.9, 52.3] },
          { etiqueta: 'Horas facturadas', valor: formatear(412, 'h'), delta: '+4,6 %', direccion: 'sube', bueno: true,
            serie: [355, 348, 371, 380, 389, 398, 405, 330, 392, 401, 394, 412] },
          { etiqueta: 'Beneficio por hora', valor: `${num(7600 / 412, 1)} €/h`, delta: '+1,1 €', direccion: 'sube', bueno: true,
            serie: [14.2, 14.8, 15.1, 15.9, 16.4, 16.8, 17.5, 13.9, 16.6, 17, 17.3, 18.4] },
          { etiqueta: 'Horas sin facturar', valor: formatear(37, 'h'), delta: '−9 h', direccion: 'baja', bueno: true,
            serie: [52, 49, 51, 47, 48, 45, 44, 40, 47, 44, 46, 37] },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Beneficio por hora, por tipo de trabajo', formato: 'eurh',
            datos: [...tiposTaller].sort((a, b) => b.porHora - a.porHora).map((t) => ({ etiqueta: t.n, valor: Math.round(t.porHora) })) },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: 'Chapa: 96 h hechas, 70 h presupuestadas', detalle: 'Son 26 h que no has cobrado.' },
            { nivel: 'medio', titulo: '6 coches terminados sin recoger', detalle: 'Ocupan sitio desde hace más de 3 días.' },
            { nivel: 'medio', titulo: 'Quedan pocas pastillas de freno', detalle: '4 juegos; sueles gastar 10 al mes.' },
            { nivel: 'info', titulo: '37 h sin facturar', detalle: 'Revisa las órdenes abiertas.' },
          ] },
          { tipo: 'segmentos', titulo: 'En qué se van tus costes', ancho: 'completo',
            partes: [
              { nombre: 'Recambios', valor: 23400 }, { nombre: 'Mecánicos', valor: 14200 },
              { nombre: 'Alquiler y suministros', valor: 3900 }, { nombre: 'Equipos', valor: 1650 }, { nombre: 'Otros', valor: 1550 },
            ] },
          { tipo: 'tabla', titulo: 'Detalle por tipo de trabajo', ancho: 'completo',
            columnas: [
              { titulo: 'Tipo' }, { titulo: 'Órdenes', num: true, ocultarMovil: true }, { titulo: 'Horas', num: true, ocultarMovil: true },
              { titulo: 'Ingresos', num: true, ocultarMovil: true }, { titulo: 'Beneficio', num: true }, { titulo: '€ por hora', num: true }, { titulo: 'Estado' },
            ],
            filas: tiposTaller.map((t) => [
              t.n, num(t.ordenes), formatear(t.horas, 'h'), eur(t.ingresos), eur(t.beneficio), formatear(Math.round(t.porHora), 'eurh'),
              t.porHora >= 30 ? estado('ok', 'Rentable') : t.porHora >= 15 ? estado('medio', 'Ajustar precio') : t.porHora >= 0 ? estado('alto', 'Revisar') : estado('alto', 'Pierde dinero'),
            ]),
            pie: 'Mostrando los 5 tipos de trabajo' },
        ],
      },
    },
    { id: 'stock', nombre: 'Stock de recambios', icono: 'package' },
    { id: 'revisiones', nombre: 'Próximas revisiones', icono: 'calendar-days' },
  ],
};

// =====================================================================
//  TIENDAS
// =====================================================================
const tiendas: SectorDemo = {
  id: 'tiendas',
  nombre: 'Tiendas',
  empresa: 'Tu tienda',
  buscar: 'Buscar artículo, referencia…',
  avisos: 4,
  masModulos: [
    { nombre: 'Compras y pedidos', icono: 'shopping-cart' },
    { nombre: 'Inventario', icono: 'warehouse' },
    { nombre: 'Clientes y fidelización', icono: 'star' },
    { nombre: 'Rebajas y promociones', icono: 'tags' },
    { nombre: 'Objetivos de venta', icono: 'target' },
    { nombre: 'Caja diaria', icono: 'banknote' },
  ],
  modulos: [
    { id: 'margen', nombre: 'Margen por producto', icono: 'percent' },
    {
      id: 'stock', nombre: 'Stock que no rota', icono: 'boxes',
      vista: {
        pagina: 'Stock y productos que no rotan',
        meta: `${PERIODO} · 1.380 artículos en stock`,
        pregunta: '¿Cuánto dinero tengo parado en el almacén?',
        respuesta: 'Tienes 21.810 € en artículos que no se venden desde hace más de 90 días: un tercio de todo tu stock. Casi dos tercios están en calzado y abrigos; liquidarlos antes de fin de temporada te devolvería ese dinero a la caja.',
        kpis: [
          { etiqueta: 'Ventas del mes', valor: eur(41600), delta: '+3,9 %', direccion: 'sube', bueno: true,
            serie: [34.8, 31.2, 36.4, 38.1, 39.6, 37.2, 35.9, 30.8, 38.4, 41.3, 40.04, 41.6] },
          { etiqueta: 'Stock a precio de coste', valor: eur(64200), delta: '−2,3 %', direccion: 'baja', bueno: true,
            serie: [70.2, 71.5, 69.8, 68.4, 66.1, 67.3, 69.9, 71.2, 68.7, 66.9, 65.71, 64.2] },
          { etiqueta: 'Días de stock', valor: formatear(38, 'dias'), delta: '−4', direccion: 'baja', bueno: true,
            serie: [46, 48, 45, 43, 41, 43, 45, 47, 44, 42, 42, 38] },
          { etiqueta: 'Sin vender en 90 días', valor: eur(21810), delta: '+6,9 %', direccion: 'sube', bueno: false,
            serie: [15.2, 15.9, 16.4, 17.1, 17.8, 18.2, 18.9, 19.4, 19.8, 20.1, 20.4, 21.81] },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Stock sin vender en 90 días, por familia', formato: 'eur',
            datos: [
              { etiqueta: 'Calzado', valor: 7940 }, { etiqueta: 'Abrigos', valor: 6120 }, { etiqueta: 'Bolsos', valor: 3480 },
              { etiqueta: 'Punto', valor: 2310 }, { etiqueta: 'Accesorios', valor: 1960 },
            ] },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: '47 artículos sin ninguna venta en 90 días', detalle: 'Suman 21.810 € a precio de coste.' },
            { nivel: 'medio', titulo: '6 tallas de vaquero agotadas', detalle: 'Entre ellas, la 38, la 40 y la 42, las que más se venden.' },
            { nivel: 'medio', titulo: 'Un pedido llega con 5 días de retraso', detalle: 'Proveedor de calzado.' },
            { nivel: 'info', titulo: 'La temporada acaba en 4 semanas', detalle: 'Buen momento para liquidar abrigos.' },
          ] },
          { tipo: 'segmentos', titulo: 'En qué se van tus costes', ancho: 'completo',
            partes: [
              { nombre: 'Mercancía', valor: 22300 }, { nombre: 'Personal', valor: 8400 }, { nombre: 'Alquiler', valor: 3600 },
              { nombre: 'Otros', valor: 1450 }, { nombre: 'Publicidad', valor: 1200 },
            ] },
          { tipo: 'tabla', titulo: 'Artículos que más dinero tienen parado', ancho: 'completo',
            columnas: [
              { titulo: 'Artículo' }, { titulo: 'Familia', ocultarMovil: true }, { titulo: 'Uds.', num: true, ocultarMovil: true },
              { titulo: 'Valor a coste', num: true }, { titulo: 'Última venta', num: true, ocultarMovil: true }, { titulo: 'Qué hacer' },
            ],
            filas: [
              ['Botín de piel marrón', 'Calzado', '38', '2.660 €', 'hace 124 días', estado('alto', 'Liquidar')],
              ['Abrigo de paño largo', 'Abrigos', '21', '2.310 €', 'hace 112 días', estado('alto', 'Liquidar')],
              ['Bolso bandolera', 'Bolsos', '34', '1.530 €', 'hace 96 días', estado('medio', 'Promocionar')],
              ['Zapatilla de lona blanca', 'Calzado', '45', '1.350 €', 'hace 93 días', estado('medio', 'Promocionar')],
              ['Jersey de cuello alto', 'Punto', '27', '1.080 €', 'hace 91 días', estado('info', 'Vigilar')],
            ],
            pie: 'Mostrando 5 de 47 artículos' },
        ],
      },
    },
    { id: 'ventas', nombre: 'Ventas por franja', icono: 'chart-no-axes-column' },
    { id: 'equilibrio', nombre: 'Punto de equilibrio', icono: 'scale' },
  ],
};

// =====================================================================
//  TRANSPORTE
// =====================================================================
const camiones = [
  { n: 'Camión 4', viajes: 31, km: 10400, ingresos: 17420, coste: 12180 },
  { n: 'Camión 2', viajes: 52, km: 10600, ingresos: 16880, coste: 12250 },
  { n: 'Camión 5', viajes: 44, km: 9700, ingresos: 15820, coste: 11820 },
  { n: 'Camión 1', viajes: 49, km: 10200, ingresos: 16150, coste: 12350 },
  { n: 'Camión 3', viajes: 38, km: 8000, ingresos: 7900, coste: 8540 },
].map((c) => ({ ...c, margen: c.ingresos - c.coste, pctM: ((c.ingresos - c.coste) / c.ingresos) * 100 }));

const transporte: SectorDemo = {
  id: 'transporte',
  nombre: 'Transporte',
  empresa: 'Tu empresa de transporte',
  buscar: 'Buscar camión, cliente, viaje…',
  avisos: 4,
  masModulos: [
    { nombre: 'Chóferes y horas', icono: 'users' },
    { nombre: 'Viajes y rutas', icono: 'map' },
    { nombre: 'Facturación y cobros', icono: 'receipt' },
    { nombre: 'Peajes y dietas', icono: 'wallet' },
    { nombre: 'Tacógrafo y descansos', icono: 'clock' },
    { nombre: 'Seguros y vencimientos', icono: 'shield-check' },
  ],
  modulos: [
    {
      id: 'camiones', nombre: 'Coste y margen por camión', icono: 'truck',
      vista: {
        pagina: 'Coste y margen por camión',
        meta: `${PERIODO} · 5 camiones · 214 viajes`,
        pregunta: '¿Qué camión me da beneficio y cuál me lo quita?',
        respuesta: '4 de tus 5 camiones dan beneficio. El camión 3 pierde 640 € este mes, y no porque gaste más: sus rutas solo le dejan 0,99 € por kilómetro, cuando el resto de la flota ingresa 1,62 €.',
        kpis: [
          { etiqueta: 'Ingresos del mes', valor: eur(74170), delta: '+5,2 %', direccion: 'sube', bueno: true,
            serie: [66.2, 64.9, 67.8, 69.1, 71.4, 70.2, 72.9, 64.1, 71.6, 73.8, 70.5, 74.17] },
          { etiqueta: 'Margen de la flota', valor: pct(23), delta: '+1,3 pts', direccion: 'sube', bueno: true,
            serie: [19.8, 20.1, 20.9, 21.4, 21, 22.2, 22.8, 20.4, 21.9, 22.4, 21.7, 23] },
          { etiqueta: 'Coste por km', valor: formatear(57140 / 48900, 'eurkm'), delta: '+0,01 €', direccion: 'sube', bueno: false,
            serie: [1.12, 1.12, 1.13, 1.13, 1.14, 1.15, 1.15, 1.14, 1.15, 1.16, 1.16, 1.17] },
          { etiqueta: 'Kilómetros', valor: num(48900), delta: '+3,2 %', direccion: 'sube', bueno: true,
            serie: [45.1, 44.3, 45.9, 46.4, 47.2, 46.8, 47.9, 43.2, 46.9, 47.6, 47.4, 48.9] },
        ],
        bloques: [
          { tipo: 'barras', titulo: 'Margen del mes, por camión', formato: 'eur',
            datos: [...camiones].sort((a, b) => b.margen - a.margen).map((c) => ({ etiqueta: c.n, valor: c.margen })) },
          { tipo: 'avisos', titulo: 'Avisos', lista: [
            { nivel: 'alto', titulo: 'Camión 3: segundo mes en negativo', detalle: '−210 € el mes pasado y −640 € este.' },
            { nivel: 'medio', titulo: 'ITV del camión 5 en 12 días', detalle: 'Todavía sin cita.' },
            { nivel: 'medio', titulo: 'El gasóleo ha subido un 6 %', detalle: '1.290 € más que el mes pasado.' },
            { nivel: 'info', titulo: '3 viajes sin hoja de gastos', detalle: 'Faltan peajes y dietas.' },
          ] },
          { tipo: 'segmentos', titulo: 'En qué se van tus costes', ancho: 'completo',
            partes: [
              { nombre: 'Gasóleo', valor: 22860 }, { nombre: 'Chóferes', valor: 19430 }, { nombre: 'Mantenimiento', valor: 6280 },
              { nombre: 'Peajes', valor: 4570 }, { nombre: 'Seguros y otros', valor: 4000 },
            ] },
          { tipo: 'tabla', titulo: 'Detalle por camión', ancho: 'completo',
            columnas: [
              { titulo: 'Camión' }, { titulo: 'Viajes', num: true, ocultarMovil: true }, { titulo: 'Km', num: true, ocultarMovil: true },
              { titulo: 'Ingresos', num: true, ocultarMovil: true }, { titulo: 'Coste por km', num: true, ocultarMovil: true },
              { titulo: 'Margen', num: true }, { titulo: 'Estado' },
            ],
            filas: camiones.map((c) => [
              c.n, num(c.viajes), num(c.km), eur(c.ingresos), formatear(c.coste / c.km, 'eurkm'), eur(c.margen),
              c.pctM >= 25 ? estado('ok', 'Rentable') : c.pctM >= 0 ? estado('medio', 'Margen bajo') : estado('alto', 'Pierde dinero'),
            ]),
            pie: 'Mostrando los 5 camiones' },
        ],
      },
    },
    { id: 'clientes', nombre: 'Rentabilidad por cliente', icono: 'route' },
    { id: 'mantenimiento', nombre: 'Mantenimientos e ITV', icono: 'calendar-days' },
    { id: 'gasoil', nombre: 'Control de gasoil', icono: 'fuel' },
  ],
};

/** Sectores de la demo, en el orden del brief */
export const sectoresDemo: SectorDemo[] = [restauracion, talleres, tiendas, transporte];
export const demoPorId = (id: string) => sectoresDemo.find((s) => s.id === id);
