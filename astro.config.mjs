// Configuración técnica de Astro. Tus datos NO van aquí: están en src/config/sitio.yaml
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import yaml from '@rollup/plugin-yaml';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import { load as cargarYaml } from 'js-yaml';

const cfg = cargarYaml(fs.readFileSync(new URL('./src/config/sitio.yaml', import.meta.url), 'utf8'));
const pendiente = (v) => /^\[[^\]]+\]$/.test(String(v).trim());
const site = pendiente(cfg.web.dominio) ? 'https://www.dominio-pendiente.es' : cfg.web.dominio.replace(/\/$/, '');

// Páginas que no deben aparecer en Google
const privadas = ['/estilo/', '/gracias/', '/404', '/para-tu-empresa/', '/admin/', '/contratar/'];

export default defineConfig({
  site,
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      filter: (url) => !privadas.some((p) => new URL(url).pathname.startsWith(p)),
    }),
  ],
  vite: { plugins: [tailwindcss(), yaml()] },
  build: { inlineStylesheets: 'auto' },
});
