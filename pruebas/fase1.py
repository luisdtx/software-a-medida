from playwright.sync_api import sync_playwright
URL="http://localhost:8771/vista-previa/prueba-reformas.html"
fallos=[]; info=[]
def ok(c, msg):
    if not c: fallos.append(msg)
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":1280,"height":900})
    errs=[]; p.on("pageerror", lambda e: errs.append(str(e))); p.on("dialog", lambda d: (errs.append("nativo "+d.message), d.accept()))
    p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(500)
    acc=lambda a: (p.click(f'#contenido [data-accion="{a}"] >> nth=0'), p.wait_for_timeout(150))
    si=lambda: (p.click("[data-dlg=si]"), p.wait_for_timeout(150))
    txt=lambda: p.inner_text("#contenido")
    # Panel KPIs
    k=p.eval_on_selector_all(".kpis .kpi", "xs=>xs.length"); ok(k==8, f"panel kpis {k}")
    info.append("KPIs: "+" | ".join(p.eval_on_selector_all(".kpis .kpi", "xs=>xs.map(x=>x.innerText.replace(/\\n/g,' / '))")))
    info.append("avisos: "+" || ".join(p.evaluate("avisos().slice(0,40).map(a=>a.nivel+': '+a.titulo)")))
    # Obra 0 caja, informe, rv
    p.evaluate("obraSel=D.obras[0].id;obraTab='resumen';ir('obras')"); p.wait_for_timeout(200)
    ok("financiando" in txt() or "va por delante" in txt(), "caja obra no sale")
    info.append("caja obras: "+str(p.evaluate("D.obras.map(o=>[o.nombre.slice(0,25),Math.round(cajaObra(o).saldo)])")))
    ok(p.query_selector("#informe-obra") is not None, "informe obra no está")
    p.click('[data-accion="obra-tab"][data-v="partidas"]'); p.wait_for_timeout(150)
    ok("Historial del avance" in txt(), "historial no")
    n0=p.evaluate("D.obras[0].avances.length"); acc("avance-guardar"); si()
    ok(p.evaluate("D.obras[0].avances.length")in(n0,n0+1), "avance guardar")
    p.click('[data-accion="obra-tab"][data-v="cobros"]'); p.wait_for_timeout(150)
    acc("rv-hoy"); ok(p.query_selector("#rv-doc") is not None, "rv hoy no sale")
    rv=p.inner_text("#rv-doc"); info.append("RV hoy: "+rv[-400:].replace("\n"," / "))
    p.evaluate("obraSel=D.obras.find(o=>o.cobro==='certificaciones').id;obraTab='cobros';pintar()"); p.wait_for_timeout(150)
    b2=p.query_selector('#contenido [data-accion="rv-ver"]')
    if b2: b2.click(); p.wait_for_timeout(150); info.append("RV cert: "+p.inner_text("#rv-doc")[-300:].replace("\n"," / "))
    else: fallos.append("sin botón rv-ver en cobros")
    if p.query_selector('#contenido [data-accion="fac-certificar"]'):
        nf=p.evaluate("D.facturas.length"); acc("fac-certificar")
        if p.query_selector("[data-dlg=si]"): si()
        ok(p.evaluate("D.facturas.length")==nf+1, "certificar no crea"); ok(p.evaluate("!!D.facturas.at(-1).avance"), "cert sin avance")
        ok(p.query_selector("#rv-doc") is not None, "tras certificar no se ve RV")
    # Datos: docs
    p.click('[data-accion="obra-tab"][data-v="datos"]'); p.wait_for_timeout(150)
    ok("Documentos de la obra" in txt(), "docs obra no")
    c=p.query_selector('[data-docobra$=":licencia:ok"]'); 
    if c: 
        was=c.is_checked(); c.click(); p.wait_for_timeout(150); ok(p.evaluate("docEst(obraP(obraSel),'licencia').ok")!=was, "doc no cambia")
    else: fallos.append("sin checkbox licencia")
    ok(p.query_selector('select[data-b$=":iva"]') is not None, "obra sin IVA")
    # Ficha cliente
    p.click('#contenido a.enlace-ficha, #contenido [data-ficha] >> nth=0') if p.query_selector('#contenido [data-ficha]') else None
    p.evaluate("abrirFicha('cliente', D.obras[0].cliente)"); p.wait_for_timeout(200)
    ok("¿Cuánto me juego" in txt(), "ficha cliente no")
    # cliente con vencidas
    cid=p.evaluate("(D.clientes.find(c=>riesgoCliente(c.id).vencido>0)||{}).id")
    if cid:
        p.evaluate(f"abrirFicha('cliente','{cid}')"); p.wait_for_timeout(200); acc("carta-ver"); ok(p.query_selector("#carta-doc") is not None, "carta no")
        acc("ficha-volver")
    else: info.append("ningún cliente con vencidas")
    pid=p.evaluate("D.proveedores[0].id"); p.evaluate(f"abrirFicha('proveedor','{pid}')"); p.wait_for_timeout(200); ok("¿Cuánto le compro" in txt(), "ficha prov no")
    # Buscador
    p.fill("#buscar-global","del"); p.wait_for_timeout(200)
    ok(p.is_visible("#busc-res"), "buscador no muestra"); n=p.eval_on_selector_all("#busc-res [data-busc]","x=>x.length"); info.append(f"busc 'del': {n}")
    p.click("#busc-res [data-busc] >> nth=0"); p.wait_for_timeout(200); info.append("busc fue a: "+p.evaluate("actual"))
    # Compras IVA
    p.evaluate("ir('compras')"); p.wait_for_timeout(150)
    ok(p.query_selector('select[data-cs="iva"]') is not None, "compra sin iva")
    p.select_option('select[data-cs="iva"]', "0"); p.fill('[data-cs="importe"]', "1000"); p.keyboard.press("Tab")
    acc("compra-guardar"); 
    if p.query_selector("[data-dlg=si]"): si()
    ok(p.evaluate("ivaDe(D.costes.at(-1))")==0, "iva compra no 0: %s"%p.evaluate("D.costes.at(-1).iva"))
    # Personal coste hora
    p.evaluate("ir('personal')"); p.wait_for_timeout(150); ok("de verdad la hora" in txt(), "coste hora no")
    info.append("coste hora: "+str(p.evaluate("(c=>[c.teorico,c.real,c.conEstructura,c.pct].map(x=>Math.round(x*100)/100))(costeHoraEmpresa())")))
    # Planificación carga
    p.evaluate("ir('planificacion')"); p.wait_for_timeout(150); ok("Carga de trabajo" in txt(), "carga no")
    info.append("carga: "+str(p.evaluate("cargaTrabajo(12).semanas.map(s=>Math.round(s.contratado)+'+'+Math.round(s.probable))"))+" cap "+str(p.evaluate("Math.round(cargaTrabajo().cap)")))
    # Presupuestos
    p.evaluate("ir('presupuestos')"); p.wait_for_timeout(150); ok("De dónde vienen" in txt(), "origen no")
    p.click('#contenido [data-accion="presu-abrir"] >> nth=0'); p.wait_for_timeout(150)
    ok(p.query_selector('select[data-b$=":origen"]') is not None, "presu sin origen")
    p.select_option('select[data-b$=":iva"]', "0"); p.wait_for_timeout(200); ok("inversión del sujeto pasivo" in txt(), "ISP no sale")
    # Calidad
    p.evaluate("ir('postventa')"); p.wait_for_timeout(150); ok("¿Qué me falta para entregar?" in txt(), "calidad no")
    nr=p.evaluate("D.repasos.length"); acc("rep-nuevo"); ok(p.evaluate("D.repasos.length")==nr+1, "repaso nuevo")
    p.click('#contenido [data-repaso] >> nth=0'); p.wait_for_timeout(150)
    acc("acta-ver"); ok(p.query_selector("#acta-doc") is not None, "acta no")
    if p.query_selector('#contenido [data-accion="acta-firmar"]'):
        oid=p.evaluate("actaObra"); acc("acta-firmar"); si(); ok(p.evaluate(f"obraP('{oid}').estado")=="terminada", "acta firmar no termina")
    p.click('[data-accion="cal-tab"][data-v="garantias"]'); p.wait_for_timeout(150); ok("Garantías de cada obra" in txt(), "garantías no")
    # Ajustes
    p.evaluate("ir('ajustes')"); p.click('[data-accion="aj-tab"][data-v="panel"]'); p.wait_for_timeout(150)
    p.click('[data-kpi="repasos"]'); p.wait_for_timeout(150); ok("repasos" in p.evaluate("D.ajustes.panel"), "kpi no añadido")
    p.click('[data-accion="kpi-bajar"] >> nth=0'); p.wait_for_timeout(150); ok(p.evaluate("D.ajustes.panel[1]")=="cartera", "kpi no baja")
    p.click('[data-accion="aj-tab"][data-v="listas"]'); p.wait_for_timeout(150)
    p.fill('[data-lista="origenes"]', "Arquitecto\nWeb\nVecino"); p.keyboard.press("Tab"); p.wait_for_timeout(150)
    ok(p.evaluate("lista('origenes').length")==3, "lista no cambia")
    p.click('[data-accion="campo-nuevo"][data-v="clientes"]'); p.fill(".dlg-in","Referencia"); si()
    ok(any(c["nombre"]=="Referencia" for c in p.evaluate("D.campos.clientes")), "campo propio no")
    p.evaluate("abrirFicha('cliente', D.clientes[0].id)"); p.wait_for_timeout(150); ok("Referencia" in txt(), "campo propio no sale en ficha")
    p.evaluate("ir('ajustes')"); p.wait_for_timeout(150)
    p.click('[data-accion="aj-tab"][data-v="empresa"]'); p.wait_for_timeout(100)
    p.set_input_files('[data-logo]', '/home/claude/software-a-medida/public/marca/icono.svg' ) if False else None
    # Perfil pequeño
    p.click('[data-accion="aj-tab"][data-v="modulos"]'); p.click('[data-accion="perfil"][data-v="pequena"]'); si()
    ok(not p.evaluate("activo('conectar')"), "pequeña no quita conectar")
    # vacío
    p.goto(URL); p.wait_for_timeout(300)
    p.evaluate("D=vacio();REINICIAR.forEach(f=>f());")
    for m in ["panel","obras","presupuestos","planificacion","postventa","personal","compras","ficha","ajustes"]:
        p.evaluate(f"ir('{m}')"); p.wait_for_timeout(80)
    p.evaluate("ajTab='listas';pintar()"); p.evaluate("ajTab='panel';pintar()")
    print("ERRORES:", errs); print("FALLOS:", fallos)
    for i in info: print("·", i[:900])
