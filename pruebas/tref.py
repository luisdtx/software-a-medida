import sys, json
from playwright.sync_api import sync_playwright
URL = "http://localhost:8771/vista-previa/prueba-reformas.html"
errores = []
def revisa(p, etq):
    ov = p.evaluate("""() => { const w = document.documentElement.clientWidth; const out = [];
      document.querySelectorAll('#contenido *').forEach(el => { if (el.closest('.scroll,.gantt,.subnav')) return; const r = el.getBoundingClientRect(); if (r.width && r.right > w + 2) out.push(el.tagName + '.' + el.className + ' ' + Math.round(r.right)); });
      return out.slice(0, 4); }""")
    if ov: errores.append(f"{etq}: desborda {ov}")
    t = p.inner_text("#contenido")
    for mal in ["undefined", "NaN", "Infinity", "[object"]:
        if mal in t: errores.append(f"{etq}: texto '{mal}'")
def recorrer(p, pref):
    ids = p.eval_on_selector_all(".pestana[data-ir]", "els => els.filter(e => e.offsetParent !== null || getComputedStyle(e).display !== 'none').map(e => e.dataset.ir)")
    for i in ids:
        p.evaluate(f"ir('{i}')"); p.wait_for_timeout(60); revisa(p, f"{pref}/{i}")
        tabs = p.eval_on_selector_all("#contenido .subtab", "els => els.map(e => [e.dataset.accion, e.dataset.v])")
        for a, v in tabs:
            p.click(f'#contenido .subtab[data-accion="{a}"][data-v="{v}"]'); p.wait_for_timeout(50); revisa(p, f"{pref}/{i}/{v}")
    return ids
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for ancho, nombre in [(1366, "pc"), (390, "movil")]:
        p = b.new_page(viewport={"width": ancho, "height": 900})
        p.on("pageerror", lambda e: errores.append(f"JS: {e}"))
        p.on("console", lambda m: m.type == "error" and errores.append(f"consola: {m.text}"))
        p.on("dialog", lambda d: (errores.append("diálogo nativo: " + d.message), d.accept()))
        p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(400)
        ids = recorrer(p, nombre + "/ejemplo")
        if nombre == "pc":
            print("módulos:", ids)
            print("tamaño datos:", p.evaluate("JSON.stringify(D).length"))
            # abrir cada obra y cada pestaña
            for oid in p.evaluate("D.obras.map(o => o.id)"):
                p.evaluate(f"obraSel='{oid}'; obraTab='resumen'; ir('obras')")
                for v in p.eval_on_selector_all("#contenido .subtab[data-accion='obra-tab']", "els => els.map(e => e.dataset.v)"):
                    p.click(f"#contenido .subtab[data-accion='obra-tab'][data-v='{v}']"); p.wait_for_timeout(40); revisa(p, f"obra {oid}/{v}")
            for pid in p.evaluate("D.presupuestos.map(o => o.id)"):
                p.evaluate(f"presuSel='{pid}'; presuVista='lista'; ir('presupuestos')"); revisa(p, f"presu {pid}")
            p.evaluate("ir('panel')"); p.click("[data-accion='abrir-obra']"); p.wait_for_timeout(50)
            print("abrir-obra desde panel ->", p.evaluate("actual"), p.evaluate("obraSel") is not None)
            p.evaluate("ir('conectar')"); p.click("[data-accion='bc3-ejemplo']"); p.wait_for_timeout(50)
            print("BC3:", p.inner_text("#contenido p >> nth=2")[:160])
            p.click("[data-accion='bc3-obra']"); p.wait_for_timeout(80); revisa(p, "obra bc3")
            print("obra bc3:", p.evaluate("(() => { const o = D.obras.at(-1); return [o.nombre, o.partidas.length, Math.round(calcObra(o).venta)] })()"))
            p.evaluate("ir('ajustes')"); p.click("[data-accion='aj-tab'][data-v='modulos']"); p.click("[data-accion='perfil'][data-v='pequena']"); p.click("[data-dlg=si]"); p.wait_for_timeout(80)
            print("pequeña visibles:", recorrer(p, "pc/pequena"))
            p.click("[data-accion='aj-tab'][data-v='modulos']") if p.query_selector("[data-accion='aj-tab'][data-v='modulos']") else p.evaluate("ir('ajustes')")
            p.evaluate("ir('ajustes')"); p.click("[data-accion='aj-tab'][data-v='modulos']")
            p.click("[data-accion='perfil'][data-v='constructora']"); p.click("[data-dlg=si]"); p.wait_for_timeout(80)
            p.evaluate("ir('compras')"); p.click("[data-accion='prov-nuevo']"); p.fill(".dlg-in", "Hierros Cinco Villas"); p.click("[data-dlg=si]"); p.wait_for_timeout(80)
            print("proveedor nuevo elegido:", p.evaluate("nomProv(compra.proveedor)"))
            p.evaluate("ir('maquinaria')"); print("ancho select tipo:", p.evaluate("document.querySelector(\"select[data-b$=':tipo']\").offsetWidth"))
            p.evaluate("ir('ajustes')"); p.click("[data-accion='aj-tab'][data-v='modulos']")
            p.uncheck("[data-modulo='postventa']"); p.wait_for_timeout(40)
            print("postventa en menú:", p.is_visible(".pestana[data-ir='postventa']"))
            p.evaluate("ir('postventa')"); print("ir a módulo apagado ->", p.evaluate("actual"))
            p.check("[data-modulo='postventa']") if p.query_selector("[data-modulo='postventa']") else None
        # vacío
        p.evaluate("ir('panel')")
        p.click("[data-accion='empezar']"); p.click("[data-dlg=si]"); p.wait_for_timeout(200)
        recorrer(p, nombre + "/vacio")
        p.screenshot(path=f"/tmp/sam-ref-{nombre}.png", full_page=False)
        p.close()
    # capturas
    p = b.new_page(viewport={"width": 1366, "height": 900}); p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(400)
    for m in ["panel", "obras", "planificacion", "presupuestos", "tesoreria", "ajustes"]:
        p.evaluate(f"ir('{m}')"); p.wait_for_timeout(80); p.screenshot(path=f"/tmp/sam-ref-{m}.png", full_page=True)
    p.evaluate("obraSel=D.obras[0].id; obraTab='partidas'; ir('obras')"); p.screenshot(path="/tmp/sam-ref-partidas.png", full_page=True)
    b.close()
print("\n".join(sorted(set(errores))) or "SIN ERRORES")
