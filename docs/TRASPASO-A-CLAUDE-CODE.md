# Traspaso a Claude Code: dónde estamos y cómo seguir

Escrito el 19 de diciembre de 2026 al pasar el trabajo del chat de Claude a Claude Code. Léelo entero antes de tocar nada.

## 1. Con quién trabajas

- **Luis Ángel Aisa Ordóñez**, La Almunia de Doña Godina (Zaragoza). Lleva la empresa familiar de transporte Grúas AISA y monta este segundo negocio: **Software a Medida**.
- Escribe en español, a menudo en mayúsculas o por voz. **Responde siempre en español**, claro y sin tecnicismos: qué has hecho, dónde mirarlo y qué le toca a él.
- Claude hace de «socio que hace el trabajo»: propón, haz, prueba y enséñale el resultado. Pregunta solo lo que de verdad decida él.
- No le pidas que haga cosas técnicas que puedas hacer tú. Lo que sí hace él: fusionar las PR en GitHub, configurar Netlify y el dominio, decidir precios y textos comerciales.

## 2. El negocio

- Programas de gestión y análisis interno **a medida para pymes**, por sectores. Precio: **100 € de puesta en marcha + 25 €/mes, sin IVA** (empresas); programa de un trabajador: 50 € + 15 €/mes. Factura como autónomo y cobra por **domiciliación SEPA con Stripe**.
- **Captación:** plantillas interactivas gratis a cambio del email (doble confirmación, emails en `emails/<sector>.md`) → prueba gratis de 7 días del programa del sector → contrato.
- **Sectores publicados:** restauración y construcción y reformas (con programa de prueba); talleres y transporte (solo plantillas, su programa está por hacer). Peluquería, tiendas y gimnasios: 2-3 meses después.
- El programa es **modular**: cada cliente activa, quita y adapta módulos. **Añadir, quitar o editar módulos va incluido en los 25 €/mes** (decidido el 17-12-2026; la web ya lo dice).

## 3. Reglas que no se rompen

1. **Antes de hacer el programa de un sector nuevo**, prepara un **informe profesional del sector** (como si fueras de Deloitte): cómo trabajan las empresas por tamaño, dónde pierden dinero, competencia y precios con fuentes, qué le falta a nuestro programa, módulos, personalización y **prioridades por fases**. Primero el resumen corto. **No programes hasta que Luis lo apruebe.** Toca hacerlo para **talleres** y **transporte**.
2. **No prometer de más:** no es contabilidad, no emite facturas oficiales (ni Verifactu), los impuestos son aproximados, los datos son orientativos para análisis interno. Las normas legales que se citen, con cautela y «confírmalo con tu gestoría».
3. **Publicidad:** nada de «mejor que la competencia»; solo datos comprobables con fuente.
4. **Claves secretas** (`BREVO_API_KEY`, `ANTHROPIC_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ADMIN_CLAVE`): solo en las variables de entorno de Netlify. Nunca en el código ni en el chat.
5. **Nunca** `PRUEBA_MOSTRAR_ENLACE=1` en producción.
6. **Git:** trabaja en ramas y abre PR; nunca push directo a `main`. Las fusiona Luis en GitHub.
7. **Lo generado no se edita a mano:** `public/plantillas/**/index.html` sale de `plantillas-fuente/*.py` (y el escandallo de `plantillas-fuente/escandallo.html`); `public/prueba/<sector>/index.html` y `vista-previa/prueba-<sector>.html` salen de `plantillas-fuente/programa-<sector>/construir.py`. Cambia la fuente y regenera.
8. **Nada de `confirm()`, `alert()` ni `prompt()`**: el visor de vistas previas los bloquea y parece que los botones no funcionan. Usa los diálogos de la página (`confirmar`, `avisar`, `pedir`, que devuelven promesas; el manejador tiene que ser `async`).
9. **Sin fotos** en la prueba: el servidor limita los datos a `MAX_DATOS = 400_000` bytes (el logo se reduce a menos de 50 KB).
10. **Prueba siempre** antes de enseñar nada (ver `pruebas/README.md`). Luis no tolera botones que no hacen nada ni textos que no aparecen.

## 4. Estado del repositorio (GitHub `luisdtx/software-a-medida`)

- Astro + Tailwind, desplegable en Netlify (`netlify/` con las funciones; `netlify/lib/prueba.mjs` gestiona las pruebas gratis, `SECTORES` incluye `restauracion` y `reformas`).
- Contenido por sector en `src/config/sectores/<sector>.yaml`; datos generales y precios en `src/config/sitio.yaml`; lo que falta por rellenar en `PENDIENTES.md` (`npm run pendientes`).
- **PR abiertas:**
  - **#5** `publicar-sectores` → `main`: publica construcción, talleres y transporte.
  - **#6** `programa-reformas` → `publicar-sectores`: programa de construcción (fases 1 y 2), plantillas de talleres nuevas, avisos dentro de la página en todas las plantillas, botón «Volver», pestañas nuevas. **Orden: fusionar primero la #6 y después la #5.**
  - **#3** (cobro SEPA con Stripe): sin revisar todavía.
- **Pendiente de Luis:** Netlify (iniciar sesión con Gmail) y el dominio en Dondominio; los datos de `PENDIENTES.md`; el vídeo de demostración.

## 5. Cómo están hechos los programas de prueba

Carpeta `plantillas-fuente/programa-reformas/` (restauración es igual en `programa-restauracion/`):

- `construir.py` une `js/*.js` **por orden alfabético** + `estilos.css` + `plantilla.html` (el menú lateral está en `construir.py`, lista `NAV`).
- Un módulo: `MOD.x = {render(), acciones:{nombre(el){…}}, ui(el)}`. Las acciones se lanzan con `data-accion="nombre"`. Si una acción debe funcionar en modo solo lectura (prueba terminada), añádela a `NAVEGAR` en `js/06-shell.js`.
- Edición genérica de datos: `data-b="coleccion:id:campo"` o `"coleccion:id:sub:subid:campo"`, con `data-t` (tipo) y `data-r` (repintar). Los ayudantes `UI.numT/txtT/fechaT/sel/chk/campo/texto/fecha` ya lo ponen.
- Estado de pantalla en variables `let` por módulo; cada módulo añade a `REINICIAR` cómo vaciarlo.
- `pintar()` repinta la pantalla; `ir(id)` cambia de módulo; `activo(id)` dice si un módulo está activado (Ajustes → Módulos, `MODULOS` y `PERFILES` en `js/02-datos.js`).
- Datos: `vacio()`, `normalizar()` (rellena claves nuevas en datos antiguos) y la empresa de ejemplo `ejemplo()` en `js/02-datos.js`. Si añades una colección, ponla en `vacio()` y en el `return` del ejemplo.
- Cálculos en `js/03-calculos.js`: `calcObra`, `realDe`, `avisos()` (campana y panel), `acciones3()` (las 3 acciones de la semana), `movimientos()` (tesorería), y los de las fases 1 y 2 (`cajaObra`, `costeHoraEmpresa`, `cargaTrabajo`, `riesgoCliente`, `calcSub`, `comprometidoObra`, `calcPolizas`…).
- Para imprimir un documento: un bloque dentro de `.bloques` y `imprimirSolo("#id")`. Cabecera con logo y datos de empresa: `cabDoc()`; pie: `pieDoc()`.

### Lo que ya tiene el programa de construcción

- **Base:** cuadro de mando, obras (partidas por capítulo con avance, coste previsto frente a real, extras con hoja de firma, cobros por hitos o certificaciones con retención), presupuestos (coste descompuesto, CI, GG y BI, banco de precios, paso a obra), planificación, partes de horas, compras y pagos, subcontratas, maquinaria, certificaciones y cobros, tesorería a 13 semanas, resultados, personal, PRL, calidad y garantías, importar BC3 (Presto, Arquímedes) y ajustes.
- **Fase 1 del informe:** IVA real (21/10/4 e inversión del sujeto pasivo), caja de cada obra y aviso de obras que financia la empresa, coste real de la hora, historial de avance y relación valorada a origen imprimible, ficha de cliente (riesgo, días reales de pago, carta de reclamación) y de proveedor, carga de trabajo a 12 semanas, seguimiento comercial de presupuestos, repasos y acta de recepción, documentos de obra con caducidad, informe de obra y resumen mensual imprimibles, personalización (listas, campos propios, cuadro de mando a elegir, logo y datos de empresa), buscador y botón «Volver».
- **Fase 2 del informe:** pedidos y coste comprometido, comparativo de ofertas (módulo `pedidos`), contratos de subcontrata con líneas, ampliaciones y certificaciones frente al avance de su capítulo, revisión de precios del banco en bloque, mediciones detalladas (módulo `mediciones`), cuadrante por semanas con vacaciones y bajas, pólizas de crédito en tesorería. Perfiles: pequeña y mediana sin `pedidos` ni `mediciones`; constructora con todo.
- **Fase 3 (no se hace en la prueba, es del programa a medida de cada cliente):** fotos de obra, usuarios y permisos, partes desde el móvil de cada trabajador, albaranes leídos con foto, conexión con el banco.
- **Descartado:** facturación oficial, nóminas, registro de jornada legal, almacén completo, BIM y planificación tipo Project.

Los informes están como documentos en el Claude de Luis: «Auditoría y plan del programa de construcción y reformas» y «Informe del sector de construcción y reformas» (datos clave: INE 2024, 427.982 empresas, resultado bruto 11,8 % de las ventas, compras 71,1 %, personal 20,4 %; plazo medio de cobro de las pymes de construcción 93,4 días según CEPYME; competencia: Trowel desde 269 €/mes, Holded 34-229 €/mes, PlanRadar desde 26 € por usuario). Si los necesitas enteros, pídeselos a Luis.

## 6. Plantillas gratuitas

- Generador común: `plantillas-fuente/comun.py` (cabecera, guardar/abrir copia, Excel, imprimir, diálogos de la página) y `estilos_comunes.py`; estilos base en `base.css`.
- Una plantilla por archivo: `rest_*.py`, `ref_*.py`, `tal_*.py`, `tra_*.py`. Se regeneran con `cd plantillas-fuente && python3 <archivo>.py`.
- **Talleres (rehechas el 18-12-2026):** precio de la hora y punto muerto (`tal_hora.py`), rentabilidad por canal y por mecánico (`tal_reparaciones.py`), dinero perdido en recambios (`tal_stock.py`) y clientes que no vuelven (`tal_revisiones.py`). Ya están en `talleres.yaml` y en `emails/talleres.md`.
- A Luis le gustan las de transporte; las de talleres le parecían «justas y poco útiles» y por eso se rehicieron: tienen que dar **algo que su programa de taller no le da**.

## 7. Siguientes pasos propuestos

1. Que Luis fusione la PR #6 y después la #5. Revisar con él la PR #3 (SEPA).
2. **Informe del sector de talleres** (regla 1) y, cuando lo apruebe, su programa de prueba con la misma estructura que el de construcción.
3. Lo mismo para **transporte** (Luis conoce el sector de primera mano: Grúas AISA, camiones rígidos de maquinaria y tráilers de mercancía).
4. Aplicar a restauración lo que funcione de construcción (botón «Volver» y pestañas ya están; revisar si le falta personalización, buscador, fichas, informes imprimibles).
5. Netlify, dominio, vídeo de demo y datos de `PENDIENTES.md` (con Luis).

## 8. Cómo probar

Todo en `pruebas/README.md`. Resumen: `python3 -m http.server 8771 &`, construir, y lanzar `tref.py`, `audit2.py`, `flujos.py`, `fase1.py`, `fase2.py`, `volver.py` y `anchos.py` para el programa, y `tpl.py` para las plantillas. Revisa también las capturas: Luis mira el diseño con lupa (le pidió, por ejemplo, las pestañas en negrita y separadas, y un botón «Volver» cuando un enlace lleva a otra pantalla).
