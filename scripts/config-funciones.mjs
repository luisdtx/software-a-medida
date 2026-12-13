// Copia a la función de Netlify los ajustes de emails de src/config/sitio.yaml.
// Se ejecuta solo al publicar (npm run build). No hace falta tocarlo.
import fs from 'node:fs';
import { load } from 'js-yaml';

const cfg = load(fs.readFileSync(new URL('../src/config/sitio.yaml', import.meta.url), 'utf8'));
const pendiente = (v) => /^\[[^\]]+\]$/.test(String(v ?? '').trim());
const em = cfg.email_marketing ?? {};
const datos = {
  proveedor: em.proveedor ?? 'ninguno',
  brevo_lista: Number(em.brevo_lista) || null,
  brevo_plantilla_confirmacion: Number(em.brevo_plantilla_confirmacion) || null,
  mailerlite_grupo: String(em.mailerlite_grupo ?? ''),
  dominio: pendiente(cfg.web?.dominio) ? '' : String(cfg.web.dominio).replace(/\/$/, ''),
  // Prueba gratis del programa (netlify/lib/prueba.mjs)
  prueba_dias: Number(cfg.prueba?.dias) || 7,
  prueba_retencion_dias: Number(cfg.prueba?.retencion_dias) || 30,
  remitente_email: pendiente(cfg.contacto?.email) ? '' : String(cfg.contacto?.email ?? ''),
  remitente_nombre: String(cfg.marca?.nombre ?? 'Software a Medida'),
};
const destino = new URL('../netlify/generado/', import.meta.url);
fs.mkdirSync(destino, { recursive: true });
fs.writeFileSync(new URL('config.mjs', destino), `// Archivo generado por scripts/config-funciones.mjs. No lo edites.\nexport default ${JSON.stringify(datos, null, 2)};\n`);
console.log(`Emails: proveedor "${datos.proveedor}"`);
