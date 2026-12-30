"""Tamaños de 20 mm a 1 m, aro central a medida y perspectiva."""
from pathlib import Path
import io
import json
import math
import os
import re
import zipfile
from playwright.sync_api import sync_playwright
from modo import choose_mode

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"])
    page = browser.new_page(locale="es-ES", viewport={"width": 1220, "height": 860})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((root/"dist/index.html").as_uri())
    page.wait_for_function("!!s")
    page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    value = lambda key: float(page.input_value(f"[data-key={key}]"))
    real = lambda: page.evaluate("[p.d,p.w,p.t].map(v=>real(p,v))")

    def size(d, w, t):
        for key, v in (("d", d), ("w", w), ("t", t)):
            page.fill(f"[data-key={key}]", str(v))
            page.press(f"[data-key={key}]", "Tab")
        page.wait_for_function("v=>[p.d,p.w,p.t].every((x,i)=>Math.abs(real(p,x)-v[i])<.01)", arg=[d, w, t])
        page.wait_for_timeout(120)

    # Se puede escribir una medida tras otra sin esperar al dibujo.
    assert page.evaluate("""()=>{const put=(k,v)=>{const el=document.querySelector(`[data-key=${k}]`);el.value=v;for(const t of ['input','change'])el.dispatchEvent(new Event(t,{bubbles:true}))};
      put('d',1000);put('w',2000);put('t',300);return [p.d,p.w,p.t].map(v=>real(p,v)).join()}""") == "1000,2000,300"
    # Los tamaños de siempre se calculan igual que antes: escala 1.
    for d, w, t in ((20, 10, 1), (24, 14, 2), (120, 40, 5)):
        size(d, w, t)
        assert page.evaluate("p.scale") == 1
    # La escala crece de forma continua desde 120 mm.
    assert page.evaluate("ringScale(121,40,5)") < 1.05

    for mode in ("fijo", "movil1", "movil2"):
        choose_mode(page, mode)
        page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        for box in ((1000, 2000, 300), (1000, 1000, 50), (1000, 100, 10), (400, 300, 20), (1000, 14, 2)):
            size(*box)
            state = page.evaluate("""()=>{const g=ringGeometry(p);return {k:p.scale,ok:Object.values(g).every(v=>typeof v==='boolean'||Number.isFinite(v)),
              inner:g.inner,cad:cad(p),lost:s.missing,art:Object.values(s.art).every(x=>!/NaN|Infinity/.test(x)),
              times:[8,9,10,11,12,13,14,15,16].filter(h=>dayRay({...p,hour:h},dayNumber(p)).valid).length}}""")
            assert state["ok"] and state["art"] and state["inner"] > 0 and "NaN" not in state["cad"], (mode, box)
            assert page.evaluate("[...document.querySelectorAll('[data-key]')].every(x=>x.checkValidity())"), (mode, box)
            if box[1] >= 300:
                assert not state["lost"], (mode, box, state["lost"])
            # Si la forma tapa el Sol, se avisa.
            assert (page.evaluate("readable()") < .6) == ("horas de sol del año" in page.text_content("#warnings")), (mode, box)
            print(mode, box, round(state["k"], 2), state["times"], round(page.evaluate("readable()"), 2), state["lost"], page.text_content("#warnings")[:160])

    # Los archivos salen a su medida real y se pueden volver a importar.
    size(1000, 2000, 300)
    page.click("#export")
    with page.expect_download() as info:
        page.get_by_text("Todo para láser · ZIP").click()
    pack = zipfile.ZipFile(io.BytesIO(Path(info.value.path()).read_bytes()))
    with page.expect_download() as info:
        page.get_by_text("Grabado interior · SVG").click()
    page.click("#dialog .close")
    for source in (pack.read("laser/interior.svg").decode(), Path(info.value.path()).read_text()):
        w, h = map(float, re.search(r'width="([\d.]+)mm" height="([\d.]+)mm"', source).groups())
        assert abs(w-2*math.pi*200) < .1 and abs(h-2000) < .1, (w, h)
    dxf = [float(v) for v in re.findall(r"\n\s*1[01]\s*\n\s*(-?[\d.]+)", pack.read("laser/interior.dxf").decode())]
    assert dxf and 1000 < max(dxf) < 1257.5, dxf and max(dxf)
    page.click('[data-tab="pattern"]')
    page.set_input_files("#file", info.value.path())
    page.wait_for_function("!!s.external.interior")
    page.click("#restore")
    page.click('[data-tab="model"]')

    # Un proyecto guardado vuelve igual, y uno con medidas imposibles no entra.
    assert page.evaluate("()=>{const q=checkedRing(JSON.parse(JSON.stringify(p)));return ['d','w','t','scale','ap'].every(k=>q[k]===p[k])}")
    for bad in ({"scale": 3}, {"d": 50000}, {"t": 19}):
        assert page.evaluate("b=>{try{checkedRing({...p,...b});return false}catch{return true}}", bad), bad

    # Aro central a medida: manda el número y los aros extremos se reparten el resto.
    page.click("[data-preset]")
    page.wait_for_function("p.d===24&&p.scale===1&&p.w===18")
    page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    page.wait_for_timeout(100)
    auto = value("middle")
    page.fill("[data-key=middle]", "6")
    page.wait_for_function("p.collars==='medida'&&Math.abs(ringGeometry(p).separator-6)<1e-6")
    page.press("[data-key=middle]", "Tab")
    page.wait_for_function("document.querySelector('[data-key=collars]').value==='medida'")
    assert auto < 6 and "separador" in page.evaluate("cad(p)")
    low, high = page.evaluate("middleRange(p)")
    assert low == 2 and page.evaluate("(p.w-ringGeometry({...p,middle:99}).span)/2") >= 3-1e-9
    # Collares, meses y aro central van con las medidas. El aro central baja hasta 2 mm.
    assert page.evaluate("['collars','middle','months'].every(k=>document.querySelector(`#geometry [data-key=${k}]`))")
    page.fill("[data-key=middle]", "2")
    page.press("[data-key=middle]", "Tab")
    page.wait_for_function("Math.abs(ringGeometry(p).separator-2)<1e-6")
    assert page.evaluate("solar(p).missing") == []
    page.select_option("[data-key=collars]", "separados")
    page.wait_for_function("v=>Math.abs(ringGeometry(p).separator-v)<.01", arg=auto)

    # La perspectiva se enciende y se apaga, y se recuerda.
    before = page.get_attribute("#perspective", "aria-pressed")
    page.click("#perspective")
    assert page.get_attribute("#perspective", "aria-pressed") != before
    page.reload()
    page.wait_for_function("!!s")
    assert page.get_attribute("#perspective", "aria-pressed") != before
    assert not errors, errors
