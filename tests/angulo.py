"""Ángulo base automático: ubicación, modelo, valor a mano y diseños de antes."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"])
    page = browser.new_page(locale="es-ES", viewport={"width": 1220, "height": 860})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((root/"dist/index.html").as_uri())
    page.wait_for_function("!!s")
    page.evaluate("for(const id of ['aperture','location'])document.getElementById(id).open=true")
    tick, angle = page.locator("#autoAngle"), page.locator("[data-key=angle]")
    until = lambda value: page.wait_for_function(f"p.angle==={value}&&document.querySelector('[data-key=angle]').value==='{value}'")
    assert tick.is_checked() and angle.input_value() == "15"
    # Buscador, coordenadas y mapa.
    page.fill("#place", "Madrid")
    page.locator(".matches button").first.click()
    page.fill("[data-key=lat]", "60")
    until(11)
    page.locator(".world").click(position={"x": 60, "y": 60})
    page.wait_for_function("p.angle===suitedAngle(p)&&p.lat!==60")
    page.fill("[data-key=lat]", "41.6488")
    until(15)
    # A mano se desmarca, y cambiar de ciudad ya no lo toca. Al marcarlo se recalcula.
    angle.fill("22")
    page.wait_for_function("p.angle===22&&!document.querySelector('#autoAngle').checked")
    page.fill("[data-key=lat]", "60")
    page.wait_for_function("p.lat===60&&s.alt!==undefined")
    page.wait_for_timeout(200)
    assert page.evaluate("p.angle") == 22
    tick.check()
    until(11)
    # Cada modelo usa su proporción.
    page.evaluate("changeMode('fijo',false)")
    until(26.5)
    page.evaluate("changeMode('movil2',true)")
    until(11)
    # Lo guardado sin este dato conserva el ángulo, aquí y al abrir un proyecto.
    old = page.evaluate("(()=>{const {auto,...q}={...p,lat:41.6488,angle:20};return [checkedRing(q).auto,checkedRing(q).angle,checkedRing({...q,angle:15}).auto,checkedRing({...q,auto:true}).auto]})()")
    assert old == [False, 20, True, True], old
    page.evaluate("(()=>{const {auto,...q}={...p,angle:20};cancelAnimationFrame(frame);localStorage.setItem('sunring-design-v1',JSON.stringify(q))})()")
    page.reload()
    page.wait_for_function("!!s")
    page.wait_for_timeout(200)
    assert page.evaluate("[p.angle,p.auto]") == [20, False]
    assert not errors, errors
    print("OK")
