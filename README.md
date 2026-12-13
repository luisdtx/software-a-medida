# Web de Software a Medida

Web estática hecha con Astro + Tailwind CSS.

## Dónde cambiar cada cosa

| Quiero cambiar… | Archivo |
|---|---|
| Email, WhatsApp, Instagram, precios, datos legales, opiniones | `src/config/sitio.yaml` |
| Enlaces del menú y del pie | `src/data/navegacion.ts` |
| Preguntas frecuentes | `src/data/faq.ts` |
| Datos ficticios de las pantallas de ejemplo | `src/data/demo.ts` |
| Textos de la portada | `src/pages/index.astro` |

Datos que faltan: ver `PENDIENTES.md` (o ejecutar `npm run pendientes`).

## Verla en tu ordenador

Necesitas [Node.js](https://nodejs.org) versión 22 o superior. En una terminal, dentro de esta carpeta:

```bash
npm install
```

```bash
npm run dev
```

Y abre en el navegador la dirección que aparece (normalmente http://localhost:4321).

## Herramientas de marca

- `node scripts/generar-marca.mjs`: regenera los logos SVG.
- `node scripts/exportar-png.cjs`: exporta favicon, iconos y foto de perfil de Instagram.
- `node scripts/generar-og.cjs`: regenera la imagen para compartir en redes.
- Guía de estilo interna: `/estilo/` (no aparece en Google).
