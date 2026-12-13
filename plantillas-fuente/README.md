# Fuente de las plantillas gratuitas

Las plantillas son páginas web interactivas (un solo `index.html` cada una, sin instalar nada). Las hace Claude en el chat y se publican en `public/plantillas/<sector>/<id>/index.html`.

| Archivo | Qué es |
|---|---|
| `base.css` | Estilos comunes (diseño "Cocina", elegido por Luis, con la paleta y la letra Inter de la marca) |
| `marca.py` | Aplica la paleta de la marca al CSS (ya aplicado; solo hace falta si se rehace `base.css`) |
| `comun.py` | Generador: cabecera, franja de "plantilla de prueba", pestaña de venta, guardar/abrir copia, Excel, imprimir |
| `rest_*.py` | Una plantilla de restauración cada uno |
| `ref_*.py` | Una plantilla de construcción y reformas cada uno |
| `escandallo.html` | El escandallo, hecho a mano antes del generador (es el modelo de diseño) |

Para regenerar una plantilla, desde esta carpeta: `python3 rest_mermas.py` (escribe directamente en `public/plantillas/...`). El escandallo se copia a mano: `cp escandallo.html ../public/plantillas/restauracion/escandallo/index.html`.

La letra Inter se carga desde `/fonts/inter-latin-opsz.woff2` de la propia web: abiertas fuera de la web se ven con Arial.

Cada plantilla:
- Guarda los datos solo en el navegador del usuario. "Guardar copia" descarga un `.json`: es el archivo que el cliente nos envía para cargar sus datos en su programa a medida.
- Lleva `noindex` para que Google no la enseñe sin pasar por el formulario.
- Enlaza a `/<sector>/#programa` desde la pestaña "¿Y si esto se hiciera solo?".

## Prueba gratis del programa

`prueba_restauracion.py` genera el programa de prueba de restauración en `public/prueba/restauracion/index.html` (y una vista previa local en `vista-previa/`, que no se publica). Funciona con el servidor: ver `PRUEBA.md` en la raíz.
