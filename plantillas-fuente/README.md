# Fuente de las plantillas gratuitas

Las plantillas son páginas web interactivas (un solo `index.html` cada una, sin instalar nada). Las hace Claude en el chat y se publican en `public/plantillas/<sector>/<id>/index.html`.

| Archivo | Qué es |
|---|---|
| `base.css` | Estilos comunes (diseño "Cocina", elegido por Luis) |
| `comun.py` | Generador: cabecera, franja de "plantilla de prueba", pestaña de venta, guardar/abrir copia, Excel, imprimir |
| `rest_*.py` | Una plantilla de restauración cada uno |
| `escandallo.html` | El escandallo, hecho a mano antes del generador (es el modelo de diseño) |

Para regenerar una plantilla, desde esta carpeta: `python3 rest_mermas.py` (escribe directamente en `public/plantillas/...`).

Cada plantilla:
- Guarda los datos solo en el navegador del usuario. "Guardar copia" descarga un `.json`: es el archivo que el cliente nos envía para cargar sus datos en su programa a medida.
- Lleva `noindex` para que Google no la enseñe sin pasar por el formulario.
- Enlaza a `/<sector>/#programa` desde la pestaña "¿Y si esto se hiciera solo?".
