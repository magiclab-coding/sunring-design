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
