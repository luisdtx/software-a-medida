# BRIEF: Captación con plantillas gratuitas → Software a Medida

> Documento de referencia para Claude Code. Léelo entero antes de tocar la web.
> Decisiones tomadas por Luis (dueño del proyecto) en diciembre de 2026.
> **La web ya está empezada: adáptala a este plan, no la rehagas desde cero.**

---

## 1. Contexto del negocio

- **Marca:** Software a Medida (empresa aragonesa, clientes de toda España).
- **Qué vendemos:** programas de análisis interno a medida para pequeños negocios: costes, márgenes, KPIs y control. **No es nada oficial**: ni trámites, ni impuestos, ni contabilidad legal. Solo ayuda a decidir y gestionar. Este aviso tiene que verse en la web.
- **Precios:**
  - Empresas: **100 € de puesta en marcha + 25 €/mes**.
  - Trabajadores por cuenta ajena (programa personal para trabajar mejor): **50 € + 15 €/mes**.
  - Añadir, quitar o editar módulos va incluido en la cuota (decidido el 17 dic. 2026). El cliente puede pedir más opciones cuando quiera.
- **Por dentro:** todos los programas comparten una base común; cada sector añade sus módulos.
- **Captación:** 100% digital y legal. **Nada de email en frío ni llamadas.** El cliente llega por vídeos cortos (TikTok, Instagram Reels, YouTube Shorts) y deja su email a cambio de una plantilla gratis.

## 2. El embudo

```
Vídeo corto (serie del sector)
   ↓  enlace con UTM
Página del sector en la web (ej. /restauracion)
   ↓
Descarga de plantillas gratis a cambio del email (+ consentimiento)
   ↓
Secuencia automática de emails del sector (~2 semanas)
   ↓
Oferta: "Lo que haces a mano en la plantilla, hecho solo y adaptado a tu negocio"
   → 100 € de alta + 25 €/mes
```

**Idea clave:** cada plantilla es la **versión manual** de un módulo del software de su sector, con los mismos campos y los mismos KPIs. Cuando el cliente contrata, nos envía su plantilla rellena y la usamos para cargarle sus datos. Mensaje de venta: *"Mándanos tu plantilla y en pocos días tienes tu programa con todos tus datos."*

## 3. Sectores y plantillas (4 por sector)

| # | Sector | URL | Plantillas |
|---|---|---|---|
| 1 | Restauración (bares, restaurantes, pastelerías, heladerías) | `/restauracion` | Escandallo (coste y margen por plato) · Punto de equilibrio · Control de mermas · Coste de plantilla y cuadrante |
| 2 | Construcción y reformas | `/reformas` | Presupuesto frente a coste real por obra · Horas y materiales por obra · Cobros pendientes · Calculadora de presupuestos (€/m²) |
| 3 | Talleres | `/talleres` | Coste real de la hora de taller · Rentabilidad por reparación · Stock de recambios y neumáticos · Aviso de próximas revisiones de clientes |
| 4 | Peluquería y estética | `/peluqueria-estetica` | Rentabilidad por servicio · Ocupación de agenda y huecos · Comisiones del personal · Control de producto y bonos |
| 5 | Tiendas | `/tiendas` | Margen por producto y familia · Stock y productos que no rotan · Ventas por día y franja horaria · Punto de equilibrio |
| 6 | Transporte (autónomos y pequeñas flotas) | `/transporte` | Coste real por km y por hora · Rentabilidad por cliente o ruta · Calendario de mantenimientos, ITV y tacógrafo · Control de gasoil |
| 7 | Gimnasios | `/gimnasios` | Socios, altas y bajas · Rentabilidad por clase · Gastos fijos y punto de equilibrio · Cuadrante de monitores |

**Lanzamiento escalonado:** un sector nuevo cada 2–3 semanas, en el orden de la tabla.
- Fase 1: **solo `/restauracion` publicada y completa.**
- Los demás sectores pueden aparecer en la portada como "Próximamente", o no aparecer, pero sin páginas vacías.
- Las plantillas las prepara Claude (chat) aparte. Son **herramientas web interactivas** (un `index.html` autocontenido por plantilla, diseño "Cocina"), no Excel. Van en `public/plantillas/<sector>/<id>/index.html` y su enlace es `/plantillas/<sector>/<id>/`. Su código fuente y el generador están en `plantillas-fuente/` (ver su README). No las edites a mano en `public/`: se regeneran desde ahí.

## 4. Estructura de la web

1. **Portada:** qué es Software a Medida, para quién es, precios, aviso de "no es nada oficial" y accesos a los sectores.
2. **Página de cada sector** (plantilla de página reutilizable, igual para los 7):
   - Titular con el problema del sector en sus palabras. Ejemplo para bares: *"¿Sabes cuánto ganas de verdad con cada plato?"*
   - Las 4 plantillas gratis, cada una con su descripción en una línea y para qué sirve.
   - Formulario de descarga (ver punto 5).
   - Bloque **"Versión automática"**: qué hace el software para ese sector, captura o vídeo demo, precio y botón de contacto o contratación.
   - Preguntas frecuentes cortas. Incluye: "¿Es un programa oficial o de contabilidad? No…".
3. **Página para trabajadores** (50 € + 15 €/mes), sencilla.
4. **Contacto.** Sin teléfono obligatorio: Luis no quiere llamadas. Formulario o email.
5. **Páginas legales:** aviso legal, política de privacidad y política de cookies. Deja borradores marcados como **PENDIENTE DE REVISIÓN** por un profesional antes de publicar.

## 5. Formulario de descarga (requisitos)

- Campos: **email** (obligatorio), **nombre del negocio** (opcional) y **sector** (oculto, se rellena solo según la página).
- **Dos casillas separadas, sin marcar por defecto:**
  1. Obligatoria: acepto la política de privacidad (con enlace).
  2. **Opcional:** acepto recibir comunicaciones comerciales de Software a Medida.
  - Solo podemos enviar ofertas a quien marque la casilla 2 (LSSI y RGPD). No la juntes con la 1.
- Doble confirmación recomendada: email de "confirma tu dirección" y, después, entrega del enlace de descarga.
- Herramienta de email marketing **pendiente de decidir** (Brevo o MailerLite). Monta el formulario de forma que el proveedor se pueda conectar después (variable de configuración o archivo separado), sin dejarlo acoplado.
- Guarda, con cada alta: **sector, plantilla pedida, fecha, si dio consentimiento comercial y parámetros UTM**.

## 6. Medición

- Cada vídeo enlaza con UTM: `?utm_source=tiktok|instagram|youtube&utm_campaign=<sector>&utm_content=<id-video>`.
- Lo que queremos saber: **visitas → descargas → altas con consentimiento → clientes**, por sector y por vídeo.
- Analítica respetuosa con las cookies: preferible una sin cookies (tipo Plausible o similar). Si no, pide consentimiento.

## 7. Lo que NO hay que hacer

- Nada de tienda de plantillas a 1 € ni de miles de plantillas (idea descartada).
- No cobrar plantillas por ahora: todas gratis a cambio del email.
- Nada de pop-ups agresivos ni casillas premarcadas.
- No prometer nada oficial, fiscal ni contable.
- No rehacer lo que ya funciona de la web sin preguntar.

## 8. Cómo trabajar

1. Lee la web actual y resume a Luis qué hay hecho y qué cambia con este brief.
2. Propón la lista de cambios y **espera su OK** antes de reestructurar.
3. Empieza por la plantilla de página de sector y `/restauracion` completa.
4. Añade una línea en `CLAUDE.md`: *"Plan de captación y estructura: ver BRIEF-captacion-plantillas.md"*. Así lo tendrás presente en cada sesión.

---

## 9. Decisiones posteriores (13 de diciembre de 2026)

Estas decisiones de Luis cambian o completan lo anterior. Si algo choca, manda este apartado.

- **Plantillas interactivas, no Excel.** Se abren en el navegador (ordenador o móvil). Las prepara Luis aparte con Claude; cuando las tenga, Claude Code las sube a `/plantillas/<sector>/<plantilla>/` y pone su enlace en el archivo del sector (`src/config/sectores/<sector>.yaml`). Claude Code **no** crea las plantillas.
- **Prueba gratis de 7 días.** Además de las plantillas, se regala una versión básica del programa del sector durante 7 días. Sin tarjeta y sin cobro automático. Al terminar, se ofrece el programa a medida a los precios normales (100 € + 25 €/mes; 50 € + 15 €/mes para trabajadores). La prueba es un programa aparte, como las plantillas: la web la ofrece y entrega el enlace. Los días se cambian en `sitio.yaml` (`prueba.dias`).
- **Formulario de descarga:** además de lo del punto 5, guarda qué pide la persona (una plantilla, las 4 o la prueba).
- **Contacto:** sin campo de teléfono. El botón de WhatsApp se mantiene, solo para mensajes escritos.
- **Mapa de la web reducido:** portada, páginas de sector, trabajadores, contacto, gracias, 404 y legales (aviso legal, privacidad, cookies, condiciones de contratación y encargo del tratamiento). Se aplazan el blog, las páginas sueltas de empresas, ejemplos, precios y sobre nosotros, y la página de Zaragoza. Se quita la "prueba del programa real a cambio del email" que había en la portada.
- **Cuota mensual:** incluye acceso, la nube y los ajustes del día a día. Añadir, quitar o editar módulos también va incluido.
- **Palabras para buscadores y vídeos:** "plantillas gratis", "Excel gratis", "escandallo gratis"… Nunca "software gratis": el programa a medida es de pago.
- **Proveedor de emails** (Brevo o MailerLite) y **analítica** (Umami o Plausible): se eligen en `sitio.yaml` cuando Luis decida.
- **Solo contratan empresas y autónomos.** Un trabajador por cuenta ajena no paga su programa: lo contrata su empresa (o él, si es autónomo). El trabajador es el que descubre el programa, usa gratis plantillas, demo y prueba, y se lo enseña a su empresa con el «kit para tu empresa» (mensaje listo para enviar y hoja resumen en `/para-tu-empresa/`). Nunca escribimos nosotros a la empresa: lo envía el trabajador. Los particulares no pueden contratar, pero sí usar plantillas, demo y prueba.
- **Precios sin cambios, todos + IVA:** empresa 100 € + 25 €/mes; programa para el puesto de un trabajador 50 € + 15 €/mes (lo paga la empresa). En la página de trabajadores no se usa la coletilla «y lo paga tu empresa», y el formulario de contacto no pregunta quién pagaría.
- **Demo gratis por puesto para trabajadores** en `/trabajadores/`: jefe de obra, comercial, jefe de almacén y encargado de producción (datos en `src/data/demo-puestos.ts`). La página insiste en que el programa del trabajador también es 100 % a medida, para cualquier puesto, aunque no salga en los ejemplos. Plantillas para trabajadores: pendiente de que Luis apruebe la lista (las hace él aparte, como las de los sectores).
