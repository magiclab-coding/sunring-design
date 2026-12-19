// Control ortográfico compartido por SunRing y SunDigital.
// Tras un gesto múltiple se espera a soltar todos los contactos.
globalThis.solarCamera = function (
  canvas,
  state,
  render,
  { min = 0.4, max = 4, low = -1.42, high = 1.42, joint, pan, home } = {},
) {
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b)),
    pointers = state.active;
  let multi = false,
    tap = null,
    start = null,
    span = 0,
    zoom = 1,
    wheel;
  function zoomAt(n,x,y){
 const r=canvas.getBoundingClientRect(),factor=n/state.magnify;
 if(pan){state.panX+=(x-r.left-r.width/2-state.panX)*(1-factor);state.panY+=(y-r.top-r.height/2-state.panY)*(1-factor)}
 state.magnify=n
 }
 const distance = () => {
    const [a, b] = pointers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const reset = () => {
    multi = false;
    pointers.clear();
    tap = start = null;
    canvas.style.cursor = "grab";
    render();
  };
  globalThis.solarTouch(canvas);
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button === 2 || pointers.size >= 2) return;
    if (e.pointerType !== "touch") canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = "grabbing";
    if (pointers.size === 2) {
      multi = true;
      start = tap = null;
      span = distance();
      zoom = state.magnify;
    } else start = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const x = e.clientX,
      y = e.clientY,
      dx = x - p.x,
      dy = y - p.y;
    pointers.set(e.pointerId, { x, y });
    if (multi) {
      if (pointers.size < 2) return;
      if (pan) {
        canvas.dispatchEvent(new Event('panning'));state.panX = clamp(
          state.panX + dx / 2,
          -canvas.clientWidth * 0.75,
          canvas.clientWidth * 0.75,
        );
        state.panY = clamp(
          state.panY + dy / 2,
          -canvas.clientHeight * 0.75,
          canvas.clientHeight * 0.75,
        );
      }
      if (span < 12) {
        span = distance();
        zoom = state.magnify;
        return;
      }
      const [a,b]=pointers.values();zoomAt(clamp(zoom*distance()/span,min,max),(a.x+b.x)/2,(a.y+b.y)/2);
    } else {
      if (start && Math.hypot(x - start.x, y - start.y) > 6) start = tap = null;
      const enabled=document.getElementById("pan")?.getAttribute("aria-pressed")==="true";
      const id = enabled||e.buttons===4?null:joint?.();
      if (id && id !== "camera") {
        const slider = document.querySelector('[data-joint="' + id + '"]');
        if (slider) {
          slider.value = String(+slider.value + (dx - dy) * 0.5);
          slider.dispatchEvent(new Event("input", { bubbles: true }));
        }
      } else if (pan && (enabled || e.buttons === 4 || e.shiftKey || state.fixed)) {
        state.panX = clamp(
          state.panX + dx,
          -canvas.clientWidth * 0.75,
          canvas.clientWidth * 0.75,
        );
        state.panY = clamp(
          state.panY + dy,
          -canvas.clientHeight * 0.75,
          canvas.clientHeight * 0.75,
        );
      } else {
        const rate = clamp(2.6 / Math.max(1, canvas.clientWidth), 0.003, 0.007);
        state.yaw -= clamp(dx, -60, 60) * rate;
        state.pitch = clamp(state.pitch + clamp(dy, -60, 60) * rate, low, high);
      }
    }
    render();
  });
  function finish(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (
      e.type === "pointerup" &&
      start &&
      !multi &&
      e.timeStamp - start.t < 230 &&
      Math.hypot(e.clientX - start.x, e.clientY - start.y) < 7
    ) {
      if (
        tap &&
        e.timeStamp - tap.t < 300 &&
        Math.hypot(start.x - tap.x, start.y - tap.y) < 24
      ) {
        home?.();
        tap = null;
      } else tap = start;
    } else tap = null;
    start = null;
    if (!pointers.size) {
      multi = false;
      canvas.style.cursor = "grab";
    }
    render();
  }
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(name, finish);
  window.addEventListener("blur", reset);
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      state.wheeling = true;
      clearTimeout(wheel);
      wheel = setTimeout(() => {
        state.wheeling = false;
        render();
      }, 140);
      zoomAt(clamp(
        state.magnify * Math.exp(-clamp(e.deltaY, -240, 240) * 0.0012),
        min,
        max,
      ),e.clientX,e.clientY);
      render();
    },
    { passive: false },
  );
  if (window.ResizeObserver) {
    state.observer = new ResizeObserver(() => render());
    state.observer.observe(canvas);
  } else window.addEventListener("resize", render);
  return state;
};
