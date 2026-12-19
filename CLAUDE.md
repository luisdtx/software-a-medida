# Software a Medida · web

**Empieza por `docs/TRASPASO-A-CLAUDE-CODE.md`:** quién es Luis, el negocio, las reglas que no se rompen, el estado del repositorio y los siguientes pasos. Responde siempre en español.

Plan de captación y estructura: ver BRIEF-captacion-plantillas.md. Pruebas automáticas: ver `pruebas/README.md`.

## Plantillas gratuitas
- Las plantillas son **herramientas web interactivas** (un `index.html` autocontenido cada una), no Excel. Se publican en `public/plantillas/<sector>/<id>/index.html` y se enlazan como `/plantillas/<sector>/<id>/` desde `src/config/sectores/<sector>.yaml`.
- Se **generan desde `plantillas-fuente/`** (ver su README). **No edites a mano los `index.html` de `public/plantillas/`:** cambia su archivo en `plantillas-fuente/` y regenera (`cd plantillas-fuente && python3 <archivo>.py`).
- Cada plantilla enlaza a `/<sector>/#programa`: no quites ese `id` de la página de sector.

## Sectores
- **Publicados:** restauración y construcción y reformas (con programa de prueba), talleres y transporte (solo con plantillas). Peluquería, tiendas y gimnasios siguen en `"proximamente"`.
- **Antes de programar el software de un sector**, informe profesional del sector aprobado por Luis (ver el traspaso, regla 1).
- Un sector ofrece la prueba gratis solo si su `automatica.prueba` es una ruta de la web (`/prueba/<sector>/`). Si está vacía, la página dice que el programa está en preparación.

## Programas de prueba
- Se **generan** con `python3 plantillas-fuente/programa-<sector>/construir.py` → `public/prueba/<sector>/index.html` y `vista-previa/prueba-<sector>.html`. No edites los generados.
- Construcción tiene además la pantalla del móvil para los partes del equipo (`plantillas-fuente/programa-reformas/parte/` → `public/prueba/reformas/parte/index.html` y `vista-previa/parte-reformas.html`), generada por el mismo `construir.py`.
- Los enlaces del equipo solo sirven para lo suyo: cada función del servidor dice qué roles admite (`autorizar(req, roles)` en `netlify/lib/prueba.mjs`); `pruebaDeLaPeticion` solo acepta al dueño. Para cambiar una prueba usa `actualizarPrueba` (no pisa cambios hechos a la vez).
- Qué ve y qué cambia la oficina y el jefe de obra está en `netlify/lib/permisos.mjs` (`filtrar` y `aplicar`); el programa lleva una copia para la vista previa, que mete `construir.py`: si cambias los permisos, regenera. En el programa, `esDueno()`, `esJefe()`, `verDinero()`, `prohibida(accion)` y `activo(modulo)` (en `06-shell.js`) deciden qué se enseña: un módulo nuevo o una acción que borre fichas importantes tienen que pasar por ahí (`MODS_JEFE`, `SOLO_DUENO_ACC`, `NO_JEFE_ACC`). Ante la duda, el jefe de obra no ve dinero.
- Las fotos de obra (construcción) van aparte de los datos: `netlify/functions/prueba-fotos.mjs` y el almacén `pruebas-fotos`; quién las ve y las quita, en `permisos.mjs` (`puedeVerFoto`, `puedeSubirFoto`, `puedeQuitarFoto`). En el programa, `js/19-fotos.js`. Si algo se borra (obra, repaso, incidencia), quita también sus fotos con `quitarFotos`.
- El extracto del banco (Tesorería, `js/21-banco.js`) se lee en el navegador y no se guarda ni se envía: no le añadas una función del servidor sin hablarlo con Luis. Solo se guardan `cobrado` y `pagado`.
- Nada de `confirm()`, `alert()` ni `prompt()`: usa `confirmar`, `avisar` y `pedir` (diálogos de la página).
- Prueba siempre con los scripts de `pruebas/` antes de enseñar nada a Luis.
