from playwright.sync_api import sync_playwright
URL="http://localhost:8771/vista-previa/prueba-reformas.html"
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":1280,"height":900})
    p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(400)
    lst=[(m,f"ir('{m}')") for m in p.evaluate("Object.keys(MOD)")]
    oid=p.evaluate("D.obras[0].id")
    lst+=[(f"obra-{t}",f"obraSel='{oid}';obraTab='{t}';ir('obras')") for t in ["resumen","partidas","costes","extras","cobros","datos"]]
    lst+=[("presu-ed","presuSel=D.presupuestos[0].id;presuVista='lista';ir('presupuestos')"),("presu-banco","presuSel=null;presuVista='banco';ir('presupuestos')")]
    for t in ["empresa","modulos","estructura","clientes","proveedores"]: lst.append((f"aj-{t}",f"ajTab='{t}';ir('ajustes')"))
    for n,js in lst:
        p.evaluate(js); p.wait_for_timeout(80)
        r=p.evaluate("""()=>[...document.querySelectorAll('#contenido .scroll, #contenido .caja')].filter(e=>e.scrollWidth>e.clientWidth+4).map(e=>(e.closest('.caja')?.querySelector('.caja-tit')?.textContent||'?')+': '+e.clientWidth+'→'+e.scrollWidth)""")
        if r: print(n, r)
    b.close()
