"""Doble collar: ancho a la medida del agujero, tres aros iguales y lectura en todo el rango."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from modo import choose_mode

root = Path(__file__).resolve().parents[1]
RANGE = """() => {
  const out=[];
  for(const [w,d,ap,shape] of [[10,24,.4,'circular'],[12,24,.4,'circular'],[14,24,.4,'circular'],[17,24,.4,'circular'],
      [18,24,.4,'circular'],      [20,24,.4,'circular'],[20,24,.4,'ranura'],[28,24,.4,'circular'],[28,48,1,'cuadrado'],[40,60,.8,'circular']]){
    const q={...defaults,mode:'movil2',w,d,ap,shape},g=ringGeometry(q),e=sunlightEngraving(q);
    let day=0,read=0;
    for(const face of ['A','B'])for(let n=1;n<=365;n+=7)for(let hour=4;hour<=20;hour+=.5){
      const r=dayRay({...q,...dayParts(n),hour,face},n);
      if(r.alt>0){day++;read+=r.valid}
    }
    out.push({w,d,ap,shape,separator:g.separator,ends:(w-g.span)/2,collar:2*g.halfBand,flat:e.flat,
      rim:g.halfBand-e.mouthZ-slotReach(q),total:2*(g.halfBand+g.axialGap)*2+g.separator-g.span,
      apart:2*g.center-2*g.halfBand,missing:solar(q).missing,read:read/day});
  }
  return out;
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"])
    page = browser.new_page(locale="es-ES", viewport={"width": 1220, "height": 860})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((root/"dist/index.html").as_uri())
    page.wait_for_function("!!s")
    rows = page.evaluate(RANGE)
    for r in rows:
        print({k: round(v, 3) if isinstance(v, float) else v for k, v in r.items()})
        assert r["rim"] >= .119, r           # el avellanado nunca corta el borde
        assert abs(r["total"]) < 1e-9, r     # collares, holguras y aro central llenan la pista
        assert r["apart"] > 0, r
        assert r["read"] == 1, r             # ninguna lectura perdida con el Sol sobre el horizonte
        assert r["separator"] == 0 or r["separator"] >= 3.8 and abs(r["separator"]-r["ends"]) < 1e-9, r
        if r["w"] >= 14: assert not r["missing"], r
    assert [r["separator"] > 0 for r in rows if r["d"] == 24 and r["shape"] == "circular"] == [False]*4+[True]*3
    # Con la base más inclinada los dos calendarios se acercan en el aro central y aun así caben.
    assert page.evaluate("solar({...defaults,mode:'movil2',w:20,angle:35}).missing") == []
    # Cada cara se lee por su lado: la letra de B va girada media vuelta respecto a la de A.
    for w in (14, 18):
        turns = page.evaluate("""w=>[...solar({...defaults,mode:'movil2',w}).calendarSvg.matchAll(/translate\\(([\\d.]+) [^)]*\\) rotate\\((-?90)\\)/g)]
          .map(m=>[+m[1]>Math.PI*12,+m[2]])""", w)
        assert len(turns) == 24 and all(r == (90 if a else -90) for a, r in turns), turns
    # La ciudad de cada collar va por fuera, en el aro de su lado, con la misma letra y a la misma distancia del borde de abajo.
    cities = page.evaluate("""()=>{const out=[];for(const w of [14,18,24])for(const [lat,latB,place,placeB] of [[41.65,51.5,'Zaragoza','London'],[-35,60,'Santiago de Compostela','Oslo'],[0,41.65,'Quito','Las Palmas de Gran Canaria']]){
      const q={...defaults,mode:'movil2',w,lat,latB,place,placeB};q.angle=suitedAngle(q);const r=solar(q),end=(w-ringGeometry(q).span)/2;
      const box=new DOMParser().parseFromString(r.calendarSvg,'image/svg+xml'),L=box.documentElement.viewBox.baseVal.width;
      const find=t=>{const e=[...box.querySelectorAll('text')].find(e=>e.textContent===t.toUpperCase());if(!e)return null;const [x,y,a]=e.getAttribute('transform').match(/-?[\\d.]+/g).map(Number);return {u:x-L/2,y,a,h:+e.getAttribute('font-size')}};
      out.push({w,end,outside:r.outside,coords:(r.calendarSvg.match(/°/g)||[]).length,A:find(place),B:find(placeB),none:/[A-Z]{4}/.test(solar({...q,town:'no'}).calendarSvg.replace(/<title>.*?<\\/title>/,'')),missing:r.missing.filter(t=>t.length>3)})}return out}""")
    for c in cities:
        a, b = c["A"], c["B"]
        assert a and b and c["outside"] and not c["none"] and not c["missing"], c
        assert abs(a["u"]+b["u"]) < .01 and abs(a["y"]+b["y"]-c["w"]) < .01 and a["h"] == b["h"] >= .6 and (a["a"], b["a"]) in ((0, 180), (90, -90)), c
        assert a["y"] < c["end"] and b["y"] > c["w"]-c["end"], c
    # Arriba queda en el cuarto superior de la circunferencia. En el fijo, en horizontal y sin pisar el Sol grabado.
    top = page.evaluate("""()=>[['movil2',18,24],['movil2',24,24],['movil2',30,40],['fijo',14,23]].flatMap(([mode,w,d])=>['arriba','abajo'].map(town=>{
      const q={...defaults,mode,w,d,town};q.angle=suitedAngle(q);const r=solar(q),L=Math.PI*d,sun=ringArc(q.angle,d/2);
      const m=r.calendarSvg.match(/translate\\(([\\d.]+) [\\d.]+\\) rotate\\((-?\\d+)\\)[^>]*font-size="([\\d.]+)[^>]*>ZARAGOZA/);
      return {mode,cities:town,outside:r.outside,fromTop:Math.min(+m[1],L-m[1])/L,turn:+m[2],clear:Math.abs(m[1]-sun)-.56*m[3]-.4*w,size:+m[3]}}))""")
    for c in top:
        assert c["outside"] == c["cities"] and (c["fromTop"] < .125) == (c["cities"] == "arriba") and c["size"] >= .65, c
        if c["mode"] == "fijo": assert c["turn"] == 90 and c["clear"] > 0, c
    page.evaluate("changeMode('fijo',true);document.querySelector('#geometry').open=true")
    page.wait_for_function("p.mode==='fijo'&&/ZARAGOZA/.test(s.calendarSvg)&&/<circle/.test(s.calendarSvg)")
    page.select_option("[data-key=town]", "no")
    page.wait_for_function("!/ZARAGOZA/.test(s.calendarSvg)")
    page.evaluate("changeMode('movil2',true)")
    page.wait_for_function("p.mode==='movil2'")
    assert all(c["coords"] == 4 for c in cities[::3]), cities
    # Los tres aros tienen el mismo grosor, y en el despiece queda el mismo hueco entre todas las piezas.
    for w in (14, 18, 28):
        g, k, e = page.evaluate("w=>{const q={...defaults,mode:'movil2',w};return [ringGeometry(q),ringKey(q),ringSpread(q)]}", w)
        assert g["seat"] == g["track"] and k["length"] == w and k["high"]+.05 < g["gap"]+g["bandWall"]*.51
        steel, h = (w-g["span"])/2, g["halfBand"]
        right = [(-w/2, w/2)]+([(e["middle"]-g["separator"]/2, e["middle"]+g["separator"]/2)] if g["separator"] else [])
        right += [(g["center"]+e["collarA"]-h, g["center"]+e["collarA"]+h), (g["span"]/2+e["ringA"], w/2+e["ringA"])]
        left = [(-w/2, w/2), (g["center"]+e["collarB"]-h, g["center"]+e["collarB"]+h), (g["span"]/2+e["ringB"], w/2+e["ringB"])]
        for row in (right, left):
            assert all(abs(b[0]-a[1]-e["gap"]) < 1e-9 for a, b in zip(row, row[1:])), row
    # La letra de los meses mide lo mismo a los dos lados del collar, también con un aro central estrecho.
    # «En los extremos» deja el aro central sin letras: solo una línea por mes que lo cruza de lado a lado.
    for angle in (15, 35):
        sizes, missing, lines, rows, wide = page.evaluate("""angle=>{const make=months=>{const q={...defaults,mode:'movil2',w:18,collars:'medida',middle:2,months,angle};return [q,solar(q),ringGeometry(q)]};
          const letter=r=>[...new Set([...r.calendarSvg.matchAll(/font-size="([\\d.]+)"[^>]*>[A-Z]{3}</g)].map(m=>+m[1]))];
          const [,both]=make('dos'),[q,ends,g]=make('extremos'),lo=(q.w-g.separator)/2,hi=lo+g.separator;
          return [[letter(both),letter(ends)],[both.missing,ends.missing],g.apart,
            Object.values(ends.calendarLabels).map(l=>l.y).filter(y=>y>lo-g.halfBand&&y<hi+g.halfBand).length,g.separator]}""", angle)
        assert missing == [[], []] and lines and rows == 0 and abs(wide-2) < 1e-9
        assert [len(x) for x in sizes] == [1, 1] and sizes[1][0] > 2*sizes[0][0], sizes
    # La ranura interior de los collares nunca pasa por la chaveta en ninguna fecha ni toca el agujero.
    free = page.evaluate("""()=>{let near=360,hole=360;for(const angle of [10,15,36,65])for(const lat of [-60,-35,0,41.6,60])for(const face of ['A','B'])for(let m=1;m<=12;m++){
      const q={...defaults,mode:'movil2',w:18,angle,lat,latB:lat},turn=collarSlot(q,face);
      near=Math.min(near,Math.abs(((sunringAngle(q,m,face)+turn+90)%360+540)%360-180));hole=Math.min(hole,Math.abs(turn))}return [near,hole]}""")
    assert free[0] > 45 and free[1] >= 25, free
    # Con los meses a un lado, los doce caben en el aro del extremo.
    for w in (18, 20, 28):
        one = page.evaluate("w=>{const q={...defaults,mode:'movil2',w,months:'uno'},r=solar(q);return [r.missing,ringGeometry(q).bothSides,(r.calendarSvg.match(/rotate\\(-?90\\)/g)||[]).length]}", w)
        assert one[0] == [] and one[1] is False and one[2] == 24, one
        assert page.evaluate("w=>['dos','uno'].map(months=>solar({...defaults,mode:'movil2',w,months}).calendarSvg)", w)[0] != page.evaluate("w=>solar({...defaults,mode:'movil2',w,months:'uno'}).calendarSvg", w)
    # Collares juntos: los doce meses de cada cara caben a uno y a dos lados, a dos también con la base inclinada.
    for w, angle, months in [(w, a, m) for w in (14, 18, 20, 28) for a, m in ((15, "uno"), (15, "dos"), (35, "dos"))]:
        r = page.evaluate("""([w,angle,months])=>{const q={...defaults,mode:'movil2',w,angle,months,collars:'juntos'},r=solar(q),g=ringGeometry(q);
          return [r.missing,g.separator,g.bothSides,(r.calendarSvg.match(/rotate\\(-?90\\)/g)||[]).length]}""", [w, angle, months])
        assert r == [[], 0, months == "dos", 24], (w, angle, months, r)
    # Un dibujo pendiente no puede mezclar el modelo nuevo con la solución del anterior.
    page.evaluate("""()=>new Promise(done=>{const q={...defaults,mode:'movil1'};drawRing($('canvas'),q,solar(q),options);
      q.mode='movil2';requestAnimationFrame(()=>requestAnimationFrame(done))})""")
    assert not errors, errors
    choose_mode(page, "movil2")
    page.fill("[data-key=w]", "20")
    page.wait_for_function("p.w===20")
    value = lambda key: page.input_value(f"[data-key={key}]")
    assert (value("months"), value("collars")) == ("dos", "separados")
    page.fill("[data-key=w]", "13")
    page.wait_for_function("document.querySelector('[data-key=collars]').disabled")
    assert (value("months"), value("collars")) == ("uno", "juntos")
    page.fill("[data-key=w]", "20")
    page.wait_for_function("!document.querySelector('[data-key=collars]').disabled")
    page.evaluate("document.querySelector('#geometry').open=true")
    page.select_option("[data-key=collars]", "juntos")
    page.wait_for_function("document.querySelector('[data-key=months]').value==='uno'")
    page.select_option("[data-key=months]", "dos")
    page.wait_for_function("p.months==='dos'&&ringGeometry(p).bothSides&&!ringGeometry(p).separator")
    page.select_option("[data-key=collars]", "separados")
    page.wait_for_function("ringGeometry(p).separator>0")
    # La posición B se elige en la simulación: cambia la ciudad, la lectura y la animación.
    assert page.get_by_text("Cara de lectura").count() == 0
    side = page.locator("#calendars button")
    assert side.all_inner_texts() == ["A · Zaragoza", "B · London"]
    page.locator("#hour").fill("660")
    page.wait_for_function("p.hour===11")
    before = page.inner_text("#result")
    side.nth(1).click()
    page.wait_for_function("p.face==='B'&&document.querySelector('.cornerState').textContent.includes('Collar B')")
    assert side.nth(1).get_attribute("aria-pressed") == "true" and page.inner_text("#result") != before
    page.click("#play")
    page.wait_for_function("p.hour!==11&&p.face==='B'")
    page.click("#play")
    page.select_option("#month", "3")
    page.wait_for_function("p.month===3")
    side.nth(0).click()
    page.wait_for_function("p.face==='A'&&document.querySelector('.cornerState').textContent.includes('Collar A')")
    page.click("#explode")
    page.wait_for_function("$('warnings').textContent.includes('Aro central')")
    page.click("#export")
    for part in ["cuerpo", "collar_A", "collar_B", "anillo_central", "retenedor_A", "retenedor_B", "chaveta"]:
        assert page.get_by_text("Pieza · "+part, exact=True).count() == 1, part
    assert not errors, errors
    browser.close()
    print("OK")
