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
| Qué ve y qué cambia cada persona del equipo | `netlify/lib/permisos.mjs` — la oficina y los jefes de obra (construcción). El programa lleva una copia para la vista previa (la mete `construir.py`) |
| `POST /api/prueba/alta` | `netlify/functions/prueba-alta.mjs` — `{ email, sector, negocio, acepto_privacidad }` → envía el enlace |
| `POST /api/prueba/enlace` | `netlify/functions/prueba-enlace.mjs` — `{ email, sector }` → reenvía el enlace (respuesta igual exista o no) |
| `GET /api/prueba/estado` | `netlify/functions/prueba-estado.mjs` — `Authorization: Bearer <token>` → `{ activa, diasRestantes, fin, datos, rol, … }`. Con el enlace de la oficina o de un jefe de obra, además `permisos { nombre, margenes }`, sin el email, y el jefe de obra recibe solo lo suyo (ver «Usuarios y permisos») |
| `GET /api/prueba/estado?solo=version` | Igual, pero solo `{ actualizado, activa }`: para ver si otro dispositivo ha guardado sin descargar todos los datos |
| `PUT /api/prueba/datos` | `netlify/functions/prueba-datos.mjs` — `Authorization: Bearer <token>`, `{ datos, base }` (máx. 400 KB). `base` es la versión (`actualizado`) sobre la que trabaja el programa: si otro dispositivo ha guardado entre medias responde `409` con `{ datos, actualizado }` y el programa junta los dos cambios y vuelve a guardar. Sin `base` (programa de restauración) guarda sin mirar. La oficina y los jefes de obra siempre mandan `base`; de lo suyo solo se aplica lo que su acceso permite y, si algo se queda sin aplicar, la respuesta trae `datos` (como han quedado) para que el programa se ponga al día |
| `GET/POST/DELETE /api/prueba/accesos` | `netlify/functions/prueba-accesos.mjs` — solo el dueño y solo construcción. Enlaces del equipo: `POST { rol: "trabajador" \| "oficina" \| "jefe", trabajador, margenes }` crea el enlace de una persona de Personal y lo devuelve **una sola vez** (`margenes`, solo para el jefe de obra: ve precios y márgenes de sus obras); `DELETE ?id=` lo quita. Cada persona tiene como mucho un enlace de partes y uno al programa (oficina o jefe de obra): uno nuevo anula el anterior. Máximo 40 por prueba |
| `GET/POST/DELETE /api/prueba/parte` | `netlify/functions/prueba-parte.mjs` — con el enlace de un trabajador. `GET` → su nombre, la obra que le toca hoy según el cuadrante, las obras en marcha (solo nombre y capítulos) y sus partes de 14 días. `POST { id, fecha, obra, cap, horas, nota }` → al buzón (hasta 7 días atrás, 0,25–16 h, obra en marcha). `DELETE ?id=` quita uno suyo que la oficina no haya recogido |
| `GET/DELETE /api/prueba/buzon` | `netlify/functions/prueba-buzon.mjs` — el dueño y la oficina. Los partes enviados desde el móvil que el programa aún no ha recogido. El programa los mete en sus datos, guarda y luego los quita (`DELETE { ids }`) |
| `GET/POST/DELETE /api/prueba/fotos` | `netlify/functions/prueba-fotos.mjs` — solo construcción; el dueño, la oficina y el jefe de obra. `GET` → `{ fotos, max }` (la lista, sin las imágenes; cada foto dice si quien pregunta la puede `quitar`); `GET ?id=` → la imagen (JPEG). `POST { id, imagen: <JPEG base64>, obra, donde: "avance" \| "repaso" \| "incidencia", ref, nota }` → `{ foto }`; `DELETE ?id=`. Solo JPEG de hasta 400 KB (el programa las reduce a unos 150 KB), máximo 60 por prueba. Terminada la prueba se ven y se descargan, pero no se suben ni se quitan |
| `POST /api/prueba/leer` | `netlify/functions/prueba-leer.mjs` — `Authorization: Bearer <token>`, `{ tipo: "albaran" \| "cierre" \| "albaran-obra", imagen: <JPEG base64>, contexto }` → lee con IA la foto de un albarán o del ticket de cierre (restauración: `albaran`, `cierre`) o del albarán o factura de un proveedor de obra (construcción: `albaran-obra`, con la obra y el capítulo propuestos). Cada sector solo puede leer sus documentos. Máximo 40 lecturas por prueba y 80 por IP y día |
| Limpieza diaria | `netlify/functions/prueba-limpieza.mjs` — borra las pruebas `prueba.retencion_dias` días después de terminar |

Almacenes de Netlify Blobs: `pruebas` (una por `sector/sha256(email)`), `pruebas-tokens` (huella del enlace → prueba, y si es de alguien del equipo, qué acceso; solo se guardan huellas, nunca el enlace), `pruebas-limites`, `pruebas-lecturas` (cuántas fotos ha leído cada prueba) `pruebas-buzon` (un archivo por parte enviado desde el móvil, `prueba/acceso/parte`, para que dos envíos a la vez nunca se pisen) y `pruebas-fotos` (las fotos de obra, una por archivo, `prueba/foto`; la lista va en la propia prueba, en `fotos`, fuera de los 400 KB de datos).

Todo lo que cambia una prueba se guarda con «solo si nadie la ha tocado entre medias» (`onlyIfMatch` de Netlify Blobs) y, si la han tocado, se repite con la versión nueva: un guardado de datos, un enlace nuevo del dueño y un enlace del equipo creados a la vez no se pisan.

### Partes desde el móvil (construcción)

- En **Personal → Partes desde el móvil**, el dueño crea el enlace de cada persona y se lo manda por WhatsApp o lo copia. Del enlace solo se guarda su huella: si se pierde, se crea otro y el anterior deja de funcionar. «Quitar acceso» lo anula al momento.
- Con su enlace, el trabajador abre `/prueba/reformas/parte/?t=<token>` en el móvil: ve la obra que le toca hoy según el cuadrante, elige capítulo, horas y nota, y envía. No ve precios, costes ni datos de los demás, y no puede leer ni guardar los datos de la empresa. Sin cobertura, el parte se guarda en el móvil y se envía solo al volver la conexión.
- Los partes van al buzón. El programa del dueño lo mira al abrirse, cada 90 segundos mientras está abierto y al volver a la pestaña. Si ya había un parte de esa persona, día, obra y capítulo (por ejemplo, creado desde el cuadrante), manda el del móvil.
- No guarda la ubicación y no es el registro de jornada.
- Al borrar la prueba (`prueba.retencion_dias` días después de terminar) se borran también los enlaces del equipo y el buzón.

### Usuarios y permisos (construcción)

En **Ajustes → Usuarios**, el dueño da a una persona de Personal un enlace al programa con uno de estos accesos (las reglas están en `netlify/lib/permisos.mjs`; manda el servidor, el programa solo esconde botones):

| Acceso | Qué ve | Qué puede cambiar |
|---|---|---|
| Dueño (enlace del email) | Todo | Todo; es el único que da y quita accesos |
| Oficina | Todo menos Ajustes y «Tu programa a medida» | Todo menos los ajustes, las listas y los campos propios. No puede borrar obras, clientes, proveedores, personas, presupuestos, facturas, compras, subcontratas, extras, máquinas, pólizas, pedidos, comparativos, precios ni gastos de estructura (si los quita, el servidor los recupera). Recoge el buzón de partes |
| Jefe de obra | Solo sus obras (las que le tienen como «Jefe de obra» en Obras → Datos): avance, fotos, partes, compras, repasos e incidencias. Sin «ve los precios», el servidor ni le manda precios de venta, costes por unidad, costes por hora, cobros ni pagos (cada partida lleva solo su «peso» para calcular el % hecho) | Partes (y quitarlos), compras nuevas (entran como no pagadas; no las quita ni marca pagos), el % hecho de las partidas y su historial, repasos (y quitarlos), incidencias, proveedores nuevos y fotos de sus obras (solo quita las suyas). Nada más |
| Trabajador | Su pantalla de partes del móvil | Sus partes |

### Fotos de obra (construcción)

- En cada obra, la pestaña **Fotos** junta las del avance, los repasos y las incidencias, por días. Se hacen con la cámara del móvil o se eligen de la galería (varias a la vez) y se pueden ver en grande, descargar de una en una o todas en un ZIP.
- En **Calidad y garantías**, cada repaso y cada incidencia lleva su botón de cámara y sus fotos. Las de los repasos pendientes salen en el **acta de recepción**.
- El programa reduce cada foto en el propio móvil (1280 px, unos 150 KB) antes de enviarla. Van aparte de los datos: no cuentan en los 400 KB.
- El dueño y la oficina ven y quitan todas. El jefe de obra ve las de sus obras, sube a sus obras y solo quita las que ha subido él. El enlace de partes del trabajador no sirve para fotos.
- Borrar una obra, un repaso o una incidencia quita sus fotos; «Empezar con mis datos» quita todas.
- Se borran con la prueba, `prueba.retencion_dias` días después de que termine. La pantalla de prueba terminada ofrece «Descargar las fotos» (ZIP).
- En la vista previa, las fotos se guardan en el navegador (IndexedDB) con las mismas reglas.
- Cuesta: Netlify Blobs, dentro del plan gratis mientras sean pocas pruebas (60 fotos por prueba son unos 9 MB). Habrá que mirarlo en el panel de Netlify cuando esté montado.

### Cuadrar con el banco (construcción)

- En **Tesorería → Cuadrar con el banco** se sube el extracto que da la banca online: **Norma 43** (cuaderno 43 de la AEB, lo dan casi todos los bancos españoles), **CSV** o **Excel (.xlsx)**. También vale el «.xls» que en realidad es una tabla HTML; el Excel antiguo de verdad (.xls binario) no, y el programa explica cómo descargarlo de otra forma.
- El archivo se lee **en el navegador y no se envía ni se guarda** (no hay función del servidor). Solo se guardan las fechas de cobro (`facturas[].cobrado`) y de pago (`costes[].pagado`) que la persona confirma, con la fecha del movimiento del banco.
- El programa casa cada movimiento con un cobro o un pago pendiente del **mismo importe** (con IVA y, en los cobros, descontada la retención), mirando el nombre del cliente o del proveedor, el número de documento y la fecha. Si un pago junta 2 o 3 facturas del mismo proveedor (o cobros del mismo cliente) y su nombre sale en el banco, también lo encuentra. Lo dudoso sale sin marcar y con «Revísalo». Cada pareja se puede cambiar o quitar («No es ninguno»).
- «Marcar» pide confirmación y se puede **deshacer** mientras el extracto siga abierto. Si el extracto trae saldo, el dueño puede ponerlo como saldo de hoy (Ajustes).
- Lo usan el dueño y la oficina (el jefe de obra no ve Tesorería). Con la prueba terminada no aparece. Con la empresa de ejemplo hay un «extracto de ejemplo» para probarlo.
- La conexión automática con el banco (agregadores PSD2) tiene coste y contrato: queda como módulo del programa a medida («Conexión con tu banco»).

El enlace de la oficina y del jefe de obra es `https://<dominio>/prueba/<sector>/?t=<token>`, como el del dueño. El jefe de obra se pone al día cada 90 segundos con lo que guardan los demás. Quitar el acceso lo corta al momento (también lo que tenga abierto: el siguiente guardado ya no entra).

En la vista previa (`vista-previa/prueba-reformas.html`) los enlaces del equipo también funcionan: abren el programa en otra pestaña con ese acceso y los mismos permisos (el programa hace de servidor con los datos guardados en el navegador).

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
