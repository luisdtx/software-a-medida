# Datos pendientes

Todo lo que falta para publicar la web. Casi todo se rellena en **un solo archivo**:
`src/config/sitio.yaml`. Sustituye cada marcador `[ASÍ]` por el dato real.

> Truco: con `npm run pendientes` la web te lista los marcadores que quedan y dónde están.

## 1. Imprescindible para publicar

| Marcador | Qué poner | Dónde |
|---|---|---|
| `[DOMINIO]` | Tu dominio con `https://`, por ejemplo `https://www.tudominio.es` | `sitio.yaml` → `web.dominio` |
| `[EMAIL]` | Email de contacto (aparece en la web y en los textos legales) | `sitio.yaml` → `contacto.email` y `titular.email_legal` |
| `[WHATSAPP]` | Número con prefijo, solo cifras: `34600123456` | `sitio.yaml` → `contacto.whatsapp` |
| `[PLAZO DE RESPUESTA]` | Cuánto tardas en contestar, por ejemplo «en menos de 24 horas laborables» | `sitio.yaml` → `contacto.plazo_respuesta` |

## 2. Plantillas, prueba y vídeo de restauración

Las plantillas interactivas y la prueba de 7 días las preparas tú aparte. Cuando las tengas, pásamelas y las subo a `/plantillas/restauracion/<plantilla>/`. Mientras tanto, la web enseña el marcador en lugar del botón «Abrir».

| Marcador | Qué es | Dónde |
|---|---|---|
| `[ENLACE PLANTILLA ESCANDALLO]` | Enlace a la plantilla de escandallo | `src/config/sectores/restauracion.yaml` |
| `[ENLACE PLANTILLA PUNTO DE EQUILIBRIO]` | Enlace a la plantilla de punto de equilibrio | ídem |
| `[ENLACE PLANTILLA MERMAS]` | Enlace a la plantilla de mermas | ídem |
| `[ENLACE PLANTILLA COSTE DE PLANTILLA]` | Enlace a la plantilla de coste de plantilla y cuadrante | ídem |
| `[ENLACE PRUEBA RESTAURACIÓN]` | Enlace a la prueba de 7 días del programa | ídem → `automatica.prueba` |
| `[VÍDEO DEMO RESTAURACIÓN]` | Enlace de YouTube del vídeo de demo (vale un Short) | ídem → `automatica.video` |

**Trabajadores (decisión pendiente):** la página `/trabajadores/` ofrece probar el programa 7 días. Antes de publicar, o preparas una prueba por puesto (como la de restauración) o quito esa mención y se quedan la demo de la web, las plantillas y el boceto gratis. Las plantillas para trabajadores también están pendientes de que apruebes la lista.

## 3. Datos legales (los revisará tu gestoría o tu abogado)

| Marcador | Qué poner |
|---|---|
| `[NOMBRE Y APELLIDOS O RAZÓN SOCIAL]` | Tu nombre completo si eres autónomo, o el nombre de la sociedad |
| `[NIF O CIF]` | NIF (autónomo) o CIF (sociedad) |
| `[DOMICILIO FISCAL COMPLETO]` | Calle, número, código postal, ciudad y provincia |
| `[DATOS DEL REGISTRO MERCANTIL O DEJAR EN BLANCO]` | Solo si es una sociedad. Si eres autónomo, deja `""` |
| `[FECHA DE REVISIÓN]` | Fecha en la que tu gestoría revise los textos legales |
| `[CIUDAD DE LOS TRIBUNALES]` | Ciudad cuyos juzgados resuelven conflictos con empresas (por ejemplo, Zaragoza) |
| `[30]` (días de borrado tras la baja) | Cuántos días guardas los datos de un cliente que se da de baja (`sitio.yaml` → `condiciones.dias_borrado_tras_baja`) |
| `[PLAZO, P. EJ. 30 DÍAS]` | Cuándo se borran los datos de la prueba gratis (condiciones de contratación) |
| `[PLAZO, P. EJ. 2 AÑOS]` y `[PLAZO, P. EJ. 1 AÑO]` | Cuánto guardas los datos de descargas y de consultas (privacidad) |
| `[48 HORAS]` | Plazo máximo para avisar a un cliente de una brecha de seguridad (encargo del tratamiento) |
| `[MARCO DE PRIVACIDAD … COMPROBAR]` | Cómo protege Netlify los datos que viajan a EE. UU. Tu asesor lo comprueba en la web de Netlify (privacidad) |
| `[REVISAR LÍMITE DE RESPONSABILIDAD]` | Hasta dónde respondes si algo falla (condiciones de contratación) |
| `[DECIDIR PROPIEDAD DEL PROGRAMA]` | Quién es dueño del programa. Hay una propuesta escrita al lado del marcador |

Todas las páginas legales llevan un aviso de **«PENDIENTE DE REVISIÓN»**. Quítalo cuando las haya revisado un profesional: está en `src/layouts/Legal.astro`.

## 4. Condiciones del servicio

| Marcador | Qué poner | Dónde |
|---|---|---|
| `[FORMA DE PAGO]` | Cómo te pagan, por ejemplo «domiciliación bancaria» o «tarjeta» | `sitio.yaml` → `condiciones.forma_de_pago` |
| `[POR ADELANTADO O A MES VENCIDO]` | Si la cuota se cobra al principio o al final de cada mes | `src/pages/condiciones-de-contratacion.astro` |
| `[PROVEEDOR DE NUBE]` | La empresa donde alojarás los programas de tus clientes (con servidores en la UE y copias automáticas) | `sitio.yaml` → `condiciones.proveedor_nube` |

## 5. Herramientas por elegir

- **Programa de emails** (Brevo o MailerLite). Hasta que lo elijas, cada descarga se guarda en Netlify, te llega un aviso por email y la persona ve sus enlaces al momento. Cuando lo elijas, lo cambias en `sitio.yaml` → `email_marketing` y sigues los pasos del `README.md`. Los textos de los emails ya están en `emails/restauracion.md`.
- **Analítica sin cookies** (Umami, con plan gratuito, o Plausible, de pago). Se activa en `sitio.yaml` → `analitica`.

## 6. Redes

| Marcador | Qué poner |
|---|---|
| `[INSTAGRAM]` | Enlace a tu perfil: `https://www.instagram.com/tuusuario` |
| `[@USUARIO_INSTAGRAM]` | Tu usuario, con la arroba |

## 7. Opiniones de clientes

`[TESTIMONIO CLIENTE 1-3]`, `[NOMBRE CLIENTE 1-3]` y `[CARGO Y TIPO DE NEGOCIO 1-3]`: opiniones reales de clientes, con su permiso. Mientras no las tengas, la sección está oculta (`testimonios.mostrar: false`). **Nunca inventes opiniones.**

## 8. Ya decidido (para que conste)

- Logo: variante A (tipográfica), versión clara como principal; icono `[a]` sobre fondo oscuro.
- Lema corto: «Tu negocio pregunta. Tu programa responde.»
- Precios sin IVA: empresas 100 € + 25 €/mes; programa para el puesto de un trabajador 50 € + 15 €/mes. Solo contratan empresas y autónomos, así que todos los precios se muestran «+ IVA». Los particulares pueden usar gratis plantillas, demo y prueba, pero no contratar.
- Cuota: incluye acceso, nube, copias, mejoras y ajustes del día a día. Añadir, quitar o editar módulos también va incluido (decidido el 17 dic. 2026).
- Sin permanencia. Boceto gratis antes de pagar.
- Captación con plantillas interactivas gratis por sector a cambio del email, más una prueba gratis de 7 días del programa (sin tarjeta y sin cobro automático). Ver `BRIEF-captacion-plantillas.md`.
- Sectores: se publica uno cada 2 o 3 semanas. Primero restauración.
- Contacto sin teléfono; WhatsApp solo para mensajes escritos.
