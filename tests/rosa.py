"""Rosa de los vientos: el Sol que entra por el agujero está donde dice la rosa, a cualquier hora, lugar y cara."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
CHECK = """() => {
  const rad=Math.PI/180;let worst=0,count=0;const sides={};
  for(const mode of ['fijo','movil1','movil2'])for(const face of mode==='movil2'?['A','B']:['A'])
    for(const lat of [-41,-10,20,41.65,60])for(const month of [3,6,9,12])for(const hour of [8,10,12,14,16]){
      const q={...defaults,mode,face,lat,latB:lat,month,day:21,hour,angle:mode==='fijo'?36:15,w:mode==='movil2'?18:14},r=solar(q);
      if(!r.valid)continue;
      // Rayo dibujado, del impacto al agujero: es la dirección del Sol en el anillo.
      const a=r.angle*rad,b=r.hit*rad,x=r.rg*Math.cos(a)-r.ri*Math.cos(b),y=r.rg*Math.sin(a)-r.ri*Math.sin(b),z=r.z-r.targetZ;
      const n=ringNorth(q,r),flat=Math.hypot(x,z),alt=Math.atan2(y,flat);
      const north=(x*Math.cos(n)+z*Math.sin(n))/flat,east=(z*Math.cos(n)-x*Math.sin(n))/flat;
      // Declinación que sale de esa altura y ese acimut. Debe ser la del día.
      const dec=Math.asin(Math.sin(lat*rad)*Math.sin(alt)+Math.cos(lat*rad)*Math.cos(alt)*north)/rad;
      worst=Math.max(worst,Math.abs(dec-r.dec));count++;
      if(hour!==12&&Math.sign(east)!==(hour<12?1:-1))worst=999;
    }
  return [worst,count];
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"])
    page = browser.new_page(locale="es-ES", viewport={"width": 1220, "height": 860})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((root/"dist/index.html").as_uri())
    page.wait_for_function("!!s&&document.querySelectorAll('#rose text:not(.note)').length===4")
    worst, count = page.evaluate(CHECK)
    print(worst, count)
    assert count > 100 and worst < .2, (worst, count)
    rose = lambda: page.inner_html("#rose")
    before = rose()
    page.locator("#hour").fill("900")
    page.wait_for_function("h=>document.querySelector('#rose').innerHTML!==h", arg=before)
    page.click("#explode")
    page.wait_for_function("document.querySelector('#rose').style.display==='none'")
    page.click("#explode")
    page.wait_for_function("document.querySelector('#rose').style.display===''")
    # «Vista frontal» pone el anillo de frente a cualquier hora, y también tras mover la cámara o cambiar la fecha.
    page.evaluate("()=>{const draw=drawRose;window.seen=null;window.drawRose=(p,s,orbit,pitch,on)=>{seen=[orbit,pitch,s.turn];draw(p,s,orbit,pitch,on)};changeMode('fijo',true)}")
    for hour, month in ((9.6, 12), (15, 12), (10, 1)):
        page.evaluate("([h,m])=>{$('month').value=m;setDate();p.hour=h;update()}", [hour, month])
        page.wait_for_timeout(80)
        for _ in range(2):
            page.click("#front")
            page.wait_for_timeout(80)
            orbit, pitch, turn = page.evaluate("seen")
            assert abs(turn) > 1 and orbit == 0 and pitch == 0, (hour, month, orbit, pitch, turn)
    # El Sol sube con su altura: a mediodía queda por encima de donde estaba por la mañana, y de noche, bajo el horizonte.
    sky = """h=>{changeMode('fijo',true);p.hour=h;update();const el=document.querySelector('#rose .sun'),foot=document.querySelector('#rose .climb').getAttribute('d').slice(1).split('L')[0].split(' ');
      return {alt:s.alt,up:foot[1]-el.getAttribute('cy'),night:el.classList.contains('night'),note:[...document.querySelectorAll('#rose .note')].map(t=>t.textContent)}}"""
    low, noon, night = (page.evaluate("async h=>{const r=(" + sky + ")(h);await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);return (" + sky + ")(h)}", h) for h in (8, 12, 23))
    print(low, noon, night)
    assert 0 < low["up"] < noon["up"] and not noon["night"], (low, noon)
    assert noon["note"][0] == f"Altura {round(noon['alt'])}°", noon
    assert night["up"] < 0 and night["night"] and night["note"] == ["Sol bajo el horizonte"], night
    assert not errors, errors
    browser.close()
    print("OK")
