from playwright.sync_api import sync_playwright
URL="http://localhost:8771/vista-previa/prueba-reformas.html"
fallos=[]
def ok(c, msg): 
    if not c: fallos.append(msg)
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":1280,"height":900})
    errs=[]; p.on("pageerror", lambda e: errs.append(str(e))); p.on("dialog", lambda d: (errs.append("nativo "+d.message), d.accept()))
    p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(400)
    acc=lambda a: (p.click(f'#contenido [data-accion="{a}"] >> nth=0'), p.wait_for_timeout(120))
    si=lambda: (p.click("[data-dlg=si]"), p.wait_for_timeout(120))
    p.click('[data-accion="empezar"]'); si()
    ok(p.evaluate("D.obras.length")==0, "empezar no vacía")
    # Ajustes: empresa y cliente
    p.fill('[data-b="ajustes::negocio"]', "Reformas Prueba"); p.keyboard.press("Tab")
    p.click('[data-accion="aj-tab"][data-v="clientes"]'); acc("cli-nuevo")
    p.fill('[data-b^="clientes:"][data-b$=":nombre"]', "Cliente Uno"); p.keyboard.press("Tab")
    ok(p.evaluate("D.clientes[0]?.nombre")=="Cliente Uno", "cliente no guardado")
    # Personal
    p.evaluate("ir('personal')"); acc("trab-nuevo")
    p.fill('[data-b$=":nombre"] >> nth=0', "Pepe Obrero"); p.fill('[data-b$=":costeHora"] >> nth=0', "22"); p.keyboard.press("Tab"); p.wait_for_timeout(100)
    ok(p.evaluate("D.trabajadores[0]?.nombre")=="Pepe Obrero", "trabajador no guardado")
    # Obra nueva
    p.evaluate("ir('obras')"); acc("obra-nueva")
    ok(p.evaluate("D.obras.length")==1, "obra nueva no creada"); 
    p.evaluate("obraTab='datos';pintar()")
    p.fill('[data-b$=":nombre"] >> nth=0', "Obra de prueba"); p.keyboard.press("Tab")
    p.select_option('select[data-b$=":cliente"]', label="Cliente Uno"); p.wait_for_timeout(100)
    p.click('[data-accion="obra-cliente-nuevo"]'); p.fill(".dlg-in","Cliente Dos"); si()
    ok(p.evaluate("nomCli(D.obras[0].cliente)")=="Cliente Dos", "cliente nuevo desde obra no asignado")
    p.click('[data-accion="obra-tab"][data-v="partidas"]'); p.wait_for_timeout(100)
    p.select_option('select[data-ui="cap-nuevo"]', label="Albañilería"); p.wait_for_timeout(150)
    ok(p.evaluate("D.obras[0].capitulos.length")>=1, "capítulo no añadido")
    p.fill('[data-b$=":med"] >> nth=0', "10"); p.keyboard.press("Tab"); p.wait_for_timeout(80)
    p.fill('[data-b$=":pv"] >> nth=0', "50"); p.keyboard.press("Tab"); p.wait_for_timeout(80)
    p.fill('[data-b$=":mo"] >> nth=0', "20"); p.keyboard.press("Tab"); p.wait_for_timeout(80)
    p.fill('[data-b$=":av"] >> nth=0', "40"); p.keyboard.press("Tab"); p.wait_for_timeout(80)
    ok(p.evaluate("Math.round(calcObra(D.obras[0]).venta)")==500, "venta partida mal: %s"%p.evaluate("calcObra(D.obras[0]).venta"))
    p.click('[data-accion="cap-100"]'); p.wait_for_timeout(100)
    ok(p.evaluate("D.obras[0].partidas[0].av")==100, "capítulo terminado no pone 100")
    # estado en curso
    p.evaluate("D.obras[0].estado='curso';guardar()")
    # Compras: pendiente y pagada
    p.evaluate("ir('compras')")
    p.fill('[data-cs="importe"]', "100"); p.fill('[data-cs="concepto"]', "Cemento")
    p.click('[data-accion="prov-nuevo"]'); p.fill(".dlg-in","Almacén Uno"); si()
    ok(p.evaluate("nomProv(compra.proveedor)")=="Almacén Uno", "proveedor nuevo no elegido")
    p.fill('[data-cs="importe"]', "100"); acc("compra-guardar")
    ok(p.evaluate("D.costes.length")==1, "compra no apuntada")
    ok("Cemento" in p.inner_text('#contenido .caja:has(.caja-tit:text-matches("^Pagos pendientes"))'), "compra no sale en pagos pendientes")
    p.fill('[data-cs="importe"]', "50"); p.fill('[data-cs="concepto"]', "Arena"); p.check('[data-cs="pagada"]'); p.wait_for_timeout(100); acc("compra-guardar")
    ok(p.evaluate("!!D.costes.find(c=>c.concepto=='Arena').pagado"), "compra pagada no marcada")
    ok("Arena" not in p.inner_text('#contenido .caja:has(.caja-tit:text-matches("^Pagos pendientes"))'), "compra pagada sale en pendientes")
    p.click('#contenido .caja:has(.caja-tit:text-matches("^Pagos pendientes")) [data-accion="compra-pagada"]'); p.wait_for_timeout(100)
    ok(p.evaluate("D.costes.every(c=>c.pagado)"), "marcar pagado no funciona")
    # Partes
    p.evaluate("ir('partes')"); p.check('[data-ptt]'); acc("parte-guardar")
    ok(p.evaluate("D.partes.length")==1, "parte no apuntado: %s"%p.evaluate("D.partes.length"))
    # Maquinaria
    p.evaluate("ir('maquinaria')"); acc("maq-nueva"); p.fill('[data-b^="maquinas:"][data-b$=":nombre"]',"Furgo"); p.keyboard.press("Tab")
    p.fill('[data-b$=":costeHora"] >> nth=0',"10"); p.keyboard.press("Tab"); p.wait_for_timeout(100)
    p.select_option('[data-uso="maquina"]', index=0) if p.query_selector('[data-uso="maquina"]') else None
    if p.query_selector('[data-uso="horas"]'): p.fill('[data-uso="horas"]',"3"); p.keyboard.press("Tab")
    acc("uso-guardar"); 
    if p.query_selector(".dlg"): fallos.append("uso: "+p.inner_text(".dlg-txt")); si()
    ok(p.evaluate("D.usos.length")==1, "uso de máquina no apuntado")
    # Subcontrata
    p.evaluate("ir('subcontratas')"); acc("sub-nueva"); p.click('[data-accion="sub-prov-nuevo"]'); p.fill(".dlg-in","Sub Uno"); si()
    ok(p.evaluate("nomProv(D.subcontratos[0].proveedor)")=="Sub Uno", "subcontrata no asignada")
    # Presupuesto → obra
    p.evaluate("ir('presupuestos')"); acc("presu-nuevo"); acc("linea-nueva")
    p.fill('[data-b*=":lineas:"][data-b$=":med"]',"5"); p.keyboard.press("Tab"); p.fill('[data-b*=":lineas:"][data-b$=":mo"]',"30"); p.keyboard.press("Tab"); p.wait_for_timeout(100)
    ok(p.evaluate("calcPresu(D.presupuestos[0]).base")>150, "presupuesto no calcula")
    p.select_option('select[data-b$=":estado"] >> nth=0', "aceptado"); p.wait_for_timeout(120); acc("presu-obra")
    ok(p.evaluate("D.obras.length")==2, "presupuesto no convertido en obra")
    # Certificación / cobro
    p.evaluate("obraSel=D.obras[0].id;obraTab='cobros';ir('obras')"); acc("fac-nueva"); p.fill('[data-b^="facturas:"][data-b$=":importe"]',"200"); p.keyboard.press("Tab"); p.wait_for_timeout(100)
    acc("fac-cobrar"); ok(p.evaluate("!!D.facturas[0].cobrado"), "cobro no marcado")
    # Extras
    p.evaluate("obraTab='extras';pintar()"); acc("extra-nuevo"); ok(p.evaluate("D.extras.length")==1, "extra no creado")
    # Postventa
    p.evaluate("ir('postventa')"); p.click('[data-accion="cal-tab"][data-v="garantias"]'); p.wait_for_timeout(120); acc("inc-nueva"); ok(p.evaluate("D.incidencias.length")==1, "incidencia no creada")
    # Planificación
    p.evaluate("ir('planificacion')"); p.click(".g-fila:not(.g-cab) .g-obra >> nth=0"); p.wait_for_timeout(300); acc("fase-nueva")
    ok(p.evaluate("(obraP(planObra).fases||[]).length")==1, "fase no creada")
    # recorrer todo
    for m in p.evaluate("Object.keys(MOD)"): p.evaluate(f"ir('{m}')"); p.wait_for_timeout(40)
    t=p.evaluate("document.body.innerText")
    for mal in ["undefined","NaN","[object"]: ok(mal not in t, "texto "+mal)
    print("datos:", p.evaluate("JSON.stringify(D).length"))
    b.close()
print("FALLOS:", fallos or "ninguno"); print("ERRORES:", errs)
