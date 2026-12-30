'use strict';
// Medidas del sol que se escriben en milímetros reales.
const artLengths=['weight','diameter','length'];
let moveArtwork=false,lastCheck='',inspection=null,scanTimer=0;
function turnDrawing(v){
 const a=settings(p,k);
 a.turn=+v.toFixed(3);
 if(document.activeElement!==$('degrees'))$('degrees').value=a.turn;
 message='';schedule();
}
function bindEditor(){
 $('guides').onchange=schedule;
 $('grip').onclick=()=>{
   moveArtwork=!moveArtwork;
   $('grip').setAttribute('aria-pressed',moveArtwork);
   $('patternview').classList.toggle('dragging',moveArtwork);
   // El plano está encima del botón: si no se ve, no hay qué arrastrar.
   if(moveArtwork)$('stage').scrollIntoView({block:'nearest'});
 };
 $('degrees').oninput=e=>{if(e.target.value&&e.target.checkValidity())turnDrawing(+e.target.value)};
 $('degrees').onblur=()=>{$('degrees').value=settings(p,k).turn};
 $('zero').onclick=()=>turnDrawing(0);
 $('orn').oninput=e=>{
   const n=e.target,id=n.dataset.art;
   if(!id||!n.checkValidity()||n.value==='')return;
   const a=settings(p,k);
   if(n.value==='svg'&&!a.custom){n.value=a.style;$('motif').click();return}
   a[id]=id==='style'?n.value:artLengths.includes(id)?+(n.value/(p.scale||1)).toFixed(6):+n.value;message='';schedule();
 };
 $('orn').addEventListener('focusout',e=>{if(e.target.dataset.art)schedule()});
 $('custom').onclick=()=>$('motif').click();
 $('motif').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   e.target.value='';const a=settings(p,k);
   try{
     if(file.size>500000)throw Error('Motivo de hasta 500 kB.');
     const custom=motifInput(await new Response(file).text());
     Object.assign(a,{custom,style:'svg',phase:0,length:0});
     message='Motivo aplicado';
   }catch(err){message=err.message}
   schedule();
 };
 $('standard').onclick=()=>{
   const turn=settings(p,k).turn;
   delete p.layout[p.mode+'-'+k];settings(p,k).turn=turn;
   message='';schedule();
 };
 $('layered').onclick=()=>{update();save('SunRing-'+k+'-capas.svg',plan(p,k,s.art[k]),'image/svg+xml')};
}
function syncEditor(){
 const a=settings(p,k),m=mount(p,k);
 if(document.activeElement!==$('degrees'))$('degrees').value=a.turn;
 $('orn').hidden=!m.solar;
 if(m.solar){
   const {edge,start,reach}=relief(p,k),custom=a.style==='svg';
   for(const input of document.querySelectorAll('[data-art]')){
     const id=input.dataset.art;
     input.disabled=!!s.external[k]||(custom&&['diameter','weight','count'].includes(id));
     if(artLengths.includes(id))input.max=real(p,{weight:.6,diameter:40,length:180}[id]);
     if(id==='weight')input.step=(p.scale||1)>1?'any':.01;
     if(document.activeElement!==input)input.value=artLengths.includes(id)?real(p,a[id]):a[id];
   }
   $('standard').disabled=$('custom').disabled=!!s.external[k];
   $('lengthTitle').firstElementChild.textContent=custom?'Lado · mm':'Radio final · mm';
   $('hint').textContent=s.external[k]?'Recupera el original para editar los rayos.':custom?'El motivo se centra en el orificio. Con 0 se ajusta al ancho útil.':
    '0 = automático · Ø '+real(p,2*start).toFixed(2)+' mm · radio '+real(p,reach).toFixed(2)+' mm · margen axial disponible '+real(p,edge).toFixed(2)+' mm';
 }
}
function raster(svg,width,height){
 const img=new Image();
 return new Promise((ok,fail)=>{
   img.onload=()=>ok(img);img.onerror=fail;
   const sized=svg.replace(/width="[^"]+" height="[^"]+"/,`width="${width}" height="${height}"`);
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sized);
 });
}
// Intersection of actual rendered ink with keep-outs, including transformed paths and text.
async function overlap(svg,mask){
 const [w,h]=dimensions(svg),res=Math.min(36,4096/w,Math.sqrt(2800000/(w*h)));
 const c=document.createElement('canvas'),W=c.width=Math.ceil(w*res),H=c.height=Math.ceil(h*res);
 const ctx=c.getContext('2d',{willReadFrequently:true});
 const source=svg.slice(0,svg.indexOf('</title>')+8)+mask+'</svg>';
 const [design,areas]=await Promise.all([raster(svg,W,H),raster(source,W,H)]);
 ctx.drawImage(design,0,0);ctx.globalCompositeOperation='destination-in';ctx.drawImage(areas,0,0);
 const data=ctx.getImageData(0,0,W,H).data;
 let found=false;
 for(let i=3;i<data.length;i+=4)if(data[i]>12){found=true;break}
 if(!found)return null;
 ctx.globalCompositeOperation='source-in';ctx.fillStyle='#ff1028';ctx.fillRect(0,0,W,H);
 const red=document.createElement('canvas');red.width=W;red.height=H;
 const paint=red.getContext('2d');
 for(const [x,y] of [[0,0],[2,0],[0,2],[-2,0],[0,-2]])paint.drawImage(c,x,y);
 return red.toDataURL();
}
function inspectInk(){
 const svg=s.art[k],[w,h]=dimensions(svg),m=tooling(p,k,w,h),mask=m.holes+m.limits;
 const key=svg+mask;
 function paint(){
   const status=$('overlap');
   status.classList.toggle('alert',!!inspection);
   status.textContent=inspection==='error'?'No se pudo analizar':inspection?'Interferencia · revisa el rojo':settings(p,k).turn?'Giro manual · revisa la calibración':'Sin cruces detectados';
   if(!inspection||inspection==='error')return;
   for(const parent of [document.querySelector('#patternview svg'),document.querySelector('#detail svg>g')]){
     if(!parent)continue;
     const im=document.createElementNS('http://www.w3.org/2000/svg','image');
     im.setAttribute('href',inspection);im.setAttribute('width',w);im.setAttribute('height',h);
     im.setAttribute('class','conflict');parent.appendChild(im);
   }
 }
 if(key===lastCheck){if(inspection!==undefined)paint();return}
 clearTimeout(scanTimer);lastCheck=key;inspection=undefined;$('overlap').textContent='Comprobando…';
 scanTimer=setTimeout(async()=>{
   let result;
   try{result=await overlap(svg,mask)}catch{result='error'}
   if(lastCheck===key){inspection=result;paint()}
 },100);
}
