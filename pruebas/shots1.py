from playwright.sync_api import sync_playwright
URL="http://localhost:8771/vista-previa/prueba-reformas.html"
J=[("panel","ir('panel')"),("obra-resumen","obraSel=D.obras[3].id;obraTab='resumen';ir('obras')"),("obra-partidas","obraSel=D.obras[2].id;obraTab='partidas';ir('obras');setTimeout(()=>document.querySelector('#contenido .caja:last-of-type')?.scrollIntoView(),0)"),
   ("obra-rv","obraSel=D.obras[2].id;obraTab='cobros';ir('obras');rvSel=certsDe(D.obras[2]).at(-1).id;pintar()"),("obra-datos","obraSel=D.obras[1].id;obraTab='datos';ir('obras')"),
   ("ficha","abrirFicha('cliente',D.obras[1].cliente)"),("personal","ir('personal')"),("plan","ir('planificacion')"),("calidad","ir('postventa')"),("presus","ir('presupuestos')"),("aj-listas","ir('ajustes');ajTab='listas';pintar()"),("aj-panel","ir('ajustes');ajTab='panel';pintar()"),("aj-empresa","ir('ajustes');ajTab='empresa';pintar()")]
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":1300,"height":900})
    p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(500)
    for n,js in J:
        p.evaluate(js); p.wait_for_timeout(300)
        p.screenshot(path=f"/tmp/sam-s1-{n}.png", full_page=True)
    p.set_viewport_size({"width":390,"height":800}); p.evaluate("ir('panel')"); p.wait_for_timeout(300); p.screenshot(path="/tmp/sam-s1-movil.png")
    p.fill("#buscar-global","far"); p.wait_for_timeout(200); p.screenshot(path="/tmp/sam-s1-movil-busc.png")
