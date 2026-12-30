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
    assert page.evaluate("$('month').value==='6'&&$('day').value==='20'&&$('dateout').textContent==='20 JUN'")
    page.select_option('#month','9')
    page.wait_for_function("$('annual').value==='263'")
    # Cambiar la fecha no mueve la cámara, con el deslizador, el mes o el día, en los tres modelos.
    page.evaluate("(()=>{const draw=window.drawRose;window.drawRose=(p,s,orbit,pitch,on)=>{window.eye=[orbit-(s.turn||0)*Math.PI/180,pitch];draw(p,s,orbit,pitch,on)}})()")
    for mode in ('fijo','movil2','movil1'):
        choose_mode(page,mode)
        box=page.locator('#stage canvas').bounding_box()
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);page.mouse.down()
        page.mouse.move(box['x']+box['width']/2+90,box['y']+box['height']/2+20,steps=4);page.mouse.up()
        page.wait_for_timeout(900)
        eye=page.evaluate('window.eye')
        for change in (lambda:page.fill('#annual','352'),lambda:page.select_option('#month','6'),lambda:page.select_option('#day','3')):
            change();page.wait_for_timeout(400)
            now=page.evaluate('window.eye')
            assert max(abs(a-b) for a,b in zip(eye,now))<1e-6,(mode,eye,now)
    # Y el anillo gira poco a poco, sin saltos de un día a otro, tenga o no lectura.
    jump=page.evaluate("""()=>{let worst=0;for(const mode of ['fijo','movil1','movil2'])for(const order of ['seguidos','doblados'])for(const hour of [7,9.47,12,15.5]){
      const q={...defaults,mode,order,w:18,hour,angle:mode==='fijo'?36:15};let last=null;
      for(let n=1;n<=365;n++){const {turn}=dayRay(q,n);if(last!==null)worst=Math.max(worst,Math.abs(turn-last));last=turn}}return worst}""")
    print('salto',jump)
    # Solo se acerca a 10° en el fijo de ida y vuelta, a mediodía de junio, donde deja de haber lectura.
    assert jump<12
    # El anillo y los collares se colocan solos: en cada fecha con lectura, el rayo sale por el orificio,
    # girado lo que dice s.turn, y cae en la fila del día.
    off=page.evaluate("""()=>{let worst=0,seen=0,turns={};
      for(const mode of ['fijo','movil1','movil2'])for(const face of mode==='movil2'?['A','B']:['A']){
        const q={...defaults,mode,w:18,angle:mode==='fijo'?36:15,face},all=[];
        for(let n=1;n<=365;n+=4)for(const hour of [9,12,15]){
          const r=dayRay({...q,hour},n);if(!r.valid)continue;seen++;all.push(r.angle);
          worst=Math.max(worst,Math.abs(landing(q,r)-r.targetZ));
        }
        turns[mode+face]=Math.max(...all)-Math.min(...all);
      }
      function landing(q,r){
        const g=ringGeometry(q),a=r.angle*Math.PI/180,h=r.hit*Math.PI/180,alt=r.alt*Math.PI/180;
        // Recorrido entre el orificio y el punto de luz en el plano del anillo; el resto del rayo va a lo largo del eje.
        const x=r.rg*Math.cos(a)-g.inner*Math.cos(h),y=r.rg*Math.sin(a)-g.inner*Math.sin(h),down=y/Math.sin(alt);
        const axial=Math.sqrt(Math.max(0,down*down-x*x-y*y)),z=r.z;
        return [z+axial,z-axial].reduce((b,v)=>Math.abs(v-r.targetZ)<Math.abs(b-r.targetZ)?v:b);
      }
      return [worst,seen,turns]}""")
    print(off)
    assert off[0]<.02 and off[1]>900 and off[2]['fijoA']<.001 and min(off[2][k] for k in ('movil1A','movil2A','movil2B'))>10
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
