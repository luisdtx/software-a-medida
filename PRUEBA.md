# Prueba gratis del programa (7 días)

Versión básica del programa de cada sector, gratis durante `prueba.dias` días (`sitio.yaml`): **restauración** (`/prueba/restauracion/`) y **construcción y reformas** (`/prueba/reformas/`).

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
| Programa de prueba (HTML) | `public/prueba/<sector>/index.html` — se genera con `python3 plantillas-fuente/programa-<sector>/construir.py` |
| Partes desde el móvil (HTML, construcción) | `public/prueba/reformas/parte/index.html` — lo genera el mismo `construir.py` de construcción |
| Lógica común | `netlify/lib/prueba.mjs` |
| `POST /api/prueba/alta` | `netlify/functions/prueba-alta.mjs` — `{ email, sector, negocio, acepto_privacidad }` → envía el enlace |
| `POST /api/prueba/enlace` | `netlify/functions/prueba-enlace.mjs` — `{ email, sector }` → reenvía el enlace (respuesta igual exista o no) |
| `GET /api/prueba/estado` | `netlify/functions/prueba-estado.mjs` — `Authorization: Bearer <token>` → `{ activa, diasRestantes, fin, datos, … }` |
| `GET /api/prueba/estado?solo=version` | Igual, pero solo `{ actualizado, activa }`: para ver si otro dispositivo ha guardado sin descargar todos los datos |
| `PUT /api/prueba/datos` | `netlify/functions/prueba-datos.mjs` — `Authorization: Bearer <token>`, `{ datos, base }` (máx. 400 KB). `base` es la versión (`actualizado`) sobre la que trabaja el programa: si otro dispositivo ha guardado entre medias responde `409` con `{ datos, actualizado }` y el programa junta los dos cambios y vuelve a guardar. Sin `base` (programa de restauración) guarda sin mirar |
| `GET/POST/DELETE /api/prueba/accesos` | `netlify/functions/prueba-accesos.mjs` — solo el dueño y solo construcción. Enlaces del equipo: `POST { rol: "trabajador", trabajador }` crea el enlace de una persona de Personal y lo devuelve **una sola vez**; `DELETE ?id=` lo quita. Máximo 40 por prueba |
| `GET/POST/DELETE /api/prueba/parte` | `netlify/functions/prueba-parte.mjs` — con el enlace de un trabajador. `GET` → su nombre, la obra que le toca hoy según el cuadrante, las obras en marcha (solo nombre y capítulos) y sus partes de 14 días. `POST { id, fecha, obra, cap, horas, nota }` → al buzón (hasta 7 días atrás, 0,25–16 h, obra en marcha). `DELETE ?id=` quita uno suyo que la oficina no haya recogido |
| `GET/DELETE /api/prueba/buzon` | `netlify/functions/prueba-buzon.mjs` — solo el dueño. Los partes enviados desde el móvil que el programa aún no ha recogido. El programa los mete en sus datos, guarda y luego los quita (`DELETE { ids }`) |
| `POST /api/prueba/leer` | `netlify/functions/prueba-leer.mjs` — `Authorization: Bearer <token>`, `{ tipo: "albaran" \| "cierre" \| "albaran-obra", imagen: <JPEG base64>, contexto }` → lee con IA la foto de un albarán o del ticket de cierre (restauración: `albaran`, `cierre`) o del albarán o factura de un proveedor de obra (construcción: `albaran-obra`, con la obra y el capítulo propuestos). Cada sector solo puede leer sus documentos. Máximo 40 lecturas por prueba y 80 por IP y día |
| Limpieza diaria | `netlify/functions/prueba-limpieza.mjs` — borra las pruebas `prueba.retencion_dias` días después de terminar |

Almacenes de Netlify Blobs: `pruebas` (una por `sector/sha256(email)`), `pruebas-tokens` (huella del enlace → prueba, y si es de alguien del equipo, qué acceso; solo se guardan huellas, nunca el enlace), `pruebas-limites`, `pruebas-lecturas` (cuántas fotos ha leído cada prueba) y `pruebas-buzon` (un archivo por parte enviado desde el móvil, `prueba/acceso/parte`, para que dos envíos a la vez nunca se pisen).

Todo lo que cambia una prueba se guarda con «solo si nadie la ha tocado entre medias» (`onlyIfMatch` de Netlify Blobs) y, si la han tocado, se repite con la versión nueva: un guardado de datos, un enlace nuevo del dueño y un enlace del equipo creados a la vez no se pisan.

### Partes desde el móvil (construcción)

- En **Personal → Partes desde el móvil**, el dueño crea el enlace de cada persona y se lo manda por WhatsApp o lo copia. Del enlace solo se guarda su huella: si se pierde, se crea otro y el anterior deja de funcionar. «Quitar acceso» lo anula al momento.
- Con su enlace, el trabajador abre `/prueba/reformas/parte/?t=<token>` en el móvil: ve la obra que le toca hoy según el cuadrante, elige capítulo, horas y nota, y envía. No ve precios, costes ni datos de los demás, y no puede leer ni guardar los datos de la empresa. Sin cobertura, el parte se guarda en el móvil y se envía solo al volver la conexión.
- Los partes van al buzón. El programa del dueño lo mira al abrirse, cada 90 segundos mientras está abierto y al volver a la pestaña. Si ya había un parte de esa persona, día, obra y capítulo (por ejemplo, creado desde el cuadrante), manda el del móvil.
- No guarda la ubicación y no es el registro de jornada.
- Al borrar la prueba (`prueba.retencion_dias` días después de terminar) se borran también los enlaces del equipo y el buzón.

El enlace del email es `https://<dominio>/prueba/<sector>/?t=<token>`. El programa guarda el token en el navegador y lo quita de la barra de direcciones. Cada prueba admite hasta 5 enlaces válidos a la vez (ordenador, móvil…).

## Qué hace falta para que funcione

1. Dependencia: `npm install @netlify/blobs`.
2. `sitio.yaml`: `email_marketing.proveedor: "brevo"` y `contacto.email` con un remitente **verificado en Brevo**.
3. En Netlify, variable `BREVO_API_KEY`.
4. Solo para probar en local (`netlify dev`), sin Brevo: `PRUEBA_MOSTRAR_ENLACE=1` hace que la respuesta incluya el enlace. **Nunca en producción.**
5. El formulario de la web, cuando se elige "Prueba gratis del programa", además de enviarse a Netlify Forms debe llamar a `POST /api/prueba/alta` y decir a la persona que mire su email.
6. Política de privacidad: los datos de la prueba se guardan en Netlify y se borran `prueba.retencion_dias` días después de terminar. **Las fotos de albaranes, facturas y tickets se envían a Anthropic (Claude) para leerlas y no se guardan.** Ya está en la política de privacidad y en el encargo del tratamiento; falta confirmar con la gestoría qué ampara la transferencia a EE. UU. (marcador en la política).
7. Lectura con foto: variable `ANTHROPIC_API_KEY` en Netlify (cuenta en console.anthropic.com, con límite de gasto mensual). Opcional `ANTHROPIC_MODEL` (por defecto `claude-haiku-5-5`, el más rápido y barato; si lee mal los albaranes escritos a mano, probar `claude-sonnet-5-5`). Sin la clave, el programa dice que la lectura no está activada y se apunta a mano.
   - Coste aproximado con `claude-haiku-5-5`: unos 0,1 céntimos por foto (0,10 $ por millón de tokens de entrada y 0,50 $ de salida). Con el máximo de 40 fotos, menos de 5 céntimos por prueba.
   - Las funciones de Netlify cortan a los 10 segundos por defecto. Si las lecturas tardan más, subir el límite de la función en Netlify (hasta 26 s) o usar Haiku.
