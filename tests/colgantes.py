"""Colgantes: cada opción se dibuja y se exporta en los tres modelos, sin perder grabado y sobre el centro de gravedad."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
PARTS = {"muescas": [], "asa": ["colgante"], "pomo": ["colgante", "pomo", "remache"], "fronton": ["colgante", "argolla"], "marca": []}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"])
    page = browser.new_page(locale="es-ES", viewport={"width": 1220, "height": 860})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((root/"dist/index.html").as_uri())
    page.wait_for_function("!!s")
    assert page.eval_on_selector_all("select[data-key=hook] option", "o=>o.map(x=>x.value)") == list(PARTS)
    for mode in ("fijo", "movil1", "movil2"):
        page.evaluate("m=>changeMode(m,true)", mode)
        page.wait_for_function("m=>p.mode===m&&!!s", arg=mode)
        for hook, parts in PARTS.items():
            page.select_option("select[data-key=hook]", hook)
            page.wait_for_function("h=>p.hook===h", arg=hook)
            page.wait_for_timeout(120)
            missing, found, shift, scad = page.evaluate("[combine(p).missing,pendantParts(p),pendant(p).shift,cad(p)]")
            assert not missing and found == parts, (mode, hook, missing, found)
            assert "NaN" not in scad and "undefined" not in scad, (mode, hook)
            # Desvíos medidos en los sólidos de OpenSCAD: 0,085, 0,66 y 0 mm.
            want = 0 if hook == "marca" else {"fijo": -.085, "movil1": -.66, "movil2": 0}[mode]
            assert abs(shift-want) < .04, (mode, hook, shift)
            note = page.inner_text("#warnings")
            assert ("Dos asientos" in note) == (hook in ("pomo", "fronton")), (mode, hook, note)
            assert ("Sin colgante" in note) == (hook == "marca"), (mode, hook, note)
    # Un diseño guardado con uno de los arcos de alambre antiguos se abre con el asa.
    page.evaluate("p.hook='oval';localStorage.setItem('sunring-design-v1',JSON.stringify(p))")
    page.reload()
    page.wait_for_function("!!s")
    assert page.evaluate("p.hook") == "asa"
    assert not errors, errors
    browser.close()
    print("OK")
