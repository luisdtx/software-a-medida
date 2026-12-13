// Genera los logos definitivos (variante A · Tipográfica) a partir de la fuente Inter Display.
// El texto se convierte a trazos: los SVG se ven igual en cualquier ordenador.
// Uso: node scripts/generar-marca.mjs
import opentype from 'opentype.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FUENTE = opentype.loadSync(path.join(raiz, 'marca/_generador/fonts/InterDisplay-ExtraBold.ttf'));
const SALIDA = path.join(raiz, 'public/marca');
const C = { tinta: '#17140F', crema: '#FAF7F2', naranja: '#F2540D', noche: '#17140F' };
const UPM = FUENTE.unitsPerEm;
const r = (n) => Math.round(n * 10) / 10;

function linea(texto, size, x, base, tracking = 0) {
  const glifos = FUENTE.stringToGlyphs(texto);
  const k = size / UPM;
  let cx = x, d = '';
  glifos.forEach((g, i) => {
    d += g.getPath(cx, base, size).toPathData(1);
    let avance = g.advanceWidth * k + tracking * size;
    if (i < glifos.length - 1) avance += FUENTE.getKerningValue(g, glifos[i + 1]) * k;
    cx += avance;
  });
  return { d, w: cx - x - tracking * size };
}

// Logo en una línea: [Software ]"[" texto "]"
function logoLinea(texto, conSoftware, colorTexto) {
  const size = 100, base = 100, aire = 0.03;
  let x = 0, cuerpo = '';
  if (conSoftware) {
    const s = linea('Software', size, x, base, -0.01);
    cuerpo += `<path d="${s.d}" fill="${colorTexto}"/>`;
    x += s.w + 0.26 * size;
  }
  const ci = linea('[', size, x, base); x += ci.w + aire * size;
  const t = linea(texto, size, x, base, -0.01); x += t.w + aire * size;
  const cd = linea(']', size, x, base); x += cd.w;
  cuerpo += `<path d="${t.d}" fill="${colorTexto}"/><path d="${ci.d}${cd.d}" fill="${C.naranja}"/>`;
  const arriba = base - (1566 / UPM) * size, abajo = base + (294 / UPM) * size;
  const izq = conSoftware ? (67 / UPM) * size : (120 / UPM) * size;
  const ancho = x - izq - ((706 - 586) / UPM) * size;
  return { cuerpo, x0: izq, y0: arriba, w: ancho, h: abajo - arriba };
}

function svg(w, h, cuerpo, titulo, fondo) {
  const rect = fondo ? `<rect width="${w}" height="${h}" rx="${fondo.rx || 0}" fill="${fondo.color}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" role="img" aria-label="${titulo}"><title>${titulo}</title>${rect}${cuerpo}</svg>\n`;
}
const envolver = (o, titulo) =>
  svg(o.w, o.h, `<g transform="translate(${r(-o.x0)} ${r(-o.y0)})">${o.cuerpo}</g>`, titulo);

function icono({ rx = 96, colorFondo = C.noche, colorA = C.crema, escala = 300 } = {}) {
  const S = 512, o = logoLinea('a', false, colorA), k = escala / 100;
  const w = o.w * k;
  const centroX = (100 - ((1056 / UPM) * 100) / 2 - o.y0) * k; // centro de la altura x de la "a"
  const tx = (S - w) / 2 - o.x0 * k, ty = S / 2 - centroX - o.y0 * k;
  return svg(S, S, `<g transform="translate(${r(tx)} ${r(ty)}) scale(${k})">${o.cuerpo}</g>`, 'Software a Medida', { color: colorFondo, rx });
}

const archivos = {
  'logo.svg': envolver(logoLinea('a medida', true, C.tinta), 'Software a Medida'),
  'logo-oscuro.svg': envolver(logoLinea('a medida', true, C.crema), 'Software a Medida'),
  'logo-corto.svg': envolver(logoLinea('a medida', false, C.tinta), 'a medida'),
  'logo-corto-oscuro.svg': envolver(logoLinea('a medida', false, C.crema), 'a medida'),
  'icono.svg': icono(),                       // esquinas redondeadas: favicon y app
  'icono-cuadrado.svg': icono({ rx: 0 }),     // sin redondear: Instagram, iOS, redes
};
fs.mkdirSync(SALIDA, { recursive: true });
for (const [nombre, contenido] of Object.entries(archivos)) fs.writeFileSync(path.join(SALIDA, nombre), contenido);
fs.copyFileSync(path.join(SALIDA, 'icono.svg'), path.join(raiz, 'public/favicon.svg'));

// Datos del logo para usarlo en línea dentro de la web (sin petición extra)
const datos = {};
for (const k of ['logo', 'logo-oscuro', 'logo-corto', 'logo-corto-oscuro']) {
  const o = logoLinea('a medida', !k.includes('corto'), k.includes('oscuro') ? C.crema : C.tinta);
  datos[k] = { viewBox: `0 0 ${r(o.w)} ${r(o.h)}`, cuerpo: `<g transform="translate(${r(-o.x0)} ${r(-o.y0)})">${o.cuerpo}</g>` };
}
fs.writeFileSync(path.join(raiz, 'src/components/marca/logo-datos.json'), JSON.stringify(datos));
console.log('Logos generados:', Object.keys(archivos).join(', '));
