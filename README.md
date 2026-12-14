# Web de Software a Medida

Web estática hecha con Astro + Tailwind CSS. Plan de captación y estructura: `BRIEF-captacion-plantillas.md`.

## Dónde cambiar cada cosa

| Quiero cambiar… | Archivo |
|---|---|
| Email, WhatsApp, Instagram, precios, días de prueba, datos legales, programa de emails, analítica, opiniones | `src/config/sitio.yaml` |
| Todo lo de un sector: textos, plantillas, enlaces, vídeo, preguntas | `src/config/sectores/<sector>.yaml` |
| Enlaces del menú y del pie | `src/data/navegacion.ts` |
| Preguntas frecuentes de la portada | `src/data/faq.ts` |
| Datos ficticios de las pantallas de ejemplo | `src/data/demo.ts` |
| Textos de la portada | `src/pages/index.astro` |
| Emails de la secuencia de un sector | `emails/<sector>.md` (se copian a mano en Brevo o MailerLite) |

Datos que faltan: ver `PENDIENTES.md` (o ejecutar `npm run pendientes`).

## Publicar un sector nuevo

1. En `src/config/sectores/<sector>.yaml`, rellena lo que pide (fíjate en `restauracion.yaml`) y cambia `estado: proximamente` por `estado: publicado`.
2. Sube sus plantillas a `public/plantillas/<sector>/<plantilla>/` y pon cada enlace (`/plantillas/<sector>/<plantilla>/`) en su `enlace:`.
3. Ejecuta `node scripts/generar-og.cjs` para crear su imagen para compartir.
4. Prepara sus emails copiando `emails/restauracion.md`.

La página `/<sector>/`, su página de gracias, el pie, la portada y el mapa del sitio se actualizan solos.

## Verla en tu ordenador

Necesitas [Node.js](https://nodejs.org) versión 22 o superior. En una terminal, dentro de esta carpeta:

```bash
npm install
```

```bash
npm run dev
```

Y abre en el navegador la dirección que aparece (normalmente http://localhost:4321).

## Publicarla en Netlify (gratis)

1. Crea una cuenta en netlify.com entrando con tu cuenta de GitHub.
2. «Add new site» → «Import an existing project» → GitHub → elige el repositorio `software-a-medida`. Netlify lee solo los ajustes de `netlify.toml`: pulsa «Deploy».
3. En la configuración del sitio, en **Forms**, activa la detección de formularios («form detection») y vuelve a publicar (Deploys → Trigger deploy).
4. En **Forms → Form notifications**, añade un aviso por email para los formularios `contacto` y `descarga`. Así te llega cada alta a tu correo.
5. En **Domain management**, añade tu dominio y sigue los pasos que te da Netlify para cambiar los DNS donde lo compraste. El certificado de seguridad (https) se activa solo.
6. Pon tu dominio en `sitio.yaml` → `web.dominio`.

Cada vez que se guarda un cambio en GitHub, Netlify publica la web de nuevo en uno o dos minutos.

Las claves secretas (Brevo, Anthropic, Stripe y la contraseña del panel de cobros) van en **Site configuration → Environment variables**: la lista está en `PRUEBA.md`.

## Cobros

Contratación online y cobro por domiciliación bancaria con Stripe (puesta en marcha al contratar, cuota el día 1 de cada mes, reintentos, resumen para facturar y panel en `/admin/cobros/`). Cómo activarlo, paso a paso: **`COBROS.md`**. Para probarlo todo en local, sin claves: `npm run probar:cobros`.

## Conectar el programa de emails (cuando lo elijas)

La web envía cada alta al programa de emails con **doble confirmación**: la persona recibe «confirma tu email» y, al confirmar, llega a `/gracias/<sector>/descargas/`, donde están sus enlaces.

**Con Brevo**
1. Crea una lista (por ejemplo «Descargas») y apunta su número.
2. En Contactos → Ajustes, crea estos atributos con estos nombres exactos: `ORIGEN`, `SECTOR`, `RECURSO`, `NEGOCIO`, `FECHA_ALTA`, `UTM_SOURCE`, `UTM_CAMPAIGN`, `UTM_CONTENT` (texto), `COMERCIAL` (sí/no) y `FECHA_CONSENTIMIENTO` (texto).
3. Crea una plantilla de «doble confirmación» (double opt-in) con el texto del email 0 de `emails/restauracion.md` y apunta su número.
4. En `sitio.yaml`: `proveedor: "brevo"`, `brevo_lista` y `brevo_plantilla_confirmacion`.
5. En Brevo crea una clave de API. En Netlify, en Site configuration → Environment variables, añade `BREVO_API_KEY` con esa clave. **Nunca la pongas en el código.**

**Con MailerLite**
1. Crea un grupo (por ejemplo «Descargas») y apunta su número.
2. Crea estos campos: `origen`, `sector`, `recurso`, `fecha_alta`, `utm_source`, `utm_campaign`, `utm_content`, `comercial` y `fecha_consentimiento`.
3. En los ajustes de suscripción, activa la doble confirmación para la API y las integraciones, y pon como página tras confirmar la de descargas del sector.
4. En `sitio.yaml`: `proveedor: "mailerlite"` y `mailerlite_grupo`.
5. Crea un token de API y añádelo en Netlify como `MAILERLITE_API_KEY`.

**Importante:** la secuencia de venta solo puede ir a quien marcó la casilla de comunicaciones (`COMERCIAL`/`comercial`). Los detalles están al principio de `emails/restauracion.md`.

## Analítica sin cookies

En `sitio.yaml` → `analitica`:
- **Umami** (plan gratuito): `proveedor: "umami"` e `id:` con el «Website ID» que te da Umami Cloud.
- **Plausible** (de pago): `proveedor: "plausible"` e `id:` con tu dominio sin `https://`.

La web cuenta sola las visitas, de qué red y de qué vídeo vienen (los enlaces `?utm_...`) y cuatro eventos: **Descarga**, **Alta con consentimiento**, **Contacto** y **Contratación** (al volver de Stripe tras domiciliar el pago).

Enlace para cada vídeo: `https://tudominio.es/restauracion/?utm_source=tiktok&utm_campaign=restauracion&utm_content=v01` (cambia `tiktok` por `instagram` o `youtube`, y `v01` por el número del vídeo).

## Herramientas de marca

- `node scripts/generar-marca.mjs`: regenera los logos SVG.
- `node scripts/exportar-png.cjs`: exporta favicon, iconos y foto de perfil de Instagram.
- `node scripts/generar-og.cjs`: regenera las imágenes para compartir en redes (general, trabajadores y una por sector publicado).
- Guía de estilo interna: `/estilo/` (no aparece en Google).
