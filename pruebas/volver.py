from playwright.sync_api import sync_playwright
F=[];E=[]
def ok(c,m):
    if not c: F.append(m)
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":1280,"height":800})
    p.on("pageerror", lambda e: E.append(str(e)))
    p.goto("http://localhost:8771/vista-previa/prueba-reformas.html"); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(400)
    bar=lambda: (p.inner_text(".volver-barra") if p.query_selector("#contenido .volver-barra") else "")
    # 1 panel -> obra (link) -> volver
    p.evaluate("window.scrollTo(0,700)"); p.wait_for_timeout(100)
    p.click('#contenido [data-accion="abrir-obra"] >> nth=0'); p.wait_for_timeout(250)
    ok("Volver a Cuadro de mando" in bar(), "1 barra: "+bar())
    p.click('#contenido [data-accion="obra-tab"][data-v="datos"]'); p.wait_for_timeout(150)
    ok("Cuadro de mando" in bar(), "tab mantiene barra")
    p.click('#contenido [data-accion="nav-atras"]'); p.wait_for_timeout(250)
    ok(p.evaluate("actual")=="panel" and bar()=="", "vuelve a panel")
    ok(abs(p.evaluate("window.scrollY")-700)<80, "scroll restaurado %s"%p.evaluate("window.scrollY"))
    # 2 cadena: panel -> aviso ver (data-ir) -> ficha -> volver x2
    p.evaluate("window.scrollTo(0,0)")
    p.click('#contenido [data-ir="ajustes"], #contenido .av-tit [data-ir] >> nth=0'); p.wait_for_timeout(250)
    m1=p.evaluate("actual"); ok(bool(bar()), "2 sin barra en "+m1)
    p.fill("#buscar-global","far"); p.wait_for_timeout(150); p.click('#busc-res [data-busc^="cliente"]'); p.wait_for_timeout(250)
    ok(p.evaluate("actual")=="ficha" and m1 in p.evaluate("HIST.at(-1).actual"), "busc->ficha")
    info=bar()
    p.click('#contenido [data-accion="ficha-volver"]'); p.wait_for_timeout(250)
    ok(p.evaluate("actual")==m1, "ficha volver -> "+p.evaluate("actual"))
    p.click('#contenido [data-accion="nav-atras"]'); p.wait_for_timeout(250)
    ok(p.evaluate("actual")=="panel" and p.evaluate("HIST.length")==0, "cadena vuelve a panel")
    # 3 menú lateral borra historial
    p.click('#contenido [data-accion="abrir-obra"] >> nth=0'); p.wait_for_timeout(200)
    p.click('#nav [data-ir="compras"]'); p.wait_for_timeout(200); ok(bar()=="" and p.evaluate("HIST.length")==0, "menú borra")
    # 4 presupuestos lista->detalle->todos (no acumula)
    p.click('#nav [data-ir="presupuestos"]'); p.wait_for_timeout(150)
    p.click('#contenido [data-accion="presu-abrir"] >> nth=0'); p.wait_for_timeout(150)
    ok("Presupuestos" in bar(), "presu barra "+bar())
    p.click('#contenido [data-accion="presu-volver"]'); p.wait_for_timeout(150); ok(p.evaluate("HIST.length")==0, "presu-volver pop")
    # 5 flotante
    p.click('#contenido [data-accion="presu-abrir"] >> nth=0'); p.wait_for_timeout(150)
    p.evaluate("window.scrollTo(0,1500)"); p.wait_for_timeout(150); ok(p.is_visible("#volver-flot"), "flotante no aparece")
    p.screenshot(path="/tmp/sam-flot.png")
    p.click("#volver-flot"); p.wait_for_timeout(200); ok(p.evaluate("presuSel") is None, "flotante no vuelve")
    ok(not p.is_visible("#volver-flot"), "flotante sigue")
    print("info:",info); print("FALLOS",F); print("ERR",E)
