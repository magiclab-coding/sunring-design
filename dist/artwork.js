'use strict';
const surfaces={interior:tx("interior"),exterior:tx("exterior"),collarA:tx("collar-a"),collarB:tx("collar-b")};
const surfaceName=(p,k)=>k==='collarA'&&onPedestal(p)?tx("aro-deslizante"):surfaces[k];
const dimensions=svg=>svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)/).slice(1).map(Number);
// ratio: milímetros reales por cada milímetro del dibujo. Solo cuenta en un archivo que llega de fuera.
function validatedSvg(source,base,key,ratio=1){
 const fail=msg=>{throw Error(msg)};
 if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(source))fail(tx("el-svg-contiene-referencias-externas"));
 const doc=new DOMParser().parseFromString(source,'image/svg+xml'),root=doc.documentElement;
 if(root.localName!=='svg'||doc.querySelector('parsererror')||root.namespaceURI!=='http://www.w3.org/2000/svg')fail(tx("svg-no-valido"));
 if(root.dataset.sunring&&root.dataset.sunring!==key)fail(tx("este-archivo-corresponde-a-otra"));
 const [w,h]=dimensions(base),[x,y,W,H]=(root.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number);
 const layered=root.hasAttribute('data-plan')||!!root.querySelector('[id="sr-escalas"]');
 if(layered)readPlan(root,base);
 const pageW=layered?w+8:w,pageH=layered?h+9:h;
 function mm(attr){
   const m=(root.getAttribute(attr)||'').match(/^([\d.]+)(mm|px|cm|in|pt)?$/);
   return m?Number(m[1])*({mm:1,cm:10,in:25.4,pt:25.4/72}[m[2]]||25.4/96)/ratio:NaN;
 }
 if(!(W>0&&H>0&&Math.abs(W/H*pageH-pageW)<.03&&Math.abs(mm('width')-pageW)<.03&&Math.abs(mm('height')-pageH)<.03))fail(tx("conserva-la-pagina-de-mm",[[w,h].map(v=>+(v*ratio).toFixed(2)).join(' × ')]));
 root.querySelectorAll('metadata,title,desc,namedview').forEach(n=>n.remove());
 const allow=new Set('g path line polyline polygon rect circle ellipse text tspan defs clipPath'.split(' '));
 const attr=new Set('transform d points x y dx dy x1 x2 y1 y2 r cx cy rx ry width height fill fill-rule fill-opacity stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-miterlimit stroke-opacity opacity font-family font-weight font-style font-size text-anchor textLength lengthAdjust dominant-baseline letter-spacing word-spacing style display visibility vector-effect paint-order'.split(' '));
 for(const node of [root,...root.querySelectorAll('*')]){
   if(node!==root&&(!allow.has(node.localName)||node.namespaceURI!==root.namespaceURI))fail(tx("usa-solo-vectores-y-texto"));
   for(const a of [...node.attributes]){
     if(a.name==='id'&&node.localName==='clipPath'&&/^sr-wrap-\d+$/.test(a.value))continue;
     if(a.name==='clip-path'&&/^url\(#sr-wrap-\d+\)$/.test(a.value))continue;
     if(/^on|href/i.test(a.name)||/url\s*\(|@|\\|javascript:|\/\*/i.test(a.value))fail(tx("el-svg-contiene-enlaces-o"));
     if(!attr.has(a.name)||node===root&&['width','height','x','y'].includes(a.name))node.removeAttributeNode(a);
   }
 }
 const group=doc.createElementNS(root.namespaceURI,'g');
 for(const a of root.attributes)group.setAttribute(a.name,a.value);
 while(root.firstChild)group.appendChild(root.firstChild);
 const content=new XMLSerializer().serializeToString(group);
 const body=!layered&&(x||y||w!==W||h!==H)?`<g transform="scale(${w/W} ${h/H}) translate(${-x} ${-y})">${content}</g>`:content;
 return base.slice(0,base.indexOf('</title>')+8)+body+'</svg>';
}
const edits={};
function signature(p){return JSON.stringify([p.mode,p.w,p.d,p.t,p.angle,p.lat,p.lon,p.place,...(p.mode==='movil2'?[p.latB,p.lonB,p.placeB]:[]),p.hook,p.shape,p.ap,p.g,p.clearance,p.gnomon,
 // La gráfica interior cambia de sitio con el orden de los meses y con su ancho.
 sunringRows(p),...(onPedestal(p)?[pedestalKey(p)]:[]),
 // Un dibujo guardado antes de los tres aros registraba los collares en otro sitio.
 ...(p.mode==='movil2'&&ringGeometry(p).separator?['tres-aros',...(ringGeometry(p).apart?['extremos']:ringGeometry(p).bothSides?[]:['un-lado'])]:p.mode==='movil2'&&ringGeometry(p).bothSides?['dos-lados']:[]),
 ...(p.mode==='movil2'&&p.collars==='medida'?[ringGeometry(p).separator]:[])])}
function artKey(p,k){return 'sunring-art-1-'+p.mode+'-'+k}
function edit(p,k){
 const id=artKey(p,k);
 if(!(id in edits)){
   try{edits[id]=JSON.parse(localStorage.getItem(id))}catch{edits[id]=null}
 }
 return edits[id];
}
function combine(p){
 const raw=solar(p),base={interior:raw.svg,exterior:raw.calendarSvg};
 if(p.mode!=='fijo'&&raw.bandSvg.length)base.collarA=raw.bandSvg[0];
 if(p.mode==='movil2')base.collarB=raw.bandSvg[1];
 const art={},stale=[],external={};
 for(const k of Object.keys(base)){
   const a=edit(p,k);
   external[k]=a&&a.sig===signature(p)?a:null;
   if(a&&!external[k])stale.push(surfaceName(p,k));
   art[k]=placed(p,k,base[k],external[k]);
 }
 const s={...raw,art,base,stale,external,svg:art.interior,calendarSvg:art.exterior,bandSvg:[art.collarA||raw.bandSvg[0],art.collarB].filter(Boolean)};
 return Object.assign(s,ringDatePreview(p,s,s));
}
function sheetPreview(p,s,k,grid,rays){
 const svg=s.art[k],[w,h]=dimensions(svg),g=ringGeometry(p),fixed=p.mode==='fijo';
 let img=`<image width="${w}" height="${h}" href="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}"/>`;
 if(grid){
   let path='';
   const step=5*ruleStep(p)/(p.scale||1);
   for(let x=step;x<w;x+=step)path+=`M${x} 0v${h}`;
   for(let y=step;y<h;y+=step)path+=`M0 ${y}h${w}`;
   img=`<path stroke="#b7c9cb" stroke-width=".046" d="${path}"/>`+img;
 }
 if(k===(fixed?'interior':'exterior'))img+=s.mark;
 if(k==='interior'&&rays&&s.valid){
   const x=boreArc(s.hit,g.inner),y=h/2-s.targetZ;
   img+=`<g id="spot" transform="translate(${x} ${y})"><circle r=".83" fill="#ffb400" opacity=".35"/><circle r=".38" fill="#fffac4" stroke="#f47700" stroke-width=".15"/></g>`;
 }
 if($('guides').checked){
   const m=tooling(p,k,w,h);
   img='<g fill="#198c97" fill-opacity=".2">'+m.holes+'</g>'+img;
 }
 const face=p.mode==='movil2'?p.face:'A';
 const xs=k==='interior'?s.marks.filter(m=>m.face===face).map(m=>boreArc(m.angle,g.inner)):
   k==='exterior'&&!fixed?Object.entries(s.calendarLabels).filter(([id])=>id[0]===face).map(([,m])=>m.x):[];
 const cx=mount(p,k).x;
 const min=xs.length?Math.min(...xs)-(k==='interior'?(fixed?19:11):2):cx-h*.7;
 const max=xs.length?Math.max(...xs)+2:cx+h*.7;
 const span=Math.max(h,max-min);
 $('detail').innerHTML=`<svg viewBox="-1 ${-max} ${h+2} ${span}" aria-label="${tx("ampliacion-del-grabado")}"><g transform="rotate(-90)">${img}</g></svg>`;
 return plan(p,k,svg,img);
}
function gestures(view){
 let z=1,x=0,y=0,last=0;
 const pts=new Map(),span=()=>{const [a,b]=pts.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 function apply(){view.firstElementChild.style.transform=`translate(${x}px,${y}px) scale(${z})`}
 function scale(f,X,Y){
   const r=view.getBoundingClientRect(),next=Math.max(1,Math.min(18,z*f)),a=X-r.left-r.width/2,b=Y-r.top-r.height/2;
   x=a+(x-a)*next/z;y=b+(y-b)*next/z;z=next;if(z===1)x=y=0;apply();
 }
 view.onwheel=e=>{if(!solarWheel(e))return;e.preventDefault();scale(Math.exp(-e.deltaY*.0018),e.clientX,e.clientY)};
 view.onpointerdown=e=>{pts.set(e.pointerId,e);view.setPointerCapture(e.pointerId);
   if(pts.size===1&&Date.now()-last<290)scale(z===1?3:1/z,e.clientX,e.clientY);last=pts.size===1?Date.now():0};
 view.onpointermove=e=>{const prev=pts.get(e.pointerId);if(!prev)return;
   const d=span();pts.set(e.pointerId,e);
   if(d){const [a,b]=pts.values();scale(span()/d,(a.x+b.x)/2,(a.y+b.y)/2)}
   else if(moveArtwork){
     const width=dimensions(s.art[k])[0],pixels=view.firstElementChild.getScreenCTM().a*width;
     if(pixels)turnDrawing((settings(p,k).turn+360*(e.clientX-prev.clientX)/pixels)%360);
   }else if(z>1){x+=e.x-prev.x;y+=e.y-prev.y;apply()}};
 view.onpointerup=view.onlostpointercapture=view.onpointercancel=e=>pts.delete(e.pointerId);
 return reset=>{if(reset){z=1;x=y=0}apply()};
}
