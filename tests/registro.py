"""Exercise the layered SVG workflow in Chromium with optional screenshot output."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from modo import choose_mode

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
        args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    page = browser.new_page(locale="es-ES", viewport={"width":1260,"height":920},has_touch=True)
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("console",lambda m: print(m.text[:250]) if m.type=="error" else None)
    page.goto((root/"dist/index.html").as_uri())
    page.click("[data-tab=pattern]")
    def check():
        page.wait_for_timeout(250)
        page.wait_for_function("inspection!==undefined")
        assert page.evaluate("inspection!=='error'")
        print(page.evaluate("[k, $('overlap').textContent, document.body.scrollWidth]"))
    def shot(name):
        if os.getenv("CAPTURES"):
            page.evaluate("window.scrollTo(0,0)")
            page.wait_for_timeout(350)
            page.screenshot(path=str(root/"docs"/(name+".png")))
    def upload(svg,target="#file"):
        page.set_input_files(target,dict(name="externo.svg",mimeType="image/svg+xml",buffer=svg.encode()))
    def download(button):
        with page.expect_download() as e:
            page.click(button)
        return e.value.path().read_text()
    check()
    for key in ["interior","exterior","collarA"]:
        page.click("[data-id="+key+"]")
        check()
        assert page.evaluate("inspection===null")
        if key=="interior":
            page.fill("#degrees","6")
            page.wait_for_function("s.art[k].includes('clipPath')")
        ref=download("#layered")
        assert ref.count('inkscape:groupmode="layer"')==6
        assert ref.count('sodipodi:insensitive="true"')==4
        assert all(str(t)+"°" in ref for t in (0,180,360))
        assert not any(t in download("#down") for t in ["sr-escalas","sodipodi:","sr-exclusiones"])
        upload(ref)
        page.wait_for_function("!!s.external[k]")
        assert page.evaluate("!s.art[k].includes('sr-escalas')&&!s.art[k].includes('360°')")
        page.click("#restore")
        page.wait_for_function("!s.external[k]")
    page.click("#orn summary")
    page.select_option("#kind","curvos")
    page.fill("[data-art=count]","24")
    page.fill("[data-art=diameter]","2.7")
    page.fill("[data-art=phase]","12")
    page.fill("[data-art=length]","8")
    page.click("#orn summary")
    page.click("#orn summary")
    check()
    assert page.evaluate("""s.art[k].includes('r="1.35"')&&p.ap===.4""")
    shot("editor-aro")
    assert page.evaluate("inspection===null")
    assert page.evaluate("""() => {
        const doc=new DOMParser().parseFromString(s.art[k],'image/svg+xml');
        const paths=[...doc.querySelectorAll('path')];
        return paths.length===24 && paths.every(path=>[...path.getAttribute('d').matchAll(/[ML](-?[0-9.]+) /g)]
            .every(m=>+m[1]>=0&&+m[1]<=dimensions(s.art[k])[0]));
    }""")
    page.click("[data-tab=model]")
    page.wait_for_timeout(900)
    shot("aro-3d")
    page.click("[data-tab=pattern]")
    ref=download("#layered")
    center=page.evaluate("mount(p,k).x")
    dot=f'<circle cx="{center}" cy="7" r=".7" fill="#121918"/>'
    upload(ref.replace('id="sr-grabado" inkscape:groupmode="layer" inkscape:label="Grabado" >','id="sr-grabado">'+dot))
    page.wait_for_function("!!s.external[k]")
    page.wait_for_selector("#patternview .conflict")
    check()
    page.click("#orn summary")
    shot("interferencia")
    page.select_option("#month","2")
    check()
    assert page.evaluate("!!inspection")
    page.click("#restore")
    page.fill("#degrees","12.5")
    page.wait_for_function("settings(p,k).turn===12.5")
    page.click("#grip")
    box=page.locator("#patternview").bounding_box()
    page.mouse.move(box["x"]+50,box["y"]+40)
    page.mouse.down()
    page.mouse.move(box["x"]+100,box["y"]+40,steps=4)
    page.mouse.up()
    assert page.evaluate("settings(p,k).turn>12.5")
    page.click("#zero")
    page.click("#orn summary")
    upload('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M1 1L9 9" stroke="black"/></svg>',"#motif")
    page.wait_for_function("settings(p,k).style==='svg'&&s.art[k].includes('M1 1L9 9')")
    page.click("#standard")
    page.click("#orn summary")
    page.set_viewport_size({"width":360,"height":720})
    check()
    assert page.evaluate("document.body.scrollWidth===360")
    shot("aro-compact")
    for mode in ["fijo","movil2"]:
        page.click("[data-tab=model]")
        choose_mode(page,mode)
        page.click("[data-preset="+mode+"]")
        page.click("[data-tab=pattern]")
        for key in page.evaluate("Object.keys(s.art)"):
            page.click("[data-id="+key+"]")
            check()
            assert page.evaluate("inspection===null")
            assert page.evaluate("document.body.scrollWidth===360")
    assert not errors,errors
    browser.close()
    print("OK")
