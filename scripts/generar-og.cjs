// Genera las imágenes que se ven al compartir la web en WhatsApp, Instagram, LinkedIn... (1200x630).
// Hace una general, una para trabajadores y una por cada sector publicado.
// Uso: node scripts/generar-og.cjs   (vuelve a lanzarlo al publicar un sector nuevo)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const yaml = require('js-yaml');
const raiz = path.resolve(__dirname, '..');
const fuente = fs.readFileSync(path.join(raiz, 'public/fonts/inter-latin-opsz.woff2')).toString('base64');
const logo = fs.readFileSync(path.join(raiz, 'public/marca/logo.svg'), 'utf8');
const corchetes = (t) => t.replace(/\[([^\]]+)\]/g, '<span class="c">[</span>$1<span class="c">]</span>');

const barras = (pregunta, filas) => `<div class="panel"><div class="e">Ejemplo · datos ficticios</div><div class="q">${pregunta}</div>
  ${filas.map(([n, w, d]) => `<div class="r"><span>${n}</span><div class="bar ${d ? 'd' : ''}" style="width:${w * 2.1}px"></div></div>`).join('')}</div>`;
const kit = (nombres) => `<div class="panel"><div class="e">Gratis · para usar en el navegador</div><div class="q">Tu kit de plantillas</div>
  ${nombres.map((n) => `<div class="k"><span class="v">✓</span>${n}</div>`).join('')}</div>`;

const piezas = [
  { nombre: 'predeterminada', titular: 'Tu negocio pregunta.<br>Tu programa [responde].', sub: 'Programas de gestión 100 % a medida para empresas y trabajadores',
    panel: barras('¿Qué camión me da beneficio?', [['Camión 4', 100, 1], ['Camión 2', 81, 0], ['Camión 1', 62, 0], ['Camión 5', 33, 0]]) },
  { nombre: 'trabajadores', titular: 'Tu propio programa para trabajar [mejor].', sub: 'Para jefes de almacén, encargados, comerciales y administrativos',
    panel: barras('¿Qué cliente me compra más?', [['Cliente A', 100, 1], ['Cliente B', 74, 0], ['Cliente C', 52, 0], ['Cliente D', 31, 0]]) },
];
const dirSectores = path.join(raiz, 'src/config/sectores');
for (const f of fs.readdirSync(dirSectores).filter((f) => f.endsWith('.yaml'))) {
  const s = yaml.load(fs.readFileSync(path.join(dirSectores, f), 'utf8'));
  if (s.estado !== 'publicado') continue;
  piezas.push({ nombre: path.basename(f, '.yaml'), titular: s.titular, sub: `Plantillas gratis para ${(s.para_quien ?? s.nombre).replace(/^./, (c) => c.toLowerCase())}`, panel: kit(s.plantillas.map((p) => p.nombre)) });
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const { nombre, titular, sub, panel } of piezas) {
    await p.setContent(`<!doctype html><html><head><style>
      @font-face{font-family:I;src:url(data:font/woff2;base64,${fuente}) format('woff2');font-weight:100 900}
      *{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#FAF7F2;font-family:I;color:#17140F;font-optical-sizing:auto;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden}
      .logo svg{height:46px;width:auto;display:block}
      h1{font-size:72px;font-weight:800;letter-spacing:-.045em;line-height:1.02;max-width:680px}.c{color:#F2540D}
      p{font-size:27px;color:#5F574C;max-width:640px;line-height:1.3;margin-top:22px}
      .panel{position:absolute;right:-30px;top:150px;width:400px;background:#fff;border:1px solid #E5DDD1;border-radius:22px;padding:26px;box-shadow:0 20px 50px -20px rgba(23,20,15,.25)}
      .q{font-size:22px;font-weight:800;letter-spacing:-.02em}.e{font-size:14px;color:#5F574C;margin-bottom:6px}
      .r{display:flex;align-items:center;gap:10px;margin-top:14px;font-size:16px}.r span{width:84px}.bar{height:18px;border-radius:0 4px 4px 0;background:#D6CDBF}.bar.d{background:#F2540D}
      .k{display:flex;align-items:center;gap:12px;margin-top:14px;font-size:18px;font-weight:600}.v{display:grid;place-items:center;width:26px;height:26px;border-radius:7px;background:#F2540D;color:#17140F;font-size:15px}
    </style></head><body>
      <div class="logo">${logo}</div>
      <div><h1>${corchetes(titular)}</h1><p>${sub}</p></div>
      ${panel}
    </body></html>`);
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(raiz, `public/og/${nombre}.png`) });
    console.log(`public/og/${nombre}.png`);
  }
  await b.close();
})();
