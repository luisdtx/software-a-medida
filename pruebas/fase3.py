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
    b.close()

ERR = [e for e in E1 if "404" not in e]
for x in I: print("·", x)
print("FALLOS", F)
print("ERR", ERR)
