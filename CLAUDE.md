# Software a Medida · web

Plan de captación y estructura: ver BRIEF-captacion-plantillas.md

## Plantillas gratuitas
- Las plantillas son **herramientas web interactivas** (un `index.html` autocontenido cada una), no Excel. Se publican en `public/plantillas/<sector>/<id>/index.html` y se enlazan como `/plantillas/<sector>/<id>/` desde `src/config/sectores/<sector>.yaml`.
- Se **generan desde `plantillas-fuente/`** (ver su README). **No edites a mano los `index.html` de `public/plantillas/`.** Si hay que cambiar algo en una plantilla, díselo a Luis: lo hace él desde el chat.
- Cada plantilla enlaza a `/<sector>/#programa`: no quites ese `id` de la página de sector.

## Sectores
- **Publicados:** restauración y construcción y reformas (con programa de prueba), talleres y transporte (solo con plantillas). Peluquería, tiendas y gimnasios siguen en `"proximamente"`.
- Un sector ofrece la prueba gratis solo si su `automatica.prueba` es una ruta de la web (`/prueba/<sector>/`). Si está vacía, la página dice que el programa está en preparación.
