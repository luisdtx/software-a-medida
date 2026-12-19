"""Fase 3 del programa de construcción: albaranes con foto, partes desde el móvil, usuarios y permisos,
fotos de obra y extracto del banco.  Uso: python3 pruebas/fase3.py  →  bueno: FALLOS [] y ERR []"""
import json, struct, zlib, re
from playwright.sync_api import sync_playwright
BASE = "http://localhost:8771"
URL = BASE + "/vista-previa/prueba-reformas.html"
WEB = BASE + "/public/prueba/reformas/index.html"
F = []; I = []
def ok(c, m):
    if not c: F.append(m)

def png(w=8, h=8):
    """Una imagen PNG pequeña de verdad (para el campo de foto)"""
    filas = b"".join(b"\x00" + b"\xcc\x88\x44" * w for _ in range(h))
    ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(filas)) + ch(b"IEND", b"")

def abrir(b, ancho=1280, alto=900):
    p = b.new_page(viewport={"width": ancho, "height": alto})
    E = []
    p.on("pageerror", lambda e: E.append(str(e)))
    p.on("dialog", lambda d: (E.append("ventana del navegador: " + d.message), d.accept()))
    return p, E

def servidor(p, estado_extra=None, leer=None, llamadas=None):
    """Simula el servidor de la prueba (estado, guardado y lectura con foto)"""
    st = {"activa": True, "diasRestantes": 5, "fin": "2099-01-01T00:00:00Z", "datos": None, "negocio": "Reformas Prueba", **(estado_extra or {})}
    p.route("**/api/prueba/estado", lambda r: r.fulfill(json=st))
    p.route("**/api/prueba/datos", lambda r: r.fulfill(json={"ok": True, "actualizado": "2026-12-19T10:00:00Z"}))
    def lee(r):
        if llamadas is not None: llamadas.append(json.loads(r.request.post_data))
        status, cuerpo = leer() if callable(leer) else (200, {"ok": True, "resultado": leer or {}})
        r.fulfill(status=status, json=cuerpo)
    p.route("**/api/prueba/leer", lee)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    p, E = abrir(b)
    p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(500)
    acc = lambda a, n=0: (p.click(f'#contenido [data-accion="{a}"] >> nth={n}'), p.wait_for_timeout(150))
    si = lambda: (p.click("[data-dlg=si]"), p.wait_for_timeout(150))
    txt = lambda: p.inner_text("#contenido")

    # ===== 1. Albaranes leídos con foto =====
    p.evaluate("ir('compras')"); p.wait_for_timeout(200)
    ok(p.query_selector('#contenido [data-foto-demo="compra"]') is not None, "compras: no hay botón de foto")
    nc = p.evaluate("D.costes.length")
    p.click('#contenido [data-foto-demo="compra"] >> nth=0'); p.wait_for_timeout(300)
    ok("Leyendo el documento" in txt(), "compras: no enseña que está leyendo")
    p.wait_for_timeout(1400)
    ok(p.query_selector("#contenido .lectura.lect-ok") is not None, "compras: no enseña lo leído")
    ok(p.evaluate("compra.lineas.length") == 4, "compras: no salen las 4 líneas")
    ok(len(p.query_selector_all("#contenido .lin-fila")) == 4, "compras: la tabla de líneas no tiene 4 filas")
    ok(p.evaluate("!!compra.obra && !!obraP(compra.obra)"), "compras: no propone la obra")
    ok(p.evaluate("nomProv(compra.proveedor)").startswith("Materiales Ebro"), "compras: no reconoce el proveedor")
    ok(p.evaluate("compra.lineas.filter(l=>l.cap).length") >= 2, "compras: no propone capítulos")
    I.append("leído: " + p.inner_text("#contenido .lectura")[:160].replace("\n", " "))
    imp = p.query_selector_all('#contenido [data-cl$=":importe"]')[0]; imp.fill("210"); imp.press("Tab"); p.wait_for_timeout(200)
    ok(p.evaluate("compra.lineas[0].importe") == 210, "compras: no cambia el importe de una línea")
    ok("693,80" in p.inner_text("#contenido .lineas-tot"), "compras: el total no se actualiza: " + p.inner_text("#contenido .lineas-tot"))
    p.select_option('#contenido [data-cl$=":iva"] >> nth=3', "10"); p.wait_for_timeout(200)
    acc("compra-guardar")
    ok(p.evaluate("D.costes.length") == nc + 3, f"compras: deberían salir 3 compras (capítulo e IVA): {p.evaluate('D.costes.length') - nc}")
    ok("3 compras" in txt(), "compras: el mensaje no dice que son 3 compras")
    ok(p.query_selector("#contenido .lectura") is None, "compras: el panel de lectura no se cierra al apuntar")
    ok(p.evaluate("D.costes.slice(-3).every(c => c.doc === 'AE-30418')"), "compras: no guarda el número de albarán")
    ok(abs(p.evaluate("sum(D.costes.slice(-3), c => num(c.importe))") - 693.8) < .01, "compras: los importes guardados no suman lo leído")
    ok(p.evaluate("D.costes.slice(-3).some(c => num(c.iva) === 10)"), "compras: no respeta el IVA de cada línea")

    # Proveedor nuevo y obra que no se reconoce
    p.evaluate("lectura={destino:'compra',estado:'leyendo'};aplicarLectura('compra',{proveedor:'Hormigones del Moncayo, S.L.',tipo:'mat',obra_id:'no-existe',lineas:[{descripcion:'HORMIGON HA-25',importe:640,iva:21}]});pintar()"); p.wait_for_timeout(150)
    ok("Nuevo: Hormigones del Moncayo" in txt(), "compras: no ofrece el proveedor nuevo")
    ok("No he reconocido la obra" in txt(), "compras: no avisa de la obra no reconocida")
    acc("compra-guardar"); ok(p.query_selector(".dlg-fondo") is not None and "Elige la obra" in p.inner_text(".dlg-fondo"), "compras: deja apuntar sin obra"); si()
    p.select_option('#contenido [data-cs="obra"]', index=1); p.wait_for_timeout(200)
    npv = p.evaluate("D.proveedores.length"); acc("compra-guardar")
    ok(p.evaluate("D.proveedores.length") == npv + 1 and p.evaluate("D.proveedores.at(-1).nombre") == "Hormigones del Moncayo, S.L.", "compras: no crea el proveedor nuevo")
    ok(p.evaluate("D.costes.at(-1).proveedor === D.proveedores.at(-1).id"), "compras: la compra no lleva el proveedor nuevo")
    # Descartar lo leído
    p.click('#contenido [data-foto-demo="compra"] >> nth=0'); p.wait_for_timeout(1700); acc("compra-descartar")
    ok(p.query_selector("#contenido .lectura") is None and p.evaluate("compra.lineas") is None, "compras: descartar no limpia")

    # Llegó la factura de un pedido, con foto
    p.evaluate("ir('pedidos')"); p.wait_for_timeout(200)
    pid = p.evaluate("D.pedidos.find(x => x.estado !== 'facturado').id")
    ok(p.query_selector(f'#contenido [data-foto-demo="pedido:{pid}"]') is not None, "pedidos: no hay botón de foto en el pedido")
    p.click(f'#contenido [data-foto-demo="pedido:{pid}"]'); p.wait_for_timeout(300)
    ok("Leyendo el documento" in txt(), "pedidos: no enseña que está leyendo")
    p.wait_for_timeout(1400)
    ok(p.evaluate("actual") == "compras", "pedidos: lo leído no se abre en Compras")
    ok(p.evaluate("compra.pedido") == pid, "pedidos: la compra no va ligada al pedido")
    ok("Volver a Pedidos" in txt(), "pedidos: falta el botón Volver")
    ok("Factura del pedido" in txt(), "pedidos: no dice de qué pedido es")
    acc("compra-guardar")
    ok(p.evaluate(f"porId(D.pedidos,'{pid}').estado") == "facturado", "pedidos: el pedido no queda facturado")
    ok("más cara que el pedido" in txt(), "pedidos: no avisa de que la factura viene más cara")
    acc("nav-atras"); ok(p.evaluate("actual") == "pedidos", "pedidos: Volver no lleva a Pedidos")
    # Apuntar a mano: si el proveedor tiene pedidos, se puede ligar
    p.evaluate("ir('compras')"); p.wait_for_timeout(150)
    pv = p.evaluate("D.pedidos.find(x => x.estado !== 'facturado')?.proveedor")
    if pv:
        p.select_option('#contenido [data-cs="proveedor"]', pv); p.wait_for_timeout(200)
        ok(p.query_selector('#contenido [data-cs="pedido"]') is not None, "compras: no ofrece ligar la compra a un pedido")
    # Prueba terminada: sin botones de foto
    p.evaluate("soloLectura=true;pintar()"); p.wait_for_timeout(100)
    ok(p.query_selector("#contenido [data-foto-demo]") is None, "solo lectura: sigue el botón de foto")
    p.evaluate("soloLectura=false;pintar()")
    E1 = list(E)

    # Móvil: lo leído no se sale de la pantalla
    m, Em = abrir(b, 390, 844)
    m.goto(URL); m.evaluate("localStorage.clear()"); m.reload(); m.wait_for_timeout(500)
    m.evaluate("ir('compras')"); m.wait_for_timeout(150); m.click('#contenido [data-foto-demo="compra"] >> nth=0'); m.wait_for_timeout(1700)
    ok(m.evaluate("document.documentElement.scrollWidth") <= 392, f"móvil: la página se sale de ancho ({m.evaluate('document.documentElement.scrollWidth')})")
    m.screenshot(path="/tmp/sam-f3-albaran-movil.png", full_page=False)
    p.evaluate("window.scrollTo(0,0)"); p.screenshot(path="/tmp/sam-f3-albaran.png")
    E1 += Em

    # En la web (modo servidor): la foto va al servidor y se aplica lo que responde
    w, Ew = abrir(b)
    llam = []
    res = {"proveedor": "Saneamientos Aragón", "numero": "SA-77", "fecha": "2026-12-10", "es_factura": True, "vence": "2027-02-08", "tipo": "mat", "obra_id": "",
           "lineas": [{"descripcion": "INODORO SUSPENDIDO", "importe": 180, "iva": 21}, {"descripcion": "PLATO DUCHA 80x120", "importe": 240, "iva": 21}], "total_con_iva": 508.2}
    servidor(w, leer=res, llamadas=llam)
    w.goto(WEB + "?t=" + "a" * 43 + "#compras"); w.wait_for_timeout(800)
    ok(w.evaluate("MODO") == "servidor", "web: no está en modo servidor")
    inp = w.query_selector('#contenido input[data-foto="compra"]')
    ok(inp is not None, "web: falta el campo de foto")
    if inp:
        inp.set_input_files(files=[{"name": "albaran.png", "mimeType": "image/png", "buffer": png()}]); w.wait_for_timeout(1200)
        ok(len(llam) == 1, "web: no llama al servidor para leer")
        if llam:
            ok(llam[0]["tipo"] == "albaran-obra", "web: tipo de documento mal")
            ok(len(llam[0]["imagen"]) > 50 and re.fullmatch(r"[A-Za-z0-9+/]+=*", llam[0]["imagen"]) is not None, "web: la imagen no va en base64")
            ok(len(llam[0]["contexto"]["obras"]) > 0 and "capitulos" in llam[0]["contexto"]["obras"][0], "web: no manda las obras con sus capítulos")
        ok(w.evaluate("compra.lineas?.length") == 2, "web: no aplica lo leído")
        ok(w.evaluate("compra.vence") == "2027-02-08", "web: no coge el vencimiento de la factura")
        ok(w.evaluate("compra.doc") == "SA-77", "web: no coge el número")
    # Límite de lecturas
    w2, Ew2 = abrir(b)
    servidor(w2, leer=lambda: (429, {"error": "maximo"}))
    w2.goto(WEB + "?t=" + "b" * 43 + "#compras"); w2.wait_for_timeout(800)
    i2 = w2.query_selector('#contenido input[data-foto="compra"]')
    if i2:
        i2.set_input_files(files=[{"name": "a.png", "mimeType": "image/png", "buffer": png()}]); w2.wait_for_timeout(1000)
        ok("máximo de lecturas" in w2.inner_text("#contenido"), "web: no explica el límite de lecturas")
    E1 += Ew + Ew2

    # ===== 2. Partes desde el móvil =====
    # Un miércoles (hoy es fin de semana a veces: así siempre hay obra en el cuadrante)
    cx = b.new_context(viewport={"width": 1280, "height": 900})
    cx.clock.set_fixed_time("2026-12-16T10:00:00")
    E2 = []
    def pag(ancho=1280, alto=900):
        q = cx.new_page(); q.set_viewport_size({"width": ancho, "height": alto})
        q.on("pageerror", lambda e: E2.append(str(e)))
        q.on("dialog", lambda d: (E2.append("ventana del navegador: " + d.message), d.accept()))
        return q
    o = pag()
    o.goto(URL); o.evaluate("localStorage.clear()"); o.reload(); o.wait_for_timeout(600)
    ot = lambda: o.inner_text("#contenido")
    oacc = lambda a, n=0: (o.click(f'#contenido [data-accion="{a}"] >> nth={n}'), o.wait_for_timeout(250))
    o.evaluate("ir('personal')"); o.wait_for_timeout(400)
    ok("Partes desde el móvil" in ot(), "móvil: falta la caja en Personal")
    ok("Sin enlace" in ot(), "móvil: no dice quién no tiene enlace")
    tid = o.evaluate("D.trabajadores.filter(t => t.activo !== false && t.enObra !== false)[0].id")
    tnom = o.evaluate(f"trab('{tid}').nombre")
    obra_hoy = o.evaluate(f"semanaCuad(lunesDe(hoy()))['{tid}']?.[diaSem(hoy())] || ''")
    ok(bool(obra_hoy), "móvil: el trabajador de ejemplo no tiene obra hoy en el cuadrante")
    oacc("acc-crear")
    ok(o.query_selector("#enlace-nuevo") is not None, "móvil: no enseña el enlace creado")
    url = o.input_value("#enlace-url")
    ok("parte-reformas.html?t=" in url, "móvil: el enlace no lleva a la pantalla de partes: " + url)
    wa = o.get_attribute("#enlace-nuevo a.btn", "href") or ""
    ok(wa.startswith("https://wa.me/") and "parte-reformas.html" in wa.replace("%2F", "/").replace("%3F", "?"), "móvil: el botón de WhatsApp no lleva el enlace")
    oacc("acc-copiar"); ok(o.inner_text("#enlace-msg").strip() != "", "móvil: copiar no dice nada")
    ok("Activo desde" in ot(), "móvil: la tabla no dice que tiene enlace")
    oacc("acc-cerrar"); ok(o.query_selector("#enlace-nuevo") is None, "móvil: «Hecho» no cierra el enlace")

    # El trabajador abre su enlace en el móvil
    t = pag(390, 844)
    t.goto(url); t.wait_for_timeout(500)
    tt = lambda: t.inner_text("body")
    ok(not t.is_hidden("#app"), "trabajador: no se abre la pantalla de partes")
    ok("Hola, " + tnom.split(" ")[0] in tt(), "trabajador: no saluda por su nombre")
    ok(t.input_value("#obra") == obra_hoy, "trabajador: no propone la obra del cuadrante")
    ok("hoy te toca esta obra" in tt(), "trabajador: no dice que es la obra del cuadrante")
    ok("t=" not in t.url, "trabajador: el enlace se queda en la barra de direcciones")
    caps = t.eval_on_selector_all("#cap option", "os => os.map(o => o.value)")
    ok(len(caps) > 1, "trabajador: no salen los capítulos de la obra")
    if len(caps) > 1: t.select_option("#cap", caps[1])
    t.click('.paso[data-paso="-0.5"]'); t.click('.paso[data-paso="-0.5"]')
    ok(t.input_value("#horas") == "7", "trabajador: los botones de horas no funcionan: " + t.input_value("#horas"))
    t.fill("#nota", "Tabiquería de la planta 1")
    t.click("#enviar"); t.wait_for_timeout(400)
    ok("Enviado: 7 h" in t.inner_text("#msg"), "trabajador: no confirma el envío: " + t.inner_text("#msg"))
    ok("Enviado" in t.inner_text("#lista") and t.query_selector("#lista [data-quitar]") is not None, "trabajador: el parte no sale en su lista como enviado")
    ok(t.input_value("#nota") == "", "trabajador: la nota no se vacía tras enviar")
    ok(t.evaluate("document.documentElement.scrollWidth") <= 392, "trabajador: la pantalla se sale de ancho en el móvil")
    t.screenshot(path="/tmp/sam-f3-parte-movil.png", full_page=True)
    # Validaciones en la pantalla
    t.fill("#horas", "0"); t.click("#enviar"); t.wait_for_timeout(150)
    ok("entre 0,5 y 16" in t.inner_text("#msg"), "trabajador: deja enviar 0 horas")
    t.fill("#horas", "8")
    t.click('[data-dia="otro"]'); t.fill("#fecha", "2026-12-01"); t.dispatch_event("#fecha", "change"); t.click("#enviar"); t.wait_for_timeout(150)
    ok("últimos 7 días" in t.inner_text("#msg"), "trabajador: deja apuntar un día de hace semanas")
    t.click('[data-dia="ayer"]'); ok("Martes" in t.inner_text("#pista-dia"), "trabajador: «Ayer» no pone el martes: " + t.inner_text("#pista-dia"))
    t.click('[data-dia="hoy"]')

    # La oficina lo recibe solo (sin pulsar nada)
    n0 = o.evaluate("D.partes.length")
    o.wait_for_timeout(4600)
    pm = o.evaluate(f"D.partes.filter(p => p.movil && p.trabajador === '{tid}')")
    ok(len(pm) == 1 and pm[0]["horas"] == 7 and pm[0]["nota"] == "Tabiquería de la planta 1" and pm[0]["obra"] == obra_hoy, f"oficina: no llega el parte del móvil: {pm}")
    ok("desde el móvil" in o.inner_text("#guardado"), "oficina: no avisa de que ha llegado un parte: " + o.inner_text("#guardado"))
    ok(o.evaluate("JSON.parse(localStorage.getItem('sam-buzon-local-reformas')||'[]').length") == 0, "oficina: el parte se queda en el buzón")
    o.evaluate("ir('partes')"); o.wait_for_timeout(200)
    ok("Desde su móvil" in ot(), "oficina: Partes de horas no marca los partes del móvil")
    o.evaluate("ir('personal')"); o.wait_for_timeout(300)
    ok("16/12/26" in ot(), "oficina: no enseña el último parte desde el móvil")
    t.reload(); t.wait_for_timeout(400)
    ok("En la oficina" in t.inner_text("#lista") and t.query_selector("#lista [data-quitar]") is None, "trabajador: no ve que la oficina lo ha recibido")

    # Si ya había un parte de ese día y obra (por ejemplo, del cuadrante), manda el del móvil
    o.evaluate(f"D.partes.push({{id:'cuad1', fecha:hoy(), trabajador:'{tid}', obra:'{obra_hoy}', cap:'', horas:8, nota:'Desde el cuadrante'}}); guardar()")
    t.select_option("#cap", ""); t.fill("#horas", "6,5"); t.click("#enviar"); t.wait_for_timeout(300)
    o.evaluate("traerBuzon()"); o.wait_for_timeout(600)
    mismos = o.evaluate(f"D.partes.filter(p => p.fecha === hoy() && p.trabajador === '{tid}' && p.obra === '{obra_hoy}' && !p.cap)")
    ok(len(mismos) == 1 and mismos[0]["horas"] == 6.5 and mismos[0].get("movil"), f"oficina: el parte del móvil no sustituye al del cuadrante: {mismos}")

    # Quitar un parte enviado que la oficina aún no ha recogido (dos toques, sin ventanas del navegador)
    o.evaluate("soloLectura = true")   # la oficina no lo recoge mientras tanto
    t.fill("#horas", "2"); t.fill("#nota", "Para quitar"); t.click("#enviar"); t.wait_for_timeout(300)
    t.click("#lista [data-quitar]"); ok("¿Seguro?" in t.inner_text("#lista"), "trabajador: quitar no pide confirmación")
    t.click("#lista [data-quitar]"); t.wait_for_timeout(300)
    ok("Parte quitado" in t.inner_text("#msg") and "Para quitar" not in t.inner_text("#lista"), "trabajador: no se quita el parte")
    o.evaluate("soloLectura = false")

    # Enlace nuevo: el anterior deja de funcionar; quitar el acceso lo corta
    oacc("acc-crear"); ok(o.query_selector(".dlg-fondo") is not None, "oficina: no avisa de que el enlace anterior deja de valer"); o.click("[data-dlg=si]"); o.wait_for_timeout(300)
    url2 = o.input_value("#enlace-url")
    ok(url2 != url, "oficina: el enlace nuevo es igual que el anterior")
    t.reload(); t.wait_for_timeout(400)
    ok(not t.is_hidden("#sin-acceso"), "trabajador: el enlace viejo sigue funcionando")
    t.goto(url2); t.wait_for_timeout(400); ok(not t.is_hidden("#app"), "trabajador: el enlace nuevo no funciona")
    o.click('#contenido [data-accion="acc-quitar"]'); o.wait_for_timeout(200)
    ok(o.query_selector(".dlg-fondo") is not None and "deja de funcionar" in o.inner_text(".dlg-fondo"), "oficina: quitar acceso no pregunta"); o.click("[data-dlg=si]"); o.wait_for_timeout(300)
    ok("Sin enlace" in ot(), "oficina: tras quitar el acceso sigue saliendo el enlace")
    t.reload(); t.wait_for_timeout(400); ok(not t.is_hidden("#sin-acceso"), "trabajador: tras quitar el acceso sigue entrando")
    # Prueba terminada: la caja se ve sin botones
    o.evaluate("soloLectura=true;pintar()"); o.wait_for_timeout(100)
    ok(o.query_selector('#contenido [data-accion^="acc-"]') is None, "solo lectura: siguen los botones de enlaces")
    o.evaluate("soloLectura=false;pintar()")
    o.screenshot(path="/tmp/sam-f3-movil-personal.png", full_page=True)

    # Juntar cambios de dos dispositivos (sin perder nada)
    r = o.evaluate("""(() => {
      const b = {obras:[{id:'a', n:1, x:1}, {id:'b', n:1}, {id:'c', n:1}], aj:{m:10, k:1}};
      const m = {obras:[{id:'a', n:2, x:1}, {id:'c', n:1}, {id:'d', n:1}], aj:{m:12, k:1}};          // aquí: cambia a.n, borra b, añade d, cambia m
      const s = {obras:[{id:'a', n:1, x:5}, {id:'b', n:1}, {id:'c', n:9}, {id:'e', n:1}], aj:{m:11, k:2}}; // allí: cambia a.x, c.n, añade e, cambia m y k
      return fusionar(b, m, s);
    })()""")
    ok(r == {"obras": [{"id": "a", "n": 2, "x": 5}, {"id": "c", "n": 9}, {"id": "e", "n": 1}, {"id": "d", "n": 1}], "aj": {"m": 12, "k": 2}}, f"fusionar: no junta bien los cambios: {r}")
    r2 = o.evaluate("fusionar({l:[{id:'a',n:1}]}, {l:[{id:'a',n:3}]}, {l:[]})")
    ok(r2 == {"l": [{"id": "a", "n": 3}]}, f"fusionar: pierde lo que he cambiado aquí y han borrado allí: {r2}")
    cx.close()

    # En la web: la pantalla del trabajador habla con el servidor y aguanta sin cobertura
    cw = b.new_context(viewport={"width": 390, "height": 844}); cw.clock.set_fixed_time("2026-12-16T10:00:00")
    w3 = cw.new_page(); E3 = []
    w3.on("pageerror", lambda e: E3.append(str(e))); w3.on("dialog", lambda d: (E3.append("ventana: " + d.message), d.accept()))
    info = {"negocio": "Reformas Ebro", "nombre": "Antonio Gil", "activa": True, "hoy": "2026-12-16", "desde": "2026-12-09", "obraHoy": "o2",
            "obras": [{"id": "o2", "codigo": "O-2", "nombre": "Baño c/ Predicadores", "capitulos": [{"id": "c9", "nombre": "Fontanería"}]}, {"id": "o1", "codigo": "O-1", "nombre": "Reforma Delicias", "capitulos": []}], "partes": []}
    enviados = []; corte = {"red": False}
    def ruta_parte(r):
        if r.request.method == "GET": return r.fulfill(json=info)
        if corte["red"]: return r.abort()
        enviados.append(json.loads(r.request.post_data)); r.fulfill(json={"ok": True})
    w3.route("**/api/prueba/parte*", ruta_parte)
    PARTE = BASE + "/public/prueba/reformas/parte/index.html"
    w3.goto(PARTE + "?t=" + "c" * 43); w3.wait_for_timeout(500)
    ok(w3.evaluate("MODO") == "servidor", "web trabajador: no está en modo servidor")
    ok(w3.input_value("#obra") == "o2", "web trabajador: no propone la obra de hoy")
    w3.click("#enviar"); w3.wait_for_timeout(300)
    ok(len(enviados) == 1 and enviados[0]["obra"] == "o2" and enviados[0]["horas"] == 8 and enviados[0]["fecha"] == "2026-12-16" and "trabajador" not in enviados[0], f"web trabajador: envía mal el parte: {enviados}")
    corte["red"] = True
    w3.fill("#nota", "Sin cobertura en el sótano"); w3.click("#enviar"); w3.wait_for_timeout(300)
    ok("No hay cobertura" in w3.inner_text("#msg") and "Sin enviar" in w3.inner_text("#lista"), "web trabajador: sin cobertura no guarda el parte para luego")
    corte["red"] = False
    w3.evaluate("window.dispatchEvent(new Event('online'))"); w3.wait_for_timeout(400)
    ok(len(enviados) == 2 and enviados[1]["nota"] == "Sin cobertura en el sótano", "web trabajador: al volver la cobertura no envía lo guardado")
    ok("Ya hay cobertura" in w3.inner_text("#msg"), "web trabajador: no avisa de que ha enviado lo guardado")
    info["activa"] = False; w3.reload(); w3.wait_for_timeout(400)
    ok(w3.is_hidden("#f-parte") and "ha terminado" in w3.inner_text("#aviso"), "web trabajador: con la prueba terminada deja apuntar")
    w3.unroute("**/api/prueba/parte*"); w3.route("**/api/prueba/parte*", lambda r: r.fulfill(status=401, json={"error": "enlace"}))
    w3.reload(); w3.wait_for_timeout(400)
    ok(not w3.is_hidden("#sin-acceso"), "web trabajador: con un enlace quitado no dice que ya no funciona")
    cw.close()

    # En la web: el programa recoge el buzón y, si otro dispositivo ha guardado, junta los cambios
    w4, Ew4 = abrir(b)
    puts = []; borrados = []; estado4 = {"n": 0, "srv": None}
    buzon4 = [{"id": "movil1", "fecha": "2026-12-15", "trabajador": "?", "obra": "?", "cap": "", "horas": 7.5, "nota": "Desde el móvil", "acceso": "x", "enviado": "2026-12-15T18:00:00Z"}]
    def r_datos(r):
        cuerpo = json.loads(r.request.post_data); puts.append(cuerpo)
        if estado4["srv"] is not None and estado4["n"] == 0:
            estado4["n"] = 1; return r.fulfill(status=409, json={"error": "version", "datos": estado4["srv"], "actualizado": "v2"})
        r.fulfill(json={"ok": True, "actualizado": "v%d" % (len(puts) + 2)})
    def r_buzon(r):
        if r.request.method == "DELETE": borrados.append(json.loads(r.request.post_data)); return r.fulfill(json={"ok": True})
        r.fulfill(json={"partes": [] if borrados else buzon4})
    st4 = {"activa": True, "diasRestantes": 5, "fin": "2099-01-01T00:00:00Z", "datos": None, "negocio": "Reformas Prueba", "actualizado": None}
    w4.route("**/api/prueba/estado*", lambda r: r.fulfill(json=st4))
    w4.route("**/api/prueba/datos", r_datos)
    w4.route("**/api/prueba/buzon", r_buzon)
    w4.add_init_script("""(() => { const f = window.fetch; window.__buzon = true; })()""")
    # El buzón trae un parte de una persona y obra de la empresa de ejemplo
    w4.goto(WEB + "?t=" + "d" * 43 + "#partes"); w4.wait_for_timeout(300)
    t0, o0 = w4.evaluate("[D.trabajadores[0].id, D.obras[0].id]")
    buzon4[0]["trabajador"] = t0; buzon4[0]["obra"] = o0
    w4.evaluate("traerBuzon()"); w4.wait_for_timeout(600)
    ok(w4.evaluate("D.partes.some(p => p.id === 'movil1' && p.movil)"), "web: el programa no recoge el parte del buzón")
    ok(len(borrados) == 1 and borrados[0]["ids"] == ["movil1"], f"web: no quita del buzón lo recogido: {borrados}")
    ok(puts and any(any(x.get("id") == "movil1" for x in q["datos"]["partes"]) for q in puts), "web: no guarda el parte recogido antes de quitarlo del buzón")
    # Otro dispositivo guarda a la vez: 409 y se juntan los dos cambios
    srv = w4.evaluate("(() => { const s = copia(D0); s.ajustes.negocio = 'Cambiado en el móvil'; s.trabajadores.push({id:'nuevo1', nombre:'Persona nueva', puesto:'Peón', costeHora:18, activo:true}); return s; })()")
    estado4["srv"] = srv; estado4["n"] = 0
    w4.evaluate("D.obras[0].nombre = 'Nombre cambiado en el ordenador'; guardar()"); w4.wait_for_timeout(1600)
    ok(w4.evaluate("D.ajustes.negocio") == "Cambiado en el móvil", "web: pierde el cambio del otro dispositivo")
    ok(w4.evaluate("D.obras[0].nombre") == "Nombre cambiado en el ordenador", "web: pierde el cambio de este dispositivo")
    ok(w4.evaluate("D.trabajadores.some(t => t.id === 'nuevo1')"), "web: pierde la persona añadida en el otro dispositivo")
    ok(puts[-1]["base"] == "v2" and puts[-1]["datos"]["ajustes"]["negocio"] == "Cambiado en el móvil", "web: no vuelve a guardar sobre la versión nueva")
    ok("otro dispositivo" in w4.inner_text("#guardado"), "web: no avisa de que ha juntado cambios: " + w4.inner_text("#guardado"))
    ok(puts[0].get("base", "falta") is None, "web: el primer guardado no manda la versión de partida")
    E1 += Ew4 + E2 + E3
    b.close()

ERR = [e for e in E1 if "404" not in e]
for x in I: print("·", x)
print("FALLOS", F)
print("ERR", ERR)
