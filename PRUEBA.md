# Prueba gratis del programa (7 días)

Versión básica del programa de cada sector, gratis durante `prueba.dias` días (`sitio.yaml`). De momento, solo **restauración**: `/prueba/restauracion/`.

## Por qué no se puede alargar cambiando de navegador

- La prueba va ligada al **email + sector**, no al navegador.
- Se entra con un **enlace personal** que llega por email (así sabemos que el email es suyo).
- La **fecha de fin la guarda el servidor** (Netlify Blobs). Pedirla otra vez con el mismo email, o abrirla en otro navegador o móvil, devuelve **la misma prueba con la misma fecha**.
- Los **datos se guardan en el servidor**, no en el navegador.
- Al terminar, el servidor **no deja guardar** (`403`): solo ver y descargar los datos.
- Límite de 10 altas y 10 reenvíos por IP y día.

Lo único que no se puede evitar del todo es que alguien use otro email distinto. Para eso tendría que tener varios emails reales y empezar de cero cada vez (sin sus datos), y aun así solo tendría la versión básica: el programa a medida es otra cosa.

## Piezas

| Pieza | Archivo |
|---|---|
| Programa de prueba (HTML) | `public/prueba/restauracion/index.html` — se genera con `python3 plantillas-fuente/programa-restauracion/construir.py` |
| Lógica común | `netlify/lib/prueba.mjs` |
| `POST /api/prueba/alta` | `netlify/functions/prueba-alta.mjs` — `{ email, sector, negocio, acepto_privacidad }` → envía el enlace |
| `POST /api/prueba/enlace` | `netlify/functions/prueba-enlace.mjs` — `{ email, sector }` → reenvía el enlace (respuesta igual exista o no) |
| `GET /api/prueba/estado` | `netlify/functions/prueba-estado.mjs` — `Authorization: Bearer <token>` → `{ activa, diasRestantes, fin, datos, … }` |
| `PUT /api/prueba/datos` | `netlify/functions/prueba-datos.mjs` — `Authorization: Bearer <token>`, `{ datos }` (máx. 400 KB) |
| `POST /api/prueba/leer` | `netlify/functions/prueba-leer.mjs` — `Authorization: Bearer <token>`, `{ tipo: "albaran" \| "cierre", imagen: <JPEG base64>, contexto }` → lee con IA la foto de un albarán o del ticket de cierre (informe Z). Máximo 40 lecturas por prueba y 80 por IP y día |
| Limpieza diaria | `netlify/functions/prueba-limpieza.mjs` — borra las pruebas `prueba.retencion_dias` días después de terminar |

Almacenes de Netlify Blobs: `pruebas` (una por `sector/sha256(email)`), `pruebas-tokens` (huella del enlace → prueba; solo se guardan huellas, nunca el enlace), `pruebas-limites` y `pruebas-lecturas` (cuántas fotos ha leído cada prueba).

El enlace del email es `https://<dominio>/prueba/<sector>/?t=<token>`. El programa guarda el token en el navegador y lo quita de la barra de direcciones. Cada prueba admite hasta 5 enlaces válidos a la vez (ordenador, móvil…).

## Qué hace falta para que funcione

1. Dependencia: `@netlify/blobs` (ya está en `package.json`).
2. `sitio.yaml`: `email_marketing.proveedor: "brevo"` y `contacto.email` con un remitente **verificado en Brevo**.
3. En Netlify, variable `BREVO_API_KEY`.
4. Solo para probar en local (`netlify dev`), sin Brevo: `PRUEBA_MOSTRAR_ENLACE=1` hace que la respuesta incluya el enlace. **Nunca en producción.**
5. El formulario de la web, cuando se elige "Prueba gratis del programa", además de enviarse a Netlify Forms debe llamar a `POST /api/prueba/alta` y decir a la persona que mire su email.
6. Política de privacidad: los datos de la prueba se guardan en Netlify y se borran `prueba.retencion_dias` días después de terminar. **Las fotos de albaranes y tickets se envían a Anthropic (Claude) para leerlas y no se guardan**: ya está en la política de privacidad (Anthropic como encargado del tratamiento). Falta que tu asesor complete el marcador sobre cuánto tiempo conserva Anthropic la foto y qué ampara la transferencia a EE. UU.
7. Lectura con foto: variable `ANTHROPIC_API_KEY` en Netlify (cuenta en console.anthropic.com, con límite de gasto mensual). Opcional `ANTHROPIC_MODEL` (por defecto `claude-haiku-5-5`, el más rápido y barato; si lee mal los albaranes escritos a mano, probar `claude-sonnet-5-5`). Sin la clave, el programa dice que la lectura no está activada y se apunta a mano.
   - Coste aproximado: 1 o 2 céntimos por foto.
   - Las funciones de Netlify cortan a los 10 segundos por defecto. Si las lecturas tardan más, subir el límite de la función en Netlify (hasta 26 s) o usar Haiku.
8. Al terminar la prueba, el programa enlaza a `/contratar/` para contratar el programa a medida (ver `COBROS.md`).

## Variables que hay que poner en Netlify

Netlify todavía no está montado. Cuando se cree el sitio, en **Site configuration → Environment variables** (marcando «Contains secret values»):

| Variable | Obligatoria | Para qué | Dónde se consigue |
|---|---|---|---|
| `BREVO_API_KEY` | Sí | Enviar el enlace de la prueba (y los emails de cobros) | Brevo → SMTP y API → Claves de API |
| `ANTHROPIC_API_KEY` | Para leer fotos | Leer albaranes y tickets de cierre con foto | console.anthropic.com → API Keys (pon un límite de gasto mensual) |
| `ANTHROPIC_MODEL` | No | Cambiar el modelo que lee las fotos (por defecto `claude-haiku-5-5`) | — |
| `STRIPE_SECRET_KEY` | Para cobrar | Cobros por domiciliación | Ver `COBROS.md`, paso 2 |
| `STRIPE_WEBHOOK_SECRET` | Para cobrar | Comprobar los avisos de Stripe | Ver `COBROS.md`, paso 3 |
| `ADMIN_CLAVE` | Para cobrar | Contraseña de `/admin/cobros/` (16 caracteres o más) | Te la inventas |

`PRUEBA_MOSTRAR_ENLACE=1` es **solo para probar en tu ordenador** sin Brevo: nunca en Netlify.
