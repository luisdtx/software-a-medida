// Genera la imagen para compartir en redes (1200x630). Uso: node scripts/generar-og.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..');
const fuente = fs.readFileSync(path.join(raiz, 'public/fonts/inter-latin-opsz.woff2')).toString('base64');
const logo = fs.readFileSync(path.join(raiz, 'public/marca/logo.svg'), 'utf8');
const piezas = [
  ['predeterminada', 'Tu negocio pregunta.<br>Tu programa <span class="c">[</span>responde<span class="c">]</span>.', 'Programas de gestión 100 % a medida para empresas y trabajadores'],
];
const barras = [['Camión 4', 100, 1], ['Camión 2', 81, 0], ['Camión 1', 62, 0], ['Camión 5', 33, 0]];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const [nombre, titular, sub] of piezas) {
    await p.setContent(`<!doctype html><html><head><style>
      @font-face{font-family:I;src:url(data:font/woff2;base64,${fuente}) format('woff2');font-weight:100 900}
      *{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#FAF7F2;font-family:I;color:#17140F;font-optical-sizing:auto;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden}
      .logo svg{height:46px;width:auto;display:block}
      h1{font-size:76px;font-weight:800;letter-spacing:-.045em;line-height:1;max-width:690px}.c{color:#F2540D}
      p{font-size:27px;color:#5F574C;max-width:640px;line-height:1.3;margin-top:22px}
      .panel{position:absolute;right:-30px;top:150px;width:400px;background:#fff;border:1px solid #E5DDD1;border-radius:22px;padding:26px;box-shadow:0 20px 50px -20px rgba(23,20,15,.25)}
      .q{font-size:22px;font-weight:800;letter-spacing:-.02em}.e{font-size:14px;color:#5F574C;margin-bottom:6px}
      .r{display:flex;align-items:center;gap:10px;margin-top:14px;font-size:16px}.r span{width:84px}.bar{height:18px;border-radius:0 4px 4px 0;background:#D6CDBF}.bar.d{background:#F2540D}
    </style></head><body>
      <div class="logo">${logo}</div>
      <div><h1>${titular}</h1><p>${sub}</p></div>
      <div class="panel"><div class="e">Ejemplo · datos ficticios</div><div class="q">¿Qué camión me da beneficio?</div>
        ${barras.map(([n, w, d]) => `<div class="r"><span>${n}</span><div class="bar ${d ? 'd' : ''}" style="width:${w * 2.1}px"></div></div>`).join('')}
      </div>
    </body></html>`);
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(raiz, `public/og/${nombre}.png`) });
  }
  await b.close();
})();
