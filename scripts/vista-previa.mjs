// Crea una vista previa de toda la web en una carpeta plana (index.html, restauracion.html…),
// con enlaces relativos, para enseñarla como página de Claude antes de publicarla.
// Uso: npm run build && node scripts/vista-previa.mjs
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const salida = path.resolve('vista-previa');
fs.rmSync(salida, { recursive: true, force: true });
fs.mkdirSync(salida, { recursive: true });

// Todas las páginas: /restauracion/ → restauracion.html, /gracias/restauracion/ → gracias-restauracion.html
const paginas = [];
(function recorrer(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, f.name);
    if (f.isDirectory() && !['_astro', 'fonts', 'marca', 'og', 'plantillas'].includes(f.name)) recorrer(ruta);
    else if (f.name === 'index.html') paginas.push(path.relative(dist, ruta));
  }
})(dist);
const archivo = (ruta) => {                       // '/gracias/restauracion/' → 'gracias-restauracion.html'
  const limpio = ruta.replace(/^\/|\/$/g, '');
  return limpio ? `${limpio.replaceAll('/', '-')}.html` : 'index.html';
};
const existe = new Set(paginas.map((p) => archivo('/' + path.dirname(p).replace(/^\.$/, ''))));
existe.add('404.html');

const descripcion = 'Vista previa navegable de la web de Software a Medida: portada con demo de un programa de gestión con datos ficticios, página de plantillas gratis para restauración, página para trabajadores, contacto guiado y textos legales. Diseño crema, tinta y naranja con corchetes.';

function convertir(html) {
  // Recursos propios → rutas relativas
  // (el servidor de vistas previas no admite nombres que empiecen por "_": _astro → recursos)
  html = html.replace(/(href|src)="\/_astro\/_?/g, '$1="recursos/').replace(/(href|src)="\/(fonts|marca)\//g, '$1="$2/');
  html = html.replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>/g, '');
  html = html.replace(/href="\/favicon\.(svg|ico)"/g, 'href="favicon.$1"');
  // Enlaces entre páginas
  html = html.replace(/(href|action)="\/(?!\/)([^"#?]*)([?#][^"]*)?"/g, (m, attr, ruta, resto = '') => {
    const f = archivo('/' + ruta);
    return existe.has(f) ? `${attr}="${f}${resto}"` : m;
  });
  // Formularios: en la vista previa no se envían, solo llevan a la página de gracias
  html = html.replace('</body>', `<script>document.addEventListener('submit',e=>{const f=e.target;if(e.defaultPrevented||!f.action)return;e.preventDefault();location.href=f.getAttribute('action')});</script></body>`);
  html = html.replace('</title>', `</title><meta name="claude:search" content="${descripcion}">`);
  return html;
}

for (const p of paginas) {
  const destino = archivo('/' + path.dirname(p).replace(/^\.$/, ''));
  fs.writeFileSync(path.join(salida, destino), convertir(fs.readFileSync(path.join(dist, p), 'utf8')));
}
fs.writeFileSync(path.join(salida, '404.html'), convertir(fs.readFileSync(path.join(dist, '404.html'), 'utf8')));
// Archivos compartidos
for (const d of ['fonts', 'marca']) fs.cpSync(path.join(dist, d), path.join(salida, d), { recursive: true });
fs.mkdirSync(path.join(salida, 'recursos'));
for (const f of fs.readdirSync(path.join(dist, '_astro'))) {
  let t = fs.readFileSync(path.join(dist, '_astro', f), 'utf8').replace(/(["'])\.\/_/g, '$1./');
  fs.writeFileSync(path.join(salida, 'recursos', f.replace(/^_/, '')), t);
}
for (const f of ['favicon.svg', 'favicon.ico']) fs.copyFileSync(path.join(dist, f), path.join(salida, f));
// La fuente, en la hoja de estilos, con ruta relativa a _astro/
for (const f of fs.readdirSync(path.join(salida, 'recursos')).filter((f) => f.endsWith('.css'))) {
  const r = path.join(salida, 'recursos', f);
  fs.writeFileSync(r, fs.readFileSync(r, 'utf8').replaceAll('url(/fonts/', 'url(../fonts/'));
}
const todos = [];
(function listar(dir) { for (const f of fs.readdirSync(dir, { withFileTypes: true })) { const r = path.join(dir, f.name); f.isDirectory() ? listar(r) : todos.push(path.relative(salida, r)); } })(salida);
console.log(`${todos.length} archivos en vista-previa/`);
