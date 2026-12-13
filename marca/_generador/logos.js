// Genera las propuestas de logo (texto convertido a trazos, sin depender de fuentes instaladas)
const opentype = require('opentype.js');
const fs = require('fs');
const path = require('path');
const F800 = opentype.loadSync('../fonts/InterDisplay-ExtraBold.ttf');
const F600 = opentype.loadSync('../fonts/InterDisplay-SemiBold.ttf');
const OUT = process.argv[2];
const C = { ink: '#17140F', cream: '#FAF7F2', acc: '#F2540D', dark: '#17140F' };
const UPM = 2048;
const r = n => Math.round(n * 10) / 10;

// Coloca un texto y devuelve su trazo y su ancho (px)
function run(font, text, size, x, baseline, tracking = 0) {
  const glyphs = font.stringToGlyphs(text);
  const sc = size / UPM; let cx = x; let d = '';
  glyphs.forEach((g, i) => {
    d += g.getPath(cx, baseline, size).toPathData(1);
    let adv = g.advanceWidth * sc + tracking * size;
    if (i < glyphs.length - 1) adv += font.getKerningValue(g, glyphs[i + 1]) * sc;
    cx += adv;
  });
  return { d, w: cx - x - tracking * size };
}
function inkBox(font, text, size) { // caja real del dibujo (sin márgenes de la fuente)
  const p = font.getPath(text, 0, 0, size); return p.getBoundingBox();
}
// Corchete geométrico propio. side: 'L' o 'R'. x = borde exterior
function bracket(side, x, top, bottom, s, t, arm, ticks) {
  let d;
  if (side === 'L') {
    d = `M${r(x)} ${r(top)}H${r(x + arm)}V${r(top + t)}H${r(x + s)}V${r(bottom - t)}H${r(x + arm)}V${r(bottom)}H${r(x)}Z`;
  } else {
    d = `M${r(x)} ${r(top)}H${r(x - arm)}V${r(top + t)}H${r(x - s)}V${r(bottom - t)}H${r(x - arm)}V${r(bottom)}H${r(x)}Z`;
  }
  if (ticks) { // marcas de regla en el lado exterior: corta, larga, corta
    const h = ticks.h, n = ticks.list;
    n.forEach(([fy, len]) => {
      const y = top + (bottom - top) * fy - h / 2;
      if (side === 'L') d += `M${r(x - len)} ${r(y)}H${r(x)}V${r(y + h)}H${r(x - len)}Z`;
      else d += `M${r(x)} ${r(y)}H${r(x + len)}V${r(y + h)}H${r(x)}Z`;
    });
  }
  return d;
}
function svg(w, h, body, title, bg) {
  const rect = bg ? `<rect width="${w}" height="${h}" rx="${bg.rx || 0}" fill="${bg.fill}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" role="img" aria-label="${title}"><title>${title}</title>${rect}${body}</svg>\n`;
}
const P = (d, fill) => `<path d="${d}" fill="${fill}"/>`;

const files = {};
// ---------- VARIANTE A · Tipográfica (corchetes de la propia letra) ----------
function A_line(text, withSoftware, textColor) {
  const size = 100, base = 100, pad = 0.03; // pad = aire extra dentro del corchete
  let x = 0, body = '';
  if (withSoftware) { const s = run(F800, 'Software', size, x, base, -0.01); body += P(s.d, textColor); x += s.w + 0.26 * size; }
  const lb = run(F800, '[', size, x, base); body += P(lb.d, C.acc); x += lb.w + pad * size;
  const t = run(F800, text, size, x, base, -0.01); body += P(t.d, textColor); x += t.w + pad * size;
  const rb = run(F800, ']', size, x, base); body += P(rb.d, C.acc); x += rb.w;
  // vertical: corchete va de -1566 a +294 (unidades) => en px
  const top = base - 1566 / UPM * size, bot = base + 294 / UPM * size;
  const leftInk = withSoftware ? 67 / UPM * size : 120 / UPM * size;
  return { body, x0: leftInk, y0: top, w: x - leftInk - (706 - 586) / UPM * size, h: bot - top };
}
function wrap(o, title, padX = 0, padY = 0) {
  return svg(o.w + padX * 2, o.h + padY * 2, `<g transform="translate(${r(-o.x0 + padX)} ${r(-o.y0 + padY)})">${o.body}</g>`, title);
}
files['A-completo-claro'] = wrap(A_line('a medida', true, C.ink), 'Software a Medida');
files['A-completo-oscuro'] = wrap(A_line('a medida', true, C.cream), 'Software a Medida');
files['A-corto-claro'] = wrap(A_line('a medida', false, C.ink), 'a medida');
files['A-corto-oscuro'] = wrap(A_line('a medida', false, C.cream), 'a medida');
function A_icon() {
  const S = 512, size = 300; const o = A_line('a', false, C.cream);
  const k = size / 100; const w = o.w * k, h = o.h * k;
  // centrar ópticamente: el centro de la "a" (altura x) en el centro del cuadrado
  const xhMid = (100 - 1056 / UPM * 100 / 2 - o.y0) * k;
  const tx = (S - w) / 2 - o.x0 * k, ty = S / 2 - xhMid - o.y0 * k;
  return svg(S, S, `<g transform="translate(${r(tx)} ${r(ty)}) scale(${k})">${o.body}</g>`, 'a medida', { fill: C.dark, rx: 96 });
}
files['A-icono'] = A_icon();

// ---------- VARIANTE B · Marco (corchetes geométricos que abrazan el nombre en dos líneas) ----------
function B_block(textColor) {
  const size = 100, lh = 1.06 * size;
  const s = 344 / UPM * size * 1.08, t = s * 0.9, arm = s * 2.3, gap = 0.24 * size;
  const l1 = inkBox(F800, 'Software', size), l2 = inkBox(F800, 'a medida', size);
  const xText = s + gap;
  const b1 = 0 + 1490 / UPM * size; // base línea 1 (altura mayúscula desde 0)
  const b2 = b1 + lh;
  const L1 = run(F800, 'Software', size, xText - l1.x1, b1, -0.015);
  const L2 = run(F800, 'a medida', size, xText - l2.x1, b2, -0.015);
  const wText = Math.max(L1.w - l1.x1, L2.w - l2.x1);
  const top = -0.24 * size, bottom = b2 + 0.24 * size;
  const xR = xText + wText + gap + s;
  let body = P(L1.d + L2.d, textColor);
  body += P(bracket('L', 0, top, bottom, s, t, arm) + bracket('R', xR, top, bottom, s, t, arm), C.acc);
  return { body, x0: 0, y0: top, w: xR, h: bottom - top };
}
function B_line(text, textColor) {
  const size = 100, s = 344 / UPM * size * 1.0, t = s * 0.85, arm = s * 1.9, gap = 0.16 * size;
  const ib = inkBox(F800, text, size);
  const xText = s + gap; const base = 1490 / UPM * size;
  const L = run(F800, text, size, xText - ib.x1, base, -0.015);
  const top = -0.17 * size, bottom = base + 0.17 * size;
  const xR = xText + (ib.x2 - ib.x1) + gap + s;
  const body = P(L.d, textColor) + P(bracket('L', 0, top, bottom, s, t, arm) + bracket('R', xR, top, bottom, s, t, arm), C.acc);
  return { body, x0: 0, y0: top, w: xR, h: bottom - top };
}
files['B-completo-claro'] = wrap(B_block(C.ink), 'Software a Medida');
files['B-completo-oscuro'] = wrap(B_block(C.cream), 'Software a Medida');
files['B-corto-claro'] = wrap(B_line('a medida', C.ink), 'a medida');
files['B-corto-oscuro'] = wrap(B_line('a medida', C.cream), 'a medida');
function B_icon() {
  const S = 512; const size = 300; const s = 344 / UPM * size, t = s * 0.82, arm = s * 1.55, gap = 0.1 * size;
  const ib = inkBox(F800, 'a', size); const aw = ib.x2 - ib.x1, ah = ib.y2 - ib.y1;
  const total = s + gap + aw + gap + s; const x0 = (S - total) / 2;
  const base = S / 2 + ah / 2 - (ib.y2); // centra la "a" verticalmente
  const A = run(F800, 'a', size, x0 + s + gap - ib.x1, base);
  const top = S / 2 - ah / 2 - 0.22 * size, bottom = S / 2 + ah / 2 + 0.22 * size;
  const body = P(A.d, C.cream) + P(bracket('L', x0, top, bottom, s, t, arm) + bracket('R', x0 + total, top, bottom, s, t, arm), C.acc);
  return svg(S, S, body, 'a medida', { fill: C.dark, rx: 96 });
}
files['B-icono'] = B_icon();

// ---------- VARIANTE C · Regla (corchetes con marcas de medida) ----------
function C_line(text, withSoftware, textColor) {
  const size = 100, s = 344 / UPM * size * 0.8, t = s * 0.8, arm = s * 1.7, gap = 0.15 * size;
  const ticks = { h: s * 0.42, list: [[0.3, s * 0.55], [0.5, s * 0.95], [0.7, s * 0.55]] };
  let x = ticks.list[1][1], body = '';
  const base = 1490 / UPM * size;
  if (withSoftware) { const ibS = inkBox(F800, 'Software', size); const sw = run(F800, 'Software', size, -ibS.x1, base, -0.015); body += P(sw.d, textColor); x = (ibS.x2 - ibS.x1) + 0.3 * size + ticks.list[1][1]; }
  const ib = inkBox(F800, text, size);
  const top = -0.17 * size, bottom = base + 0.17 * size;
  const xL = x, xText = xL + s + gap;
  const L = run(F800, text, size, xText - ib.x1, base, -0.015);
  const xR = xText + (ib.x2 - ib.x1) + gap + s;
  body += P(L.d, textColor) + P(bracket('L', xL, top, bottom, s, t, arm, ticks) + bracket('R', xR, top, bottom, s, t, arm, ticks), C.acc);
  const x0 = withSoftware ? 0 : 0;
  return { body, x0, y0: top, w: xR + ticks.list[1][1], h: bottom - top };
}
files['C-completo-claro'] = wrap(C_line('a medida', true, C.ink), 'Software a Medida');
files['C-completo-oscuro'] = wrap(C_line('a medida', true, C.cream), 'Software a Medida');
files['C-corto-claro'] = wrap(C_line('a medida', false, C.ink), 'a medida');
files['C-corto-oscuro'] = wrap(C_line('a medida', false, C.cream), 'a medida');
function C_icon() {
  const S = 512; const size = 290; const s = 344 / UPM * size * 0.85, t = s * 0.8, arm = s * 1.5, gap = 0.1 * size;
  const ticks = { h: s * 0.42, list: [[0.32, s * 0.5], [0.5, s * 0.85], [0.68, s * 0.5]] };
  const ib = inkBox(F800, 'a', size); const aw = ib.x2 - ib.x1, ah = ib.y2 - ib.y1;
  const total = s + gap + aw + gap + s; const x0 = (S - total) / 2;
  const base = S / 2 + ah / 2 - ib.y2;
  const A = run(F800, 'a', size, x0 + s + gap - ib.x1, base);
  const top = S / 2 - ah / 2 - 0.24 * size, bottom = S / 2 + ah / 2 + 0.24 * size;
  const body = P(A.d, C.cream) + P(bracket('L', x0, top, bottom, s, t, arm, ticks) + bracket('R', x0 + total, top, bottom, s, t, arm, ticks), C.acc);
  return svg(S, S, body, 'a medida', { fill: C.dark, rx: 96 });
}
files['C-icono'] = C_icon();

for (const [k, v] of Object.entries(files)) fs.writeFileSync(path.join(OUT, k + '.svg'), v);
console.log(Object.keys(files).join('\n'));
