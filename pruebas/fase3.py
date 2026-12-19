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
    # ===== 3. Usuarios y permisos: la oficina y los jefes de obra =====
    # En la vista previa el programa hace de servidor con el mismo código de permisos (PERMISOS).
    cx3 = b.new_context(viewport={"width": 1280, "height": 900})
    cx3.clock.set_fixed_time("2026-12-16T10:00:00")
    E5 = []
    def pag3(ancho=1280, alto=900):
        q = cx3.new_page(); q.set_viewport_size({"width": ancho, "height": alto})
        q.on("pageerror", lambda e: E5.append(str(e)))
        q.on("dialog", lambda d: (E5.append("ventana del navegador: " + d.message), d.accept()))
        return q
    d3 = pag3()
    d3.goto(URL); d3.evaluate("localStorage.clear()"); d3.reload(); d3.wait_for_timeout(600)
    dt = lambda: d3.inner_text("#contenido")
    dacc = lambda a, n=0: (d3.click(f'#contenido [data-accion="{a}"] >> nth={n}'), d3.wait_for_timeout(300))
    datos_dueno = lambda: d3.evaluate("JSON.parse(localStorage.getItem(CLAVE_LOCAL))")
    d3.evaluate("ir('ajustes')"); d3.wait_for_timeout(200)
    d3.click('#contenido [data-accion="aj-tab"][data-v="usuarios"]'); d3.wait_for_timeout(500)
    ok("Dar acceso a tu equipo" in dt() and "Por ahora solo entras tú" in dt(), "usuarios: falta la pestaña o la lista vacía")
    jefe = d3.evaluate("D.obras.find(o => o.jefe && ACTIVAS.includes(o.estado)).jefe")
    jnom = d3.evaluate(f"trab('{jefe}').nombre")
    mias = d3.evaluate(f"D.obras.filter(o => o.jefe === '{jefe}').map(o => o.id).sort()")
    ofi = d3.evaluate(f"D.trabajadores.find(t => t.activo !== false && t.id !== '{jefe}').id")
    d3.select_option("#usr-trab", jefe); d3.wait_for_timeout(200)
    d3.select_option("#usr-rol", "jefe"); d3.wait_for_timeout(200)
    ok(d3.query_selector('[data-ui="usr-margenes"]') is not None, "usuarios: falta la casilla de ver precios para el jefe de obra")
    dacc("usr-crear")
    ok(d3.query_selector("#enlace-nuevo") is not None, "usuarios: no enseña el enlace del jefe de obra")
    url_j = d3.input_value("#enlace-url")
    ok("prueba-reformas.html?t=" in url_j, "usuarios: el enlace no lleva al programa: " + url_j)
    ok("wa.me" in (d3.get_attribute("#enlace-nuevo a.btn", "href") or ""), "usuarios: falta enviar por WhatsApp")
    ok("Jefe de obra · sin precios" in dt() and "Jefe de " + str(len(mias)) in dt(), "usuarios: la tabla no dice qué acceso tiene")
    dacc("acc-cerrar"); ok(d3.query_selector("#enlace-nuevo") is None, "usuarios: «Hecho» no cierra el enlace")

    # El jefe de obra entra con su enlace
    j = pag3(); j.goto(url_j); j.wait_for_timeout(800)
    jt = lambda: j.inner_text("#contenido")
    jacc = lambda a, n=0: (j.click(f'#contenido [data-accion="{a}"] >> nth={n}'), j.wait_for_timeout(300))
    menu = lambda q: q.evaluate("[...document.querySelectorAll('#nav .pestana[data-ir]')].filter(b => !b.hidden).map(b => b.dataset.ir)")
    ok(sorted(menu(j)) == ["compras", "obras", "partes", "postventa"], "jefe: menú con módulos de más: " + str(menu(j)))
    ok(j.is_visible("#quien") and "Jefe de obra" in j.inner_text("#quien") and jnom in j.inner_text("#quien"), "jefe: no dice quién ha entrado")
    ok(not j.is_visible(".lat-extra"), "jefe: ve la publicidad de módulos y la prueba del dueño")
    ok("Tus obras" in jt() and "€" not in jt(), "jefe: la lista de obras enseña dinero o no es la suya")
    ok(j.evaluate("D.obras.map(o => o.id).sort()") == mias, "jefe: recibe obras que no son suyas")
    ok(j.evaluate("D.facturas.length + D.presupuestos.length + D.subcontratos.length") == 0, "jefe: recibe cobros, presupuestos o subcontratas")
    ok('"pv"' not in j.evaluate("JSON.stringify(D)") and '"mo"' not in j.evaluate("JSON.stringify(D)"), "jefe: recibe precios o costes por unidad")
    ok(j.evaluate("calcObra(D.obras[0]).avance") > 0, "jefe: el % hecho de la obra sale a cero sin precios")
    ok(j.evaluate("avisos().every(a => !/€/.test(a.titulo + a.detalle))"), "jefe: los avisos hablan de dinero")
    for m in ["panel", "certificaciones", "tesoreria", "ajustes", "personal", "presupuestos"]:
        j.evaluate(f"ir('{m}')"); j.wait_for_timeout(100)
        ok(j.evaluate("actual") == "obras", f"jefe: puede abrir {m}")
    # Su obra: el avance de las partidas
    jacc("abrir-obra")
    ok(j.evaluate("obraTab") == "avance" and "¿Cuánto está hecho?" in jt(), "jefe: la obra no abre en el avance")
    ok("€" not in jt() and "Borrar obra" not in jt() and "Partida en" not in jt(), "jefe: la obra enseña dinero o deja cambiar partidas")
    pid = j.evaluate("D.obras.find(o => o.id === obraSel).partidas.find(p => num(p.av) < 100).id")
    oid = j.evaluate("obraSel")
    campo = f'[data-b="obras:{oid}:partidas:{pid}:av"]'
    j.fill(campo, "95"); j.press(campo, "Tab"); j.wait_for_timeout(300)
    jacc("avance-guardar"); ok(j.query_selector(".dlg-fondo") is not None, "jefe: guardar el avance no confirma"); j.click("[data-dlg=si]"); j.wait_for_timeout(1500)
    dd = datos_dueno(); o_ = next(o for o in dd["obras"] if o["id"] == oid)
    ok(next(p for p in o_["partidas"] if p["id"] == pid)["av"] == 95, "jefe: el avance no llega a los datos de la empresa")
    ok(any(a["fecha"] == "2026-12-16" for a in o_.get("avances", [])), "jefe: el avance de hoy no queda en el historial")
    ok("Historial del avance" in jt() and "puntos" in jt(), "jefe: el historial no sale o habla de dinero")
    ok(j.query_selector('#contenido [data-accion="cap-100"]') is not None, "jefe: falta «Capítulo terminado»")
    # Lo que no puede cambiar no se aplica (aunque lo fuerce) y el programa se pone al día
    nombre = j.evaluate("D.obras[0].nombre")
    j.evaluate("D.obras[0].nombre = 'Cambiado por el jefe'; D.facturas.push({id:'fx', obra:D.obras[0].id, importe:1}); guardar()"); j.wait_for_timeout(1600)
    ok(j.evaluate("D.obras[0].nombre") == nombre and j.evaluate("D.facturas.length") == 0, "jefe: no vuelve a lo que de verdad hay guardado")
    ok("no permite" in j.inner_text("#guardado"), "jefe: no avisa de que algo no se ha aplicado: " + j.inner_text("#guardado"))
    ok(all(o["nombre"] != "Cambiado por el jefe" for o in datos_dueno()["obras"]), "jefe: ha cambiado el nombre de una obra")
    # Partes de horas
    j.evaluate("ir('partes')"); j.wait_for_timeout(300)
    ok("€" not in jt() and "Coste" not in jt() and "Solo salen los partes de tus obras" in jt(), "jefe: los partes enseñan costes o no avisan")
    n0 = len(datos_dueno()["partes"])
    jacc("parte-guardar"); j.wait_for_timeout(1500)
    ok(len(datos_dueno()["partes"]) > n0, "jefe: los partes no llegan a los datos de la empresa")
    # Compras: las apunta, pero los pagos los lleva la oficina
    j.evaluate("ir('compras')"); j.wait_for_timeout(300)
    ok("Pagos pendientes" not in jt() and "¿Está pagada?" not in jt() and "Vence el pago" not in jt() and "Marcar pagad" not in jt(), "jefe: ve o toca los pagos")
    ok("Albarán con foto" in jt(), "jefe: falta apuntar albaranes con foto")
    prov = j.evaluate("D.proveedores[0].id")
    j.select_option('[data-cs="proveedor"]', prov); j.wait_for_timeout(200)
    j.fill('[data-cs="concepto"]', "Sacos de cemento"); j.fill('[data-cs="importe"]', "120")
    jacc("compra-guardar"); j.wait_for_timeout(1500)
    k = [c for c in datos_dueno()["costes"] if c["concepto"] == "Sacos de cemento"]
    ok(len(k) == 1 and k[0]["pagado"] is False and k[0]["obra"] in mias, "jefe: la compra no llega bien a los datos de la empresa: " + str(k))
    ok(j.query_selector('#contenido .quitar[data-accion="compra-quitar"]') is None, "jefe: puede quitar compras")
    # Calidad: repasos de sus obras, sin acta ni costes
    j.evaluate("ir('postventa')"); j.wait_for_timeout(300)
    ok("acta de recepción" not in jt().lower().replace("el acta de recepción, ", ""), "jefe: puede preparar el acta de recepción")
    j.click('#contenido [data-accion="cal-tab"][data-v="garantias"]'); j.wait_for_timeout(300)
    ok("Coste" not in jt() and "Garantías de cada obra" not in jt(), "jefe: las incidencias enseñan costes")
    # Clic en algo prohibido: aviso de la página, nunca del navegador
    j.evaluate("document.body.insertAdjacentHTML('beforeend', '<button id=fx data-accion=\"obra-borrar\">x</button>')"); j.click("#fx"); j.wait_for_timeout(200)
    ok(j.query_selector(".dlg-fondo") is not None and "dueño" in j.inner_text(".dlg-fondo"), "jefe: una acción prohibida no avisa"); j.click("[data-dlg=si]")
    # Móvil: nada se sale de la pantalla
    j.set_viewport_size({"width": 390, "height": 800}); j.evaluate("obraSel = null; ir('obras')"); j.wait_for_timeout(300)
    for vista in ["ir('obras')", "obraSel = D.obras[0].id; obraTab = 'avance'; ir('obras')", "ir('partes')", "ir('compras')"]:
        j.evaluate(vista); j.wait_for_timeout(250)
        ok(j.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "jefe: en el móvil se sale de la pantalla: " + vista)
    # El dueño lo ve sin recargar
    d3.wait_for_timeout(4500)
    ok(d3.evaluate(f"obraP('{oid}').partidas.find(p => p.id === '{pid}').av") == 95, "dueño: no se pone al día con lo que guarda el jefe de obra")

    # Con «ver precios», el jefe de obra ve el dinero de sus obras; el enlace anterior deja de valer
    d3.evaluate("ir('ajustes')"); d3.wait_for_timeout(300)
    d3.select_option("#usr-trab", jefe); d3.wait_for_timeout(150); d3.select_option("#usr-rol", "jefe"); d3.wait_for_timeout(150)
    d3.check('[data-ui="usr-margenes"]'); d3.wait_for_timeout(200)
    dacc("usr-crear"); ok(d3.query_selector(".dlg-fondo") is not None, "usuarios: no avisa de que el enlace anterior deja de valer"); d3.click("[data-dlg=si]"); d3.wait_for_timeout(500)
    url_j2 = d3.input_value("#enlace-url")
    ok("ve precios y márgenes" in dt(), "usuarios: no dice que ve precios")
    j.reload(); j.wait_for_timeout(600)
    ok(j.is_visible("#sin-acceso"), "jefe: el enlace anterior sigue entrando")
    j2 = pag3(); j2.goto(url_j2); j2.wait_for_timeout(700)
    ok("€" in j2.inner_text("#contenido") and j2.evaluate("D.obras[0].partidas.some(p => p.pv !== undefined)"), "jefe con precios: no ve el dinero de sus obras")
    j2.evaluate("obraSel = D.obras[0].id; obraTab = 'resumen'; ir('obras')"); j2.wait_for_timeout(300)
    ok("¿Cómo va esta obra?" in j2.inner_text("#contenido") and "Caja de la obra" not in j2.inner_text("#contenido"), "jefe con precios: el resumen no sale o enseña la caja")

    # La oficina: todo menos los ajustes, y sin borrar fichas importantes
    d3.select_option("#usr-trab", ofi); d3.wait_for_timeout(150); d3.select_option("#usr-rol", "oficina"); d3.wait_for_timeout(150)
    ok(d3.query_selector('[data-ui="usr-margenes"]') is None, "usuarios: la casilla de precios sale para la oficina")
    dacc("usr-crear"); url_f = d3.input_value("#enlace-url")
    f = pag3(); f.goto(url_f); f.wait_for_timeout(800)
    ft = lambda: f.inner_text("#contenido")
    mf = menu(f)
    ok("panel" in mf and "certificaciones" in mf and "ajustes" not in mf and "medida" not in mf, "oficina: menú equivocado: " + str(mf))
    ok("Oficina" in f.inner_text("#quien"), "oficina: no dice quién ha entrado")
    ok("Empezar con mis datos" not in ft(), "oficina: puede borrar la empresa de ejemplo")
    f.evaluate("ir('personal')"); f.wait_for_timeout(300)
    ok("Los enlaces los da el dueño" in ft() and "Crear enlace" not in ft(), "oficina: puede dar enlaces del móvil")
    f.evaluate("obraSel = D.obras[0].id; obraTab = 'datos'; ir('obras')"); f.wait_for_timeout(300)
    ok("Borrar obra" not in ft(), "oficina: puede borrar obras")
    f.evaluate("obraTab = 'cobros'; pintar()"); f.wait_for_timeout(200)
    ok(f.query_selector('#contenido [data-accion="fac-quitar"]') is None, "oficina: puede quitar cobros")
    f.evaluate("ir('ajustes')"); f.wait_for_timeout(200); ok(f.evaluate("actual") == "panel", "oficina: entra en los ajustes")
    f.evaluate("ir('tesoreria')"); f.wait_for_timeout(300)
    s = f.query_selector('[data-b="ajustes::saldo"]')
    ok(s is None or s.is_disabled(), "oficina: puede cambiar un ajuste del dueño")
    nobras = f.evaluate("D.obras.length")
    f.evaluate("D.obras = D.obras.slice(1); D.partes.push({id:'pf1', fecha:hoy(), trabajador:D.trabajadores[0].id, obra:D.obras[0].id, cap:'', horas:4, nota:'oficina'}); guardar()"); f.wait_for_timeout(1600)
    ok(f.evaluate("D.obras.length") == nobras, "oficina: no recupera la obra que no podía borrar")
    ok(any(p["id"] == "pf1" for p in datos_dueno()["partes"]), "oficina: lo que sí puede cambiar no se guarda")
    ok(len(datos_dueno()["obras"]) == nobras, "oficina: ha borrado una obra")
    # Quitar el acceso de la oficina: deja de entrar
    d3.evaluate("ir('ajustes')"); d3.wait_for_timeout(300)
    n = d3.evaluate("ACCESOS.findIndex(a => a.rol === 'oficina')")
    d3.click(f'#contenido [data-accion="usr-quitar"] >> nth={n}'); d3.wait_for_timeout(200)
    ok(d3.query_selector(".dlg-fondo") is not None and "deja de funcionar" in d3.inner_text(".dlg-fondo"), "usuarios: quitar acceso no pregunta"); d3.click("[data-dlg=si]"); d3.wait_for_timeout(400)
    f.reload(); f.wait_for_timeout(600)
    ok(f.is_visible("#sin-acceso") and "Pídele uno nuevo" in f.inner_text("#sin-acceso"), "oficina: sigue entrando sin acceso")
    # El enlace del jefe de obra no sirve en la pantalla de partes del móvil
    w = pag3(); w.goto(BASE + "/vista-previa/parte-reformas.html?t=" + url_j2.split("t=")[1]); w.wait_for_timeout(600)
    ok("Apuntar" not in w.inner_text("body") or "no funciona" in w.inner_text("body").lower(), "partes: el enlace del jefe de obra entra en la pantalla del trabajador")
    # En la web: el servidor dice quién entra; el jefe de obra no pide el buzón y se pone al día con lo que devuelve
    prep = pag3(); prep.goto(URL); prep.wait_for_timeout(400)
    fj = prep.evaluate("(() => { const d = ejemplo(), j = d.obras.find(o => o.jefe && ACTIVAS.includes(o.estado)).jefe; return PERMISOS.filtrar(d, {rol:'jefe', trabajador:j, margenes:false}); })()")
    cx5 = b.new_context(viewport={"width": 1280, "height": 900}); cx5.clock.set_fixed_time("2026-12-16T10:00:00")
    w5 = cx5.new_page(); w5.on("pageerror", lambda e: E5.append(str(e))); w5.on("dialog", lambda d: (E5.append("ventana del navegador: " + d.message), d.accept()))
    llam5 = {"buzon": 0, "puts": []}
    w5.route("**/api/prueba/estado", lambda r: r.fulfill(json={"activa": True, "diasRestantes": 5, "fin": "2099-01-01T00:00:00Z", "actualizado": "v1", "datos": fj, "rol": "jefe", "permisos": {"nombre": "Javier Gracia", "margenes": False}}))
    def put5(r):
        llam5["puts"].append(json.loads(r.request.post_data)); r.fulfill(json={"ok": True, "actualizado": "v2", "datos": fj})
    w5.route("**/api/prueba/datos", put5)
    w5.route("**/api/prueba/buzon", lambda r: (llam5.__setitem__("buzon", llam5["buzon"] + 1), r.fulfill(status=403, json={"error": "rol"})))
    w5.goto(WEB + "?t=tokjefe"); w5.wait_for_timeout(900)
    ok(w5.evaluate("ROL") == "jefe" and "Jefe de obra" in w5.inner_text("#quien"), "web: no entra como jefe de obra")
    ok(w5.evaluate("actual") == "obras" and "€" not in w5.inner_text("#contenido"), "web: el jefe de obra no empieza en sus obras sin dinero")
    nom5 = w5.evaluate("D.obras[0].nombre")
    w5.evaluate("D.obras[0].nombre = 'Forzado'; guardar()"); w5.wait_for_timeout(1500)
    ok(len(llam5["puts"]) == 1 and llam5["puts"][0]["base"] == "v1", "web: el jefe de obra no guarda diciendo de qué versión parte")
    ok(w5.evaluate("D.obras[0].nombre") == nom5 and "no permite" in w5.inner_text("#guardado"), "web: no se pone al día con lo que devuelve el servidor")
    ok(llam5["buzon"] == 0, "web: el jefe de obra pide el buzón de partes")
    cx5.close()
    E1 += E5

    # ===== 4. Fotos de obra =====
    import zipfile, io, base64
    E6 = []
    cx6 = b.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True); cx6.clock.set_fixed_time("2026-12-16T10:00:00")
    def pag6(ancho=1280, alto=900):
        q = cx6.new_page(); q.set_viewport_size({"width": ancho, "height": alto})
        q.on("pageerror", lambda e: E6.append(str(e)))
        q.on("dialog", lambda d: (E6.append("ventana del navegador: " + d.message), d.accept()))
        return q
    foto = lambda n, w=64, h=48: {"name": f"foto{n}.png", "mimeType": "image/png", "buffer": png(w, h)}
    f6 = pag6(); f6.goto(URL); f6.evaluate("localStorage.clear()"); f6.reload(); f6.wait_for_timeout(600)
    ft = lambda: f6.inner_text("#contenido")
    indice = lambda q=None: (q or f6).evaluate("leerLocal(CLAVE_FOTOS_LOCAL, [])")
    jefe6 = f6.evaluate("D.obras.find(o => o.jefe && ACTIVAS.includes(o.estado)).jefe")
    oj = f6.evaluate(f"D.obras.find(o => o.jefe === '{jefe6}' && ACTIVAS.includes(o.estado)).id")
    otra = f6.evaluate("(() => { const o = D.obras.find(o => o.estado === 'terminada'); o.jefe = ''; guardar(); return o.id; })()"); f6.wait_for_timeout(1200)   # una obra que no es suya
    f6.evaluate(f"obraSel = '{oj}'; obraTab = 'fotos'; ir('obras')"); f6.wait_for_timeout(300)
    ok("Todavía no hay fotos de esta obra" in ft() and "sin su permiso" in ft() and "se borran 30 días" in ft(), "fotos: la pestaña vacía no explica qué hacer o no avisa de las personas")
    ok(f6.query_selector('#contenido [data-accion="obra-tab"][data-v="fotos"]') is not None, "fotos: falta la pestaña Fotos en la obra")
    f6.fill('[data-ui="foto-nota"]', "Alicatado del baño terminado")
    f6.set_input_files(f'[data-foto-sube="{oj}|avance|"]', [foto(1, 640, 480), foto(2)]); f6.wait_for_timeout(1500)
    ix = indice()
    ok(len(ix) == 2 and all(x["obra"] == oj and x["donde"] == "avance" for x in ix), "fotos: no se guardan las dos fotos del avance: " + str(ix))
    ok(ix and ix[0]["nota"] == "Alicatado del baño terminado", "fotos: no guarda lo que se ve en la foto")
    ok(ix and all(x["tam"] < 400_000 for x in ix), "fotos: las fotos no se reducen")
    ok(f6.evaluate("!('fotos' in D)") and "image/jpeg" not in json.dumps(f6.evaluate("D")), "fotos: las fotos se meten en los datos de la prueba")
    ok(f6.evaluate("document.querySelectorAll('#contenido .foto-mini img[src]').length") == 2, "fotos: la galería no enseña las fotos")
    ok("Fotos (2)" in ft() and "2 fotos" in ft() and "de 60 en tu prueba" in ft(), "fotos: no cuenta las fotos de la obra y de la prueba")
    ok(f6.input_value('[data-ui="foto-nota"]') == "", "fotos: no vacía la descripción tras subirlas")
    # El visor: en grande, de una a otra, descargar
    f6.click("#contenido .foto-mini >> nth=0"); f6.wait_for_timeout(500)
    ok(f6.is_visible("#visor-foto") and f6.evaluate("!!document.querySelector('#visor-foto img[src]')"), "fotos: el visor no abre la foto")
    ok("1 de 2" in f6.inner_text("#visor-foto") and "Quitar la foto" in f6.inner_text("#visor-foto"), "fotos: el visor no dice cuál es o no deja quitarla")
    f6.click('#visor-foto [data-visor="despues"]'); f6.wait_for_timeout(300)
    ok("2 de 2" in f6.inner_text("#visor-foto"), "fotos: la flecha no pasa a la siguiente")
    f6.keyboard.press("ArrowRight"); f6.wait_for_timeout(200)
    ok("1 de 2" in f6.inner_text("#visor-foto"), "fotos: las flechas del teclado no pasan de foto")
    with f6.expect_download() as dl: f6.click('#visor-foto [data-visor="bajar"]')
    ok(dl.value.suggested_filename.endswith(".jpg") and "avance" in dl.value.suggested_filename, "fotos: la descarga no es un JPG con nombre: " + dl.value.suggested_filename)
    f6.keyboard.press("Escape"); f6.wait_for_timeout(200)
    ok(f6.query_selector("#visor-foto") is None, "fotos: Escape no cierra el visor")
    with f6.expect_download() as dl: f6.click("#contenido [data-fotos-zip]")
    zp = "/tmp/claude-0/s/336742240879/scratchpad/fotos.zip"; dl.value.save_as(zp)
    with zipfile.ZipFile(zp) as z:
        ok(z.testzip() is None and len(z.namelist()) == 2 and all(z.read(n)[:2] == b"\xff\xd8" for n in z.namelist()), "fotos: el ZIP no trae las dos fotos bien")
        ok(len(set(z.namelist())) == 2, "fotos: el ZIP repite nombres")
    # Repasos, acta e incidencias
    rp = f6.evaluate(f"(() => {{ const r = D.repasos.find(r => r.estado !== 'hecho' && r.obra === '{oj}') || D.repasos.find(r => r.estado !== 'hecho'); return [r.id, r.obra]; }})()")
    f6.evaluate("ir('postventa')"); f6.wait_for_timeout(300)
    ok("Fotos" in ft() and "botón de la cámara" in ft(), "fotos: los repasos no tienen la columna de fotos ni la explicación")
    f6.set_input_files(f'[data-foto-sube="{rp[1]}|repaso|{rp[0]}"]', [foto(3)]); f6.wait_for_timeout(1200)
    ok(f6.evaluate(f"document.querySelectorAll('[data-fotos] .foto-mini img[src]').length") >= 1 and len(indice()) == 3, "fotos: la foto del repaso no sale en su fila")
    f6.click(f'#contenido [data-accion="acta-ver"][data-id="{rp[1]}"]'); f6.wait_for_timeout(500)
    ok(f6.evaluate("!!document.querySelector('#acta-doc img.acta-foto[src]')"), "fotos: el acta no lleva la foto de la reserva")
    f6.click('#contenido [data-accion="cal-tab"][data-v="garantias"]'); f6.wait_for_timeout(300)
    inc = f6.evaluate("(() => { const i = D.incidencias[0]; return [i.id, i.obra]; })()")
    f6.set_input_files(f'[data-foto-sube="{inc[1]}|incidencia|{inc[0]}"]', [foto(4)]); f6.wait_for_timeout(1200)
    ok(len(indice()) == 4 and indice()[-1]["donde"] == "incidencia", "fotos: no se sube la foto de la incidencia")
    f6.click(f'#contenido [data-accion="inc-quitar"][data-id="{inc[0]}"]'); f6.wait_for_timeout(300)
    ok("1 foto" in (f6.inner_text(".dlg-txt") if f6.query_selector(".dlg-txt") else ""), "fotos: quitar la incidencia no avisa de su foto")
    f6.click("[data-dlg=si]"); f6.wait_for_timeout(800)
    ok(len(indice()) == 3 and all(x["donde"] != "incidencia" for x in indice()), "fotos: al quitar la incidencia se queda su foto")
    # El jefe de obra: ve las de sus obras, sube y quita solo las suyas
    f6.evaluate(f"ponerLocal(CLAVE_ACCESOS_LOCAL, [...leerLocal(CLAVE_ACCESOS_LOCAL, []), {{id:'accj6', token:'tokjefe6tokjefe6tokjefe6', rol:'jefe', trabajador:'{jefe6}', nombre:'Jefe Seis', margenes:false, creado:new Date().toISOString()}}])")
    f6.evaluate(f"(async () => {{ const r = await api('/fotos', {{method:'POST', body:JSON.stringify({{id:'fotra1234', obra:'{otra}', donde:'avance', ref:'', nota:'', imagen:'/9j/4AAQSkZJRgABAQAAAQABAAD/2w=='}})}}); return r.status; }})()")
    g = pag6(); g.goto(URL + "?t=tokjefe6tokjefe6tokjefe6"); g.wait_for_timeout(900)
    gt = lambda: g.inner_text("#contenido")
    ok(g.evaluate("ROL") == "jefe", "fotos: no entra el jefe de obra")
    ok(g.evaluate("FOTOS.every(f => D.obras.some(o => o.id === f.obra))") and g.evaluate("!FOTOS.some(f => f.id === 'fotra1234')"), "fotos: el jefe de obra ve fotos de obras que no son suyas")
    g.evaluate(f"obraSel = '{oj}'; obraTab = 'fotos'; ir('obras')"); g.wait_for_timeout(500)
    ok("Fotos de la obra" in gt() and "de 60 en tu prueba" not in gt(), "fotos: el jefe de obra no tiene la pestaña de fotos")
    nj0 = g.evaluate("fotosObra(obraSel).length")
    g.click("#contenido .foto-mini >> nth=0"); g.wait_for_timeout(400)
    ok("Quitar la foto" not in g.inner_text("#visor-foto"), "fotos: el jefe de obra puede quitar las fotos del dueño")
    g.click('#visor-foto [data-visor="cerrar"]'); g.wait_for_timeout(200)
    g.set_input_files(f'[data-foto-sube="{oj}|avance|"]', [foto(5)]); g.wait_for_timeout(1500)
    ok(g.evaluate("fotosObra(obraSel).length") == nj0 + 1, "fotos: el jefe de obra no puede subir a su obra")
    ok(any(x["quien"] == "Jefe Seis" for x in indice()), "fotos: no dice quién subió la foto")
    mia = g.evaluate("FOTOS.find(f => f.quien === 'Jefe Seis').id")
    g.click(f'#contenido .foto-mini[data-foto-ver="{mia}"]'); g.wait_for_timeout(400)
    ok("Quitar la foto" in g.inner_text("#visor-foto") and "subida por Jefe Seis" in g.inner_text("#visor-foto"), "fotos: el jefe de obra no puede quitar la suya")
    g.click('#visor-foto [data-visor="quitar"]'); g.wait_for_timeout(200); g.click("[data-dlg=si]"); g.wait_for_timeout(800)
    ok(not any(x["id"] == mia for x in indice()) and g.evaluate("fotosObra(obraSel).length") == nj0, "fotos: el jefe de obra no ha quitado su foto")
    g.evaluate("D.obras[0].nombre"); g.close()
    # Móvil: la pestaña y el visor caben
    m6 = pag6(390, 844); m6.goto(URL); m6.wait_for_timeout(700)
    m6.evaluate(f"obraSel = '{oj}'; obraTab = 'fotos'; ir('obras')"); m6.wait_for_timeout(500)
    ok(m6.evaluate("document.documentElement.scrollWidth") <= 392, "fotos: en el móvil la pestaña se sale de ancho")
    m6.click("#contenido .foto-mini >> nth=0"); m6.wait_for_timeout(500)
    caja = m6.evaluate("(() => { const r = document.querySelector('#visor-foto .visor-caja').getBoundingClientRect(); return [r.width, r.height, innerWidth, innerHeight]; })()")
    ok(caja[0] <= caja[2] and caja[1] <= caja[3], "fotos: en el móvil el visor no cabe: " + str(caja))
    m6.screenshot(path="/tmp/claude-0/s/336742240879/scratchpad/fotos-visor-movil.png")
    m6.keyboard.press("Escape"); m6.screenshot(path="/tmp/claude-0/s/336742240879/scratchpad/fotos-movil.png", full_page=True); m6.close()
    f6.evaluate(f"obraSel = '{oj}'; obraTab = 'fotos'; ir('obras')"); f6.wait_for_timeout(600)
    f6.screenshot(path="/tmp/claude-0/s/336742240879/scratchpad/fotos-obra.png", full_page=True)
    # Borrar la obra se lleva sus fotos; empezar con mis datos se lleva todas
    f6.evaluate(f"obraSel = '{oj}'; obraTab = 'datos'; ir('obras')"); f6.wait_for_timeout(300)
    f6.click('#contenido [data-accion="obra-borrar"]'); f6.wait_for_timeout(300)
    ok("fotos" in f6.inner_text(".dlg-txt"), "fotos: borrar la obra no avisa de sus fotos")
    f6.click("[data-dlg=si]"); f6.wait_for_timeout(900)
    ok(not any(x["obra"] == oj for x in indice()) and any(x["obra"] == otra for x in indice()), "fotos: al borrar la obra se quedan sus fotos o se van las de otras")
    f6.evaluate("pintar()"); f6.wait_for_timeout(200)
    f6.click('#contenido [data-accion="empezar"]'); f6.wait_for_timeout(300)
    ok("foto" in f6.inner_text(".dlg-txt"), "fotos: empezar con mis datos no avisa de las fotos")
    f6.click("[data-dlg=si]"); f6.wait_for_timeout(900)
    ok(indice() == [], "fotos: empezar con mis datos deja fotos de la empresa de ejemplo")
    cx6.close()

    # En la web: sube al servidor con el enlace, guarda antes los datos y, terminada la prueba, solo se ven y se descargan
    cx7 = b.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True); cx7.clock.set_fixed_time("2026-12-16T10:00:00")
    w7 = cx7.new_page(); w7.on("pageerror", lambda e: E6.append(str(e))); w7.on("dialog", lambda d: (E6.append("ventana del navegador: " + d.message), d.accept()))
    orden7, fotos7, subidas7 = [], [], []
    jpg7 = b"\xff\xd8\xff\xe0" + bytes(300)
    st7 = {"activa": True, "diasRestantes": 5, "fin": "2099-01-01T00:00:00Z", "datos": None, "negocio": "Reformas Prueba"}
    w7.route("**/api/prueba/estado", lambda r: r.fulfill(json=st7))
    w7.route("**/api/prueba/datos", lambda r: (orden7.append("datos"), r.fulfill(json={"ok": True, "actualizado": "v1"})))
    def fotos_srv(r):
        req = r.request
        if req.method == "POST":
            bd = json.loads(req.post_data); orden7.append("foto"); subidas7.append({**bd, "auth": req.headers.get("authorization")})
            f = {k: bd[k] for k in ["id", "obra", "donde", "ref", "nota"]}; f.update(fecha="2026-12-16T09:00:00.000Z", quien="", tam=len(bd["imagen"]), quitar=True); fotos7.append(f)
            return r.fulfill(json={"ok": True, "foto": f})
        if "id=" in req.url: return r.fulfill(body=jpg7, headers={"content-type": "image/jpeg"})
        r.fulfill(json={"fotos": fotos7, "max": 60})
    w7.route("**/api/prueba/fotos**", fotos_srv)
    w7.goto(WEB + "?t=tokdueno7tokdueno7tok"); w7.wait_for_timeout(900)
    o7 = w7.evaluate("D.obras.find(o => ACTIVAS.includes(o.estado)).id")
    w7.evaluate(f"obraSel = '{o7}'; obraTab = 'fotos'; ir('obras')"); w7.wait_for_timeout(300)
    w7.set_input_files(f'[data-foto-sube="{o7}|avance|"]', [foto(1, 2400, 1800)]); w7.wait_for_timeout(2000)
    ok(orden7[:2] == ["datos", "foto"], "web: no guarda los datos antes de subir la primera foto: " + str(orden7))
    ok(subidas7 and subidas7[0]["auth"] == "Bearer tokdueno7tokdueno7tok", "web: la foto no va con el enlace")
    if subidas7:
        bts = base64.b64decode(subidas7[0]["imagen"])
        ok(bts[:2] == b"\xff\xd8" and len(bts) < 400_000, f"web: la foto no se reduce a JPG ({len(bts)} bytes)")
        ok(set(subidas7[0]) >= {"id", "obra", "donde", "ref", "nota", "imagen"} and re.fullmatch(r"[A-Za-z0-9_-]{6,40}", subidas7[0]["id"]), "web: la subida no lleva lo que pide el servidor")
    ok(w7.evaluate("document.querySelectorAll('#contenido .foto-mini img[src]').length") == 1, "web: no enseña la foto subida")
    w7.close()
    st7.update(activa=False, diasRestantes=0, fin="2026-12-10T00:00:00Z", datos={"ejemplo": True})
    w8 = cx7.new_page(); w8.on("pageerror", lambda e: E6.append(str(e))); w8.route("**/api/prueba/estado", lambda r: r.fulfill(json=st7)); w8.route("**/api/prueba/fotos**", fotos_srv)
    w8.goto(WEB + "?t=tokdueno7tokdueno7tok"); w8.wait_for_timeout(900)
    ok(w8.is_visible("#descargar-fotos-fin") and "fotos siguen guardados 30 días" in w8.inner_text("#terminada"), "web: terminada la prueba no ofrece descargar las fotos")
    with w8.expect_download() as dl: w8.click("#descargar-fotos-fin")
    ok(dl.value.suggested_filename.endswith(".zip"), "web: la descarga de fotos no es un ZIP")
    cx7.close()
    E1 += E6

    # ===== 5. Extracto del banco =====
    import datetime, openpyxl
    E7 = []
    cx8 = b.new_context(viewport={"width": 1280, "height": 900}); cx8.clock.set_fixed_time("2026-12-16T10:00:00")
    def pag8(ancho=1280, alto=900):
        q = cx8.new_page(); q.set_viewport_size({"width": ancho, "height": alto})
        q.on("pageerror", lambda e: E7.append(str(e)))
        q.on("dialog", lambda d: (E7.append("ventana del navegador: " + d.message), d.accept()))
        return q
    k = pag8(); k.goto(URL); k.evaluate("localStorage.clear()"); k.reload(); k.wait_for_timeout(600)
    kt = lambda: k.inner_text("#contenido")
    # Lectura: importes, fechas, CSV, Excel antiguo en HTML y Norma 43
    imps = k.evaluate("""['1.234,56','-1.234,56','1,234.56','250','1.234','(12,50)','12,50-','abc','+250,00 €','-0,5', 7.5].map(leerImporte)""")
    ok(imps[:7] == [1234.56, -1234.56, 1234.56, 250, 1234, -12.5, -12.5] and imps[7] != imps[7] and imps[8] == 250 and imps[9] == -0.5 and imps[10] == 7.5, "banco: lee mal los importes: " + str(imps))
    serie = (datetime.date(2026, 12, 15) - datetime.date(1899, 12, 30)).days
    fechas = k.evaluate(f"['15/12/2026','15-12-26','2026-12-15','5.1.2026',{serie},'31/02/2026','hola'].map(leerFechaBanco)")
    ok(fechas == ["2026-12-15", "2026-12-15", "2026-12-15", "2026-01-05", "2026-12-15", "2026-02-31", ""] or fechas[:5] == ["2026-12-15"] * 3 + ["2026-01-05", "2026-12-15"], "banco: lee mal las fechas: " + str(fechas))
    csv1 = 'Cuenta;ES00 1234\n\nFecha operación;Fecha valor;Concepto;Importe;Saldo\n15/12/2026;15/12/2026;"RECIBO; LUZ";-1.234,56;10.000,00\n14/12/2026;14/12/2026;Transferencia de Pérez;250,00;11.234,56\n'
    r1 = k.evaluate("t => filasAMovs(partirCsv(t))", csv1)
    ok(r1 and [(m["fecha"], m["importe"], m["concepto"]) for m in r1["movs"]] == [("2026-12-15", -1234.56, "RECIBO; LUZ"), ("2026-12-14", 250, "Transferencia de Pérez")] and r1["saldo"] == 10000, "banco: CSV español mal leído: " + str(r1))
    csv2 = 'Fecha,Descripción,Cargo,Abono,Saldo\n2026-12-01,Pago proveedor,"1,234.56",,5000.00\n2026-12-02,Cobro cliente,,300.5,5300.5\n'
    r2_ = k.evaluate("t => filasAMovs(partirCsv(t))", csv2)
    ok(r2_ and [m["importe"] for m in r2_["movs"]] == [-1234.56, 300.5] and r2_["saldo"] == 5300.5, "banco: CSV con cargo y abono mal leído: " + str(r2_))
    r3 = k.evaluate("filasAMovs(leerHtmlTabla('<table><tr><th>F. Operación</th><th>Concepto</th><th>Importe</th></tr><tr><td>03/12/2026</td><td>Bizum</td><td>-15,00</td></tr></table>'))")
    ok(r3 and r3["movs"][0]["importe"] == -15 and r3["saldo"] is None, "banco: el Excel en HTML no se lee: " + str(r3))
    def n43(movs, saldo):
        l = ["11" + "2085" + "0100" + "0123456789" + "261201" + "261215" + "2" + "00000004500000" + "978" + "3" + "CONSTRUCCIONES PRUEBA".ljust(26) + "   "]
        for fecha, imp, ref2, extra in movs:
            l.append("22" + "    " + "0100" + fecha + fecha + "04" + "000" + ("2" if imp > 0 else "1") + f"{round(abs(imp) * 100):014d}" + "0" * 10 + "REF000000001" + ref2.ljust(16)[:16])
            if extra: l.append("23" + "01" + extra.ljust(38)[:38] + "".ljust(38))
        l.append("33" + "2085" + "0100" + "0123456789" + "00001" + "0" * 14 + "00001" + "0" * 14 + ("2" if saldo >= 0 else "1") + f"{round(abs(saldo) * 100):014d}" + "978" + "    ")
        l.append("88" + "9" * 18 + "000006".ljust(60))
        for x in l: assert len(x) == 80, (len(x), x)
        return "\r\n".join(l) + "\r\n"
    # Un cobro y un pago pendientes de verdad del programa, con su nombre en el banco
    pend = k.evaluate("(() => { const P = pendientesBanco(); const c = P.find(p => p.tipo === 'cobro' && p.quien), g = P.find(p => p.tipo === 'pago' && p.quien && P.filter(x => x.tipo === 'pago' && Math.abs(x.importe - p.importe) < .01).length === 1); return {c, g}; })()")
    texto43 = n43([("261212", pend["c"]["importe"], "", "TRANSFERENCIA DE " + pend["c"]["quien"].upper()), ("261213", -pend["g"]["importe"], pend["g"]["doc"] or "", "TRANSF. A " + pend["g"]["quien"].upper()), ("261214", -12, "", "COMISION")], 51234.56)
    r4 = k.evaluate("t => leerN43(t)", texto43)
    ok(len(r4["movs"]) == 3 and r4["movs"][0]["importe"] == pend["c"]["importe"] and r4["movs"][1]["importe"] == -pend["g"]["importe"] and r4["saldo"] == 51234.56 and r4["saldoFecha"] == "2026-12-15", "banco: Norma 43 mal leído: " + str(r4))
    ok(pend["c"]["quien"].upper()[:20] in r4["movs"][0]["concepto"], "banco: Norma 43 pierde el concepto complementario")
    # Subir el Norma 43 en Tesorería: casa, se revisa y se marca con la fecha del banco
    k.evaluate("ir('tesoreria')"); k.wait_for_timeout(300)
    ok("Cuadrar con el banco" in kt() and "no se guarda" in kt() and "Norma 43" in kt(), "banco: falta la caja o no explica qué se sube")
    k.set_input_files("[data-extracto]", {"name": "extracto.n43", "mimeType": "text/plain", "buffer": texto43.encode("latin-1")}); k.wait_for_timeout(700)
    ok(k.evaluate("banco && banco.movs.length") == 3 and "extracto.n43" in kt(), "banco: no abre el Norma 43 subido")
    ok(k.evaluate("banco.movs[0].par && banco.movs[0].ok && banco.movs[0].par.ids[0] === '%s'" % pend["c"]["id"]), "banco: no casa el cobro con su factura")
    ok(k.evaluate("banco.movs[1].par && banco.movs[1].ok && banco.movs[1].par.ids[0] === '%s'" % pend["g"]["id"]), "banco: no casa el pago con su compra")
    ok(k.evaluate("!banco.movs[2].par") and "Casan (2)" in kt() and "Sin pareja (1)" in kt(), "banco: la comisión casa con algo o no cuenta bien")
    ok("Marcar 1 cobro y 1 pago" in kt(), "banco: el botón no dice qué va a marcar")
    k.click('#contenido [data-accion="extracto-marcar"]'); k.wait_for_timeout(300)
    ok("1 cobro como cobrado y 1 pago como pagado" in k.inner_text(".dlg-txt"), "banco: no pide confirmación clara: " + k.inner_text(".dlg-txt"))
    k.click("[data-dlg=si]"); k.wait_for_timeout(1500)
    dd = k.evaluate("JSON.parse(localStorage.getItem(CLAVE_LOCAL))")
    ok(next(f for f in dd["facturas"] if f["id"] == pend["c"]["id"])["cobrado"] == "2026-12-12", "banco: el cobro no queda cobrado con la fecha del banco")
    ok(next(c for c in dd["costes"] if c["id"] == pend["g"]["id"])["pagado"] == "2026-12-13", "banco: el pago no queda pagado con la fecha del banco")
    ok("COMISION" not in json.dumps(dd) and "REF000000001" not in json.dumps(dd) and "extracto.n43" not in json.dumps(dd), "banco: el extracto se guarda en los datos")
    ok("has marcado 1 cobro y 1 pago" in kt() and "Marcado como cobrado" in (k.click('#contenido [data-accion="extracto-filtro"][data-v="todos"]') or k.wait_for_timeout(200) or kt()), "banco: no dice lo que ha marcado")
    k.click('#contenido [data-accion="extracto-deshacer"]'); k.wait_for_timeout(1500)
    dd = k.evaluate("JSON.parse(localStorage.getItem(CLAVE_LOCAL))")
    ok(not next(f for f in dd["facturas"] if f["id"] == pend["c"]["id"])["cobrado"] and not next(c for c in dd["costes"] if c["id"] == pend["g"]["id"])["pagado"], "banco: «Deshacer» no deja todo como estaba")
    ok("Usar como saldo de hoy" in kt(), "banco: no ofrece el saldo del extracto")
    k.click('#contenido [data-accion="extracto-saldo"]'); k.wait_for_timeout(300)
    ok(k.evaluate("D.ajustes.saldo") == 51234.56 and "Usar como saldo de hoy" not in kt(), "banco: no pone el saldo del extracto")
    k.click('#contenido [data-accion="extracto-cerrar"]'); k.wait_for_timeout(200)
    ok(k.evaluate("banco") is None and "Subir el extracto del banco" in kt(), "banco: «Cerrar el extracto» no lo cierra")
    # Extracto de ejemplo: varias facturas en un solo pago, uno para revisar y «No es ninguno»
    k.click('#contenido [data-accion="extracto-ejemplo"]'); k.wait_for_timeout(500)
    ok(k.evaluate("banco.movs.some(m => m.par && m.par.ids.length === 2 && m.ok)") and "2 facturas de" in kt(), "banco: no casa un pago de varias facturas del mismo proveedor")
    ok(k.evaluate("banco.movs.some(m => m.par && !m.ok)") and "Revísalo" in kt(), "banco: no deja para revisar el que no dice de quién es")
    i_ = k.evaluate("banco.movs.findIndex(m => m.par && m.par.ids.length === 1 && m.ok)")
    antes_ = k.inner_text('#contenido [data-accion="extracto-marcar"]')
    k.select_option(f'[data-ui="extracto-par"][data-i="{i_}"]', ""); k.wait_for_timeout(300)
    ok(k.evaluate(f"banco.movs[{i_}].par") is None and k.inner_text('#contenido [data-accion="extracto-marcar"]') != antes_, "banco: «No es ninguno» no lo quita")
    k.click('#contenido [data-accion="extracto-filtro"][data-v="sin"]'); k.wait_for_timeout(200)
    k.select_option(f'[data-ui="extracto-par"][data-i="{i_}"]', index=0); k.wait_for_timeout(300)
    ok(k.evaluate(f"!!banco.movs[{i_}].par && banco.movs[{i_}].ok"), "banco: no se puede volver a elegir la pareja")
    j_ = k.evaluate("banco.movs.findIndex(m => m.par && m.ok)")
    k.click('#contenido [data-accion="extracto-filtro"][data-v="con"]'); k.wait_for_timeout(200)
    k.uncheck(f'[data-ui="extracto-ok"][data-i="{j_}"]'); k.wait_for_timeout(300)
    ok(k.evaluate(f"!banco.movs[{j_}].ok"), "banco: la casilla no quita el movimiento de lo que se marca")
    k.screenshot(path="/tmp/claude-0/s/336742240879/scratchpad/banco-pc.png", full_page=False)
    # Archivos que no valen: Excel antiguo y texto sin columnas
    k.set_input_files("[data-extracto]", {"name": "movs.xls", "mimeType": "application/vnd.ms-excel", "buffer": b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + bytes(600)}); k.wait_for_timeout(400)
    ok("Excel antiguo" in (k.inner_text(".dlg-txt") if k.query_selector(".dlg-txt") else ""), "banco: no explica qué hacer con un .xls antiguo"); k.click("[data-dlg=si]")
    k.set_input_files("[data-extracto]", {"name": "nada.csv", "mimeType": "text/csv", "buffer": "hola;que tal\n1;2\n".encode()}); k.wait_for_timeout(400)
    ok("No encontramos" in (k.inner_text(".dlg-txt") if k.query_selector(".dlg-txt") else ""), "banco: no avisa de que el archivo no tiene movimientos"); k.click("[data-dlg=si]")
    # Excel (.xlsx) de verdad
    wb = openpyxl.Workbook(); ws = wb.active
    ws.append(["Movimientos de la cuenta"]); ws.append([])
    ws.append(["Fecha", "Fecha valor", "Concepto", "Importe", "Saldo"])
    ws.append([datetime.date(2026, 12, 14), datetime.date(2026, 12, 14), "TRANSF. A " + pend["g"]["quien"].upper(), -pend["g"]["importe"], 1000.5])
    ws.append([datetime.date(2026, 12, 13), datetime.date(2026, 12, 13), "Comisión", -3.2, 1500])
    xl = "/tmp/claude-0/s/336742240879/scratchpad/extracto.xlsx"; wb.save(xl)
    k.set_input_files("[data-extracto]", xl); k.wait_for_timeout(800)
    ok(k.evaluate("banco && banco.nombre") == "extracto.xlsx" and k.evaluate("banco.movs.map(m => [m.fecha, m.importe])") == [["2026-12-14", -pend["g"]["importe"]], ["2026-12-13", -3.2]] and k.evaluate("banco.saldo") == 1000.5, "banco: el Excel no se lee bien: " + str(k.evaluate("banco && banco.movs")))
    ok(k.evaluate("banco.movs[0].par && banco.movs[0].par.ids[0] === '%s'" % pend["g"]["id"]), "banco: del Excel no casa el pago")
    # Enlaces desde «Te deben» y «Pagos pendientes»
    k.evaluate("ir('certificaciones')"); k.wait_for_timeout(200)
    k.click('#contenido a[data-ir="tesoreria"]'); k.wait_for_timeout(300)
    ok(k.evaluate("actual") == "tesoreria", "banco: el enlace de «Te deben» no lleva a Tesorería")
    k.evaluate("ir('compras')"); k.wait_for_timeout(200)
    ok(k.query_selector('#contenido a[data-ir="tesoreria"]') is not None, "banco: falta el enlace en «Pagos pendientes»")
    # Móvil
    km = pag8(390, 844); km.goto(URL); km.wait_for_timeout(600); km.evaluate("ir('tesoreria')"); km.wait_for_timeout(200)
    km.click('#contenido [data-accion="extracto-ejemplo"]'); km.wait_for_timeout(500)
    ok(km.evaluate("document.documentElement.scrollWidth") <= 392, "banco: en el móvil se sale de ancho")
    km.query_selector("#banco-caja").screenshot(path="/tmp/claude-0/s/336742240879/scratchpad/banco-movil.png"); km.close()
    # La oficina: lo usa, pero el saldo de Ajustes lo pone el dueño
    k.evaluate("ponerLocal(CLAVE_ACCESOS_LOCAL, [...leerLocal(CLAVE_ACCESOS_LOCAL, []), {id:'acco8', token:'tokofi8tokofi8tokofi8tok', rol:'oficina', trabajador:D.trabajadores[1].id, nombre:'Oficina Ocho', margenes:false, creado:new Date().toISOString()}])")
    o8 = pag8(); o8.goto(URL + "?t=tokofi8tokofi8tokofi8tok"); o8.wait_for_timeout(900)
    o8.evaluate("ir('tesoreria')"); o8.wait_for_timeout(200)
    ok(o8.evaluate("ROL") == "oficina" and "Cuadrar con el banco" in o8.inner_text("#contenido"), "banco: la oficina no puede cuadrar con el banco")
    o8.set_input_files("[data-extracto]", {"name": "extracto.n43", "mimeType": "text/plain", "buffer": texto43.encode("latin-1")}); o8.wait_for_timeout(700)
    ok("Usar como saldo de hoy" not in o8.inner_text("#contenido"), "banco: la oficina puede cambiar el saldo de Ajustes")
    o8.click('#contenido [data-accion="extracto-marcar"]'); o8.wait_for_timeout(300); o8.click("[data-dlg=si]"); o8.wait_for_timeout(1600)
    dd = k.evaluate("JSON.parse(localStorage.getItem(CLAVE_LOCAL))")
    ok(next(f for f in dd["facturas"] if f["id"] == pend["c"]["id"])["cobrado"] == "2026-12-12", "banco: lo que marca la oficina no llega a los datos de la empresa")
    o8.close(); cx8.close()
    # Prueba terminada: sin caja del banco
    cx9 = b.new_context(viewport={"width": 1280, "height": 900}); w9 = cx9.new_page(); w9.on("pageerror", lambda e: E7.append(str(e)))
    w9.route("**/api/prueba/estado", lambda r: r.fulfill(json={"activa": False, "diasRestantes": 0, "fin": "2026-12-10T00:00:00Z", "datos": None}))
    w9.route("**/api/prueba/fotos**", lambda r: r.fulfill(json={"fotos": [], "max": 60}))
    w9.goto(WEB + "?t=tokdueno9tokdueno9tok"); w9.wait_for_timeout(800); w9.click("#ver-datos"); w9.wait_for_timeout(300)
    w9.evaluate("ir('tesoreria')"); w9.wait_for_timeout(200)
    ok("Cuadrar con el banco" not in w9.inner_text("#contenido"), "banco: con la prueba terminada deja subir el extracto")
    cx9.close()
    E1 += E7
    E1 += Ew4 + E2 + E3
    b.close()

ERR = [e for e in E1 if "404" not in e]
for x in I: print("·", x)
print("FALLOS", F)
print("ERR", ERR)
