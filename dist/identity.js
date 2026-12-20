(()=>{
const names={shadow:'Shadow',planar:'Planar',custom:'Personalizado',digital:'Digital',video:'Video',poem:'Poem',picture:'Picture',calendar:'Calendar',ring:'Ring'};
const paths={shadow:'<circle cx="6" cy="5" r="3"/><path d="M3 11 8 21h14L12 6M7 15l6-6 4 6-7 3z" /><path d="m8 21 9-6 5 6" fill="currentColor"/>',
planar:'<path d="m2 8 13-5 7 4-13 5Zm0 4 7 4 13-5M2 16l7 4 13-5M7 8l7-3m-4 4 7-3"/>',
custom:'<path d="M3 4h8M3 4v17h17v-8M7 16l1-4L18 2l4 4-10 10-5 1ZM15 5l4 4"/>',
magic:'<circle cx="12" cy="12" r="10" stroke-dasharray="1 2.14" stroke-width="3"/><circle cx="12" cy="12" r="7"/><path d="M5 15 18 7 11 19Z" fill="currentColor"/>',
digital:'<g transform="rotate(22 12 12)"><path d="M6 5q6-6 12 0v13q-6 6-12 0Z M6 5q6 5 12 0 M9 10v7m3-7v8m3-8v7" stroke-dasharray="65 0"/><path d="M8 12h8m-8 3h8" stroke="#151e21"/></g>',
video:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M3 8h18M3 16h18M7 5v3m5-3v3m5-3v3M7 16v3m5-3v3m5-3v3M10 10l4 2-4 2z"/>',
poem:'<path d="M3 21 16 8M6 18Q5 5 21 3q0 6-3 9l-5 1 3 1q-3 4-10 4ZM12 21h9"/>',
picture:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 17 6-6 5 5 3-3 5 5"/><circle cx="16" cy="9" r="2"/>',
calendar:'<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="11" ry="7" transform="rotate(-36 12 12)"/><circle cx="18" cy="4" r="2" fill="currentColor"/>',
ring:'<g transform="rotate(28 12 12)"><ellipse cx="12" cy="13" rx="7" ry="9"/><ellipse cx="13" cy="13" rx="5" ry="8"/><path d="M10 4V2h4v2M2 7l15 10"/><circle cx="17" cy="17" r="1" fill="currentColor"/></g>',
lab:'<path d="M3 19 12 3l9 16ZM1 11h10l10 4m-10-4 11-2m-11 2 11 1"/>'
}
const icon=k=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+paths[k]+'</svg>';
const families=['digital','planar','shadow','ring'];
const programs=['digital','video','poem','picture','calendar','custom'];
const rings={fijo:'Fijo',movil1:'Móvil',movil2:'Doble'};
const label=k=>k==='custom'?names[k]:'Sun'+names[k];
function get(k){try{return localStorage.getItem('solar.nav.'+k)}catch{}}
function remember(k,v){try{localStorage.setItem('solar.nav.'+k,v)}catch{}}
function last(k){const v=get(k);return programs.includes(v)?v:'digital'}
function hash(family,mode){return '#'+(family==='ring'?'ring':(family==='planar'?'planar/':'')+mode)}
function route(){
 const key=location.hash.slice(1)||new URLSearchParams(location.search).get("mode")||get('last')||'digital';
 const [first,second]=key.split('/');
 const family=first==='planar'||first==='lab'?'planar':first==='ring'?'ring':'digital';
 const program=family==='planar'?second:second&&first==='digital'?second:first;
 return {family,mode:programs.includes(program)?program:last(family)}
}
function mount(mode,lab=false,guide=false){
const q=s=>document.querySelector(s),key=lab?'lab':mode;
const css=document.createElement('style');
css.textContent=`
header#bar,nav#tools{margin:auto;box-sizing:border-box;width:100%;max-width:1480px;background:#111719;color:#f4efe6;gap:4px;padding:7px 0;display:flex;align-items:center;justify-content:space-between;flex-wrap:nowrap;border:0;border-bottom:1px solid #354044;height:auto}
header#bar{position:sticky;top:0;z-index:25}
#bar #brand,#bar .actions,.instrument{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;margin:0;padding:0}
#bar #brand,.instrument{font:normal clamp(19px,4vw,27px) Georgia,serif;color:#f4efe6;text-decoration:none}
#bar #brand svg,#tools svg,.instrument svg,#guide h2 svg{color:#edc489;vertical-align:middle;width:24px;height:24px;flex:none}
#bar .actions>*,.instrument a,#tools>*{display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:0;min-height:40px;padding:5px 9px;border-radius:10px;font:500 14px system-ui;color:#efeee9;background:#131a1c;border:1px solid #354044;text-decoration:none;cursor:pointer}
#bar #export{background:#edc489;color:#181917;font-weight:700}
nav#tools{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));position:static;overflow:visible}
#tools>*{flex-direction:row;gap:6px;border-color:transparent;padding:4px 0}
#tools>[aria-current],#tools>*:hover,.instrument a:hover{color:#f5d399;border-color:#a68756;background:#382f25}
.instrument{margin:12px auto;max-width:1480px}.instrument a{margin-left:auto;font-size:13px;min-height:36px}
@media(max-width:780px){#tools>*{flex-direction:column;gap:2px;font-size:clamp(10px,2.95vw,13px)}#bar .actions>*{font-size:13px;padding:5px 7px}nav#tools{gap:1px}}
@media(max-width:340px){#bar #brand{font-size:16px}#bar .actions>*{font-size:12px;padding:4px}#bar .actions{gap:2px}}
@media(prefers-reduced-motion:no-preference){#tools [aria-current] svg,.instrument svg{animation:sundial .55s ease-out}@keyframes sundial{from{transform:rotate(-25deg);opacity:.4}}}
@media print{header#bar,nav#tools{display:none}}`;
css.textContent+=`
html[data-theme] body{--paper:#111719;--ink:#f3f4ed;--panel:#1b2225;--muted:#b3bfc1;--gold:#edc489;--line:#415052;background:var(--paper);color:var(--ink);color-scheme:dark}
html[data-theme=light] body{--paper:#f5f4ed;--panel:#fffef9;--ink:#193831;--muted:#48635e;--gold:#865320;--line:#c5cec5;color-scheme:light}
html[data-theme] body :is(header#bar,nav#tools,dialog,summary,.panel,details,.instrument,#guide,.settings,.toolbar,.controls,article,aside,.card,section,.pad,.mainbar,.matrix,.matrix tr:nth-child(even),.matrix thead,.matrix th:first-child){color:var(--ink);background:var(--panel);border-color:var(--line)}
html[data-theme] body :is(#brand,.instrument,h1,h2,h3,label,summary,th,td){color:var(--ink)!important}
html[data-theme] body .hero h1{color:#fff4db!important}
html[data-theme] body :is(small,.intro,.hint,.locnote,dialog p,dialog li){color:var(--muted)}
html[data-theme] body :is(button,input,select,textarea,.actions a,#tools a,.instrument a,.close){background:var(--paper);color:var(--ink);border-color:var(--line)}
html[data-theme] body :is(a,output,#tools svg,.instrument svg,#brand svg,h2 svg){color:var(--gold)}
html[data-theme] body :is(.primary,#export,button[aria-pressed=true],#tools [aria-current],.local-tabs .active,.matrix .current){background:#edc489!important;color:#221e15!important;border-color:#ce9b58}
html[data-theme] body #tools [aria-current] svg{color:#694016}
.folio{background:#172d2c;color:#fff4db;border-radius:18px;padding:24px;margin:12px 0 22px}
.folio strong{font:normal clamp(27px,4vw,45px)/1.07 Georgia;display:block;margin:18px 0}
.folio em{color:#ecc683;font:11px system-ui;letter-spacing:2px;text-transform:uppercase}
#guide{max-width:min(780px,96vw);line-height:1.6}#guide h3{margin-top:24px}#guide .folio svg{width:44px;height:44px;vertical-align:middle}
#bar #tone{font-size:18px!important;min-width:32px;padding:4px!important;cursor:pointer}
@media(max-width:410px){#bar #brand{font-size:16px!important;gap:3px}#bar #brand svg{width:20px}#bar .actions{gap:3px!important}#bar .actions>*:not(#tone){font-size:12px!important;padding:4px!important}#bar #tone{min-width:28px}}
@media(max-width:335px){#brand span{display:none}}
`
document.head.append(css)
const tone=document.createElement("button"),scheme=matchMedia("(prefers-color-scheme: light)")
tone.id="tone";q("#help").before(tone)
let pref="auto";try{pref=localStorage.getItem("solar.theme")||pref}catch{}
function paint(){
 document.documentElement.dataset.theme=pref==="auto"?(scheme.matches?"light":"dark"):pref
 const glyph=path=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;pointer-events:none" aria-hidden="true">'+path+'</svg>'
 tone.innerHTML=glyph(({auto:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',dark:'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>'})[pref])
 const reset=q("button#reset[aria-label*=Restablecer]")
 if(reset)reset.innerHTML=glyph('<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>')
 tone.title="Tema · "+({auto:"Automático",light:"Claro",dark:"Oscuro"})[pref]+" · Cambiar"
 tone.setAttribute("aria-label",tone.title)
}
tone.onclick=()=>{pref=({auto:"light",light:"dark",dark:"auto"})[pref];try{localStorage.setItem("solar.theme",pref)}catch{}paint()}
scheme.addListener(paint);paint();document.addEventListener('DOMContentLoaded',paint)
addEventListener("storage",e=>{if(e.key==="solar.theme"){pref=e.newValue||"auto";paint()}})
q('header').id='bar';q('#brand').href='/sunmagic/';q('#brand').innerHTML=icon('magic')+'<span>SunMagic</span>'
q('#help').textContent=guide?'Taller':'Manual'
const nav=q('nav');nav.id='tools';nav.setAttribute('aria-label','Instrumentos')

const title=q('h1');title.className='instrument';
css.textContent+=`
#tools a{font:500 clamp(13px,3vw,15px) system-ui;gap:6px;min-height:44px}
.instrument{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:transparent!important}
.instrument select{font:500 15px system-ui;min-height:40px;margin:0;padding:5px 10px;width:auto;max-width:100%;border-radius:9px}
.instrument label{display:flex;align-items:center;gap:8px;margin:0}
.instrument .caption{font:14px/1.45 system-ui;color:var(--muted);max-width:75ch}
#forms .model .tabs,#forms .model h1,#forms .model .eyebrow{display:none}
#bar #brand{cursor:pointer}
@media(max-width:600px){.instrument .caption{display:none}#tools a{flex-direction:row;gap:3px;font-size:12px}#tools a svg{width:18px}}
@media(max-width:600px){#tools a{flex-direction:column}}
`;
const embedded=location.pathname.startsWith('/sunring-design/')&&window.parent!==window;
const links={};
for(const k of families){
 const a=links[k]=document.createElement('a');
 a.innerHTML=icon(k)+'<span>'+label(k)+'</span>';
 a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  if(k==='shadow'&&mode!=='shadow')return;
  if(embedded&&k!=='ring'){e.preventDefault();parent.postMessage({sunFamily:k},location.origin)}
  else if(!guide&&a.hasAttribute('aria-current'))e.preventDefault()
 };
 nav.append(a)
}
const fav=q('link[rel=icon]')||document.createElement('link');fav.rel='icon';document.head.append(fav);
function refresh(family,program,caption=''){
 const ring=family==='ring';
 if(!guide&&family!=='shadow'){
  remember('last',hash(family,program).slice(1));
  if(!ring)remember(family,program)
 }
 for(const k of families){
  const a=links[k];a.removeAttribute('aria-current');
  if(k===family)a.setAttribute('aria-current','page');
  a.href=k==='shadow'?'/sunmagic/shadow/':(guide||ring||mode==='shadow'?'/sunmagic/':'')+hash(k,last(k));
  if(embedded)a.target='_top'
 }
 title.innerHTML='';
 const selected=ring?'ring':program;
 if(guide)title.innerHTML=icon(selected)+'Manual · '+(family==='planar'?'SunPlanar · ':'')+label(selected);
 else{
  const group=document.createElement('label'),select=document.createElement('select');
  group.innerHTML=icon(selected);select.id='variant';select.setAttribute('aria-label','Modo de '+label(family));
  for(const k of ring?Object.keys(rings):programs)select.add(new Option(ring?rings[k]:label(k),k));
  select.value=program;
  select.onchange=()=>{
   if(ring)q('#forms [data-mode="'+select.value+'"]')?.click();
   else location.hash=hash(family,select.value)
  };
  group.append(select);title.append(group);
  const span=document.createElement('span');span.className='caption';span.textContent=caption;title.append(span);
 }
 fav.href='data:image/svg+xml,'+encodeURIComponent(icon(family).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" color="#e5ac55" '));
}
SunIdentity.refresh=refresh;
const family=mode==='shadow'?'shadow':mode==='ring'?'ring':lab?'planar':'digital';
refresh(family,mode==='ring'?'movil1':mode);
q('#brand').href='/sunmagic/changelog.html#magic';
q('#brand').title='Versiones e historial de SunMagic';
if(guide&&embedded)q('#help').href='./';
}
globalThis.SunIdentity={mount,icon,route,last,hash,label}
})();

;
// Controles comunes de SunMagic. El selector nativo mantiene el estado del programa.
(()=>{
const modes={
 Silueta:["Una luz reúne las sombras de las piezas en una figura.", "M5 10L45 22 5 35M32 9V35M55 6V39"],
 Anamorfosis:["Alinea los fragmentos para ver la imagen desde el foco puntual.", "M3 22L57 4M3 22L57 40M21 18V26M39 10V30M56 5V39"],
 Multisombra:["Dos luces alternas proyectan figuras distintas con las mismas piezas.", "M3 5L54 37M3 37L54 5M30 13V31M55 4V38"],
 Articulado:["Gira cada pieza sobre su centro y observa cómo cambia la sombra.", "M8 32L29 21 51 9M24 21a5 5 0 1 0 10 0a5 5 0 1 0-10 0"],
 Puzle:["Recupera la figura girando los fragmentos. Resolver restablece la orientación.", "M5 7H25V19H35V34H5ZM38 9H55V26H42"],
 Solar:["Elige latitud, fecha y hora solar para proyectar sobre el plano.", "M4 35Q30 -18 56 35M4 36H58M30 8L42 35"],
 digital:["Proyecta las horas mediante canales orientados hacia el Sol.","M8 9V34M20 9V34M32 9V34M44 9V34M6 4L54 39"],
 video:["Convierte el movimiento de un vídeo en fotogramas solares.","M14 5L47 22 14 39Z"],
 picture:["Alterna imágenes de alto contraste a distintas horas.","M4 5H55V37H4ZM5 32L21 15 34 29 44 20 55 31"],
 poem:["Asigna un verso a cada posición del Sol.","M7 9H50M7 18H39M7 27H55M7 36H30"],
 calendar:["Usa la declinación solar para distinguir estaciones.","M4 34Q30 -19 56 34M4 34Q30 5 56 34M4 34H56"],
 custom:["Dibuja o importa matrices para definir tu secuencia.","M8 6H49V37H8ZM21 6V37M35 6V37M8 21H49"],
 fijo:["Orificio fijo y escalas interiores para leer cada mes.","M29 4a18 18 0 1 0 .1 0M14 12L43 32"],
 movil1:["Gira el collar hasta la fecha de uso para leer la hora.","M30 4a18 18 0 1 0 .1 0M4 22H56"],
 movil2:["Dos caras de lectura para dos ubicaciones. Elige la cara que corresponde.","M30 4a18 18 0 1 0 .1 0M5 16H55M5 27H55"]
};
const style=document.createElement('style');
style.textContent=`
@media(min-width:961px){
body .adjust>.splitter{align-self:stretch!important;position:relative;display:flex;align-items:center;justify-content:center;min-height:100%;background:linear-gradient(90deg,transparent 45%,var(--line) 45% 55%,transparent 55%)}
body .adjust>.splitter button{position:sticky;top:48vh;align-self:flex-start;flex:none;margin:0;min-height:54px;border-radius:12px}
body .adjust>.splitter:is(:hover,:focus-within,:active){background:linear-gradient(90deg,transparent,#d5994844 35%,var(--gold) 48% 52%,#d5994844 65%,transparent)}
}
html body :is(button,select,a,input):is(:hover,:focus-visible),html body .infoBtn:hover{box-shadow:0 0 0 2px var(--gold,#dcad62),0 3px 12px #cd873944!important;z-index:2}
html body button:active,html body button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #ad712c!important;filter:brightness(1.09)}
body .modeMenu,body #tipBox{width:min(440px,93vw);max-width:93vw;max-height:82dvh;overflow:auto;padding:16px;border:1px solid var(--line);border-radius:18px;background:var(--panel);color:var(--ink);box-sizing:border-box}
.modeMenu::backdrop,#tipBox::backdrop{background:#07171999}
.touchPending{box-shadow:inset 0 0 0 3px #efc477;outline:2px solid #efc47788;outline-offset:-3px}
body #tipBox form,body .modeMenu button:last-child{position:sticky;bottom:0;background:var(--panel);text-align:right;justify-content:center;box-shadow:0 6px 0 6px var(--panel)}
body .modeMenu::backdrop{touch-action:none}
body .modeMenu button{display:flex;gap:12px;width:100%;align-items:center;text-align:left;white-space:normal;margin:6px 0;padding:10px;font:14px/1.36 system-ui}
.modeMenu span{display:grid;gap:3px}.modeMenu strong{font-size:15px}
html[data-theme] body :is(.modeMenu button,.modeOpen,button.lock):not([aria-pressed=true]){
  color:var(--ink)!important;background:var(--panel)!important;border:1px solid var(--muted)!important;opacity:1!important}
html[data-theme] body :is(.modeMenu button,.modeOpen,button.lock,#tools [aria-current],button[aria-pressed=true]) :is(svg,strong,span,small){color:inherit!important;opacity:1!important}
html[data-theme] body :is(.modeMenu button,.modeOpen,button.lock):is(:hover,:focus-visible){outline:2px solid var(--gold);outline-offset:1px}
html[data-theme] body button.lock{display:inline-grid;place-items:center;min-width:31px;min-height:30px;padding:3px!important;opacity:1!important}
html[data-theme] body button.lock svg{width:20px;height:20px;stroke:currentColor!important;fill:none!important}
body .modeMenu svg,body .modeOpen svg{width:53px;height:40px;flex:none;color:var(--gold)}
body .modeOpen svg{width:21px;height:22px}
body .instrument .modeOpen{display:inline-flex;align-items:center;gap:4px;padding:5px 7px;font:14px system-ui;min-height:40px}
body .instrument select.enhanced{position:absolute!important;width:1px!important;height:1px!important;opacity:0;pointer-events:none;min-height:1px!important;padding:0}
.instrument label:has(.modeOpen)>svg,.instrument:has(#mode)>svg{display:none}
@media(max-width:540px){body .instrument{gap:4px;margin-block:6px}body .instrument :is(.modeOpen,#reference,#defaults){font-size:12px;padding:4px 6px}body .sizer{height:25px;line-height:24px}body .infoBtn{min-width:36px;min-height:36px}body #stage #scene{height:clamp(240px,45dvh,460px)}}
@media(prefers-reduced-motion:no-preference){button,select{transition:box-shadow .16s,filter .16s}.modeMenu button:is(:hover,:focus-visible) svg,#tipBox svg .moving{animation:solarPulse 2.4s ease-in-out infinite alternate;transform-origin:center;transform-box:fill-box}@keyframes solarPulse{to{transform:translateX(4px) rotate(9deg)}}}
`;
document.head.append(style);
function build(s){
 const trigger=document.createElement('button'),box=document.createElement('dialog');
 trigger.type='button';trigger.className='modeOpen';trigger.setAttribute('aria-haspopup','dialog');
 box.className='modeMenu';box.setAttribute('aria-label','Elegir modalidad');
 document.body.append(box);s.after(trigger);s.classList.add('enhanced');s.tabIndex=-1;s.setAttribute('aria-hidden','true');
 const icon=o=>'<svg aria-hidden="true" viewBox="0 0 60 44" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="'+modes[o.value][1]+'"/></svg>';
 function sync(){const o=s.selectedOptions[0];if(!o||!modes[o.value])return;trigger.innerHTML=icon(o);trigger.append(o.text+' ▾');trigger.setAttribute('aria-label','Modo · '+o.text)}
 s.addEventListener('change',()=>queueMicrotask(sync));s.syncMenu=sync;sync();
 trigger.onclick=e=>{
  e.preventDefault();box.replaceChildren();
  for(const opt of s.options){
   const b=document.createElement('button'),span=document.createElement('span'),strong=document.createElement('strong');
   b.innerHTML=icon(opt);strong.textContent=opt.text;span.append(strong,modes[opt.value][0]);b.append(span);
   b.setAttribute('aria-pressed',opt.selected);
   b.onclick=()=>{box.close();if(s.value!==opt.value){s.value=opt.value;s.dispatchEvent(new Event('change',{bubbles:true}))}};
   box.append(b);
  }
  const close=document.createElement('button');close.textContent='Cerrar';close.onclick=()=>box.close();box.append(close);
  box.showModal();box.querySelector('[aria-pressed=true]')?.focus();
 };
 box.onclick=e=>{if(e.target===box)box.close()};
 const cleanup=new MutationObserver(()=>{if(!s.isConnected){box.remove();cleanup.disconnect()}});
 cleanup.observe(s.closest('h1')||s.parentNode,{childList:true,subtree:true});
}
function scan(){
 for(const s of document.querySelectorAll('select#variant:not(.enhanced),select#mode:not(.enhanced)'))
  if(s.options.length&&[...s.options].every(o=>modes[o.value]))build(s);
}
addEventListener('DOMContentLoaded',()=>{scan();new MutationObserver(scan).observe(document.body,{childList:true,subtree:true})});
})();
