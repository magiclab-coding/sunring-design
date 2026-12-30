"""SunRing sobre pedestal: lectura, sombras y choques del soporte, archivos, menú y móvil.

Con SCAD=carpeta guarda ahí el modelo de cada forma para comprobarlo con OpenSCAD.
"""
import json
import math
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
rad = math.pi / 180

# Rayo independiente del código: vectores en los ejes del anillo y cilindro de radio interior 1.
TRACE = """({lat,lon,zone,reading,stand,cities})=>{
 Object.assign(p,{lat,lon,zone,reading,stand,cities});update();
 const out=[],g=ringGeometry(p),R=g.outer;
 for(let m=1;m<=12;m+=.5)for(let h=5;h<=19;h+=.5){
  const r=pedestalRay(p,m,h),{dec,eot}=sunringSeason(m);
  out.push({h,dec,eot,alt:r.alt,ok:r.valid,hole:r.hole,hit:r.hit,z:r.targetZ/g.inner,label:r.label});
 }
 return out}"""


# El Sol de cada hora en punto, contra la lámina grabada.
ENGRAVED = """()=>{
 const doc=new DOMParser().parseFromString(s.svg,'image/svg+xml'),g=ringGeometry(p),len=2*Math.PI*g.inner;
 const lines=[...doc.querySelectorAll('path')].filter(e=>Math.abs(+e.getAttribute('stroke-width')-.011*g.inner)<2e-3).map(e=>+e.getAttribute('d').match(/M([-.\\d]+)/)[1]);
 const texts=[...doc.querySelectorAll('text')].map(e=>{const [x,y]=e.getAttribute('transform').match(/translate\\(([-.\\d]+) ([-.\\d]+)/).slice(1).map(Number);return {x,y,t:e.textContent}});
 let checked=0;const bad=[],home=pedestalSlides(p)?homeZone(p)-p.lon/15:0;
 for(let m=1;m<=12;m+=.5)for(let k=4;k<=21;k++){
  const {eot}=sunringSeason(m),h=k-home+(pedestalSlides(p)?eot/60:0),r=pedestalRay(p,m,h);
  if(!r.valid||r.alt<3)continue;
  const x=(((90-r.hit)%360+360)%360)*Math.PI/180*g.inner,near=lines.find(q=>Math.abs(q-x)<2e-3*len);
  const text=near!==undefined&&texts.some(q=>q.t===String(k)&&(near-q.x>0||near<.3*g.inner)&&Math.abs(near-q.x)<.25*g.inner&&(q.y<p.w/2)===(r.hole*(p.lat<0?-1:1)>0));
  checked++;if(!text)bad.push([m,k,x,near]);
 }
 return {checked,bad:bad.slice(0,4)}}"""

# Sombras del soporte sobre los agujeros y roces con el anillo, con las mismas piezas que se dibujan.
CLEAR = """({stand,lat})=>{
 Object.assign(p,{stand,lat,reading:'aro'});
 const list=standPieces(p),L=Math.abs(lat)*Math.PI/180,world=([x,y,z])=>[x,y*Math.cos(L)-z*Math.sin(L),y*Math.sin(L)+z*Math.cos(L)],R=ringGeometry(p).outer;
 let shade=0,touch=1;
 for(let m=1;m<=12;m+=1)for(let h=5;h<=19;h+=1){
  const r=pedestalRay(p,m,h);if(!r.valid)continue;
  const H=r.H*Math.PI/180,d=r.dec,sun=[-Math.cos(d)*Math.sin(H),Math.cos(d)*Math.cos(H),-Math.sin(d)],a=r.hole*Math.PI/180;
  let t=.03;
  while(t<4){const q=[Math.sin(a)+sun[0]*t,Math.cos(a)+sun[1]*t,sun[2]*t],near=standDistance(p,world(q),list);if(near<.004){shade++;break}t+=Math.max(near,.01)}
 }
 for(let a=0;a<360;a+=4)for(let z=-.95;z<=.951;z+=.05)for(const r of [.98,1]){
  const c=a*Math.PI/180;touch=Math.min(touch,standDistance(p,world([r*Math.sin(c),r*Math.cos(c),z]),list));
 }
 for(let a=-9;a<=9;a+=3){const c=a*Math.PI/180;touch=Math.min(touch,standDistance(p,world([1.06*Math.sin(c),1.06*Math.cos(c),0]),list)-.03)}
 return {shade,touch,warned:standLimit(p)}}"""


def sun(lat, dec, hour):
    """Hacia el Sol: este, arriba, sur."""
    H, L = (hour - 12) * 15 * rad, lat * rad
    return (-math.cos(dec) * math.sin(H),
            math.sin(L) * math.sin(dec) + math.cos(L) * math.cos(dec) * math.cos(H),
            math.cos(dec) * math.cos(H) * math.sin(L) - math.sin(dec) * math.cos(L))


def check_ray(lat, r):
    """Del agujero sale una recta con la dirección del Sol y corta el cilindro donde dice el código."""
    e, up, south = sun(lat, r["dec"], r["h"])
    s = -1 if lat < 0 else 1
    x, y, z = s * e, up, s * south  # ejes del suelo del modelo: +Z hacia el Sol de mediodía
    L = abs(lat) * rad
    d = (x, y * math.cos(L) + z * math.sin(L), z * math.cos(L) - y * math.sin(L))
    a = (math.sin(r["hole"] * rad), math.cos(r["hole"] * rad), 0)
    k = 2 * (a[0] * d[0] + a[1] * d[1]) / (d[0] ** 2 + d[1] ** 2)
    b = [a[i] - k * d[i] for i in range(3)]
    hit = math.degrees(math.atan2(b[1], b[0])) % 360
    assert abs((hit - r["hit"] + 180) % 360 - 180) < 1e-6 and abs(b[2] - r["z"]) < 1e-6, (lat, r, hit, b)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"])
    page = browser.new_page(locale="es-ES")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((root / "dist/index.html").as_uri())
    before = page.evaluate("JSON.stringify([p.d,p.w,p.t,p.scale])")
    page.evaluate("changeMode('pedestal',false)")
    page.wait_for_function("p.mode==='pedestal'&&s.dec!==undefined")
    assert page.evaluate("[real(p,p.d),real(p,p.w),real(p,p.t)]") == [300, 285, 7.5]

    # Lectura: rayo, línea de la hora y horas perdidas, en los dos hemisferios.
    places = [(41.6488, -0.8891, 1), (-33.87, 151.2, 10), (60.17, 24.94, 2), (10.5, -66.9, -4), (-54.8, -68.3, -3)]
    for lat, lon, zone in places:
        for reading in ("aro", "punto"):
            rows = page.evaluate(TRACE, dict(lat=lat, lon=lon, zone=str(zone), reading=reading, stand="horquilla", cities=[]))
            up = [r for r in rows if r["alt"] > 3]
            seen = [r for r in up if r["ok"]]
            assert len(seen) / len(up) > 0.97, (lat, len(seen), len(up))
            for r in seen:
                check_ray(lat, r)
                want = r["h"] + (zone - lon / 15 - r["eot"] / 60 if reading == "aro" else 0)
                assert abs(r["label"] - want) < 1e-9
            # Con la hora en punto, la luz cae en una línea gruesa que lleva esa cifra a su izquierda, o a la derecha junto al cierre.
            wrong = page.evaluate(ENGRAVED)
            assert wrong["checked"] > 60 and not wrong["bad"], (lat, reading, wrong)
            assert not page.evaluate("s.missing.length"), (lat, page.evaluate("s.missing"))

    # Ninguna forma tapa el Sol a los agujeros ni toca el anillo o el pomo del aro en todo su recorrido.
    for stand in page.evaluate("standNames"):
        for lat in (-54.8, -33.87, 5, 20, 41.6488, 52, 64):
            bad = page.evaluate(CLEAR, dict(stand=stand, lat=lat))
            assert bad["shade"] == 0 and bad["touch"] > -1e-9, (stand, lat, bad)
            assert bool(bad["warned"]) == (stand == "piedra" and abs(lat) > 55)

    # Menú: elegir el modelo, añadir y quitar ciudades, guardar y volver a abrir.
    page.reload()
    page.wait_for_function("s?.dec!==undefined")
    page.evaluate("changeMode('movil1',true)")
    page.select_option("#variant", "pedestal")
    page.wait_for_function("p.mode==='pedestal'")
    page.click("#location > summary")
    page.evaluate("p.cities=[];p.lat=41.6488;p.lon=-.8891;p.place='Zaragoza';p.zone='';forms();schedule()")
    for text, name in (("tokio", "Tokyo"), ("sydn", "Sydney"), ("mumb", "Mumbai"), ("nueva y", "New York City"), ("lisb", "Lisbon"), ("cairo", "Cairo")):
        page.fill("#cityAdd", text)
        page.click(f"#cities .matches button:has-text('{name}')")
    assert page.evaluate("p.cities.map(c=>c.zone)") == [9, 10, 5.5, -5, 0, 2]
    assert page.locator("#cityAdd").count() == 0
    page.wait_for_timeout(200)
    assert page.evaluate("s.missing") == []
    assert "Tokyo" in page.inner_text("#result")
    saved = page.evaluate("JSON.stringify(p)")
    again = page.evaluate("text=>checkedRing(JSON.parse(text))", saved)
    assert again["cities"] == json.loads(saved)["cities"] and again["stand"] == json.loads(saved)["stand"]
    for wrong in ({"stand": "x"}, {"zone": "99"}, {"cities": [{"place": "<b>", "zone": 1}]}, {"cities": [{"place": "A", "zone": 1}] * 7}, {"cities": {}}):
        assert page.evaluate("([text,w])=>{try{checkedRing({...JSON.parse(text),...w});return false}catch{return true}}", [saved, wrong]), wrong
    page.click("[data-drop='0']")
    assert page.evaluate("p.cities.length") == 5
    # Cambiar de tamaño guarda las proporciones, de 80 mm a 1 m.
    for d in (80, 300, 1000):
        page.evaluate("d=>{setLength('d',d);update()}", d)
        size = page.evaluate("[real(p,p.d),real(p,p.w),s.missing.length]")
        assert abs(size[0] - d) < 0.01 and abs(size[1] - 0.95 * d) < 0.05 and size[2] == 0, size
        page.evaluate("text=>checkedRing(JSON.parse(text))", page.evaluate("JSON.stringify(p)"))
    page.evaluate("setLength('d',300);update()")
    # Un anillo de mano no hereda el tamaño del pedestal.
    page.select_option("#variant", "movil1")
    page.wait_for_function("p.mode==='movil1'")
    assert page.evaluate("[p.d,p.w,p.t,p.scale]") == [24, 14, 2, 1], before
    page.select_option("#variant", "pedestal")
    page.wait_for_function("p.mode==='pedestal'")
    assert page.evaluate("p.cities.length") == 5

    # Archivos: láser de las tres superficies y la base, y una pieza de OpenSCAD por cada una de la lista.
    page.wait_for_timeout(200)
    assert page.evaluate("laserSheets(p,s).map(o=>o.name)") == ["interior", "exterior", "aro", "base"]
    kit = page.evaluate("laserTool().then(zip=>zip(laserSheets(p,s)).length)")
    assert kit > 20000, kit
    for stand in page.evaluate("standNames"):
        code = page.evaluate("stand=>{p.stand=stand;return cad(p)}", stand)
        for name in page.evaluate("pedestalPieces(p)"):
            assert f"module {name}(" in code and f'ver("{name}"' in code, (stand, name)
            assert page.evaluate("n=>!!pedestalNames[n]", name), name
        assert "NaN" not in code and "undefined" not in code
        if os.getenv("SCAD"):
            Path(os.environ["SCAD"], stand + ".scad").write_text(code)
    page.click("#export")
    assert page.locator("#outputs .outfile").count() > 12
    page.click("#dialog .close")
    page.click("[data-tab=pattern]")
    page.wait_for_timeout(300)
    assert page.locator("#faces button").all_inner_texts() == ["Interior", "Exterior", "Aro deslizante"]
    page.evaluate("p.cities=[];p.reading='punto';schedule()")
    page.wait_for_timeout(300)
    assert page.locator("#faces button").count() == 2

    # Móvil y en inglés.
    page.set_viewport_size({"width": 360, "height": 740})
    page.goto((root / "dist/index.html").as_uri() + "?lang=en")
    page.wait_for_timeout(500)
    assert page.evaluate("document.documentElement.scrollWidth") <= 360
    assert "Pedestal" in page.inner_text("#variant") and "Armillary" in page.inner_text("[data-key=stand]")
    assert not errors, errors
    browser.close()
print("Pedestal correcto")
