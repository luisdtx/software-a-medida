// Crea una copia autocontenida (un solo archivo) de una página compilada, para enseñarla como vista previa.
// Uso: npm run build && node scripts/vista-previa.mjs index.html vista-previa/index.html
import fs from 'node:fs';
import path from 'node:path';
const [entrada = 'index.html', salida = 'vista-previa/index.html'] = process.argv.slice(2);
const dist = path.resolve('dist');
let html = fs.readFileSync(path.join(dist, entrada), 'utf8');
const dataUri = (ruta, tipo) => `data:${tipo};base64,${fs.readFileSync(path.join(dist, ruta)).toString('base64')}`;
const fuente = dataUri('fonts/inter-latin-opsz.woff2', 'font/woff2');
// Hojas de estilo en línea
html = html.replace(/<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)"\s*\/?>/g, (_, href) =>
  `<style>${fs.readFileSync(path.join(dist, href), 'utf8').replaceAll('/fonts/inter-latin-opsz.woff2', fuente)}</style>`);
html = html.replaceAll('url(/fonts/inter-latin-opsz.woff2)', `url(${fuente})`).replaceAll('url("/fonts/inter-latin-opsz.woff2")', `url(${fuente})`);
// Scripts en línea
html = html.replace(/<script type="module" src="(\/_astro\/[^"]+\.js)"><\/script>/g, (_, src) =>
  `<script type="module">${fs.readFileSync(path.join(dist, src), 'utf8')}</script>`);
// Quitar enlaces de cabecera que no hacen falta en la vista previa
html = html.replace(/<link rel="(preload|icon|apple-touch-icon|manifest)"[^>]*>/g, '');
// Imágenes de la propia web
html = html.replace(/src="(\/marca\/[^"]+\.svg)"/g, (_, s) => `src="${dataUri(s, 'image/svg+xml')}"`);
html = html.replace('<link rel="canonical"', '<link rel="icon" href="' + dataUri('favicon.svg', 'image/svg+xml') + '"><link rel="canonical"');
// Enlaces internos: en la vista previa no hay más páginas todavía
html = html.replace(/href="\/(?!\/)[^"#]*"/g, 'href="#"');
// Descripción para el buscador de Claude
html = html.replace('</title>', '</title><meta name="claude:search" content="Vista previa de la web de Software a Medida: portada con titular, demo interactiva de un panel de gestión con datos ficticios por sectores, cómo funciona, precios, preguntas frecuentes y contacto. Diseño crema, tinta y naranja con corchetes como recurso gráfico.">');
fs.mkdirSync(path.dirname(salida), { recursive: true });
fs.writeFileSync(salida, html);
console.log(salida, Math.round(html.length / 1024) + ' KB');
