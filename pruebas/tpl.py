import sys
from playwright.sync_api import sync_playwright
url=sys.argv[1]; nombre=sys.argv[2]
E=[]
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,tag in [(1280,"pc"),(390,"movil")]:
        p=b.new_page(viewport={"width":w,"height":900})
        p.on("pageerror", lambda e: E.append(str(e))); p.on("console", lambda m: E.append("console:"+m.text) if m.type=="error" and "404" not in m.text else None)
        p.on("dialog", lambda d: (E.append("nativo:"+d.message), d.accept()))
        p.goto(url); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(500)
        tabs=p.eval_on_selector_all(".pestanas [data-ir], [role=tab][data-ir]","xs=>xs.map(x=>x.dataset.ir)")
        for i,t in enumerate(tabs):
            p.click(f'[role=tab][data-ir="{t}"]'); p.wait_for_timeout(250)
            p.screenshot(path=f"/tmp/sam-{nombre}-{tag}-{i}-{t}.png", full_page=True)
            ov=p.evaluate("document.documentElement.scrollWidth - innerWidth")
            if ov>2: E.append(f"{tag} {t}: desborda {ov}px")
        # clicks every button safely
        if tag=="pc":
            for t in tabs:
                p.click(f'[role=tab][data-ir="{t}"]'); p.wait_for_timeout(150)
                n=p.eval_on_selector_all("section.vista:not([hidden]) button","xs=>xs.length")
                for k in range(n):
                    bs=p.query_selector_all("section.vista:not([hidden]) button")
                    if k<len(bs) and bs[k].is_visible():
                        txt=bs[k].inner_text()[:30]
                        if any(x in txt.lower() for x in ["borrar","vaciar","empezar"]): continue
                        try:
                            bs[k].click(timeout=2000); p.wait_for_timeout(80)
                            if p.query_selector(".dlg-fondo"):
                                if p.query_selector(".dlg input"): p.fill(".dlg input","15/03/2027")
                                p.click("[data-dlg=si]"); p.wait_for_timeout(60)
                        except Exception as ex: E.append(f"click {t}/{txt}: {str(ex)[:60]}")
        print(tag, "pestañas:", tabs)
    print("ERR:", E)
