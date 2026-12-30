"""Escala interior: orden de los meses, líneas y nombres, ancho de la gráfica y mecanizados."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
CASE = """([mode,w,order,guides,lat])=>{
  const f=mode==='fijo',q={...defaults,mode,w,order,guides,lat,d:24,t:2,angle:f?36:15,g:.55},r=solar(q),rows=sunringRows(q);
  const box=new DOMParser().parseFromString(r.svg,'image/svg+xml'),length=box.documentElement.viewBox.baseVal.width;
  const lines=[...box.querySelectorAll('path[stroke-width]')].map(e=>({v:e.getAttribute('d').match(/^M(-?[\\d.]+) (-?[\\d.]+)L(-?[\\d.]+) (-?[\\d.]+)$/),t:+e.getAttribute('stroke-width')}))
    .filter(o=>o.v).map(o=>({x:+o.v[1],y:+o.v[2],X:+o.v[3],Y:+o.v[4],t:o.t}));
  const names=[...box.querySelectorAll('text')].map(e=>e.textContent).filter(t=>/^[A-Z]{3}$/.test(t));
  const ys=[...Array(365)].map((_,i)=>dayRay({...q,hour:12},i+1).targetZ),notch=ringGeometry(q).notch;
  const inNotch=(x,y)=>Math.min(x,length-x)<notch&&Math.min(y,w-y)<1.42*notch*Math.sqrt(1-(Math.min(x,length-x)/notch)**2);
  const texts=[...box.querySelectorAll('text')].map(e=>{const [x,y]=e.getAttribute('transform').match(/-?[\\d.]+/g).map(Number);return {t:e.textContent,x,y,h:+e.getAttribute('font-size')}}),hour=texts.filter(o=>/^\\d+$/.test(o.t));
  return {moved:r.moved,texts,sizes:new Set(hour.map(o=>o.h)).size,missing:r.missing,rows,names,guides:lines.filter(l=>l.t===.032),
    cut:lines.filter(l=>inNotch(l.x,l.y)||inNotch(l.X,l.Y)).length,
    wild:lines.filter(l=>Math.min(l.x,l.X)<0||Math.max(l.x,l.X)>length).length,
    span:Math.max(...ys)-Math.min(...ys),falls:ys.every((z,i)=>!i||z<ys[i-1]),centre:Math.abs(r.x??0)}}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"])
    page = browser.new_page(locale="es-ES", viewport={"width": 1220, "height": 860})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((root/"dist/index.html").as_uri())
    page.wait_for_function("!!s")
    run = lambda *a: page.evaluate(CASE, [*a, 41.6488][:5])
    for mode, w in [("fijo", 14), ("fijo", 18), ("fijo", 24), ("movil1", 14), ("movil1", 18), ("movil2", 18), ("movil2", 34)]:
        for order in ("auto", "seguidos", "doblados"):
            r = run(mode, w, order, "auto")
            print(mode, w, order, r["rows"], len(r["names"]))
            assert not r["missing"], (mode, w, order, r["missing"])
            # Ninguna cifra se aparta de su sitio, todas miden lo mismo, y AM y PM van en línea.
            assert not r["moved"] and r["sizes"] <= (2 if mode == "movil2" else 1), (mode, w, order, r["moved"], r["sizes"])
            at = lambda t: [o["x"] for o in r["texts"] if o["t"] == t]
            am, pm = at("AM"), at("PM")
            assert len(am) == len(pm) == (2 if mode == "movil2" else 1)
            assert all(abs(a-b) < .01 for a, b in zip(sorted(am), sorted(pm))), (mode, w, order, am, pm)
            # AM y PM no son más anchos que una hora de dos cifras, ni se quedan en la mitad de su letra.
            figure = max(o["h"] for o in r["texts"] if o["t"].isdigit())
            assert all(.6*figure <= o["h"] <= .8516*figure for o in r["texts"] if o["t"] in ("AM", "PM")), (mode, w, order)
            if mode == "fijo":
                # La columna del horizonte: como mucho una abscisa a la derecha de la última cifra de arriba o de abajo.
                far = max(o["x"] for o in r["texts"] if o["t"].isdigit())
                assert len([o for o in r["texts"] if o["t"].isdigit() and abs(o["x"]-far) < .01]) >= 3, (w, order)
            # Ninguna línea da la vuelta por detrás ni entra en las muescas del colgante.
            assert r["wild"] == 0 and r["cut"] == 0, (mode, w, order, r["wild"], r["cut"])
            assert r["rows"]["straight"] == (order == "seguidos" or order == "auto" and r["rows"]["half"] >= 5.95)
            # Seguidos: cada día baja un poco, de enero a diciembre, y no hay dos fechas en una fila.
            assert r["falls"] == r["rows"]["straight"], (mode, w, order)
            assert r["guides"] and len(r["names"]) >= (4 if mode != "movil2" else 6)
            if order == "auto" and r["rows"]["straight"]: assert len(r["names"]) == (24 if mode == "movil2" else 12), r["names"]
            # La gráfica nunca es más estrecha que antes.
            before = {"fijo": .64, "movil1": .5, "movil2": .25}[mode]
            assert r["span"] >= before*w*.97, (mode, w, order, r["span"]/w)
    # Octubre con Ø 24, 18 de ancho y 2 de pared daba la vuelta por detrás de la firma.
    r = run("fijo", 18, "doblados", "auto")
    assert min(min(l["x"], l["X"]) for l in r["guides"]) > 15
    # Nombres y líneas se quitan por separado.
    assert len(run("fijo", 18, "auto", "algunos")["names"]) == 4
    alone, none = run("fijo", 18, "auto", "solas"), run("fijo", 18, "auto", "no")
    assert alone["guides"] and not alone["names"] and not none["guides"] and not none["names"]
    # También en el hemisferio sur, en el trópico y cerca del polo.
    for lat in (-35, 5, 62):
        for mode in ("fijo", "movil1", "movil2"):
            r = page.evaluate(CASE, [mode, 20, "auto", "auto", lat])
            assert r["wild"] == 0 and r["cut"] == 0 and r["guides"], (mode, lat)
            if mode == "fijo": assert not r["moved"], (lat, r["moved"])
    # En el panel, los dos mandos cambian el grabado. Un proyecto antiguo se abre sin ellos.
    page.evaluate("changeMode('fijo',true);document.querySelector('#geometry').open=true")
    page.wait_for_function("p.mode==='fijo'&&!!document.querySelector('[data-key=order]')")
    page.select_option("[data-key=order]", "seguidos")
    page.wait_for_function("sunringRows(p).straight")
    page.select_option("[data-key=guides]", "no")
    page.wait_for_function("!/stroke-width=.0\\.032/.test(s.svg)")
    assert page.evaluate("(()=>{const {order,guides,...old}=p,q=checkedRing(old);return [q.order,q.guides]})()") == ["auto", "auto"]
    assert not errors, errors
    print("OK")
