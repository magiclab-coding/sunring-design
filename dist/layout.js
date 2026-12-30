'use strict';
// x increases along the developed sheet. The bore is viewed from the inside.
const roundMM=x=>+x.toFixed(5);
const insideSvg=svg=>svg.slice(svg.indexOf('</title>')+8,svg.lastIndexOf('</svg>'));
function mount(p,key){
 const g=ringGeometry(p),collar=key.startsWith('collar'),B=key==='collarB';
 if(onPedestal(p)){const radius=key==='interior'?g.inner:g.outer;return {g,angle:0,x:Math.PI*radius,y:p.w/2,radius,collar,solar:false}}
 const angle=collar?sunringAngle(p,p.month,B?'B':'A'):p.angle;
 const radius=collar?g.optical+g.bandWall:key==='interior'?g.inner:g.outer;
 const x=key==='interior'?boreArc(angle,radius):ringArc(angle,radius);
 return {g,angle,x,y:p.w/2+(collar?(B?1:-1)*g.center:0),radius,collar,
   solar:collar||(key==='exterior'&&p.mode==='fijo')};
}
function settings(p,key){
 const id=p.mode+'-'+key;
 p.layout=p.layout||{};
 return p.layout[id]||(p.layout[id]={turn:0,style:'alternos',count:32,weight:.08,length:0,phase:0,diameter:0});
}
function relief(p,key){
 const {g,collar}=mount(p,key),a=settings(p,key),mouth=sunlightEngraving(p).mouth;
 const edge=collar?g.halfBand-.095:p.w*.40;
 const start=mouth+(p.shape==='ranura'?.7*p.ap:p.shape==='cuadrado'?mouth*.415:0)+.11;
 const radius=a.diameter?a.diameter/2:start;
 return {edge,radius,start,reach:a.length|| (collar?Math.PI*(g.outer-.04)*.48:edge)};
}
function ornament(p,key,w){
 const {x:origin,y,g,collar}=mount(p,key),a=settings(p,key),{edge,radius,start,reach}=relief(p,key);
 const x=((origin+a.turn*w/360)%w+w)%w;
 let art='',rays='';
 function emit(path,weight){
    // Split each ray at the seam so the laser never receives a second sun.
    const re=/([ML])([-+.\de]+) ([-+.\de]+)/g;
    let m,prev,commands='';
    const pt=(X,Y)=>roundMM(X)+' '+roundMM(Y);
    while((m=re.exec(path))){
      const X=x+Number(m[2]),Y=y+Number(m[3]),wrap=Math.floor(X/w);
      if(m[1]==='L'&&prev&&prev.wrap!==wrap){
        const edge=Math.max(wrap,prev.wrap)*w;
        const split=prev.Y+(Y-prev.Y)*(edge-prev.X)/(X-prev.X);
        commands+='L'+pt(edge-prev.wrap*w,split)+'M'+pt(edge-wrap*w,split);
      }
      commands+=m[1]+pt(X-wrap*w,Y);
      prev={X,Y,wrap};
    }
    rays+=`<path d="${commands}" stroke-width="${weight}"/>`;
 }
 if(a.style==='svg'&&a.custom){
   const side=a.length||edge*2;
   art=`<g fill="black" stroke="none" transform="rotate(${a.phase}) scale(${side}) translate(-.5 -.5)">${a.custom}</g>`;
 }else if(a.style!=='ninguno'){
   if(radius<edge||a.diameter){
     // En collares justos el aro llega a las muescas de índice: se abre para no pisarlas.
     const signs=!collar?[]:g.bothSides?[-1,1]:[key==='collarB'?1:-1],half=a.weight*.5;
     const open=radius+half>g.halfBand-Math.min(.65,g.halfBand*.2)-.045?Math.asin(Math.min(1,(.14+half+.06)/radius)):0;
     if(!open||!signs.length)art=`<circle r="${radius}" fill="none" stroke="#181d1e" stroke-width="${a.weight}"/>`;
     else{
       const at=t=>roundMM(radius*Math.cos(t))+' '+roundMM(radius*Math.sin(t));
       const gaps=signs.map(sign=>sign*Math.PI/2),arcs=gaps.map((t,i)=>[t+open,(gaps[i+1]??gaps[0]+2*Math.PI)-open]);
       art=arcs.map(([from,to])=>`<path d="M${at(from)}A${radius} ${radius} 0 ${to-from>Math.PI?1:0} 1 ${at(to)}" fill="none" stroke="#181d1e" stroke-width="${a.weight}"/>`).join('');
     }
   }
   for(let j=0;j<a.count;j++){
     const alt=a.style==='alternos'&&j%2;
     const t=(a.phase+360*j/a.count)*Math.PI/180;
     const from=Math.max(start,radius+a.weight*1.35),to=Math.min(w*.49,reach*(alt?.82:1));
     if(to<=from)continue;
     const point=u=>{
       const r=from+u*(to-from),theta=t+(a.style==='curvos'?.39*u:0);
       return [r*Math.cos(theta),r*Math.sin(theta)];
     };
     const steps=a.style==='curvos'?48:1;
     let prev=point(0),d='';
     for(let i=1;i<=steps;i++){
       const next=point(i/steps),dy=next[1]-prev[1];
       let lo=0,hi=1;
       if(Math.abs(dy)>.000001){
         const t1=(-edge-prev[1])/dy,t2=(edge-prev[1])/dy;
         lo=Math.max(0,Math.min(t1,t2));hi=Math.min(1,Math.max(t1,t2));
       }else if(Math.abs(prev[1])>edge)hi=-1;
       // Stop rays at the index nick cut into the corresponding shoulder.
       // With months on both sides each edge carries a nick, one per half of the calendar.
       if(collar&&hi>lo){
        let stopped=false;
        for(const sign of g.bothSides?[-1,1]:[key==='collarB'?1:-1]){
         const bound=g.halfBand-Math.min(.65,g.halfBand*.2)-a.weight*.5-.045;
         const tx=next[0]-prev[0],margin=.14+a.weight*.5+.04;
         let first=lo,last=hi;
         if(Math.abs(tx)>1e-8){
           const u=(-margin-prev[0])/tx,v=(margin-prev[0])/tx;
           first=Math.max(first,Math.min(u,v));last=Math.min(last,Math.max(u,v));
         }else if(Math.abs(prev[0])>margin)last=-1;
         if(sign*dy>1e-8)first=Math.max(first,(sign*bound-prev[1])/dy);
         else if(sign*dy< -1e-8)last=Math.min(last,(sign*bound-prev[1])/dy);
         else if(sign*prev[1]<bound)last=-1;
         if(last>first){
           hi=first;
           if(hi>lo)d+=(lo||!d?'M'+coord(lo):'')+'L'+coord(hi);
           stopped=true;break;
         }
        }
        if(stopped)break;
       }
       function coord(f){return roundMM(prev[0]+(next[0]-prev[0])*f)+' '+roundMM(prev[1]+dy*f)}
       if(hi>lo)d+=(lo||!d?'M'+coord(lo):'')+'L'+coord(hi);
       prev=next;
     }
     if(d)emit(d,roundMM(a.weight*(alt?.64:1)));
   }
 }
 const size=a.style==='svg'?(a.length||edge*2):radius+a.weight;
 const copies=art?[0,...(x<size?[w]:[]),...(w-x<size?[-w]:[])].map(dx=>`<g transform="translate(${x+dx} ${y})">${art}</g>`).join(''):'';
 return `<g stroke="#181d1e" fill="none" stroke-linecap="round">${copies}${rays}</g>`;
}
const placedCache=new Map();
function placed(p,key,raw,edit){
 const phase=mount(p,key).angle,record=placedCache.get(key),a=settings(p,key);
 const state=[signature(p),phase,a.turn,a.style,a.count,a.weight,a.phase,a.diameter,a.length].join('/');
 if(record&&record.raw===raw&&record.edit===edit&&record.state===state&&record.custom===a.custom)return record.value;
 const value=composeSheet(p,key,raw,edit);
 placedCache.set(key,{raw,edit,state,custom:a.custom,value});
 return value;
}
function composeSheet(p,key,raw,edit){
 const {angle,solar,collar}=mount(p,key),[w]=dimensions(raw);
 const a=settings(p,key);
 const turn=(solar&&!edit?0:a.turn)+(edit&&collar?angle-(edit.angle??0):0);
 const dx=roundMM((turn%360)*w/360);
 let body=edit?insideSvg(edit.svg):solar?ornament(p,key,w)+(collar?'':insideSvg(raw)):insideSvg(raw);
 if(dx&&body){
   const id='sr-wrap-'+(body.match(/<clipPath/g)||[]).length;
   const content=[dx,dx-Math.sign(dx)*w].map(d=>`<g transform="translate(${d} 0)">${body}</g>`).join('');
   body=`<defs><clipPath id="${id}"><rect width="${w}" height="${p.w}"/></clipPath></defs><g clip-path="url(#${id})">${content}</g>`;
 }
 const header=raw.slice(0,raw.indexOf('</title>')+8).replace('viewBox=',`data-phase="${collar?angle:0}" viewBox=`);
 return header+body+'</svg>';
}
// Machining, keep-outs and datum marks in millimetres. Repeat at the seam.
function tooling(p,key,w,h){
 if(onPedestal(p))return pedestalTooling(p,key,w,h);
 const {g,x,y,collar,angle,radius}=mount(p,key);
 const mobile=p.mode!=='fijo',inner=key==='interior',dual=p.mode==='movil2';
 let holes='',refs='',limits='';
 const rect=(x,y,b,d)=>`<rect x="${x}" y="${y}" width="${b}" height="${d}"/>`;
 const wrap=(cx,dx,fn)=>[cx-w,cx,cx+w].filter(v=>v+dx>=0&&v-dx<=w).map(fn).join('');
 const line=(x,y,X,Y)=>`<path d="M${x} ${y}L${X} ${Y}"/>`;
 const cross=(a,b)=>line(a-.55,b,a+.55,b)+line(a,b-.55,a,b+.55);
 const cut=(r,tall=r)=>{
   const extra=slotReach(p);
   return wrap(x,r,c=>p.shape==='cuadrado'?rect(c-r,y-tall,2*r,2*tall):
     `<rect x="${c-r}" y="${y-tall-extra}" width="${2*r}" height="${2*(tall+extra)}" rx="${r}" ry="${tall}"/>`);
 };
 if(!collar){
   for(const z of [0,h]){
     const sign=z? -1:1,r=g.notch,bail=pendant(p);
     // El punto de cuelgue se aparta del origen para quedar en la vertical del centro de gravedad.
     const lean=Math.acos(bail.shift/radius)*180/Math.PI,at=(inner?boreArc:ringArc)(lean,radius);
     if(hasNotches(p)){
       holes+=wrap(at,r,c=>`<path transform="translate(${c} ${z}) scale(1 ${sign})" d="M${-r} 0v${.42*r}a${r} ${r} 0 0 0 ${2*r} 0V0Z"/>`);
     }else if(!inner&&hasLegs(p))holes+=wrap(at,bail.pocket,c=>`<circle cx="${c}" cy="${z+sign*(h-g.span)/4}" r="${bail.pocket}"/>`);
     else if(!inner){const {depth:d,length:l}=bail.mark;holes+=wrap(0,d,c=>`<path d="M${c-d} ${z}L${c} ${z+sign*l}L${c+d} ${z}Z"/>`)}
   }
 }
 if(!mobile||collar){
   const {mouth,mouthZ}=sunlightEngraving(p);
   holes+=inner?cut(p.ap/2):cut(mouth,mouthZ);
   if(!inner)refs+=cut(p.ap/2);
   refs+=wrap(x,.55,c=>cross(c,y));
 }
 if(collar){
   const lo=y-g.halfBand,hi=y+g.halfBand;
   limits+=rect(0,0,w,lo)+rect(0,hi,w,h-hi);
   const nick=Math.min(.65,g.halfBand*.2);
   for(const top of g.bothSides?[lo,hi-nick]:[key==='collarB'?hi-nick:lo])holes+=wrap(x,.14,c=>rect(c-.14,top,.28,nick));
   refs+=line(0,y,w,y)+line(0,lo,w,lo)+line(0,hi,w,hi);
 }else if(mobile){

   for(const sign of dual?[1,-1]:[1]){
     const {center:a,half}=sunringWindow(p,sign===1?'A':'B'),span=half*w/360;
     const cx=inner?boreArc(a,radius):ringArc(a,radius);
     holes+=wrap(cx,span,c=>rect(c-span,h/2-sign*g.center-g.windowHalf,span*2,g.windowHalf*2));
   }
   // Zonas tapadas por los collares. El aro central queda libre para grabar.
   const covered=(g.span-g.separator)/(g.separator?2:1);
   if(!inner)for(const top of g.separator?[(h-g.span)/2,(h+g.separator)/2]:[(h-g.span)/2])limits+=rect(0,top,w,covered);
   if(g.separator)for(const side of [-1,1])refs+=line(0,(h+side*g.separator)/2,w,(h+side*g.separator)/2);
   for(const side of [-1,1])refs+=line(0,(h+side*g.span)/2,w,(h+side*g.span)/2);
 }
 refs+=line(0,h/2,w,h/2)+line(w/2,0,w/2,h)+cross(w/2,h/2);
 if(inner){
   for(const face of dual?['A','B']:['A']){
     for(let m=1;m<=12;m++){
       const y=h/2-dayRay({...p,face},dayNumber({month:m,day:15})).targetZ;
       const straight=sunringRows(p).straight,start=!straight&&m>6?w*.5:0;
       refs+=line(start,y,straight?w:start+w*.5,y);
     }
   }
 }
 return {holes,limits,refs,angle};
}

// Separación de las marcas de regla en milímetros reales: de uno en uno, o lo que admita la escala.
const ruleStep=p=>[1,2,5,10,20,50].find(v=>v>=(p.scale||1)-1e-6);
function rulers(p,w,h,key){
 let ticks='',labels='';
 // unit: lo que ocupa cada marca en el dibujo reducido. Los números son milímetros reales.
 const step=ruleStep(p),unit=step/(p.scale||1),at=i=>+(i*unit).toFixed(5);
 const label=(x,y,n)=>`<text x="${x}" y="${y}">${n}</text>`;
 for(let i=0;at(i)<=w;i++){
   ticks+=`M${at(i)} 0v-${i%5?.28:.65}`;
   if(i%5===0)labels+=label(at(i),-1,i*step);
 }
 for(let i=0;at(i)<=h;i++){
   ticks+=`M0 ${at(i)}h-${i%5?.28:.65}`;
   if(i%5===0)labels+=label(-1.6,at(i)+.26,i*step);
 }
 for(let i=0;i<=360;i+=5){
   const x=w*i/360;
   ticks+=`M${x} ${h}v${i%30?.33:.78}`;
   if(i%(w<43?60:30)===0)labels+=label(x,h+1.85,i+'°');
 }
 for(let d=0;at(d)<=h/2;d+=2)for(const sign of d?[1,-1]:[1]){
   const y=h/2-sign*at(d);ticks+='M'+w+' '+y+'h.52';labels+=label(w+1.85,y+.26,(d&&sign>0?'+':'')+sign*d*step);
 }
 for(let d=0;at(d)<=w/2-12;d+=5)for(const sign of d?[1,-1]:[1])
   labels+=label(w/2+sign*at(d),h+3.45,(d&&sign>0?'+':'')+sign*d*step);
 return `<g fill="#264653" font-family="sans-serif" font-size=".83" text-anchor="middle">
 <path stroke="#607e82" stroke-width=".054" d="${ticks}"/>${labels}
 <text x="0" y="-2.6" text-anchor="start">X · mm   /   Y · mm</text>
 <text x="${w}" y="-2.6" text-anchor="end">${key==='interior'?tx("horario"):tx("antihorario")} · ${tx("desde-z")}</text>
 <text x="0" y="${h+3.45}" text-anchor="start">${tx("0-eje-de-suspension")}</text>
 <text x="${w}" y="${h+3.45}" text-anchor="end">${tx("360-cierre")}</text></g>`;
}
const groups=['grabado','ornamentacion','mecanizado','referencias','escalas','exclusiones'];
const layerNames=[tx("grabado"),tx("ornamentacion"),tx("mecanizado"),tx("referencias"),tx("escalas"),tx("exclusiones")];
function plan(p,key,svg,preview){
 const [w,h]=dimensions(svg),tool=tooling(p,key,w,h);
 const aux=[
   `<g stroke="#117e87" fill="#58bfc2" fill-opacity=".29" stroke-width=".069">${tool.holes}</g>`,
   `<g fill="none" stroke="#688794" stroke-dasharray=".29 .18" stroke-width=".048">${tool.refs}</g><rect width="${w}" height="${h}" fill="none" stroke="#466670" stroke-width=".064"/>`,
   rulers(p,w,h,key),
   `<g fill="#ed9846" fill-opacity=".14">${tool.limits}${tool.holes}</g>`
 ];
 const phase=mount(p,key).collar?tool.angle:0;
 const root=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" width="${w+8}mm" height="${h+9}mm" data-sunring="${key}" data-phase="${phase}" data-plan="1" viewBox="-4 -4 ${w+8} ${h+9}">`;
 if(preview!==undefined)return root.replace(/width="[^"]+" height="[^"]+"/,'')+($('guides').checked?aux[3]+aux[0]+aux[1]:'')+aux[2]+preview+'</svg>';
 let main=insideSvg(svg),deco='';
 if(mount(p,key).solar){deco=main;main=''}
 else if(!main.includes('<clipPath'))main=main.replace(/<g data-flourish="true"[^]*?<\/g>/g,m=>{deco+=`<g fill="none" stroke="#181d1e">${m}</g>`;return ''});
 const list=[main,deco,...aux];
 return root+[5,2,3,4,0,1].map(i=>`<g id="sr-${groups[i]}" inkscape:groupmode="layer" inkscape:label="${layerNames[i]}" ${i>=2?'sodipodi:insensitive="true"':''}>${list[i]}</g>`).join('')+'</svg>';
}
function readPlan(root,base){
 const [w,h]=dimensions(base),attr=root.getAttribute('viewBox')||'';
 const box=attr.trim().split(/[\s,]+/).map(Number);
 if(!box.every((v,i)=>Math.abs(v-[-4,-4,w+8,h+9][i])<.025)||box.length!==4)throw Error(tx("conserva-el-marco-y-el"));
 const layers=[...root.children].filter(n=>!['title','metadata','desc','namedview','defs'].includes(n.localName));
 if(!layers.length||layers.some(n=>n.localName!=='g'||!groups.includes(n.id.slice(3))||!n.id.startsWith('sr-')))throw Error(tx("coloca-los-dibujos-dentro-de"));
 if(!layers.some(n=>['sr-grabado','sr-ornamentacion'].includes(n.id)))throw Error(tx("faltan-las-capas-de-dibujo"));
 for(const n of layers)if(!['sr-grabado','sr-ornamentacion'].includes(n.id))n.remove();
 for(const n of [...root.children])if(n.localName==='defs'&&!n.querySelector('clipPath'))n.remove();
}
function motifInput(source){
 if(/<!DOCTYPE|<!ENTITY/i.test(source))throw Error(tx("svg-no-valido"));
 const doc=new DOMParser().parseFromString(source,'image/svg+xml'),node=doc.documentElement;
 const [x,y,w,h]=(node.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number);
 if(!(w>0&&h>0&&Number.isFinite(x+y+w+h)))throw Error(tx("el-motivo-necesita-un-viewbox"));
 const d=Math.max(w,h);
 node.setAttribute('viewBox',[x-(d-w)/2,y-(d-h)/2,d,d].join(' '));
 node.setAttribute('width','1mm');node.setAttribute('height','1mm');
 const unit='<svg viewBox="0 0 1 1"><title></title></svg>';
 return insideSvg(validatedSvg(new XMLSerializer().serializeToString(doc),unit,'motivo'));
}
