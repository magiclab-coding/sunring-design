"""Generate example layouts and optionally verify Inkscape SVG round trips."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

root=Path(__file__).resolve().parents[1]
folder=root/"docs"/"planos"
folder.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-webgl"])
    page=browser.new_page(locale="es-ES")
    page.goto((root/"dist/index.html").as_uri())
    page.click("[data-tab=pattern]")
    for key in ["interior","exterior","collarA"]:
        page.click("[data-id="+key+"]")
        page.wait_for_function("k==='"+key+"'")
        if key=="collarA":
            page.click("#orn summary")
            page.select_option("#kind","curvos")
            page.fill("[data-art=count]","24")
            page.fill("[data-art=diameter]","2.7")
            page.fill("[data-art=phase]","12")
            page.fill("[data-art=length]","8")
        page.wait_for_timeout(350)
        if os.getenv("READ_BACK"):
            page.set_input_files("#file","/tmp/"+key+".svg")
            page.wait_for_timeout(500)
            print(key,page.inner_text("#notice"))
            assert page.evaluate("!!s.external[k] && !s.art[k].includes('360°') && inspection===null")
        else:
            with page.expect_download() as job:
                page.click("#layered")
            job.value.save_as(folder/(key+".svg"))
    browser.close()
