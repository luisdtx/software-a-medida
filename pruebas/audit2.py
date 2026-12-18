from playwright.sync_api import sync_playwright
URL="http://localhost:8771/vista-previa/prueba-reformas.html"
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":1366,"height":900})
    errs=[]; p.on("pageerror", lambda e: errs.append(str(e)))
    p.on("dialog", lambda d: (errs.append("nativo: "+d.message), d.dismiss()))
    p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(400)
    sinefecto=[]; dialogos=[]
    estado="()=>JSON.stringify(D).length+'|'+document.querySelector('#contenido').innerHTML.length+'|'+actual+'|'+location.hash"
    def prueba(setup, etq):
        p.evaluate(setup); p.wait_for_timeout(40)
        acciones=p.eval_on_selector_all("#contenido [data-accion]","els=>[...new Set(els.filter(e=>e.offsetParent!==null).map(e=>e.dataset.accion+'|'+(e.dataset.id||e.dataset.v||'')))]")
        vistas=set()
        for av in acciones:
            a,v=av.split('|',1)
            if a in ("imprimir","exportar","empezar") or a in vistas: continue
            vistas.add(a)
            p.evaluate(setup); p.wait_for_timeout(30)
            sel=f'#contenido [data-accion="{a}"]'+(f'[data-id="{v}"]' if v and p.query_selector(f'#contenido [data-accion="{a}"][data-id="{v}"]') else (f'[data-v="{v}"]' if v else ''))
            el=p.query_selector(sel)
            if not el or not el.is_visible(): continue
            antes=p.evaluate(estado)
            try: el.click(timeout=3000)
            except Exception as ex: sinefecto.append(f"{etq}: {a} (no se puede pulsar)"); continue
            p.wait_for_timeout(80)
            if p.query_selector(".dlg"):
                txt=p.inner_text(".dlg-txt"); dialogos.append(f"{etq}: {a} → «{txt[:70]}»")
                if p.query_selector(".dlg-in"): p.fill(".dlg-in","Prueba")
                p.click("[data-dlg=si]"); p.wait_for_timeout(80)
                if p.query_selector(".dlg"): p.click("[data-dlg=si]"); p.wait_for_timeout(50)
                continue
            if p.evaluate(estado)==antes: sinefecto.append(f"{etq}: {a}")
    mods=p.evaluate("Object.keys(MOD)")
    for m in mods: prueba(f"ir('{m}')", m)
    oid=p.evaluate("D.obras[0].id")
    for t in ["resumen","partidas","costes","extras","cobros","datos"]: prueba(f"obraSel='{oid}';obraTab='{t}';ir('obras')", f"obra/{t}")
    pid=p.evaluate("D.presupuestos[0].id"); prueba(f"presuSel='{pid}';presuVista='lista';ir('presupuestos')","presu")
    print("SIN EFECTO VISIBLE:", *sinefecto, sep="\n  ")
    print("DIÁLOGOS:", *dialogos, sep="\n  ")
    print("ERRORES:", errs)
    b.close()
