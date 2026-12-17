"""Construye el programa de prueba de restauración.

  python3 construir.py
Genera:
  · public/prueba/restauracion/index.html   → modo "servidor" (el que se publica)
  · vista-previa/prueba-restauracion.html    → modo "local", solo para enseñarlo (no se publica)
"""
import json, re
from pathlib import Path

AQUI = Path(__file__).parent
RAIZ = AQUI.parent.parent
DIAS = 7
iconos = json.loads(re.search(r"const ICO = (\{.*?\});", (AQUI / "js" / "01-iconos.js").read_text(), re.S).group(1))

NAV = [
    ("Panel", [("panel", "layout-dashboard", "Cuadro de mando")]),
    ("Sala y ventas", [("ventas", "chart-no-axes-column", "Ventas y caja"), ("reservas", "calendar-check", "Reservas"), ("grupos", "calendar-days", "Grupos y eventos"), ("carta", "chef-hat", "Carta, alérgenos y delivery")]),
    ("Cocina y compras", [("compras", "shopping-cart", "Compras y proveedores"), ("inventario", "warehouse", "Inventario y pedidos"), ("produccion", "tags", "Producción y etiquetas"), ("mermas", "trash-2", "Mermas"), ("appcc", "shield-check", "Higiene y APPCC")]),
    ("Equipo", [("personal", "users", "Personal, turnos y fichaje")]),
    ("Finanzas", [("resultados", "chart-line", "Cuenta de resultados"), ("tesoreria", "wallet", "Tesorería")]),
    ("Configuración", [("conectar", "plug", "Conectar e importar"), ("ajustes", "sliders-horizontal", "Objetivos y ajustes")]),
]
MAS = [("store", "Varios locales"), ("banknote", "Conexión con tu banco"), ("gift", "Fidelización de clientes"), ("utensils-crossed", "Carta digital con QR")]


def construir(modo):
    nav = []
    for grupo, items in NAV:
        nav.append(f'        <p class="lat-tit">{grupo}</p>')
        nav += [f'        <button class="pestana" type="button" data-ir="{k}" aria-selected="false">{iconos[i]}{t}</button>' for k, i, t in items]
    nav.append(f'        <button class="pestana venta" type="button" data-ir="medida" aria-selected="false">{iconos["sparkles"]}Tu programa a medida</button>')
    mas = "\n".join(f"          <li>{iconos[i]}{t}</li>" for i, t in MAS)
    js = "\n".join(p.read_text() for p in sorted((AQUI / "js").glob("*.js")))
    html = (AQUI / "plantilla.html").read_text()
    for k, v in {"__CSS__": (AQUI / "estilos.css").read_text(), "__NAV__": "\n".join(nav), "__MAS__": mas, "__JS__": js,
                 "__MODO__": modo, "__DIAS__": str(DIAS), "__ICO_BELL__": iconos["bell"], "__ICO_DOWNLOAD__": iconos["download"],
                 "__ICO_PLUS__": iconos["circle-plus"]}.items():
        html = html.replace(k, v)
    return html


if __name__ == "__main__":
    destino = RAIZ / "public" / "prueba" / "restauracion"
    destino.mkdir(parents=True, exist_ok=True)
    (destino / "index.html").write_text(construir("servidor"))
    print("ok", destino / "index.html")
    vp = RAIZ / "vista-previa"
    vp.mkdir(exist_ok=True)
    (vp / "prueba-restauracion.html").write_text(construir("local"))
    print("ok", vp / "prueba-restauracion.html", "(vista previa, no se publica)")
