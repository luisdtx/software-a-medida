# Fuente de las plantillas gratuitas

Las plantillas son páginas web interactivas (un solo `index.html` cada una, sin instalar nada). Las hace Claude en el chat y se publican en `public/plantillas/<sector>/<id>/index.html`.

| Archivo | Qué es |
|---|---|
| `base.css` | Estilos comunes (diseño "Cocina", elegido por Luis, con la paleta y la letra Inter de la marca) |
| `marca.py` | Aplica la paleta de la marca al CSS (ya aplicado; solo hace falta si se rehace `base.css`) |
| `comun.py` | Generador: cabecera, franja de "plantilla de prueba", pestaña de venta, guardar/abrir copia, Excel, imprimir |
| `rest_*.py` | Una plantilla de restauración cada uno |
| `ref_*.py` | Una plantilla de construcción y reformas cada uno |
| `tal_*.py` | Una plantilla de talleres cada uno |
| `tra_*.py` | Una plantilla de transporte cada uno |
| `estilos_comunes.py` | Estilos que comparten las plantillas de talleres y transporte (tarjetas, cifras, selectores) |
| `escandallo.html` | El escandallo, hecho a mano antes del generador (es el modelo de diseño) |

Para regenerar una plantilla, desde esta carpeta: `python3 rest_mermas.py` (escribe directamente en `public/plantillas/...`). El escandallo se copia a mano: `cp escandallo.html ../public/plantillas/restauracion/escandallo/index.html`.

La letra Inter se carga desde `/fonts/inter-latin-opsz.woff2` de la propia web: abiertas fuera de la web se ven con Arial.

Cada plantilla:
- Guarda los datos solo en el navegador del usuario. "Guardar copia" descarga un `.json`: es el archivo que el cliente nos envía para cargar sus datos en su programa a medida.
- Lleva `noindex` para que Google no la enseñe sin pasar por el formulario.
- Enlaza a `/<sector>/#programa` desde la pestaña "¿Y si esto se hiciera solo?".

## Prueba gratis del programa

`programa-restauracion/` es el programa de prueba de restauración: cuadro de mando con las 3 acciones de la semana, ventas y caja (con foto del ticket de cierre y días especiales), reservas, grupos y eventos (presupuesto con coste por persona, margen, señal y alérgenos del grupo), carta (ingeniería de menú, escandallos con elaboraciones intermedias, carta de alérgenos y margen en delivery por plataforma), compras y proveedores (con foto del albarán, precio pactado y recepción), inventario y pedidos (recuento rápido y pedido por WhatsApp), producción y etiquetas (qué preparar cada día, lotes, caducidades y etiquetas), mermas, higiene y APPCC (con revisiones y documentos que vencen), personal (coste, turnos y fichaje), cuenta de resultados, tesorería (régimen general o módulos), conectar e importar (TPV e informes) y ajustes. Se compila con `python3 plantillas-fuente/programa-restauracion/construir.py`, que une `js/*.js` (en orden), `estilos.css` y `plantilla.html` en `public/prueba/restauracion/index.html` (y una vista previa local con datos en el navegador en `vista-previa/`, que no se publica). Cada pantalla es un archivo `js/1x-*.js`; los cálculos están en `js/03-calculos.js` y los datos del bar de ejemplo en `js/02-datos.js`. Funciona con el servidor: ver `PRUEBA.md` en la raíz.

`programa-reformas/` es el programa de prueba de construcción y reformas, con la misma estructura: cuadro de mando (las 3 acciones de la semana, obras en marcha con desvío y margen al terminar), obras (partidas por capítulo con su avance, coste real frente a previsto por naturaleza, extras con hoja de firma, cobros por hitos o certificaciones con retención), presupuestos (capítulos con coste descompuesto, CI, GG y BI, banco de precios, tasa de cierre, versión para el cliente y paso a obra), planificación (calendario de fases y quién va a qué obra), postventa y garantías, partes de horas, compras y pagos, subcontratas (contratos y documentación), maquinaria, certificaciones y cobros, tesorería a 13 semanas, resultados, personal, PRL y documentación, importar presupuestos BC3 (Presto, Arquímedes…) y ajustes, donde se eligen los módulos (perfiles por tamaño de empresa y casillas uno a uno). Fase 1 del informe del sector: IVA real (21/10/4 e inversión del sujeto pasivo), caja de cada obra, coste real de la hora, historial de avance y relación valorada, fichas de cliente y proveedor, carga de trabajo, seguimiento comercial, repasos y acta de recepción, documentos con caducidad, informes imprimibles, personalización (listas, campos propios, cuadro de mando, logo) y buscador. Fase 2: pedidos y coste comprometido, comparativo de ofertas (módulo «pedidos»), contratos de subcontrata con líneas, ampliaciones y certificaciones frente al avance de su capítulo, revisión de precios del banco en bloque, mediciones detalladas (módulo «mediciones»), cuadrante por semanas con vacaciones y bajas, y pólizas de crédito en tesorería. Pruebas: los scripts de Playwright recorren todos los módulos y botones (ver el historial del chat). Se compila con `python3 plantillas-fuente/programa-reformas/construir.py` → `public/prueba/reformas/index.html` y `vista-previa/prueba-reformas.html`.
