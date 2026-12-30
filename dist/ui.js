'use strict';
const $=id=>document.getElementById(id);
const defaults={placeB:'London',latB:51.5074,lonB:-.1278,elevB:0,d:24,w:14,t:2,day:21,flourish:true,place:'Zaragoza',hook:'muescas',mode:'movil1',angle:15,auto:true,referenceVersion:3,ap:.4,shape:'circular',gnomon:'cónico',g:.55,offset:14,face:'A',months:'auto',town:'auto',order:'auto',guides:'auto',collars:'separados',middle:3.8,scale:1,month:6,lat:41.6488,lon:-0.8891,elev:200,hour:10,clearance:.10,metal:'acero',band:'oro',engraving:'',
 // Solo en el de pedestal. zone vacía: la hora oficial del lugar. cities: hasta seis ciudades más, {place,zone}.
 stand:'armilar',base:'fija',reading:'aro',finish:'auto',curves:'si',zone:'',cities:[]};
let p={...defaults};
// Altura del orificio según la mayor altura del Sol en el lugar: la mitad en el fijo y un 21 % en los móviles.
// En los móviles, a menos de 14° del ecuador el Sol pasa casi por el cenit: con 45° se leen muchas más horas.
// En el doble cuenta la ciudad A. Las dos posiciones comparten ángulo y el de una u otra ciudad da casi las mismas horas.
function suitedAngle(q){
 if(q.mode!=='fijo'&&Math.abs(q.lat)<14)return 45;
 const peak=90-Math.max(0,Math.abs(q.lat)-23.44);
 return Math.max(10,Math.min(65,Math.round(peak*(q.mode==='fijo'?.5:.21)*2)/2));
}
// Un diseño de antes de «Automático» conserva su ángulo. Solo queda en automático si ya tenía el que le toca.
// Los arcos de alambre de antes de la 0.22.0 pasan al asa.
function knownAngle(q){if(q?.hook&&!pendantKinds.includes(q.hook))q.hook='asa';return q&&q.auto===undefined&&q.angle!==undefined?{...q,auto:q.angle===suitedAngle(q)}:q}
function fitAngle(){
 if(p.auto)p.angle=suitedAngle(p);
 const box=$('autoAngle'),input=document.querySelector('[data-key=angle]');
 if(box)box.checked=p.auto;if(input&&p.auto)input.value=p.angle;
}
try{Object.assign(p,knownAngle(JSON.parse(localStorage.getItem('sunring-design-v1'))))}catch{}
try{
 const place=JSON.parse(localStorage.getItem("solar.place.3"))
 if(place && Number.isFinite(+place.lat)&&Number.isFinite(+place.lon)){
 if(/^\d{4}-\d{2}-\d{2}$/.test(place.date)){p.month=+place.date.slice(5,7);p.day=Math.min(+place.date.slice(8),sunringDays(p.month))}
 p.lat=+place.lat;p.lon=+place.lon;p.place=place.locality||place.city||"";p.elev=+place.elev||0
 }
}catch{}
if(!p.referenceVersion&&p.mode!=='fijo'){
 const extra=p.g+p.clearance+.35;p.d+=2*extra;p.t+=extra;
}
if(p.referenceVersion!==3&&p.mode!=='fijo'&&p.angle===36)p.angle=15;
p.day=Math.max(1,Math.min(sunringDays(p.month),p.day||15));
p.referenceVersion=3;
// Lo elegido en «Perspectiva» vale para las visitas siguientes.
const options={perspective:SunIdentity.perspective.on,rays:true,reset:0,zoom:1,view:'iso',dateFocus:0};
let tab='model',s,frame=0;
const hooks={muescas:tx("muescas-en-u"),asa:tx("asa-de-quita-y-pon"),pomo:tx("pomo-giratorio"),fronton:tx("fronton-calado"),marca:tx("sin-colgante")};
const months=tx("enero-febrero-marzo-abril-mayo").split(' ');
// Medidas que se escriben en milímetros reales y se guardan reducidas, con sus topes en un anillo de escala 1.
const lengths={d:ringLimits.d,w:ringLimits.w,t:ringLimits.t,clearance:[.05,.30,.01],ap:[.3,2,.1],g:[.1,1,.05],middle:[2,30,.1]};
const span=key=>key==='d'?ringLimits.d:key in ringLimits?[ringLimits[key][0],ringMost(key,real(p,p.d))]:(key==='middle'&&middleRange(p)||lengths[key]).map(v=>real(p,v));
const shown=key=>+real(p,key==='middle'?ringGeometry(p).separator||p.middle:p[key]).toFixed(p.scale>1||key==='middle'?2:4);
// Tras cambiar una medida, las demás pueden tener otro valor y otros topes.
function syncLengths(){
 for(const el of document.querySelectorAll('[data-key]')){
  const key=el.dataset.key;if(!(key in lengths))continue;
  const [min,max]=span(key);
  // Los topes se abren al redondeo que se enseña, para que el propio valor sea siempre válido.
  el.min=Math.floor(min*100+1e-6)/100;el.max=Math.ceil(max*100-1e-6)/100;
  if(!(key in ringLimits))el.step=p.scale>1||key==='middle'?'any':lengths[key][2];
  if(el!==document.activeElement)el.value=shown(key);
 }
}
function setLength(key,value){
 // Un pedestal de menos de 80 mm no deja sitio para dos cifras por hora.
 if(key==='d'&&onPedestal(p))value=Math.max(80,value);
 if(key in ringLimits)resizeRing(p,key,value);
 else{p[key]=+(value/(p.scale||1)).toFixed(6);if(key==='middle')p.collars='medida'}
 // Los topes de las demás casillas cambian ya, sin esperar al dibujo: la siguiente se puede escribir enseguida.
 syncLengths();
}
function num(key,label,min,max,step=1){if(key in lengths)[min,max]=span(key);return '<label>'+label+'<input data-key="'+key+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(key in lengths?shown(key):p[key])+'" required></label>'}
function select(key,label,choices){return '<label>'+label+'<select data-key="'+key+'">'+Object.entries(choices).map(([v,n])=>'<option value="'+v+'" '+(p[key]===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'}
function group(id,title,icon,body){return `<details id="${id}"><summary>${title}</summary>${body}</details>`}
// Como en los demás talleres: el idioma de lo grabado se elige aparte y se guarda con el proyecto.
function language(){const on=p.engraving||SunLang.lang;return '<label>'+tx("idioma-del-grabado")+'<select data-key="engraving">'+[['es','Español'],['en','English']].map(([v,n])=>'<option value="'+v+'"'+(v===on?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'}
function forms(first=false){
 if($('variant'))$('variant').value=p.mode;
 const opened=new Set(first?['geometry']:Array.from(document.querySelectorAll('details[open]'),x=>x.id));
 const fresh=document.createElement('template');
 fresh.innerHTML=onPedestal(p)?group('geometry',tx("medidas-y-acabado"),'',`<div class="model"><button class="textbtn" data-preset="pedestal">${tx("medidas-de-referencia-mm",[300])}</button></div>`+pedestalForms())+group('aperture',tx("optica-y-ajuste"),'','<div class="fields">'+num('ap',tx("abertura-mm"),.3,2,.1)+num('t',tx("pared-total-mm"),0,0,.1)+'</div>')+group('location',tx("lugar-de-uso"),'pin',''):group('geometry',tx("medidas-y-acabado"),'',`<div class="model"><button class="textbtn" data-preset="${p.mode}">${tx("medidas-de-referencia-mm",[p.mode==='fijo'?23:24])}</button></div><div class="fields">${num('d',tx("o-exterior-mm"),0,0,.5)}${num('w',tx("ancho-mm"),0,0,.5)}${num('t',tx("pared-total-mm"),0,0,.1)}${select('hook',tx("colgante"),hooks)}${select('metal',tx("cuerpo"),{acero:tx("acero-satinado"),bronce:tx("bronce")})}${p.mode==='fijo'?'':select('band',tx("collar"),{oro:tx("oro"),acero:tx("acero-pulido")})}${p.mode==='movil2'?select('collars',tx("collares"),{separados:tx("con-aro-central-tres-aros"),medida:tx("con-aro-central-a-medida"),juntos:tx("juntos-sin-aro-central")})+num('middle',tx("grosor-del-aro-central-mm"),0,0,.1)+select('months',tx("meses"),{dos:tx("a-los-dos-lados-del"),extremos:tx("en-los-extremos"),uno:tx("a-un-lado-del-collar")}):''}${p.mode==='movil1'?'':select('town',tx("ciudad-por-fuera"),{auto:tx("automatico-orden"),arriba:tx("arriba-junto-al-colgante"),abajo:tx("abajo"),no:tx("sin-ciudad")})}${select('order',tx("orden-de-los-meses"),{auto:tx("automatico-orden"),seguidos:tx("de-enero-a-diciembre"),doblados:tx("ida-y-vuelta")})}${select('guides',tx("lineas-de-meses"),{auto:tx("con-nombres"),algunos:tx("con-algunos-nombres"),solas:tx("sin-nombres"),no:tx("sin-lineas")})}${language()}</div>`)+
 group('aperture',tx("optica-y-ajuste"),'','<div class="fields">'+num('angle',tx("angulo-base"),10,65,.5)+`<label class="tick" title="${tx("se-calcula-para-la-latitud")}"><input id="autoAngle" type="checkbox"> ${tx("automatico-orden")}</label>`+(p.mode==='fijo'?'':num('clearance',tx("juego-radial-mm"),.05,.30,.01))+num('ap',tx("abertura-mm"),.3,2,.1)+select('shape',tx("perforacion"),{circular:tx("circular"),ranura:tx("ranura"),cuadrado:tx("cuadrada")})+select('gnomon',tx("diafragma"),{plano:tx("plano"),'cónico':tx("conico")})+num('g',tx("espesor-optico-mm"),.1,1,.1)+'</div>')+
 group('location',tx("lugar-de-uso"),'pin','');
 // Cada sección se renueva donde esté: puede haberse movido a otra columna.
 for(const el of [...fresh.content.children]){const old=$(el.id);if(old)old.replaceWith(el);else $('forms').before(el)}
 station('');if(p.mode==='movil2')station('B');if(onPedestal(p))$('location').append(pedestalCities());
 const note=document.createElement('p');note.className='locnote';note.textContent=tx("mapa-y-ciudades-de-geonames");$('location').append(note);
 opened.forEach(id=>{if($(id))$(id).open=true});
}
let k='interior',message='',resetSheet=true,playing=false,turning=false;
const refresh=gestures($('patternview'));
function update(){
 // Vacío: el grabado sigue el idioma de la página.
 SunLang.engraving=p.engraving||null;
 fitAngle();s=combine(p);syncYear();warnings();
 $('flourish').parentElement.hidden=onPedestal(p);$('flourish').disabled=!!s.external.interior;
 if(p.mode==='fijo'){const a=p.angle*Math.PI/180;s.orbit=[Math.atan2(.8*Math.cos(a),.6),Math.asin(.8*Math.sin(a))]}
 if(options.aim&&s.valid&&onPedestal(p))s.orbit=pedestalAim(p,s);
 else if(options.aim&&s.valid){
   const t=(s.hit+180)*Math.PI/180;
   s.orbit=[Math.atan2(.69*Math.cos(t),.724),Math.asin(.69*Math.sin(t))];
 }
 if(tab==='model')window.drawRing($('canvas'),p,s,options);
 syncLengths();
 const minutes=Math.round(p.hour*60);$('time').textContent=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
 const utc=Math.round(s.utc*60)%1440;
 $('result').textContent=tx("altura-solar-utc",[s.alt.toFixed(1),s.valid?tx("impacto-a",[s.hit.toFixed(1)]):s.reason||tx("sin-lectura-util"),String(Math.floor(utc/60)).padStart(2,'0'),String(utc%60).padStart(2,'0')]);
 const moved=Object.keys(s.art).filter(key=>settings(p,key).turn&&(!key.startsWith('collar')||p.mode!=='fijo'));
 if(moved.length)$('result').textContent+=` ${tx("giro-manual-en-verifica-la",[moved.map(key=>surfaceName(p,key)).join(', ')])}`;
 $('hour').value=minutes;
 $('aim').disabled=!s.valid;
 // Con el despiece se ve el orden de las piezas en lugar del momento.
 const I=SunIdentity,place=siteFor(p,p.face),order=options.explode&&(p.mode==='movil2'?[tx("aro-a"),tx("collar-a"),ringGeometry(p).separator?tx("aro-central"):'',tx("cuerpo"),tx("collar-b"),tx("aro-b")].filter(Boolean):[tx("cuerpo"),'A',tx("retenedor")]).join(' → ');
 const year=sunringTypical(p);
 if(onPedestal(p)){$('result').textContent=[pedestalTimes(p,s),$('result').textContent].filter(Boolean).join('  ·  ');corners(pedestalCorners(p,s))}
 else corners({state:order?[order]:[I.day(p.day,p.month),tx("hora-solar-corta",[$('time').textContent]),p.mode==='fijo'?tx("escala-interior"):tx("collar-2",[p.mode==='movil2'?p.face:'A',I.figure(s.angle)])],
  reading:[[tx("precision-ahora"),I.margin(sunringPrecision(p))],year!==null&&[tx("precision-tipica"),I.margin(year)]],
  setup:[[tx("anillo"),'Ø '+shown('d')+' × '+shown('w')+' mm'],[tx("pared"),shown('t')+' mm'],[tx("latitud"),I.latitude(place.lat)],[tx("hora"),tx("solar")],[tx("abertura"),I.figure(real(p,p.ap),2)+' mm']]});
 // Sin elegir nada, los meses siguen al aro central. Por debajo de unos 17,3 mm no cabe.
 if(p.mode==='movil2'){
   const g=ringGeometry(p),sides=document.querySelector('[data-key=months]'),pair=document.querySelector('[data-key=collars]');
   if(sides){sides.value=g.apart?'extremos':g.bothSides?'dos':'uno';sides.querySelector('[value=extremos]').disabled=!g.separator}
   if(pair){
     const fits={separados:ringGeometry({...p,collars:'separados'}).separator>0,medida:!!middleRange(p),juntos:true};
     for(const option of pair.options)option.disabled=!fits[option.value];
     pair.disabled=!fits.separados&&!fits.medida;pair.value=g.separator?p.collars==='medida'?'medida':'separados':'juntos';
     pair.title=pair.disabled?tx("para-separarlos-con-un-aro"):'';
     const own=document.querySelector('[data-key=middle]');own.disabled=own.parentElement.hidden=!g.separator;
   }
 }
 // El doble simula un calendario cada vez, con la ciudad de su collar.
 $('calendars').hidden=p.mode!=='movil2';
 for(const b of $('calendars').children){const place=b.dataset.face==='B'?p.placeB:p.place;b.textContent=b.dataset.face+(place?' · '+place:'');b.setAttribute('aria-pressed',b.dataset.face===p.face)}
 $('explode').hidden=p.mode==='fijo';
 $('explode').setAttribute('aria-pressed',!!options.explode);$('aim').setAttribute('aria-pressed',!!options.aim);
 if(tab==='pattern'){
   if(!s.art[k])k='interior';
   const faces=$('faces');
   if(faces.dataset.mode!==Object.keys(s.art).join()+p.mode){
     faces.dataset.mode=Object.keys(s.art).join()+p.mode;
     faces.innerHTML=Object.keys(s.art).map(id=>`<button data-id="${id}">${surfaceName(p,id)}</button>`).join('');
   }
   for(const b of faces.children)b.setAttribute('aria-pressed',b.dataset.id===k);
   $('gridLabel').textContent=tx("reticula-mm",[5*ruleStep(p)]);
   $('patternview').innerHTML=sheetPreview(p,s,k,$('grid').checked,options.rays);
   syncEditor();inspectInk();refresh(resetSheet);resetSheet=false;
   $('restore').disabled=!edit(p,k);
   const desc=s.external[k]?tx("personalizado-comprueba-el-dibujo-antes"):tx("original");
   $('notice').textContent=[message,desc,dimensions(s.art[k]).map(v=>+real(p,v).toFixed(2)).join(' × ')+' mm',s.stale.length?tx("svg-en-pausa-por-cambio",[s.stale.join(', ')]):'',s.missing.length?tx("sin-espacio-para",[s.missing.join(', ')]):'', tx("doble-toque-para-ampliar-o")].filter(Boolean).join('   ·   ');
 }
 if(!playing)try{const prev=JSON.parse(localStorage.getItem('solar.place.3')||'{}');localStorage.setItem('solar.place.3',JSON.stringify({...prev,date:(prev.date||new Date().toISOString()).slice(0,4)+'-'+[p.month,p.day].map(n=>String(n).padStart(2,'0')).join('-'),lat:String(p.lat),lon:String(p.lon),locality:p.place,elev:String(p.elev),city:'Personalizada'}));localStorage.setItem('sunring-design-v1',JSON.stringify(p))}catch{if(tab==='pattern')$('notice').textContent+=` ${tx("sin-espacio-local-descarga-el")}`}
}
function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(update)}
// Los datos pueden estar en cualquier columna, y todas las columnas son <aside>.
const onForms=(type,run)=>document.querySelector('.workspace').addEventListener(type,e=>{if(e.target.closest('aside'))run(e)});
onForms('input',e=>{const el=e.target,k=el.dataset.key;if(!k||!el.checkValidity())return;
 const value=el.type==='number'||el.type==='range'?Number(el.value):el.value;
 // Al teclear 1000 se pasa por 100: el diámetro no recorta ancho ni pared hasta salir de la casilla.
 if(k==='d'&&['w','t'].some(key=>real(p,p[key])>ringMost(key,value)))return;
 if(k==='collars'&&value==='medida')p.middle=ringGeometry(p).separator||middleRange(p)[0];
 if(k in lengths)setLength(k,value);else p[k]=value;
 // Cada base tiene su lectura y sus acabados.
 if(k==='base'){forms();options.dateFocus++}
 if(k==='angle')p.auto=false;
document.querySelectorAll('[data-key="'+k+'"]').forEach(other=>{if(other!==el)other.value=k in lengths?shown(k):p[k]});schedule()});
onForms('change',e=>{if(e.target.id==='autoAngle'){p.auto=e.target.checked;schedule()}});
onForms('change',e=>{const el=e.target;if(el.dataset.key==='d'&&el.checkValidity()){setLength('d',+el.value);schedule()}});
onForms('focusout',e=>{const el=e.target,k=el.dataset.key;if(k&&!el.checkValidity())el.value=k in lengths?shown(k):p[k];if(k in lengths)schedule()});
// Al cambiar de posición la cámara va a su collar.
$('calendars').onclick=e=>{const face=e.target.dataset.face;if(!face||face===p.face)return;p.face=face;options.spinAngle=0;options.dateFocus++;schedule()};
$('variant').onchange=event=>changeMode(event.target.value,false);
onForms('click',event=>{
 const mode=event.target.dataset.preset;
 if(mode)changeMode(mode,true);
});
function changeMode(m,preset){
 let profile;
 try{
 localStorage.setItem("sunring.profile."+p.mode,JSON.stringify(p));
 if(!preset)profile=knownAngle(JSON.parse(localStorage.getItem("sunring.profile."+m)))
 }catch{}
 if(p.mode==='pedestal'&&!profile)preset=true;
 options.aim=false;options.spinAngle=0;message='';k='interior';if(preset||p.angle===(p.mode==='fijo'?36:15))p.angle=m==='fijo'?36:15;if(preset)Object.assign(p,{auto:true,scale:1,collars:'separados',middle:3.8,d:m==='fijo'?23:24,t:m==='fijo'?1.5:2,w:m==='movil2'?18:14,g:m==='fijo'?.4:.55,clearance:.10,ap:.4,hook:'muescas'});options.explode=false;Object.assign(p,{mode:m,face:'A'});
 // El de pedestal es de otro tamaño: ni recibe las medidas de un anillo de mano ni se las deja.
 if(m==='pedestal'&&!profile){pedestalPreset(p);if(preset)Object.assign(p,{stand:'armilar',base:'fija',reading:'aro',finish:'auto',band:'oro',curves:'si'})}
 // Con 14 mm no cabe el aro central del doble: la primera vez se abre con 18.
 if(m==='movil2'&&!profile&&p.w===14)p.w=18;
 if(profile)Object.assign(p,profile,{mode:m,lat:p.lat,lon:p.lon,elev:p.elev,place:p.place,month:p.month,day:p.day,hour:p.hour});
 options.dateFocus++;forms();schedule();
}
$('month').innerHTML=months.map((m,i)=>'<option value="'+(i+1)+'">'+m+'</option>').join('');$('month').value=p.month;
const day=$('day');
function days(){day.replaceChildren(...Array.from({length:sunringDays(p.month)},(_,i)=>new Option(i+1,i+1)));day.value=p.day}
function setDate(){
 p.month=+$('month').value;p.day=Math.min(+day.value,sunringDays(p.month));days();
 // La cámara se queda donde estaba: solo gira el anillo hasta su nueva posición de lectura.
 schedule();
}
days();$('month').onchange=day.onchange=setDate;
// El deslizador recorre el año entero. El anillo y los collares se colocan solos en cada fecha.
$('annual').oninput=e=>{Object.assign(p,dayParts(+e.target.value));$('month').value=p.month;days();setDate()};
$('hour').value=p.hour*60;$('hour').oninput=e=>{p.hour=+e.target.value/60;schedule()};
$('rays').onchange=e=>{options.rays=e.target.checked;schedule()};
$('plus').onclick=()=>{options.zoom=Math.min(3,options.zoom*1.15);schedule()};$('minus').onclick=()=>{options.zoom=Math.max(.45,options.zoom/1.15);schedule()};
// Siempre lleva al frente, también tras mover la cámara o cambiar la fecha. Para volver está «Restablecer vista».
$('front').onclick=()=>{options.aim=false;options.spinAngle=0;options.view='front';options.reset++;schedule()};
addEventListener('perspective',()=>{options.perspective=SunIdentity.perspective.on;schedule()});
$('reset').onclick=()=>{options.zoom=1;options.dateFocus++;options.aim=false;options.spinAngle=0;options.view='iso';options.reset++;schedule()};
$('faces').onclick=e=>{if(e.target.dataset.id){k=e.target.dataset.id;resetSheet=true;message='';schedule()}};
// El plano se abre dentro del visor, como «Desplegada» en SunDigital. Así la columna
// de iconos sigue a mano para volver y las medidas no se pierden de vista.
document.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>{
 message='';tab=btn.dataset.tab;const flat=tab==='pattern';
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b===btn));
 $('stage').classList.toggle('flat',flat);
 $('patterns').hidden=!flat;$('lightLabel').textContent=flat?tx("punto-de-luz"):tx("mostrar-rayo");
 if(turning)$('turn').click();schedule()
});
// Girar, Ver impacto y Despiece solo tienen sentido en el modelo.
function solid(){if(tab!=='model')document.querySelector('[data-tab="model"]').click()}
$('flourish').checked=p.flourish;
$('flourish').onchange=e=>{p.flourish=e.target.checked;schedule()};
$('grid').onchange=schedule;
$('explode').onclick=()=>{solid();options.explode=!options.explode;options.dateFocus++;options.spinAngle=0;options.zoom=1;schedule()};
$('aim').onclick=()=>{solid();options.aim=true;options.spinAngle=0;options.explode=false;options.dateFocus++;schedule()};
let animation,lastTick=0;
function animate(now){
 if(!playing&&!turning)return;
 if(now-lastTick>(tab==='pattern'?110:40)){
   const dt=Math.min(120,now-lastTick);lastTick=now;
   if(turning)options.spinAngle=(options.spinAngle||0)+dt*.00055;
   if(playing){p.hour+=dt*.001;if(p.hour>21)p.hour=4;if(options.aim)options.dateFocus++;update()}
   else window.drawRing($('canvas'),p,s,options);
 }
 animation=requestAnimationFrame(animate)
}
function run(){
 cancelAnimationFrame(animation);options.moving=turning||playing;
 $('play').textContent=playing?tx("pausa"):tx("simular");
 $('turn').setAttribute('aria-pressed',turning);$('play').setAttribute('aria-pressed',playing);
 if(options.moving)animation=requestAnimationFrame(animate);schedule()
}
SunIdentity.dock(document.querySelector('.viewbar'),$('stage'));
const corners=SunIdentity.corners($('stage'));
$('turn').onclick=()=>{if(!turning)solid();turning=!turning;run()};
$('play').onclick=()=>{playing=!playing;run()};
$('down').onclick=()=>{update();save('SunRing-'+k+'.svg',s.art[k],'image/svg+xml')};
$('load').onclick=()=>$('file').click();
function replaceArt(svg,angle=0){
 settings(p,k).turn=0;
 const id=artKey(p,k);edits[id]=svg?{svg,angle,sig:signature(p)}:null;
 message=svg?tx("svg-aplicado"):tx("original-recuperado");
 try{if(svg)localStorage.setItem(id,JSON.stringify(edits[id]));else localStorage.removeItem(id)}
 catch{message+=` ${tx("no-se-pudo-guardar-en")}`}
 schedule();
}
$('restore').onclick=()=>replaceArt(null);
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 const key=k,sig=signature(p);
 try{
   if(file.size>1500000)throw Error(tx("maximo-1-5-mb"));
   const content=await new Response(file).text();
   if(key!==k||sig!==signature(p))throw Error(tx("el-diseno-cambio-durante-la"));
   const svg=validatedSvg(content,s.base[k],k,p.scale);
   const phase=new DOMParser().parseFromString(content,'image/svg+xml').documentElement.getAttribute('data-phase');
   replaceArt(svg,phase===null?mount(p,k).angle:Number(phase)||0);
 }catch(err){message=err.message;schedule()}
};
// El dibujo de un anillo grande va reducido: la página lleva la medida real.
function fullSize(svg){return p.scale>1?svg.replace(/width="([\d.]+)mm" height="([\d.]+)mm"/,(_,w,h)=>`width="${real(p,w)}mm" height="${real(p,h)}mm"`):svg}
function save(name,body,type){if(type==='image/svg+xml')body=fullSize(body);const url=URL.createObjectURL(new Blob([body],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
// El archivo conserva el nombre de pieza de OpenSCAD. Aquí solo se traduce su rótulo.
const partNames=Object.fromEntries('cuerpo|colgante|collar_A|collar_B|anillo_central|retenedor|retenedor_A|retenedor_B|chaveta|pomo|remache|argolla'.split('|').map((id,i)=>[id,tx("piezas-openscad").split('|')[i]]));
$('export').onclick=()=>{update();const out=$('outputs');out.replaceChildren();if(s.stale.length||s.missing.length)out.textContent=(s.stale.length?`${tx("se-usara-el-original-en",[s.stale.join(', ')])} `:'')+(s.missing.length?tx("sin-espacio-en-el-original",[s.missing.join(', ')]):'');const entry=(title,detail,action)=>{const b=document.createElement('button');b.className='outfile';b.innerHTML='<strong>'+title+'</strong><small>'+detail+'</small>';b.onclick=action;out.append(b)};
 entry(tx("todo-para-laser-zip"),tx("cada-superficie-en-svg-y"),async()=>{
   try{const zip=await laserTool();save('SunRing-laser.zip',zip(laserSheets(p,s)),'application/zip')}
   catch(err){out.prepend(err.message)}
 });
 for(const id of onPedestal(p)?pedestalPieces(p):["cuerpo",...pendantParts(p),...(p.mode==="fijo"?[]:p.mode==="movil2"?["collar_A","collar_B",...(ringGeometry(p).separator?["anillo_central"]:[]),"retenedor_A","retenedor_B","chaveta"]:["collar_A","retenedor"])])
 entry(tx("pieza",[onPedestal(p)?pedestalNames[id]:partNames[id]]),tx("openscad-independiente-mismo-origen-de"),()=>save("sunring-"+id.toLowerCase()+".scad",window.cad(p).replace(/pieza\s*=\s*"montaje"/,'pieza="'+id+'"'),"text/plain"))
 entry(tx("ficha-de-fabricacion-csv"),tx("cotas-nominales-piezas-y-control"),()=>{
 const rows=[[tx("pieza-2"),tx("proceso-propuesto"),tx("control"),"mm"],[tx("cuerpo"),tx("tornear-y-fresar"),tx("diametro-exterior-del-conjunto"),real(p,p.d)],[tx("cuerpo"),tx("tornear"),tx("ancho"),real(p,p.w)],[tx("cuerpo"),tx("tornear"),tx("pared-total"),real(p,p.t)],[tx("diafragma"),tx("microtaladro-o-fresado"),tx("abertura"),real(p,p.ap)],[tx("diafragma"),tx("inspeccion-optica"),tx("espesor"),real(p,p.g)],[tx("colgante"),tx("verificar-giro-y-centrado"),hooks[p.hook],""]]
 if(onPedestal(p)){save("sunring-control.csv",pedestalRows(p).map(r=>r.join(";")).join("\n"),"text/csv");return}
 if(p.mode!=="fijo")for(let k of p.mode==="movil2"?["A","B"]:["A"])rows.push([tx("collar-3",[k]),tx("tornear-y-grabar"),tx("juego-radial-objetivo"),real(p,p.clearance)])
 const {separator,halfBand,span}=ringGeometry(p);
 if(p.mode==="movil2")rows.push([tx("collares"),tx("tornear-y-ranurar-por-dentro"),tx("ancho"),+real(p,2*halfBand).toFixed(3)],[tx("aros-extremos"),tx("tornear-ranurar-y-fijar"),tx("ancho"),+real(p,(p.w-span)/2-.035).toFixed(3)]);
 if(p.mode==="movil2"){const key=ringKey(p);rows.push([tx("chaveta"),tx("fabricar-1-y-rebajar-bajo"),tx("ancho"),+real(p,key.width).toFixed(3)],[tx("chaveta"),"",tx("largo"),+real(p,key.length).toFixed(3)],[tx("chaveta"),"",tx("alto"),+real(p,key.height).toFixed(3)])}
 if(separator)rows.push([tx("aro-central"),tx("tornear-y-ranurar"),tx("ancho"),+real(p,separator).toFixed(3)])
 save("sunring-control.csv",rows.map(r=>r.join(";")).join("\n"),"text/csv")
 })
 entry(tx("modelo-3d-openscad"),tx("solido-editable-en-mm-renderiza"),()=>save('SunRing-'+p.mode+'.scad',window.cad(p),'text/plain'));
 entry(tx("grabado-interior-svg"),tx("trazados-vectoriales-a-escala-1"),()=>save('SunRing-interior.svg',s.svg,'image/svg+xml'));
 entry(tx("grabado-exterior-svg"),tx("firma-o-calendario-segun-el"),()=>save('SunRing-exterior.svg',s.calendarSvg,'image/svg+xml'));
 if(p.mode!=='fijo')s.bandSvg.forEach((art,i)=>entry(onPedestal(p)?tx("grabado-del-aro-svg"):tx("grabado-del-collar-svg",[i?'B':'A']),tx("desarrollo-al-diametro-del-collar"),()=>save('SunRing-'+(onPedestal(p)?'aro':'collar-'+(i?'B':'A'))+'.svg',art,'image/svg+xml')));
 if(onPedestal(p))entry(tx("rosa-de-la-base")+' · SVG',tx("trazados-vectoriales-a-escala-1"),()=>save('SunRing-base.svg',pedestalCompass(p),'image/svg+xml'));
 for(const key of Object.keys(s.art))entry(tx("plano-2",[surfaceName(p,key)]),tx("svg-en-seis-capas-con"),()=>save('SunRing-'+key+'-capas.svg',plan(p,key,s.art[key]),'image/svg+xml'));
 $('dialog').showModal()};
// La referencia afecta al modelo activo. Conserva la ubicación y el calendario.
const restoreRing=document.createElement('button');
restoreRing.textContent=tx("restaurar-modelo");
restoreRing.id='reference';
restoreRing.onclick=()=>{
 const {mode,lat,lon,elev,place,latB,lonB,elevB,placeB,month,day,hour}=p;
 p={...defaults,mode,lat,lon,elev,place,latB,lonB,elevB,placeB,month,day,hour};
 playing=turning=false;run();
 if($('pan')?.getAttribute("aria-pressed")==="true")$("pan").click();
 changeMode(mode,true);
 $('reset').click();
 document.querySelector('[data-tab="model"]').click();
};
$('variant').parentElement.after(restoreRing);
// Un archivo ajeno puede traer cualquier cosa. Solo pasan valores del mismo tipo
// que los de partida, textos sin marcas y trazados SVG sin enlaces ni código.
function checkedRing(raw){
 raw=knownAngle(raw);
 const out={...defaults},text=/^[\p{L}\p{N} .,'’()·/-]{0,80}$/u,fail=()=>{throw Error(tx("proyecto-de-sunring-no-valido"))};
 if(!raw||typeof raw!=='object'||!['fijo','movil1','movil2','pedestal'].includes(raw.mode))fail();
 for(const [key,v] of Object.entries(defaults)){
  const x=raw[key];if(x===undefined)continue;
  if(typeof x!==typeof v||typeof x==='number'&&!Number.isFinite(x)||typeof x==='string'&&!text.test(x))fail();
  out[key]=x;
 }
 for(const [key,min,max] of [['scale',1,25],['ap',.3,2],['g',.1,1],['clearance',.05,.3],['middle',.1,200],['month',1,12],['day',1,31],['lat',-90,90],['lon',-180,180],['latB',-90,90],['lonB',-180,180]])if(out[key]<min||out[key]>max)fail();
 // El ancho puede llegar a dos diámetros y la pared deja hueco para leer. La escala se vuelve a calcular.
 const size={d:real(out,out.d),w:real(out,out.w),t:real(out,out.t)};
 for(const [key,[min,max]] of Object.entries(ringLimits))if(size[key]<min-.01||size[key]>max+.01||key!=='d'&&size[key]>ringMost(key,size.d)+.01)fail();
 if(Math.abs(out.scale-ringScale(size.d,size.w,size.t))>.001)fail();
 if(!['','es','en'].includes(out.engraving))fail();
 if(!(out.stand in standLabels)||!['aro','punto'].includes(out.reading)||!['fija','giratoria'].includes(out.base)||!['auto','verde','acero','corten','azul'].includes(out.finish)||!['si','no'].includes(out.curves))fail();
 if(!['auto','arriba','abajo','no'].includes(out.town))fail();
 if(out.zone!==''&&!zoneSteps.includes(+out.zone))fail();
 if(!Array.isArray(out.cities)||out.cities.length>6)fail();
 out.cities=out.cities.map(c=>{if(typeof c?.place!=='string'||c.place.length>24||!text.test(c.place)||!zoneSteps.includes(c.zone))fail();return {place:c.place,zone:c.zone}});
 if(onPedestal(out)&&(size.d<79.9||Math.abs(size.w-.95*size.d)>.05))fail();
 out.layout={};
 for(const [id,a] of Object.entries(raw.layout||{})){
  if(!/^(fijo|movil1|movil2|pedestal)-(interior|exterior|collarA|collarB)$/.test(id)||!a||typeof a!=='object')fail();
  const clean={turn:0,style:'alternos',count:32,weight:.08,length:0,phase:0,diameter:0};
  for(const key of ['turn','count','weight','length','phase','diameter'])if(Number.isFinite(a[key]))clean[key]=a[key];
  if(['alternos','rectos','curvos','svg','ninguno'].includes(a.style))clean.style=a.style;
  if(a.custom!==undefined){
   if(typeof a.custom!=='string'||a.custom.length>500000)fail();
   clean.custom=insideSvg(validatedSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="1mm" height="1mm">'+a.custom+'</svg>','<svg viewBox="0 0 1 1"><title></title></svg>','motivo'));
  }
  out.layout[id]=clean;
 }
 return out;
}
const projectPanel=document.createElement('details');projectPanel.id='project';
$('forms').after(projectPanel);
const surfacesOf=()=>Object.keys(s?.base||{});
const ringProject=SunIdentity.project({
 inset:true,panel:projectPanel,here:()=>({family:'ring',mode:p.mode}),
 save:()=>({type:'sunring-1',design:{...p,engraving:p.engraving||SunLang.lang},drawings:Object.fromEntries(surfacesOf().map(key=>[key,edit(p,key)]).filter(([,a])=>a))}),
 restore:()=>restoreRing.click(),
 async open(data){
  const next=checkedRing(data.design),before=p,old=Object.fromEntries(['interior','exterior','collarA','collarB'].map(key=>[key,edit({mode:next.mode},key)]));
  const put=(key,a)=>{const id=artKey(next,key);edits[id]=a;try{if(a)localStorage.setItem(id,JSON.stringify(a));else localStorage.removeItem(id)}catch{}};
  playing=turning=false;run();
  try{
   for(const key of Object.keys(old))put(key,null);
   p=next;k='interior';message='';forms();update();
   for(const [key,a] of Object.entries(data.drawings||{})){
    if(!s.base[key]||typeof a?.svg!=='string')throw Error(tx("grabado-no-valido"));
    put(key,{svg:validatedSvg(a.svg,s.base[key],key),angle:Number(a.angle)||0,sig:signature(p)});
   }
   options.dateFocus++;$('month').value=p.month;days();update();
  }catch(e){for(const [key,a] of Object.entries(old))put(key,a);p=before;forms();update();throw e}
 }
});
bindEditor();forms(true);schedule();
requestAnimationFrame(()=>requestAnimationFrame(()=>ringProject.resume()));
