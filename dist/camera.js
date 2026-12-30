// SunEngine · cámara común. Script clásico para SunRing y módulo de efecto lateral
// para los talleres empaquetados. Las coordenadas de gestos están en píxeles CSS.
// El desplazamiento vertical pertenece al navegador hasta que se arma el visor.
globalThis.solarTouch = function (canvas) {
  if(canvas.dataset.gestures)return;
  canvas.dataset.gestures="ready";
  canvas.style.touchAction = "pan-y";
  canvas.style.webkitTouchCallout = "none";
  const fingers = new Map();
  let timer, active = false, scroll = false, outline;
  function send(type, e) {
    canvas.dispatchEvent(new PointerEvent(type, {
      pointerId:e.pointerId, pointerType:"touch", clientX:e.clientX, clientY:e.clientY,
      buttons:type==="pointerdown" ? 1 : 0, bubbles:true
    }));
  }
  function arm() {
    clearTimeout(timer);
    if (scroll || !fingers.size || !canvas.isConnected) return;
    if (!active) {
      outline = canvas.style.outline;
      canvas.style.outline = "3px solid #d79a45";
      canvas.style.outlineOffset = "-3px";
      active = true;
    }
    for (const f of fingers.values()) if (!f.sent) {
      f.sent = true;
      send("pointerdown", f.start);
    }
  }
  function handle(e) {
    if (e.pointerType !== "touch" || !e.isTrusted) return;
    const id = e.pointerId, f = fingers.get(id);
    if (e.type === "pointerdown") {
      e.stopImmediatePropagation();
      fingers.set(id,{start:e});
      if (fingers.size === 1) {
        canvas.classList.add("touchPending");
        timer = setTimeout(arm,350);
      }
      else if (fingers.size === 2) arm();
      return;
    }
    if (!f || !f.sent) e.stopImmediatePropagation();
    if (!f) return;
    if (e.type === "pointermove") {
      if (!active && Math.hypot(e.clientX-f.start.clientX,e.clientY-f.start.clientY)>7) {
        if (!scroll && Math.abs(e.clientX-f.start.clientX)>1.4*Math.abs(e.clientY-f.start.clientY)) {
          arm();
          return;
        }
        clearTimeout(timer);
        canvas.classList.remove("touchPending");
        scroll = true;
      }
      return;
    }
    clearTimeout(timer);
    if (!active && !scroll && e.type === "pointerup") {
      send("pointerdown",f.start);
      send("pointerup",e);
    }
    fingers.delete(id);
    if (!fingers.size) {
      canvas.classList.remove("touchPending");
      if (active) canvas.style.outline = outline;
      active = scroll = false;
    }
  }
  for (const type of ["pointerdown","pointermove","pointerup","pointercancel"])
    canvas.addEventListener(type,handle,true);
  canvas.addEventListener("touchmove",e=>{
    if (active && e.cancelable) e.preventDefault();
  },{passive:false});
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  window.addEventListener("blur",()=>{
    clearTimeout(timer);
    for(const f of fingers.values())if(f.sent)send("pointercancel",f.start);
    fingers.clear();
    if(active)canvas.style.outline=outline;
    canvas.classList.remove("touchPending");
    active=scroll=false;
  });
};


// Altura del campo ortográfico que contiene una caja ya proyectada.
globalThis.solarFrame = function (width, height, boxWidth, boxHeight, margin = 1.12) {
  return Math.max(1, boxHeight, boxWidth * height / Math.max(1, width)) * margin;
};

// Decide si un giro de rueda amplía el modelo o desplaza la página. Con
// data-wheel="zoom" en <html> no hay página que desplazar y basta la rueda sola.
// Cuando no amplía, avisa con «solarwheel» para que la interfaz explique la tecla.
globalThis.solarWheel = function (e) {
  if(e.ctrlKey||e.metaKey||document.documentElement?.dataset.wheel==="zoom")return true;
  if(e.deltaY)e.currentTarget.dispatchEvent(new CustomEvent("solarwheel",{bubbles:true}));
  return false;
};

globalThis.solarCamera = function (canvas, state, render, {
  min=.32, max=8, low=-1.5, high=1.5, joint, home, begin, drag, finish,
  interrupt, pan=true, anchor, direction=1
}={}) {
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const fingers=state.active;
  let multi=false, start, tap, target, pending=0, wheel=0, wheelEnd;
  const panMode=()=>document.getElementById("pan")?.getAttribute("aria-pressed")==="true";
  const reduced=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  function paint(){
    if(!pending)pending=requestAnimationFrame(()=>{pending=0;render()});
  }
  function panBy(x,y){
    if(!pan)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    state.panX=clamp(state.panX+x,-w*.95,w*.95);
    state.panY=clamp(state.panY+y,-h*.95,h*.95);
  }
  function zoomAt(value,x,y){
    const rect=canvas.getBoundingClientRect();
    const next=clamp(value,min,max),factor=next/state.magnify;
    const [cx,cy]=anchor?.()||[rect.width/2,rect.height/2];
    panBy((x-rect.left-cx-state.panX)*(1-factor),(y-rect.top-cy-state.panY)*(1-factor));
    state.magnify=next;
  }
  function cancelWheel(){
    clearTimeout(wheelEnd);
    cancelAnimationFrame(wheel);
    wheel=0;state.wheeling=false;
  }
  state.cancelCamera=cancelWheel;
  function pair(){
    const [a,b]=fingers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  function endTarget(){
    if(target!=null)finish?.(target);
    target=null;
  }
  function reset(){
    cancelWheel();endTarget();
    multi=false;fingers.clear();tap=start=null;
    canvas.style.cursor=panMode()?"move":"grab";
    paint();
  }
  globalThis.solarTouch(canvas);
  canvas.style.cursor="grab";
  canvas.addEventListener("pointerdown",e=>{
    if(e.button===2||fingers.size>=2)return;
    cancelWheel();interrupt?.();
    if(e.pointerType!=="touch")canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.style.cursor="grabbing";
    if(fingers.size===2){
      multi=true;start=tap=null;
      endTarget();canvas.dispatchEvent(new Event("panning"));
      return;
    }
    start={x:e.clientX,y:e.clientY,t:e.timeStamp,button:e.button};
    if(!panMode()&&e.button===0)target=begin?.(e);
  });
  canvas.addEventListener("pointermove",e=>{
    const p=fingers.get(e.pointerId);
    if(!p)return;
    const before=fingers.size===2?pair():null;
    const x=e.clientX,y=e.clientY,dx=x-p.x,dy=y-p.y;
    fingers.set(e.pointerId,{x,y});
    if(multi){
      if(!before)return;
      const after=pair();
      panBy(after.x-before.x,after.y-before.y);
      if(before.d>=10&&after.d>=10)zoomAt(state.magnify*after.d/before.d,after.x,after.y);
    }else{
      if(!start)return;
      if(Math.hypot(x-start.x,y-start.y)>5){start.moved=true;tap=null}
      const moving=panMode()||start.button===1;
      const id=moving?null:joint?.();
      if(target!=null&&!moving){
        drag?.(target,dx,dy,e);
        return;
      }
      if(id&&id!=="camera"){
        const slider=document.querySelector('[data-joint="'+id+'"]');
        if(slider){
          slider.value=String(+slider.value+(dx-dy)*.5);
          slider.dispatchEvent(new Event("input",{bubbles:true}));
        }
      }else if(pan&&(moving||e.shiftKey||state.fixed)){
        canvas.dispatchEvent(new Event("panning"));panBy(dx,dy);
      }else{
        // La misma distancia vertical recorre una vuelta completa en cada visor.
        const rate=2*Math.PI/Math.max(240,canvas.clientHeight);
        state.yaw-=direction*dx*rate;
        state.pitch=clamp(state.pitch+dy*rate,low,high);
      }
    }
    paint();
  });
  function end(e){
    if(!fingers.delete(e.pointerId))return;
    if(!multi&&start&&!start.moved&&start.button===0&&e.type==="pointerup"&&
       e.timeStamp-start.t<260&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<7){
      if(tap&&e.timeStamp-tap.t<320&&Math.hypot(start.x-tap.x,start.y-tap.y)<24){
        home?.();tap=null;
      }else tap=start;
    }else tap=null;
    start=null;endTarget();
    if(!fingers.size){multi=false;canvas.style.cursor=panMode()?"move":"grab"}
    paint();
  }
  for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,end);
  window.addEventListener("blur",reset);
  let desired,wx,wy;
  function ease(){
    const remaining=Math.log(desired/state.magnify);
    const done=reduced()||Math.abs(remaining)<.002;
    zoomAt(done?desired:state.magnify*Math.exp(.46*remaining),wx,wy);
    wheel=done?0:requestAnimationFrame(ease);
    render();
  }
  canvas.addEventListener("wheel",e=>{
    // Sin Ctrl (o ⌘) la rueda es de la página: capturarla aquí dejaba atrapado el
    // desplazamiento. El pellizco del panel táctil ya llega con ctrlKey activo.
    if(!solarWheel(e))return;
    e.preventDefault();
    if(fingers.size)return;
    interrupt?.();
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);
    desired=clamp((wheel?desired:state.magnify)*Math.exp(-clamp(pixels,-300,300)*.0015),min,max);
    wx=e.clientX;wy=e.clientY;
    if(!wheel)wheel=requestAnimationFrame(ease);
    state.wheeling=true;
    clearTimeout(wheelEnd);wheelEnd=setTimeout(()=>{state.wheeling=false;paint()},160);
  },{passive:false});
  if(window.ResizeObserver){
    state.observer=new ResizeObserver(paint);state.observer.observe(canvas);
  }else window.addEventListener("resize",paint);
  return state;
};
