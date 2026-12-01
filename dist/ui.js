'use strict';
const $=id=>document.getElementById(id);
const defaults={d:23,w:14,t:1.5,place:'Zaragoza',hook:'muescas',mode:'fijo',angle:36,ap:.4,shape:'circular',gnomon:'cónico',g:.4,offset:14,face:'A',month:6,lat:41.6488,lon:-0.8891,elev:200,hour:10,clearance:.10,metal:'acero',band:'oro',pivot:0,trimA:0,trimB:0};
let p={...defaults};
try{Object.assign(p,JSON.parse(localStorage.getItem('sunring-design-v1')))}catch{}
if(!p.referenceVersion&&p.mode!=='fijo'){
 const extra=p.g+p.clearance+.35;p.d+=2*extra;p.t+=extra;
}
if(p.referenceVersion!==3&&p.mode!=='fijo'&&p.angle===36)p.angle=15;
p.day=Math.max(1,Math.min(sunringDays(p.month),p.day||15));
p.referenceVersion=3;p.hook='muescas';
const options={rays:true,reset:0,zoom:1,view:'iso',dateFocus:0};
let tab='model',s,frame=0;
const months='Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre'.split(' ');
const icons={cube:'M12 2 22 7v10l-10 5L2 17V7zm0 10 10-5m-10 5L2 7m10 5v10',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',settings:'M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12M10 3v6m5 0v6M7 15v6',ring:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-4 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0',optics:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-17-3 12 10m-9-15 13 10',pin:'M19 9c0 6-7 13-7 13S5 15 5 9a7 7 0 0 1 14 0zm-5 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',frame:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'};
function decorate(){document.querySelectorAll('i[data-i]:empty').forEach(el=>el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[el.dataset.i]+'"/></svg>')}
function num(key,label,min,max,step=1){return '<label>'+label+'<input data-key="'+key+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+p[key]+'" required></label>'}
function select(key,label,choices){return '<label>'+label+'<select data-key="'+key+'">'+Object.entries(choices).map(([v,n])=>'<option value="'+v+'" '+(p[key]===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'}
function slider(key,label,min,max){return '<div class="sliderhead"><label for="range-'+key+'">'+label+'</label><span class="numeric"><input aria-label="'+label+' en milímetros" type="number" required min="'+min+'" max="'+max+'" step="0.5" data-key="'+key+'" value="'+p[key]+'"> mm</span></div><input id="range-'+key+'" type="range" min="'+min+'" max="'+max+'" step="0.5" data-key="'+key+'" value="'+p[key]+'"><div class="rangeends"><span>'+min+' mm</span><span>'+max+' mm</span></div>'}
function group(id,title,icon,body,extra=''){return '<details class="group" id="'+id+'"><summary><i data-i="'+icon+'"></i>'+title+extra+'</summary>'+body+'</details>'}
function forms(first=false){
 const opened=new Set(first?['geometry','aperture']:Array.from(document.querySelectorAll('details[open]'),x=>x.id));
 const modes={fijo:'Fijo',movil1:'Móvil simple',movil2:'Móvil doble'};
 $('forms').innerHTML=group('geometry','Geometría y acabado','ring','<div class="tabs"><button data-preset="fijo">Fijo Ø23</button><button data-preset="movil1">Móvil Ø24</button><button data-preset="movil2">Doble Ø24</button></div>'+slider('d','Diámetro exterior',20,120)+'<div class="fields">'+num('w','Ancho (mm)',10,40,.5)+num('t','Pared total (mm)',1,5,.1)+select('metal','Cuerpo',{acero:'Acero satinado',bronce:'Bronce'})+(p.mode==='fijo'?'':select('band','Collares',{oro:'Acabado oro',acero:'Acero pulido'}))+num('clearance','Juego radial (mm)',.05,.30,.01)+'</div>')+
 group('aperture','Gnomon y perforación','optics','<span class="smalllabel">Sistema de apertura</span><div class="tabs">'+Object.entries(modes).map(([v,n])=>'<button data-mode="'+v+'" aria-pressed="'+(v===p.mode)+'" class="'+(v===p.mode?'selected':'')+'">'+n+'</button>').join('')+'</div><div class="fields">'+num('angle','Ángulo base (°)',10,65,.5)+num('ap','Abertura (mm)',.3,2,.1)+select('shape','Perforación',{circular:'Circular',ranura:'Ranura',cuadrado:'Cuadrada'})+select('gnomon','Diafragma',{plano:'Plano','cónico':'Cónico'})+num('g','Espesor óptico (mm)',.1,1,.1)+(p.mode==='movil2'?select('face','Cara de lectura',{A:'Cara A',B:'Cara B'}):'')+'</div>')+
 group('location','Lugar de uso','pin','<div class="fields">'+'<label>Localidad<input id="place" type="text" maxlength="24"></label>'+num('lat','Latitud (° norte)',-90,90,.0001)+num('lon','Longitud (° este)',-180,180,.0001)+num('elev','Altitud (m)',-430,6000,1)+'</div>','<span class="geosummary" id="coords"></span>');
 const place=$('place');place.value=p.place||'';place.oninput=()=>{p.place=place.value;schedule()};
 const aim=document.createElement('button');aim.className='autocal';aim.textContent='Calcular ángulo para esta latitud';aim.onclick=()=>{
   const peak=90-Math.max(0,Math.abs(p.lat)-23.44);
   p.angle=Math.max(10,Math.min(65,Math.round(peak*(p.mode==='fijo'?.5:.21)*2)/2));forms();schedule()
 };$('aperture').append(aim);
 const note=document.createElement('p');note.className='locnote';note.textContent='La latitud determina las curvas. La longitud permite convertir a UTC. La altitud queda registrada como dato del emplazamiento; el cálculo usa un horizonte geométrico.';$('location').append(note);
 opened.forEach(id=>{if($(id))$(id).open=true});decorate()
}
function update(){
 s=window.solar(p);window.drawRing($('canvas'),p,s,options);
 $('badge').textContent=p.day+' '+ringMonthNames[p.month-1]+' · '+(p.mode==='fijo'?'Escala interior':'Collar '+(p.mode==='movil2'?p.face:'A')+' · '+s.angle.toFixed(1)+'°');
 $('dim').textContent='Ø '+Number(p.d.toFixed(2))+' × '+p.w+' mm';$('coords').textContent=Math.abs(p.lat).toFixed(2)+'° '+(p.lat>=0?'N':'S');
 const minutes=Math.round(p.hour*60);$('time').textContent=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
 const utc=Math.round(s.utc*60)%1440;
 $('result').textContent='Altura solar '+s.alt.toFixed(1)+'°  ·  '+(s.valid?'Impacto a '+s.hit.toFixed(1)+'°':s.reason||'Sin lectura útil')+'  ·  '+String(Math.floor(utc/60)).padStart(2,'0')+':'+String(utc%60).padStart(2,'0')+' UTC';
 if(tab==='pattern'){const view=$('patternview');view.innerHTML='<p>'+ (p.mode==='fijo'?'Interior · '+months[p.month-1]+' · curvas horarias':'Interior · horas solares AM / PM')+'</p>'+ruled(s.previewInner)+'<p>'+ (p.mode==='fijo'?'Exterior · gnomon y rayos':'Exterior · '+p.day+' de '+months[p.month-1].toLowerCase())+'</p>'+ruled(s.previewOuter)}
 try{localStorage.setItem('sunring-design-v1',JSON.stringify(p))}catch{}
}
function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(update)}
$('forms').addEventListener('input',e=>{const el=e.target,k=el.dataset.key;if(!k||!el.checkValidity())return;p[k]=el.type==='number'||el.type==='range'?Number(el.value):el.value;document.querySelectorAll('[data-key="'+k+'"]').forEach(other=>{if(other!==el)other.value=p[k]});schedule()});
$('forms').addEventListener('focusout',e=>{const el=e.target;if(el.dataset.key&&!el.checkValidity())el.value=p[el.dataset.key]});
function ruled(svg){
 const [,width,height]=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)/).map(Number);
 const direction=svg.includes('Escala horaria interior')?'horario':'antihorario';
 let guides='<g fill="#445e61" stroke="#789094" stroke-width=".06" font-family="monospace" font-size=".85">';
 for(let x=0;x<=width;x++){guides+=`<path d="M${x} 0v-${x%5?.28:.65}"/>`;if(x%5===0)guides+=`<text stroke="none" x="${x}" y="-1">${x}</text>`}
 for(let y=0;y<=height;y++){guides+=`<path d="M0 ${y}h-${y%5?.28:.65}"/>`;if(y%5===0)guides+=`<text stroke="none" x="-1" y="${y+.25}" text-anchor="end">${y}</text>`}
 const clipped=svg.replace(/width="[^"]+" height="[^"]+"/,`width="${width}" height="${height}" overflow="hidden"`);
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${width+8} ${height+6}"><text x="0" y="-2.6" font-size=".9">X → ${direction} desde +Z (mm)　·　Y ↓ desde el canto +Z (mm)</text>${guides}</g><rect width="${width}" height="${height}" fill="#faf7ed" stroke="#999" stroke-width=".06"/>${clipped}</svg>`;
}
const motion=document.createElement('div');motion.className='motion';document.querySelector('.visualfoot').before(motion);
function controls(){
 const keys=p.mode==='fijo'?[]:p.mode==='movil1'?[['trimA','Giro del collar A',-22,22]]:[['trimA','Giro del collar A',-22,22],['trimB','Giro del collar B',-22,22]];
 motion.innerHTML=keys.map(([k,title,min,max])=>`<label>${title} <output>${p[k]}°</output><input type="range" data-joint="${k}" min="${min}" max="${max}" step=".5" value="${p[k]}"></label>`).join('')+(keys.length?'<label><input id="explode" type="checkbox"> Despiece</label>':'');
 if(keys.length){const grip=document.createElement('label');grip.textContent='Al arrastrar';const sel=document.createElement('select');sel.setAttribute('aria-label','Pieza que se mueve al arrastrar');for(const [value,label] of [['camera','Cámara'],...keys.map(([k,t])=>[k,t])])sel.add(new Option(label,value));sel.onchange=()=>{options.joint=sel.value};grip.append(sel);motion.prepend(grip)}
 options.joint='camera';if($('explode'))$('explode').checked=!!options.explode;
}
motion.oninput=e=>{if(e.target.id==='explode')options.explode=e.target.checked;else if(e.target.dataset.joint){const k=e.target.dataset.joint;p[k]=+e.target.value;e.target.previousElementSibling.value=p[k]+'°'}schedule()};
$('forms').addEventListener('change',e=>{if(e.target.dataset.key==='face'){options.dateFocus++;schedule()}});
$('forms').addEventListener('click',e=>{const preset=e.target.dataset.preset,m=preset||e.target.dataset.mode;if(m){if(preset||p.angle===(p.mode==='fijo'?36:15))p.angle=m==='fijo'?36:15;if(preset)Object.assign(p,{d:m==='fijo'?23:24,t:m==='fijo'?1.5:2,w:14,g:m==='fijo'?.4:.55,clearance:.10,ap:.4,hook:'muescas'});options.explode=false;Object.assign(p,{mode:m,face:'A',trimA:0,trimB:0,pivot:0});options.dateFocus++;forms();controls();schedule()}});
$('month').innerHTML=months.map((m,i)=>'<option value="'+(i+1)+'">'+m+'</option>').join('');$('month').value=p.month;
const day=document.createElement('select'),dayLabel=document.createElement('label');
day.id='day';dayLabel.textContent='Día';dayLabel.append(day);$('month').parentElement.after(dayLabel);
function days(){day.replaceChildren(...Array.from({length:sunringDays(p.month)},(_,i)=>new Option(i+1,i+1)));day.value=p.day}
function setDate(){
 p.month=+$('month').value;p.day=Math.min(+day.value,sunringDays(p.month));days();
 for(const slider of motion.querySelectorAll('[data-joint]')){p[slider.dataset.joint]=0;slider.value=0;slider.previousElementSibling.value='0°'}
 options.dateFocus++;schedule();
}
days();$('month').onchange=day.onchange=setDate;
$('hour').value=p.hour;$('hour').oninput=e=>{p.hour=+e.target.value;schedule()};
$('rays').onchange=e=>{options.rays=e.target.checked;schedule()};
$('plus').onclick=()=>{options.zoom=Math.min(3,options.zoom*1.15);schedule()};$('minus').onclick=()=>{options.zoom=Math.max(.45,options.zoom/1.15);schedule()};
$('front').onclick=()=>{options.view=options.view==='iso'?'front':'iso';$('badge').textContent=options.view==='iso'?'Perspectiva':'Frontal';schedule()};
$('reset').onclick=()=>{options.zoom=1;options.view='iso';options.reset++;$('badge').textContent='Perspectiva';schedule()};
document.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>{tab=btn.dataset.tab;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===btn));$('stage').hidden=tab!=='model';$('patternview').hidden=tab==='model';$('vtitle').textContent=tab==='model'?'Vista del modelo':'Patrón de grabado';$('vunit').textContent=tab==='model'?'3D / mm':'SVG / mm';$('help').textContent=tab==='model'?'Arrastra para girar · Rueda para ampliar':'Desarrollo cilíndrico en milímetros';schedule()});
function save(name,body,type){const url=URL.createObjectURL(new Blob([body],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
$('export').onclick=()=>{update();const out=$('outputs');out.replaceChildren();const entry=(title,detail,action)=>{const b=document.createElement('button');b.className='outfile';b.innerHTML='<strong>'+title+'</strong><small>'+detail+'</small>';b.onclick=action;out.append(b)};
 entry('Modelo 3D · OpenSCAD','Sólido editable en mm. Renderiza con F6 para exportar STL.',()=>save('SunRing-'+p.mode+'.scad',window.cad(p),'text/plain'));
 entry('Grabado interior · SVG','Trazados vectoriales a escala 1:1.',()=>save('SunRing-interior.svg',s.svg,'image/svg+xml'));
 entry('Grabado exterior · SVG','Firma o calendario según el montaje.',()=>save('SunRing-exterior.svg',s.calendarSvg,'image/svg+xml'));
 if(p.mode!=='fijo')s.bandSvg.forEach((art,i)=>entry('Grabado del collar '+(i?'B':'A')+' · SVG','Desarrollo al diámetro del collar. Centro del orificio como referencia.',()=>save('SunRing-collar-'+(i?'B':'A')+'.svg',art,'image/svg+xml')));
 entry('Plano de referencia · SVG','Reglas X/Y en milímetros fuera de la pieza.',()=>save('SunRing-plano.svg',ruled(s.svg).replace('viewBox=',`width="${Math.PI*(p.d-2*p.t)+8}mm" height="${p.w+6}mm" viewBox=`),'image/svg+xml'));
 if(p.d===64&&p.w===18&&p.t===2&&p.hook==='redondo'&&p.mode==='fijo'&&p.angle===36&&p.ap===1&&p.shape==='circular'&&p.gnomon==='cónico'&&p.g===.4){entry('Sólido listo para Blender · STL','Cuerpo fijo Ø 64 mm. Importa en milímetros.',()=>{const a=document.createElement('a');a.href='SunRing-64mm.stl';a.download='SunRing-64mm.stl';a.click()})}
 $('dialog').showModal()};
forms(true);controls();schedule();
