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


# Base giratoria: rayo independiente, curva grabada, cifras y tabla de ciudades.
SWIVEL = """({lat,lon,zone,reading,cities})=>{
 Object.assign(p,{lat,lon,zone,reading,cities,base:'giratoria'});update();
 const g=ringGeometry(p),I=g.inner,rows=[],official=reading==='aro'||cities.length,home=+zone;
 const doc=new DOMParser().parseFromString(s.svg,'image/svg+xml'),X=hit=>(((90-hit)%360+360)%360)*Math.PI/180*I;
 const strokes=[...doc.querySelectorAll('path')].filter(e=>+e.getAttribute('stroke-width')>.0095*I).map(e=>e.getAttribute('d').match(/-?[\\d.]+/g).map(Number));
 const texts=[...doc.querySelectorAll('text')].map(e=>{const [x,y]=e.getAttribute('transform').match(/translate\\(([-.\\d]+) ([-.\\d]+)/).slice(1).map(Number);return {x,y,t:e.textContent,size:+e.getAttribute('font-size')}});
 const off=(x,y,[a,b,c,d])=>{const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));return Math.hypot(x-a-t*u,y-b-t*v)};
 let checked=0;const bad=[];
 for(let n=0;n<365;n+=5){
  const m=sunringFromOrdinal(n),{dec,eot}=sunringSeason(m);
  for(let h=4;h<=20;h+=.5){const r=pedestalRay(p,m,h);rows.push({h,dec,eot,alt:r.alt,ok:r.valid,hole:r.hole,hole_z:r.z/I,hit:r.hit,z:r.targetZ/I,yaw:r.heading,label:r.label})}
  for(let k=3;k<=23;k++){
   const h=official?k-home+lon/15+eot/60:k,r=pedestalRay(p,m,h);if(!r.valid||r.alt<3)continue;
   const x=X(r.hit),y=p.w/2-r.targetZ,near=Math.min(...strokes.map(q=>off(x,y,q)));
   checked++;if(near>.012*I&&!texts.some(q=>Math.abs(q.y-y)<q.size&&Math.abs(q.x-x)<1.3*q.size+.03*I))bad.push([n,k,near/I]);
  }
 }
 // Cada cifra de la gráfica está junto a la curva de su hora en esa fecha.
 const lost=[],names=ringMonthNames(),end=texts.find(q=>names.includes(q.t)).x,start=X(Math.max(...rows.filter(r=>r.ok).map(r=>r.hit)));
 let digits=0;
 for(const q of texts){
  if(!/^\\d+$/.test(q.t)||q.x<start-.22*I||q.x>end+.1*I)continue;digits++;
  let best=9;
  for(let n=0;n<365;n++){const m=sunringFromOrdinal(n),h=official?+q.t-home+lon/15+sunringSeason(m).eot/60:+q.t,r=pedestalRay(p,m,h);if(r.valid)best=Math.min(best,Math.hypot(X(r.hit)-q.x,p.w/2-r.targetZ-q.y)/I)}
  if(best>.13)lost.push([q.t,best]);
 }
 // Tabla: la fila de cada ciudad da la hora del lugar más la diferencia de zona.
 const table=[],shown=q=>texts.filter(o=>/^\\d+$/.test(o.t)&&Math.abs(o.y-q.y)<1e-3*I&&o.x>q.x&&o.x<start-.22*I).sort((a,b)=>a.x-b.x).map(o=>+o.t);
 if(cities.length)for(const half of [0,1]){
  const own=texts.filter(q=>q.t===p.place)[half],mine=shown(own);
  cities.forEach(c=>{const q=texts.filter(o=>o.t.startsWith(c.place))[half],got=shown(q),gap=c.zone-home;table.push(got.length===mine.length&&got.length>5&&got.every((v,i)=>v===((mine[i]+Math.floor(gap))%24+24)%24)&&q.t.includes('+30')===(gap%1!==0))});
 }
 return {rows,checked,bad:bad.slice(0,5),misses:bad.length,digits,lost,table,missing:s.missing,typical:sunringTypical(p)}}"""

# Sombra y roce con el anillo girado hacia el Sol. Lo que no gira se mira en los ejes del suelo.
SWIVEL_CLEAR = """({stand,lat})=>{
 Object.assign(p,{stand,lat,reading:'aro',base:'giratoria'});
 const list=standPieces(p),fixed=list.filter(o=>o.still),moving=list.filter(o=>!o.still);
 const near=(q,yaw)=>{const c=Math.cos(yaw),n=Math.sin(yaw);return Math.min(standDistance(p,q,moving),standDistance(p,[q[0]*c+q[2]*n,q[1],q[2]*c-q[0]*n],fixed))};
 let shade=0,touch=1;const R=ringGeometry(p).outer;
 for(let m=1;m<=12;m++)for(let h=5;h<=19;h++){
  const r=pedestalRay(p,m,h);if(!r.valid)continue;
  const g=ringGeometry(p),a=r.hole*Math.PI/180,b=r.hit*Math.PI/180,from=[Math.sin(a)*g.inner,Math.cos(a)*g.inner,r.z],to=[Math.cos(b)*g.inner,Math.sin(b)*g.inner,r.targetZ],d=from.map((v,i)=>v-to[i]),long=Math.hypot(...d);
  let t=.08;while(t<4){const q=from.map((v,i)=>v/R+d[i]/long*t),k=near(q,r.heading*Math.PI/180);if(k<.004){shade++;break}t+=Math.max(k,.01)}
 }
 for(let yaw=0;yaw<360;yaw+=30)for(let a=90;a<=270;a+=6)for(let z=-.95;z<=.951;z+=.1){
  const c=a*Math.PI/180;touch=Math.min(touch,near([Math.sin(c),Math.cos(c),z],yaw*Math.PI/180));
 }
 return {shade,touch,floor:standFloor(p)}}"""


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


def check_swivel(lat, r):
    """El rayo entra por su agujero con el anillo girado y corta el cilindro donde dice el código."""
    e, up, south = sun(lat, r["dec"], r["h"])
    s = -1 if lat < 0 else 1
    x, z, c, n = s * e, s * south, math.cos(r["yaw"] * rad), math.sin(r["yaw"] * rad)
    d = (x * c - z * n, up, z * c + x * n)
    a = (math.sin(r["hole"] * rad), math.cos(r["hole"] * rad), r["hole_z"])
    k = 2 * (a[0] * d[0] + a[1] * d[1]) / (d[0] ** 2 + d[1] ** 2)
    b = [a[i] - k * d[i] for i in range(3)]
    hit = math.degrees(math.atan2(b[1], b[0])) % 360
    assert abs((hit - r["hit"] + 180) % 360 - 180) < 1e-5 and abs(b[2] - r["z"]) < 1e-5, (lat, r, hit, b)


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

    # Base giratoria: lectura, grabado y tabla en los dos hemisferios, y luego sombras y roces.
    far = [dict(place="London", zone=0), dict(place="Mumbai", zone=5.5), dict(place="New York", zone=-5)]
    for lat, lon, zone in places + [(0.5, -78.5, -5), (28.1, -15.4, 0)]:
        for reading, cities in (("aro", far), ("punto", [])):
            got = page.evaluate(SWIVEL, dict(lat=lat, lon=lon, zone=str(zone), reading=reading, cities=cities))
            up = [r for r in got["rows"] if r["alt"] > 3]
            seen = [r for r in up if r["ok"]]
            for r in seen:
                check_swivel(lat, r)
                want = r["h"] + (zone - lon / 15 - r["eot"] / 60 if reading == "aro" else 0)
                assert abs(r["label"] - want) < 1e-9
            if os.getenv("VER"):
                print(lat, reading, round(len(seen) / len(up), 3), got["checked"], got["misses"], got["bad"], got["digits"], got["lost"], got["table"], got["missing"], got["typical"])
                continue
            assert len(seen) / len(up) > 0.97, (lat, len(seen), len(up))
            assert got["checked"] > 400 and got["misses"] < 0.01 * got["checked"], (lat, reading, got["misses"], got["bad"])
            assert got["digits"] > 12 and not got["lost"] and all(got["table"]) and not got["missing"], (lat, reading, got["digits"], got["lost"], got["table"], got["missing"])
    for stand in page.evaluate("standNames"):
        for lat in (-54.8, 5, 41.6488, 64):
            bad = page.evaluate(SWIVEL_CLEAR, dict(stand=stand, lat=lat))
            if os.getenv("VER"):
                print(stand, lat, bad)
                continue
            assert bad["shade"] == 0 and bad["touch"] > -1e-6, (stand, lat, bad)
    page.evaluate("p.base='fija';update()")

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

    # La base se elige en el menú y se guarda. Los proyectos anteriores, sin ese dato, siguen con la fija.
    page.select_option("[data-key=base]", "giratoria")
    page.wait_for_function("s.heading!==undefined")
    assert page.locator("[data-key=band],[data-key=curves]").count() == 0
    saved = json.loads(page.evaluate("JSON.stringify(p)"))
    assert page.evaluate("o=>checkedRing(o).base", saved) == "giratoria"
    assert page.evaluate("o=>{try{checkedRing({...o,base:'x'});return false}catch{return true}}", saved)
    del saved["base"]
    assert page.evaluate("o=>checkedRing(o).base", saved) == "fija"
    assert page.evaluate("laserSheets(p,s).map(o=>o.name)") == ["interior", "exterior", "base"]
    for stand in page.evaluate("standNames"):
        code = page.evaluate("stand=>{p.stand=stand;return cad(p)}", stand)
        for name in page.evaluate("pedestalPieces(p)"):
            assert f"module {name}(" in code and f'ver("{name}"' in code and page.evaluate("n=>!!pedestalNames[n]", name), (stand, name)
        assert "NaN" not in code and "undefined" not in code and "module plato(" in code and "module pivote(" in code
    for d in (80, 1000, 300):
        page.evaluate("d=>{setLength('d',d);update()}", d)
        assert not page.evaluate("s.missing.length"), d
    page.select_option("[data-key=base]", "fija")
    page.wait_for_function("s.heading===undefined")

    # Móvil y en inglés.
    page.set_viewport_size({"width": 360, "height": 740})
    page.goto((root / "dist/index.html").as_uri() + "?lang=en")
    page.wait_for_timeout(500)
    assert page.evaluate("document.documentElement.scrollWidth") <= 360
    assert "Pedestal" in page.inner_text("#variant") and "Armillary" in page.inner_text("[data-key=stand]")
    assert not errors, errors
    browser.close()
print("Pedestal correcto")
