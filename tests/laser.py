"""Archivos para láser: cada superficie sale entera, a su medida y sin repetir trazos en el cierre."""
from pathlib import Path
import io
import math
import os
import re
import zipfile
from playwright.sync_api import sync_playwright
from modo import choose_mode

root = Path(__file__).resolve().parents[1]
FILES = {"fijo": {"interior", "exterior"}, "movil1": {"interior", "exterior", "collar-a"}, "movil2": {"interior", "exterior", "collar-a", "collar-b"}}

def layers(svg):
    """Trazos de cada capa, como listas de puntos."""
    out = {}
    for name, body in re.findall(r'<g id="(\w+)" data-capa[^>]*>(.*?)</g>', svg, re.S):
        out[name] = [[float(v) for v in re.findall(r"-?\d*\.?\d+(?:e-?\d+)?", d)] for d in re.findall(r' d="([^"]+)"', body)]
    return out

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"])
    page = browser.new_page(locale="es-ES", viewport={"width": 1220, "height": 860})
    errors, asked = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: asked.append(r.url))
    page.goto((root/"dist/index.html").as_uri())
    page.wait_for_function("!!s")
    # El convertidor pesa: solo se pide al exportar.
    assert not any("/laser.js" in u for u in asked)
    for mode, names in FILES.items():
        choose_mode(page, mode)
        page.wait_for_function("m=>p.mode===m&&!!s", arg=mode)
        page.click("#export")
        with page.expect_download() as info:
            page.get_by_text("Todo para láser · ZIP").click()
        data = Path(info.value.path()).read_bytes()
        if os.getenv("KITS"):
            Path(os.environ["KITS"], "ring-"+mode+".zip").write_bytes(data)
        page.click("#dialog .close")
        pack = zipfile.ZipFile(io.BytesIO(data))
        assert set(pack.namelist()) == {"laser/leeme.txt"} | {"laser/"+n+e for n in names for e in (".svg", ".dxf")}, pack.namelist()
        assert "AVISO" not in pack.read("laser/leeme.txt").decode()
        size = page.evaluate("()=>{const g=ringGeometry(p);return {w:p.w,inner:g.inner,outer:g.outer,collar:g.optical+g.bandWall,band:2*g.halfBand}}")
        for name in names:
            svg = pack.read("laser/"+name+".svg").decode()
            w, h = map(float, re.search(r'width="([\d.]+)mm" height="([\d.]+)mm"', svg).groups())
            radius = size["inner"] if name == "interior" else size["collar"] if "collar" in name else size["outer"]
            # El desarrollo mide lo que la circunferencia que se graba.
            assert abs(w-2*math.pi*radius) < .01, (mode, name, w, radius)
            assert abs(h-(size["band"] if "collar" in name else size["w"])) < .01, (mode, name, h)
            assert "<text" not in svg
            found = layers(svg)
            assert "referencia" in found and "corte" not in found, (mode, name)
            assert found.get("grabado") or found.get("cifras"), (mode, name)
            assert "SECTION" in pack.read("laser/"+name+".dxf").decode()
            for layer, shapes in found.items():
                for shape in shapes:
                    assert min(shape) > -.01 and max(shape[::2]) < max(w, h)+.01, (mode, name, layer)
    assert not errors, errors
    browser.close()
    print("OK")
