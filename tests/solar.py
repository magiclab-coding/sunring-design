"""Dual locations, flags, date controls and compact layout. Optional captures for review."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from modo import choose_mode
base = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(locale="es-ES",viewport=dict(width=1220,height=860))
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg: print(msg.text[:500]) if msg.type=='error' else None)
    page.goto((base/'dist/index.html').as_uri())
    page.wait_for_function('!!s')
    def snap(name):
        page.wait_for_timeout(650)
        if os.getenv('SNAPS'):
            page.screenshot(path=str(base/'docs'/('revision-'+name+'.jpg')),quality=87)
    snap('solar')
    page.fill('#annual','365')
    page.wait_for_function('p.month===12&&p.day===31')
    page.fill('#annual','171')
    page.wait_for_function('p.month===6&&p.day===20')
    page.wait_for_timeout(200)
    page.eval_on_selector('#vertical',"(e)=>{e.value=0;e.dispatchEvent(new Event('input',{bubbles:true}))}")
    page.wait_for_function('Math.abs(s.yaw)<1')
    choose_mode(page,'movil2')
    page.click('#location summary')
    page.fill('#placeB','Madrid')
    page.locator('.matches button').first.click()
    page.wait_for_function("p.placeB==='Madrid'&&s.svg.includes('MADRID')")
    assert page.evaluate("p.place==='Zaragoza'&&Math.abs(sunringWindow(p).center+sunringWindow(p,'B').center-180)>.00001")
    page.select_option('select[data-key=hook]','oval')
    page.click('#explode')
    page.evaluate('scrollTo(0,0)')
    snap('montaje')
    if os.getenv('SNAPS'):
        Path('/tmp/revision.scad').write_text(page.evaluate('cad(p)'))
    choose_mode(page,'fijo')
    page.click('[data-tab=pattern]')
    page.evaluate('scrollTo(0,0)')
    snap('plano')
    assert page.evaluate("!s.missing.length && ringMonthNames().every(m=>s.svg.includes('>'+m+'<'))")
    assert page.evaluate("""() => {
      const t={...defaults,lat:23,d:23,t:1.5,hour:12};
      return !dayRay(t,172).valid && dayRay({...t,lat:41.6488},172).valid;
    }""")
    page.set_viewport_size(dict(width=360,height=640))
    page.click('[data-tab=model]')
    choose_mode(page,'movil2')
    assert page.evaluate('document.body.scrollWidth===360')
    page.evaluate("update()")
    page.goto((base/'dist/guia.html').as_uri())
    assert page.locator('table .current').count()==2
    assert page.evaluate('document.body.scrollWidth===360')
    page.set_viewport_size(dict(width=1024,height=800))
    page.evaluate("document.getElementById('tabla').scrollIntoView()")
    snap('tabla')
    assert not errors,errors
    print('OK')
