"""Construye el programa de prueba de construcción y reformas.

  python3 construir.py
Genera:
  · public/prueba/reformas/index.html   → modo "servidor" (el que se publica)
  · vista-previa/prueba-reformas.html    → modo "local", solo para enseñarlo (no se publica)
  · public/prueba/reformas/parte/index.html  → la pantalla del móvil para que cada trabajador apunte sus partes
  · vista-previa/parte-reformas.html         → la misma en modo "local"
"""
import json, re
from pathlib import Path

AQUI = Path(__file__).parent
RAIZ = AQUI.parent.parent
DIAS = 7
RETENCION = int(re.search(r"retencion_dias:\s*(\d+)", (RAIZ / "src" / "config" / "sitio.yaml").read_text()).group(1))
iconos = json.loads(re.search(r"const ICO = (\{.*?\});", (AQUI / "js" / "01-iconos.js").read_text(), re.S).group(1))

NAV = [
    ("Panel", [("panel", "layout-dashboard", "Cuadro de mando")]),
    ("Obras", [("obras", "hard-hat", "Obras"), ("presupuestos", "file-text", "Presupuestos"), ("planificacion", "calendar-days", "Planificación"), ("postventa", "wrench", "Calidad y garantías")]),
    ("En la obra", [("partes", "clock", "Partes de horas"), ("compras", "shopping-cart", "Compras y pagos"), ("pedidos", "package", "Pedidos y comparativos"), ("subcontratas", "briefcase-business", "Subcontratas"), ("maquinaria", "truck", "Maquinaria y vehículos")]),
    ("Dinero", [("certificaciones", "receipt", "Certificaciones y cobros"), ("tesoreria", "wallet", "Tesorería"), ("resultados", "chart-line", "Resultados")]),
    ("Equipo", [("personal", "users", "Personal"), ("prl", "shield-check", "PRL y documentación")]),
    ("Configuración", [("conectar", "upload", "Importar presupuestos"), ("ajustes", "sliders-horizontal", "Ajustes y módulos")]),
]
MAS = [("map-pin", "Fichaje con ubicación"), ("building-2", "Varias delegaciones"), ("banknote", "Conexión con tu banco")]


def permisos_js():
    """Los permisos de la oficina y del jefe de obra son el mismo código que usa el servidor
    (netlify/lib/permisos.mjs). En la vista previa, sin servidor, el programa los aplica él mismo."""
    codigo = (RAIZ / "netlify" / "lib" / "permisos.mjs").read_text()
    codigo = re.sub(r"^export ", "", codigo, flags=re.M)
    return ("/* ===== Permisos del equipo (copia de netlify/lib/permisos.mjs, la usa la vista previa) ===== */\n"
            "const PERMISOS = (() => {\n" + codigo + "\nreturn { filtrar, aplicar, puedeVerFoto, puedeSubirFoto, puedeQuitarFoto };\n})();\n")


def construir(modo):
    nav = []
    for grupo, items in NAV:
        nav.append(f'        <p class="lat-tit">{grupo}</p>')
        nav += [f'        <button class="pestana" type="button" data-ir="{k}" aria-selected="false">{iconos[i]}{t}</button>' for k, i, t in items]
    nav.append(f'        <button class="pestana venta" type="button" data-ir="medida" aria-selected="false">{iconos["sparkles"]}Tu programa a medida</button>')
    mas = "\n".join(f"          <li>{iconos[i]}{t}</li>" for i, t in MAS)
    js = "\n".join(p.read_text() for p in sorted((AQUI / "js").glob("*.js")))
    js = permisos_js() + "\n" + js
    html = (AQUI / "plantilla.html").read_text()
    for k, v in {"__CSS__": (AQUI / "estilos.css").read_text(), "__NAV__": "\n".join(nav), "__MAS__": mas, "__JS__": js,
                 "__MODO__": modo, "__DIAS__": str(DIAS), "__RETENCION__": str(RETENCION), "__ICO_BELL__": iconos["bell"], "__ICO_DOWNLOAD__": iconos["download"],
                 "__ICO_PLUS__": iconos["circle-plus"]}.items():
        html = html.replace(k, v)
    return html


def construir_parte(modo):
    """Pantalla del trabajador (partes desde el móvil): página aparte, ligera, sin los datos de la empresa."""
    carpeta = AQUI / "parte"
    version = re.search(r"const VERSION = (\d+);", (AQUI / "js" / "02-datos.js").read_text()).group(1)
    html = (carpeta / "plantilla.html").read_text()
    for k, v in {"__CSS__": (carpeta / "parte.css").read_text(), "__JS__": (carpeta / "parte.js").read_text(),
                 "__MODO__": modo, "__SECTOR__": "reformas", "__VERSION__": version}.items():
        html = html.replace(k, v)
    return html


if __name__ == "__main__":
    destino = RAIZ / "public" / "prueba" / "reformas"
    destino.mkdir(parents=True, exist_ok=True)
    (destino / "index.html").write_text(construir("servidor"))
    print("ok", destino / "index.html")
    vp = RAIZ / "vista-previa"
    vp.mkdir(exist_ok=True)
    (vp / "prueba-reformas.html").write_text(construir("local"))
    print("ok", vp / "prueba-reformas.html", "(vista previa, no se publica)")
    (destino / "parte").mkdir(exist_ok=True)
    (destino / "parte" / "index.html").write_text(construir_parte("servidor"))
    print("ok", destino / "parte" / "index.html")
    (vp / "parte-reformas.html").write_text(construir_parte("local"))
    print("ok", vp / "parte-reformas.html", "(vista previa, no se publica)")
