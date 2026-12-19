# Pruebas automáticas (Playwright, Python)

Comprueban los programas de prueba y las plantillas en un navegador de verdad. Se lanzan desde la raíz del repositorio con un servidor local:

```bash
python3 -m http.server 8771 &          # sirve el repositorio en http://localhost:8771
pip install playwright && playwright install chromium   # solo la primera vez
```

Antes, construye lo que hayas cambiado:

```bash
python3 plantillas-fuente/programa-reformas/construir.py
python3 plantillas-fuente/programa-restauracion/construir.py
```

## Programa de construcción y reformas (`vista-previa/prueba-reformas.html`)

| Script | Qué comprueba | Resultado bueno |
|---|---|---|
| `tref.py` | Recorre todos los módulos en ordenador y móvil, con el ejemplo y con una empresa vacía; BC3, perfiles y módulos activables | Solo el 404 del logo en local |
| `audit2.py` | Pulsa todos los botones de todas las pantallas | «SIN EFECTO VISIBLE» solo en pestañas ya abiertas y botones de imprimir; `ERRORES: []` |
| `flujos.py` | Flujos completos desde una empresa vacía (obra, partidas, compras, cobros…) | `FALLOS: ninguno` |
| `anchos.py` | Tablas más anchas que su caja | Solo partidas de obra, partidas de presupuesto y cobros (se desplazan a propósito) |
| `fase1.py` | Lo de la fase 1 del informe (IVA, caja de obra, coste hora, relación valorada, fichas, buscador, carga, calidad, ajustes) | `ERRORES: []` y `FALLOS: []` |
| `fase2.py` | Lo de la fase 2 (pedidos, comparativos, comprometido, contratos de subcontrata, banco de precios, mediciones, cuadrante, ausencias, pólizas) | `ERR []` y `FALLOS []` |
| `volver.py` | Botón «Volver» al saltar entre pantallas | `FALLOS []` y `ERR []` |
| `fase3.py` | Lo de la fase 3 (albaranes leídos con foto, partes desde el móvil, usuarios y permisos, fotos de obra, extracto del banco), en local y en modo servidor con respuestas simuladas | `FALLOS []` y `ERR []` |
| `shots1.py`, `shots2.py` | Capturas de las pantallas nuevas en `/tmp/sam-*.png` para revisarlas | — |
| `q.py "expresión JS"` | Evalúa una expresión con la empresa de ejemplo cargada (p. ej. `python3 pruebas/q.py "avisos().length"`) | — |

Comprobación de sintaxis rápida:

```bash
python3 -c "import re;s=open('public/prueba/reformas/index.html').read();open('/tmp/r.js','w').write('\n'.join(re.findall(r'<script>(.*?)</script>',s,re.S)))" && node --check /tmp/r.js
```

## Funciones del servidor (Node, sin claves ni internet)

```bash
npm run probar:prueba    # /api/prueba/*: lectura de fotos, partes, permisos, fotos de obra… con Netlify Blobs local y Anthropic simulado
npm run probar:cobros    # cobros SEPA (rama cobros-sepa)
```

Resultado bueno: termina con «Todo bien: N comprobaciones» (si algo falla, dice «HAY FALLOS»).

## Plantillas gratuitas

`tpl.py <url> <nombre>` abre una plantilla en ordenador y móvil, pasa por todas sus pestañas, pulsa todos los botones y avisa de errores, de ventanas del navegador (`confirm`/`alert`, que no deben usarse) y de lo que se sale de la pantalla en el móvil:

```bash
for d in public/plantillas/*/*/; do python3 pruebas/tpl.py http://localhost:8771/$d $(basename $d) | tail -1; done
```

Resultado bueno: `ERR: []` en todas.
