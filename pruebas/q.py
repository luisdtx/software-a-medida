import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page()
    p.goto("http://localhost:8771/vista-previa/prueba-reformas.html"); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(400)
    print(p.evaluate(sys.argv[1]))
