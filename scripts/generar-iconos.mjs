// Copia los iconos que usa la web (Lucide, licencia ISC; Simple Icons, CC0) a un archivo propio.
import fs from 'node:fs';
import * as si from 'simple-icons';
const lucide = ['arrow-right','arrow-up-right','check','x','menu','chevron-down','mail','play','message-circle','building-2','user-round','clock','shield-check','pencil-ruler','rocket','sprout','file-spreadsheet','lock','layout-dashboard','list-checks','info','trending-up','trending-down','minus','plus','calculator','map-pin','circle-help','sparkles','search','bell','calendar','download','triangle-alert','circle-alert','chevron-right','route','truck','users','wallet','file-text','shopping-cart','calendar-clock','wrench','package','receipt','chart-no-axes-column','sliders-horizontal','circle-check','message-square-text','utensils-crossed','hard-hat','scissors','store','dumbbell','scale','trash-2','chef-hat','gauge','gift','timer','hourglass','external-link','arrow-down','list-filter','layout-grid','percent','euro','chart-line','chart-pie','calendar-days','hand-coins','coins','boxes','fuel','briefcase-business','circle-plus','calendar-check','warehouse','banknote','book-open-text','user-check','car','shield-alert','tags','target','star','map','copy','printer'];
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
