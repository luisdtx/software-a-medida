// Copia los iconos que usa la web (Lucide, licencia ISC; Simple Icons, CC0) a un archivo propio.
import fs from 'node:fs';
import * as si from 'simple-icons';
const lucide = ['arrow-right','arrow-up-right','check','x','menu','chevron-down','mail','play','message-circle','building-2','user-round','clock','shield-check','pencil-ruler','rocket','sprout','file-spreadsheet','lock','layout-dashboard','list-checks','info','trending-up','trending-down','minus','plus','calculator','map-pin','circle-help','sparkles'];
const out = {};
for (const n of lucide) {
  const s = fs.readFileSync(`node_modules/lucide-static/icons/${n}.svg`, 'utf8');
  const inner = s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s+/g, ' ').trim();
  out[n] = { tipo: 'trazo', svg: inner };
}
out['whatsapp'] = { tipo: 'relleno', svg: `<path d="${si.siWhatsapp.path}"/>` };
out['instagram'] = { tipo: 'relleno', svg: `<path d="${si.siInstagram.path}"/>` };
fs.writeFileSync('src/components/ui/iconos.json', JSON.stringify(out));
console.log(Object.keys(out).length, 'iconos');
