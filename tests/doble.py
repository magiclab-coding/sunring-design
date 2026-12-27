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
    page = browser.new_page(viewport={"width": 1220, "height": 860})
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
        turns = page.evaluate("""w=>[...solar({...defaults,mode:'movil2',w}).calendarSvg.matchAll(/translate\\(([\\d.]+) [^)]*\\) rotate\\((-?\\d+)\\)/g)]
          .map(m=>[+m[1]>Math.PI*12,+m[2]])""", w)
        assert len(turns) == 24 and all(r == (90 if a else -90) for a, r in turns), turns
    choose_mode(page, "movil2")
    page.fill("[data-key=w]", "20")
    page.wait_for_function("p.w===20")
    page.click("#explode")
    page.wait_for_function("$('warnings').textContent.includes('Aro central')")
    page.click("#export")
    for part in ["cuerpo", "collar_A", "collar_B", "anillo_central", "retenedor_A", "retenedor_B", "chaveta"]:
        assert page.get_by_text("Pieza · "+part, exact=True).count() == 1, part
    assert not errors, errors
    browser.close()
    print("OK")
