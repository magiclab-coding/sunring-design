"""Run with Playwright and Chromium. Set CHROMIUM to override the executable."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-webgl"])
    page = browser.new_page(locale="es-ES", viewport={"width":360,"height":640}, has_touch=True)
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto((Path(__file__).resolve().parents[1]/"dist/index.html").as_uri())
    page.set_default_timeout(6000)
    page.wait_for_function("!!s")
    assert page.evaluate("document.body.scrollWidth===360")
    page.uncheck("#rays")
    start = page.evaluate("s.angle")
    page.select_option("#month","2")
    page.wait_for_function("s.angle!=="+str(start))
    assert page.locator("#motion,#vertical").count() == 0
    view = "document.querySelector('#canvas').toDataURL()"
    page.wait_for_timeout(200)
    before = page.evaluate(view)
    page.mouse.move(110,220)
    page.mouse.down()
    page.mouse.move(146,219,steps=4)
    page.mouse.up()
    page.wait_for_timeout(200)
    assert page.evaluate(view) != before
    page.select_option("#month","6")
    page.check("#rays")
    page.click("[data-tab=pattern]")
    page.wait_for_selector("#spot")
    page.check("#grid")
    with page.expect_download() as downloaded:
        page.click("#down")
    svg = downloaded.value.path().read_text()
    assert "ZARAGOZA" in svg and "spot" not in svg and "b7c9cb" not in svg
    def upload(data):
        page.set_input_files("#file",dict(name="custom.svg",mimeType="image/svg+xml",buffer=data.encode()))
    upload(svg.replace("ZARAGOZA","TALLER"))
    page.wait_for_function("s.svg.includes('TALLER')")
    page.reload()
    page.click("[data-tab=pattern]")
    page.wait_for_function("s.svg.includes('TALLER')")
    upload(svg.replace("<title>","<script>alert(1)</script><title>"))
    page.wait_for_function("message.includes('vectores')")
    upload(svg.replace('height="14mm"','height="33mm"'))
    page.wait_for_function("message.includes('página')")
    assert page.evaluate("s.svg.includes('TALLER')")
    page.click("#restore")
    page.wait_for_function("s.svg.includes('ZARAGOZA')")
    # Pulsar «Recuperar original» puede desplazar la página y dejar el plano fuera de la pantalla.
    page.evaluate("document.querySelector('#patternview').scrollIntoView({block:'center',behavior:'instant'})")
    box = page.locator("#patternview").bounding_box()
    X,Y = box["x"]+130,box["y"]+40
    session = page.context.new_cdp_session(page)
    for event,d in [("touchStart",25),("touchMove",70),("touchEnd",0)]:
        session.send("Input.dispatchTouchEvent",{"type":event,"touchPoints":[dict(x=X+i*d,y=Y,id=i+1) for i in [-1,1]] if d else []})
    page.wait_for_function("!document.querySelector('#patternview svg').style.transform.includes('scale(1)')")
    print("SVG, touch, month, drag, persistence and fallback OK")
    assert not errors,errors
    browser.close()
