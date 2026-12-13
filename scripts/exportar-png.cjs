// Exporta los iconos en PNG (favicon.ico, iconos de móvil, perfil de Instagram). Uso: node scripts/exportar-png.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..');
const tareas = [
  ['public/marca/icono-cuadrado.svg', 180, 'public/apple-touch-icon.png'],
  ['public/marca/icono.svg', 192, 'public/icon-192.png'],
  ['public/marca/icono.svg', 512, 'public/icon-512.png'],
  ['public/marca/icono.svg', 48, 'scripts/.tmp-48.png'],
  ['public/marca/icono.svg', 32, 'scripts/.tmp-32.png'],
  ['public/marca/icono.svg', 16, 'scripts/.tmp-16.png'],
  ['public/marca/icono-cuadrado.svg', 1080, 'marca/instagram-perfil-1080.png'],
];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 1 });
  for (const [src, size, out] of tareas) {
    const svg = fs.readFileSync(path.join(raiz, src), 'utf8');
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg', `<svg width="${size}" height="${size}" style="display:block"`)}</body></html>`);
    await p.screenshot({ path: path.join(raiz, out), omitBackground: true });
  }
  await b.close();
})();
