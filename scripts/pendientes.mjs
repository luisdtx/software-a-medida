// Busca en la web los datos pendientes, del tipo [EMAIL] o [DOMINIO].
// Uso: npm run pendientes
import fs from 'node:fs';
import path from 'node:path';
const carpetas = ['src', 'public/admin'];
const patron = /\[(?=[^\]]*[A-ZÁÉÍÓÚÑ]{3})[A-ZÁÉÍÓÚÑ0-9 @/_.,:()-]{3,}\]/g;
const hallados = new Map();
function recorrer(dir) {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, f.name);
    if (f.isDirectory()) recorrer(ruta);
    else if (/\.(astro|ts|md|mdx|yaml|yml|json)$/.test(f.name)) {
      fs.readFileSync(ruta, 'utf8').split('\n').forEach((linea, i) => {
        if (/^\s*(#|\/\/|\*)/.test(linea)) return; // explicaciones
        for (const m of linea.matchAll(patron)) {
          if (!hallados.has(m[0])) hallados.set(m[0], []);
          hallados.get(m[0]).push(`${ruta}:${i + 1}`);
        }
      });
    }
  }
}
carpetas.forEach(recorrer);
if (!hallados.size) console.log('No queda ningún dato pendiente.');
for (const [marca, sitios] of [...hallados].sort()) {
  console.log(`\n${marca}`);
  sitios.forEach((s) => console.log(`   ${s}`));
}
