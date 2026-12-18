from playwright.sync_api import sync_playwright
URL="http://localhost:8771/vista-previa/prueba-reformas.html"
F=[]; I=[]
def ok(c,m):
    if not c: F.append(m)
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":1280,"height":900})
    E=[]; p.on("pageerror", lambda e: E.append(str(e))); p.on("dialog", lambda d: (E.append("nativo "+d.message), d.accept()))
    p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(500)
    acc=lambda a,n=0: (p.click(f'#contenido [data-accion="{a}"] >> nth={n}'), p.wait_for_timeout(150))
    si=lambda: (p.click("[data-dlg=si]"), p.wait_for_timeout(150))
    txt=lambda: p.inner_text("#contenido")
    # Pedidos
    p.evaluate("ir('pedidos')"); p.wait_for_timeout(200); ok("¿Qué tengo pedido" in txt(), "pedidos no")
    n=p.evaluate("D.pedidos.length")
    p.select_option('[data-pn="obra"]', index=1); p.wait_for_timeout(150)
    p.select_option('[data-pn="proveedor"]', index=1); p.wait_for_timeout(150)
    p.fill('[data-pn="desc"]',"Ladrillo hueco doble"); p.fill('[data-pn="importe"]',"850")
    acc("ped-guardar"); ok(p.evaluate("D.pedidos.length")==n+1, "pedido no creado")
    nc=p.evaluate("D.costes.length"); acc("ped-factura"); p.fill(".dlg-in","900"); si()
    ok(p.evaluate("D.costes.length")==nc+1, "factura no crea coste")
    if p.query_selector(".dlg-fondo"): I.append("aviso factura: "+p.inner_text(".dlg-fondo")[:80]); si()
    ok(p.evaluate("D.pedidos.some(x=>x.estado==='facturado')"), "pedido no facturado")
    acc("ped-imprimir"); ok(p.query_selector("#hoja-pedido") is not None, "hoja pedido")
    p.click('[data-accion="ped-tab"][data-v="comparativos"]'); p.wait_for_timeout(150); ok("¿A quién le compro?" in txt(), "comparativos no")
    ns=p.evaluate("D.subcontratos.length"); acc("comp-adjudicar"); si()
    ok(p.evaluate("D.subcontratos.length")==ns+1, "adjudicar sub no crea contrato")
    acc("comp-nuevo"); ok(p.evaluate("D.comparativos.length")==3, "comp nuevo")
    p.click('[data-accion="ped-tab"][data-v="comprometido"]'); p.wait_for_timeout(150); ok("Comprometido por obra" in txt(), "comprometido no")
    # Obra resumen comprometido
    p.evaluate("obraSel=D.obras[3].id;obraTab='resumen';ir('obras')"); p.wait_for_timeout(150); ok("Lo que ya tienes comprometido" in txt(), "obra sin comprometido")
    # Subcontratas
    p.evaluate("ir('subcontratas')"); p.wait_for_timeout(150); ok("Su parte de la obra" in txt(), "subs col")
    acc("sub-abrir", 3); ok(p.query_selector("#sub-contrato") is not None, "contrato no abre")
    I.append("contrato: "+p.inner_text("#sub-contrato .caja-frase")[:160])
    nc=p.evaluate("D.costes.length"); p.fill('[data-subcert="importe"]',"99999"); acc("sub-cert")
    ok(p.query_selector(".dlg-fondo") is not None, "no avisa exceso"); si(); ok(p.evaluate("D.costes.length")==nc+1, "cert no creada")
    acc("sub-linea-nueva"); acc("sub-amp-nueva"); acc("sub-cerrar")
    # Banco
    p.evaluate("ir('presupuestos');presuVista='banco';pintar()"); p.wait_for_timeout(150); ok("Subir precios en bloque" in txt(), "banco subida")
    m0=p.evaluate("num(D.precios[0].mat)"); p.fill('[data-subida="mat"]',"10"); acc("precios-subir"); si()
    if p.query_selector(".dlg-fondo"): si()
    m1=p.evaluate("num(D.precios[0].mat)"); ok(m0==0 or abs(m1-m0*1.1)<0.02, f"subida mal {m0}->{m1}")
    p.click('[data-accion="banco-filtro"][data-v="viejos"]'); p.wait_for_timeout(100)
    # Mediciones in presupuesto
    p.evaluate("presuVista='lista';presuSel=D.presupuestos[0].id;pintar()"); p.wait_for_timeout(150)
    acc("med-abrir"); ok(p.query_selector("#med-editor") is not None, "med editor no")
    l=p.evaluate("lineaMed().med"); p.click('#contenido [data-accion="med-nueva"]'); p.wait_for_timeout(150)
    ins=p.query_selector_all('#med-editor [data-med$=":l"]'); ins[-1].fill("4"); ins[-1].press("Tab"); p.wait_for_timeout(100)
    ins=p.query_selector_all('#med-editor [data-med$=":a"]'); ins[-1].fill("2,5"); ins[-1].press("Tab"); p.wait_for_timeout(150)
    l2=p.evaluate("lineaMed().med"); ok(abs(l2-(l+10))<0.02, f"medición total {l}->{l2}")
    p.click('#contenido [data-accion="med-cerrar"]'); p.wait_for_timeout(100)
    # Obra partidas medir
    p.evaluate("obraSel=D.obras[1].id;obraTab='partidas';ir('obras')"); p.wait_for_timeout(150); ok("Medido (2)" in txt(), "obra partida medida no sale")
    # Planificación
    p.evaluate("ir('planificacion')"); p.wait_for_timeout(150); ok("Las próximas 4 semanas" in txt() and "Vacaciones, bajas" in txt(), "plan fase2")
    acc("cuad-semana"); p.wait_for_timeout(100)
    I.append("semana: "+p.inner_text("#cuadrante .caja-tit") if p.query_selector("#cuadrante .caja-tit") else "")
    p.click('#contenido [data-accion="cuad-semana"][data-v="1"]'); p.wait_for_timeout(100); p.click('#contenido [data-accion="cuad-semana"][data-v="1"]'); p.wait_for_timeout(100)
    acc("cuad-copiar"); sel=p.query_selector('#cuadrante select[data-cuad]'); 
    if sel: sel.select_option(index=1); p.wait_for_timeout(100)
    ok(len(p.evaluate("Object.keys(D.semanas)"))>=4, "semanas")
    na=p.evaluate("D.ausencias.length"); acc("aus-nueva"); ok(p.evaluate("D.ausencias.length")==na+1, "ausencia")
    # Tesorería
    p.evaluate("ir('tesoreria')"); p.wait_for_timeout(150); ok("Pólizas de crédito" in txt() and "libres en la póliza" in txt(), "polizas")
    acc("poliza-nueva"); ok(p.evaluate("D.polizas.length")==2, "poliza nueva")
    # Ajustes módulos: perfil pequeña quita pedidos y mediciones
    p.evaluate("ir('ajustes');ajTab='modulos';pintar()"); p.wait_for_timeout(150)
    p.click('[data-accion="perfil"][data-v="pequena"]'); si()
    ok(not p.evaluate("activo('pedidos')") and not p.evaluate("activo('mediciones')"), "perfil pequeña")
    p.evaluate("obraSel=D.obras[1].id;obraTab='partidas';ir('obras')"); p.wait_for_timeout(150); ok("Medir" not in txt(), "medir visible sin módulo")
    # empty company
    p.evaluate("D=vacio();REINICIAR.forEach(f=>f());")
    for m in ["pedidos","subcontratas","planificacion","tesoreria","presupuestos","panel"]:
        p.evaluate(f"ir('{m}')"); p.wait_for_timeout(80)
    p.evaluate("pedTab='comparativos';ir('pedidos')"); p.evaluate("pedTab='comprometido';pintar()"); p.evaluate("presuVista='banco';ir('presupuestos')")
    print("ERR", E); print("FALLOS", F)
    for i in I: print("·", i)
