// Copia a las funciones de Netlify los ajustes de src/config/sitio.yaml (emails, prueba y precios).
// Se ejecuta solo al publicar (npm run build). No hace falta tocarlo.
import fs from 'node:fs';
import { load } from 'js-yaml';

const cfg = load(fs.readFileSync(new URL('../src/config/sitio.yaml', import.meta.url), 'utf8'));
const pendiente = (v) => /^\[[^\]]+\]$/.test(String(v ?? '').trim());
const em = cfg.email_marketing ?? {};
// Precios: en sitio.yaml van SIN IVA. Aquí se calcula el importe con IVA en céntimos (lo que se cobra),
// redondeado igual que en la web (src/config/index.ts).
const iva = Number(cfg.precios?.iva) || 0;
const centimosConIva = (n) => Math.round(Number(n) * (1 + iva / 100) * 100);
function plan(p, nombre) {
  const puesta = Number(p?.puesta_en_marcha), cuota = Number(p?.cuota_mensual);
  if (!(puesta > 0) || !(cuota > 0)) throw new Error(`Precio no válido en sitio.yaml para "${nombre}"`);
  return {
    nombre,
    puesta_sin_iva: puesta, cuota_sin_iva: cuota,
    puesta_centimos: centimosConIva(puesta), cuota_centimos: centimosConIva(cuota),
  };
}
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
  // Cobros (netlify/lib/cobros.mjs): los avisos de cobros llegan a este email
  aviso_email: pendiente(cfg.contacto?.email) ? '' : String(cfg.contacto?.email ?? ''),
  iva: Number(cfg.precios?.iva) || 0,
  planes: {
    empresa: plan(cfg.precios?.empresas, 'Programa para empresas'),
    trabajador: plan(cfg.precios?.trabajadores, 'Programa para un trabajador'),
  },
};
const destino = new URL('../netlify/generado/', import.meta.url);
fs.mkdirSync(destino, { recursive: true });
fs.writeFileSync(new URL('config.mjs', destino), `// Archivo generado por scripts/config-funciones.mjs. No lo edites.\nexport default ${JSON.stringify(datos, null, 2)};\n`);
console.log(`Emails: proveedor "${datos.proveedor}" · Cobros: empresa ${datos.planes.empresa.puesta_centimos / 100} € + ${datos.planes.empresa.cuota_centimos / 100} €/mes, trabajador ${datos.planes.trabajador.puesta_centimos / 100} € + ${datos.planes.trabajador.cuota_centimos / 100} €/mes (IVA incluido)`);
