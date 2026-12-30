'use strict';
function station(id){
 const box=document.createElement('section'),key=k=>k+id;
 box.innerHTML=`<h3>${id?'B':p.mode==='movil2'?'A':tx("ubicacion")}</h3>
 <label>${tx("localidad")}<input id="place${id}" type="search" autocomplete="off" placeholder="${tx("buscar-ciudad")}" maxlength="24"></label>
 <div class="matches"></div>
 <svg class="world" viewBox="0 0 360 180" aria-label="${tx("seleccionar-coordenadas-en-el-mapa")}">
 <path fill="#557575" fill-rule="evenodd" d="${coast}"/>
 <path stroke="#b2d8d5" opacity=".32" d="M0 90H360M180 0V180"/>
 <circle r="4" fill="#ffbf64" stroke="#151b1e" stroke-width="2"/></svg>
 <div class="fields">${num(key('lat'),tx("latitud-n"),-90,90,.0001)+num(key('lon'),tx("longitud-e"),-180,180,.0001)+num(key('elev'),tx("altitud-m"),-430,6000,1)}</div>`;
 const input=box.querySelector('input'),map=box.querySelector('svg'),matches=box.querySelector('.matches');
 function pin(){
   map.querySelector('circle').setAttribute('transform',`translate(${180+p[key('lon')]} ${90-p[key('lat')]})`);
 }
 input.value=p[key('place')]||'';pin();
 function choose(place,lat,lon){
   p[key('place')]=input.value=place;
   for(const [k,v] of [['lat',lat],['lon',lon],['elev',0]]){
     p[key(k)]=v;box.querySelector('[data-key="'+key(k)+'"]').value=v;
   }
   matches.replaceChildren();pin();schedule();
 }
 map.onclick=e=>{
   const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse());
   choose('',+Math.min(90,Math.max(-90,90-point.y)).toFixed(4),+Math.min(180,Math.max(-180,point.x-180)).toFixed(4));
 };
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 input.oninput=()=>{
   p[key('place')]=input.value;matches.replaceChildren();schedule();
   const q=normalize(input.value.trim());if(q.length<2)return;
   const alias={londres:'London',nueva:'New York',berlin:'Berlin',lisboa:'Lisbon',pekin:'Beijing',tokio:'Tokyo'};
   for(const [name,cc,lat,lon] of cities.filter(c=>normalize(c[0]).startsWith(q)||Object.entries(alias).some(([a,v])=>a.startsWith(q)&&v===c[0])).slice(0,5)){
     const b=document.createElement('button');b.textContent=name+' · '+cc;
     b.onclick=()=>choose(name.slice(0,24),lat,lon);matches.append(b);
   }
 };
 box.oninput=e=>{if(e.target.dataset.key)requestAnimationFrame(pin)};
 $('location').append(box);
}

let trackKey,track;
function syncYear(){
 const year=$('annual'),yaw=$('vertical');if(!year)return;
 year.value=dayNumber(p);year.previousElementSibling.value=p.day+' '+tx("meses-cortos").split(' ')[p.month-1];
 const sig=JSON.stringify([signature(p),p.face,p.hour,p.trimA,p.trimB]);
 if(trackKey!==sig&&!playing){
   trackKey=sig;track=Array.from({length:365},(_,i)=>({...dayRay(p,i+1),n:i+1})).filter(r=>r.valid);
   yaw.disabled=!track.length;
   // Con todos los decimales, el valor del solsticio cae fuera por redondeo y el navegador lo marca como error.
   yaw.min=Math.floor(100*Math.min(0,...track.map(r=>r.yaw)))/100;yaw.max=Math.ceil(100*Math.max(0,...track.map(r=>r.yaw)))/100;
 }
 yaw.disabled=playing||!track?.length;yaw.value=s.yaw||0;yaw.previousElementSibling.value=s.valid?s.yaw.toFixed(2)+'°':'—';
}
function setAnnual(n){
 Object.assign(p,dayParts(n));$('month').value=p.month;days();setDate();
}
function closestYaw(value){
 const now=dayNumber(p);
 const score=r=>Math.abs(value-r.yaw)+.0001*Math.min(Math.abs(now-r.n),365-Math.abs(now-r.n));
 if(track.length)setAnnual(track.reduce((a,b)=>score(a)<score(b)?a:b).n);
}
// Cuántas de las horas con sol se pueden leer a lo largo del año, de 0 a 1.
// Una pared gruesa o un anillo muy ancho para su diámetro cortan el paso del rayo.
let readKey,readShare=1;
function readable(){
 const key=JSON.stringify([signature(p),p.middle,p.collars]);
 if(key===readKey)return readShare;
 let seen=0,sun=0;readKey=key;
 for(const face of p.mode==='movil2'?['A','B']:['A'])for(let day=11;day<365;day+=23)for(let hour=6;hour<=18;hour++){
   const r=dayRay({...p,face,hour,trimA:0,trimB:0},day);
   if(r.alt>5){sun++;if(r.valid)seen++}
 }
 return readShare=sun?seen/sun:1;
}
function warnings(){
 const g=ringGeometry(p),out=[],extra=slotReach(p);
 const axial=sunlightEngraving(p).mouthZ+extra;
 if(axial>=(p.mode==='fijo'?p.w/2:g.halfBand))out.push(tx("la-apertura-alcanza-el-borde"));
 for(const face of p.mode==='movil2'?['A','B']:['A']){
   const lat=Math.abs(siteFor(p,face).lat),win=sunringWindow(p,face);
   if(lat>=66.56)out.push(tx("hay-fechas-sin-salida-o",[face]));
   if(lat<=23.44||win.jump>3)out.push(tx("posible-inversion-o-salto-de",[face]));
   if(p.mode!=='fijo'&&Math.abs(90-win.center)<=win.half&&p.hook==='muescas'&&g.center+g.windowHalf+1.42*g.notch>=p.w/2)
     out.push(tx("el-vaciado-intersecta-las-muescas",[face]));
 }
 if(p.mode==='movil2'&&2*axial>=2*g.center)out.push(tx("se-solapan-las-aperturas-axiales"));
 // El disco del Sol mide medio grado: su mancha crece con el diámetro, no con el ancho.
 const blur=.0093*(g.inner+g.outer);
 if(blur>p.w*(p.mode==='movil2'?.1:.2))out.push(tx("la-mancha-del-sol-mide",[real(p,blur).toFixed(0)]));
 const share=playing?1:readable();
 if(share<.6)out.push(tx("con-estas-medidas-solo-se",[Math.round(100*share)]));
 if(s.missing.length)out.push(tx("sin-espacio-de-grabado-para",[[...new Set(s.missing)].join(', ')]));
 if(options.explode)out.unshift([...(p.mode==='movil2'?[tx("aro-a"),tx("collar-a"),g.separator?tx("aro-central"):'',tx("cuerpo"),tx("collar-b"),tx("aro-b"),tx("chaveta")]:[tx("cuerpo"),tx("collar-a"),tx("retenedor")]),p.hook==='muescas'?'':tx("asa-superior")].filter(Boolean).join('  ·  '));
 if(p.hook!=='muescas'){
   const a=suspension(p);out.push(tx("dos-asientos-mm-verifica-el",[real(p,2*a.pocket).toFixed(2),real(p,a.depth).toFixed(2)]));
 }
 $('warnings').textContent=out.join(' ');
}
