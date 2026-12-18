from playwright.sync_api import sync_playwright
URL="http://localhost:8771/vista-previa/prueba-reformas.html"
J=[("ped","ir('pedidos')"),("comp","pedTab='comparativos';ir('pedidos')"),("compr","pedTab='comprometido';ir('pedidos')"),
   ("sub","ir('subcontratas');subSel=D.subcontratos[3].id;subCert={fecha:hoy(),doc:'',importe:'',iva:'0'};pintar()"),
   ("banco","pedTab='pedidos';presuVista='banco';ir('presupuestos')"),("plan","presuVista='lista';ir('planificacion')"),("teso","ir('tesoreria')"),
   ("med","presuSel=D.presupuestos[0].id;ir('presupuestos');medSel={col:'presupuestos',id:D.presupuestos[0].id,linea:D.presupuestos[0].lineas.find(l=>l.mediciones).id};pintar()")]
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={"width":1300,"height":900})
    p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(500)
    for n,js in J:
        p.evaluate(js); p.wait_for_timeout(300)
        p.screenshot(path=f"/tmp/sam-s2-{n}.png", full_page=True)
