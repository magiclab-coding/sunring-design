'use strict';
// Grabado del espacio libre de fuera: hora oficial y ciudades. Se llama con el resto del exterior ya puesto.
// Cada bloque se dibuja en su propio marco, en mm, y busca un hueco. Con giro −90 se lee de pie con el anillo colgado.
function platePen(){
  const items=[],text=(str,x,y,h,anchor='middle')=>{
    const len=h*engravedWidth(str);
    items.push({str,x:x+(anchor==='start'?len/2:anchor==='end'?-len/2:0),y,h,len});
  };
  const line=(points,weight)=>items.push({points,weight});
  return {items,text,line};
}
function plateArt(items,cx,cy,turn){
  const [c,s]=turn===-90?[0,-1]:turn===180?[-1,0]:[1,0],n=v=>+v.toFixed(4),at=(x,y)=>[n(cx+x*c-y*s),n(cy+x*s+y*c)];
  return items.map(q=>q.points?`<path d="M${q.points.map(v=>at(...v).join(' ')).join('L')}" stroke-width="${n(q.weight)}"/>`:
    `<text transform="translate(${at(q.x,q.y).join(' ')}) rotate(${turn})" y="${n(q.h*.33)}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-size="${n(q.h)}" font-style="normal" textLength="${n(q.len)}" lengthAdjust="spacingAndGlyphs" fill="#121918" stroke="none">${q.str.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`);
}
// Lo que se suma a la hora solar para tener la oficial, sin contar el huso: longitud y ecuación del tiempo.
const solarLag=(lon,day)=>{const q=dayParts((day-1+365)%365+1);return minuteCorrection(lon,q.month,q.day)};
// Analema: a lo ancho, los minutos; a lo alto, la declinación. Cada escala da ya la hora oficial:
// la de arriba con la hora de invierno (trazo fino) y la de abajo con la de verano (trazo grueso).
function analemma(p,face,width,size,title){
  const pen=platePen(),site=siteFor(p,face),zone=zoneFor(p,face),clock=zoneYear(zone);
  const lags=Array.from({length:365},(_,i)=>solarLag(site.lon,i+1)),lo=Math.min(...lags)-.8,hi=Math.max(...lags)+.8;
  // En una banda estrecha, los meses de los extremos van por dentro de la curva.
  const narrow=width<18,U=narrow?width-1.2:width-5.4*size-.3,V=Math.max(16*size,.85*U),k=U/(hi-lo),gap=.55+1.2*size;
  const P=n=>{const i=((n-1)%365+365)%365;return [(lags[i]-(lo+hi)/2)*k,-sunDeclination(i+1)/23.44*V/2]};
  const saving=n=>clock.days[((n-1)%365+365)%365]!==clock.winter;
  let run=[P(1)],was=saving(1);
  const flush=()=>pen.line(run,(was?.2:.085)*size);
  for(let n=2;n<=366;n++){run.push(P(n));if(saving(n)!==was){flush();run=[P(n)];was=saving(n)}}
  flush();
  const names=ringMonthNames(),normal=n=>{const [a,b]=[P(n-1),P(n+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(a[1]-b[1])/l,(b[0]-a[0])/l]};
  for(let m=1;m<=12;m++){
    const first=dayNumber({month:m,day:1});
    for(const [n,half] of [[first,.36],[first+10,.16],[first+20,.16]]){
      const [x,y]=P(n),[u,v]=normal(n);pen.line([[x-u*half*size,y-v*half*size],[x+u*half*size,y+v*half*size]],.1*size);
    }
    // El nombre va a mitad de mes, por fuera de su lazo. Abril y agosto se corren para no pisar el cruce.
    const n=first+(m===4?1:m===8?3:14),[x,y]=P(n);let [u,v]=normal(n);
    const upper=y<-.19*V,cx=upper?-3*k:0,cy=(upper?-.36:.22)*V;
    if((u*(x-cx)+v*(y-cy)<0)!==(narrow&&[2,10,11].includes(m)))[u,v]=[-u,-v];
    const w=size*engravedWidth(names[m-1]),r=Math.abs(u)*w/2+Math.abs(v)*size*.5+.33*size;
    pen.text(names[m-1],x+u*r,y+v*r,size);
  }
  const scale=(side,offset)=>{
    const y=side*(V/2+gap),step=k*5<.9?10:k<.27?5:1,base=(lo+hi)/2;
    pen.line([[-U/2,y],[U/2,y]],.07*size);
    // Con husos de media hora o de cuarto, las decenas de la hora oficial no son las de los minutos.
    for(let v=Math.ceil((lo+offset)/step)*step;v<=hi+offset;v+=step){
      const x=(v-offset-base)*k,ten=v%10===0;
      pen.line([[x,y],[x,y+side*size*(ten?.62:v%5===0?.42:.24)]],(ten?.11:.065)*size);
      if(ten&&Math.abs(x)<U/2-size*.6)pen.text(clockText(v),x,y+side*1.35*size,size);
    }
    pen.text(zoneName(zone,offset)+(clock.summer===clock.winter?'':' · '+gx(offset===clock.winter?'invierno':'verano')),0,y+side*2.5*size,size);
  };
  scale(-1,clock.winter);if(clock.summer!==clock.winter)scale(1,clock.summer);
  let top=-(V/2+gap+3.15*size),bottom=clock.summer===clock.winter?V/2+gap+.2:-top;
  if(title){const h=Math.min(1.6*size,(width-1.2)/engravedWidth(title));pen.text(title,0,top-.75*h,h);top-=1.45*h}
  return {items:pen.items,width,top,bottom};
}
// Tabla por meses, para bandas estrechas: día 1 y día 15. En doce columnas o en dos filas de seis.
function monthTable(p,face,size,halves){
  const pen=platePen(),site=siteFor(p,face),zone=zoneFor(p,face),clock=zoneYear(zone),names=ringMonthNames();
  const row=1.32*size,left=2.6*size,col=3.8*size,count=halves?6:12,width=left+count*col,lines=halves?6:3;
  const more=clock.summer!==clock.winter,height=lines*row+(halves?.5*row:0);
  for(let part=0;part<(halves?2:1);part++){
    const y=-height/2+row*(.5+part*3.5);
    pen.text(zoneName(zone,clock.winter),-width/2,y,size,'start');
    pen.line([[-width/2,y+.52*row],[width/2,y+.52*row]],.06*size);
    [1,15].forEach((day,j)=>pen.text(String(day),-width/2,y+(j+1)*row,size,'start'));
    for(let i=0;i<count;i++){
      const m=part*6+i+1,x=-width/2+left+col*(i+1);
      pen.text(names[m-1],x,y,size,'end');
      [1,15].forEach((day,j)=>pen.text(clockText(solarLag(site.lon,dayNumber({month:m,day}))+clock.winter),x,y+(j+1)*row,size,'end'));
    }
  }
  return {items:pen.items,width,height,more};
}
// Columnas de ciudades. La primera lleva encima las siglas del lugar, o enero y julio si allí no cambia la hora.
function townTable(p,rows,size,head){
  const pen=platePen(),zone=zoneFor(p),clock=zoneYear(zone),names=ringMonthNames();
  const titles=clock.january===clock.july?[names[0],names[6]]:[zoneName(zone,clock.january),zoneName(zone,clock.july)];
  const list=[...(head?[{name:'',january:titles[0],july:titles[1]}]:[]),...rows],wide=key=>size*Math.max(...list.map(q=>engravedWidth(q[key])));
  const row=1.48*size,right=wide('july'),middle=wide('january'),width=wide('name')+middle+right+2*size,height=list.length*row;
  list.forEach((q,i)=>{
    const y=-height/2+row*(i+.5);
    if(q.name)pen.text(q.name,-width/2,y,size,'start');
    pen.text(q.january,width/2-right-.8*size,y,size,'end');pen.text(q.july,width/2,y,size,'end');
    if(head&&!i)pen.line([[-width/2,y+.52*row],[width/2,y+.52*row]],.06*size);
  });
  return {items:pen.items,width,height};
}
function ringPlates(p,g,sheet){
  const L=sheet.length,w=p.w,fixed=p.mode==='fijo',dual=p.mode==='movil2',end=(w-g.span)/2,big=Math.max(1,Math.min(2.4,L/75));
  const out={clock:null,towns:0};
  const strips=fixed?[[0,w]]:dual?[...(g.separator?[[(w-g.separator)/2,(w+g.separator)/2]]:[]),[0,end],[w-end,w]]:[[0,end],[w-end,w]];
  // Prueba el bloque a lo largo del aro, primero cerca del sitio preferido. x y tall son su centro y su medida a lo largo.
  const put=(block,[a,b],prefer,turn)=>{
    const upright=turn===-90,long=upright?(block.height??block.bottom-block.top):block.width,high=upright?block.width:block.height;
    if(high>b-a-.3||long>L-1)return false;
    const shift=upright&&block.top!==undefined?-(block.top+block.bottom)/2:0,y=(a+b)/2;
    for(let step=0;step<=L/.4;step++)for(const side of step?[1,-1]:[1]){
      const x=prefer*L+side*step*.4,box=[x-long/2-.35,y-high/2-.1,x+long/2+.35,y+high/2+.1];
      if(box[0]<.2||box[2]>L-.2||!sheet.free(box))continue;
      sheet.ink(plateArt(block.items,x+(upright?shift:0),y,turn),box);return true;
    }
    return false;
  };
  const range=(from,to,step=.05)=>Array.from({length:Math.max(1,Math.round((from-to)/step)+1)},(_,i)=>from-i*step);
  if(p.official){
    const wanted=dual?['A','B']:['A'],done=wanted.map(face=>{
      const own=dual?[face==='B'?[w-end,w]:[0,end]]:strips,deep=own[0][1]-own[0][0],name=siteFor(p,face).place.trim().toLocaleUpperCase('es');
      const turn=face==='B'?180:0,near=face==='B'?.73:.27;
      // De pie solo donde diez minutos dejan sitio a sus cifras. El móvil simple no lleva la ciudad en otra parte.
      if(!dual)for(const f of [1,.88,.76]){
        const width=Math.min(deep-.5,.3*L)*f,size=Math.min(1.05*big,Math.max(.74*Math.min(big,width/11),.052*width));
        if(width<10.4*size/.74)continue;
        const block=analemma(p,face,width,size,p.mode==='movil1'||p.cities==='no'?name:'');
        for(const strip of own)if(put(block,strip,near,-90))return 'analema';
      }
      for(const size of range(1.2*big,.6))for(const halves of [false,true])
        for(const strip of own)if(put(monthTable(p,face,size,halves),strip,near,turn))return 'meses';
      return null;
    });
    out.clock=done[0];
    if(done.includes(null))sheet.missing.push(tx("hora-oficial"));
  }
  if(p.world&&p.towns.length){
    const rows=townRows(p);
    const fits=(list,size)=>sheet.attempt(()=>{
      const block=townTable(p,list,size,true);
      for(const strip of strips)if(strip[1]-strip[0]>=9.5&&put(block,strip,.56,-90))return;
      // A lo largo del aro, en tantas columnas como hagan falta. Pueden repartirse por varios huecos.
      let left=list.slice(),first=true;
      for(const strip of strips){
        const lines=Math.floor((strip[1]-strip[0]-.35)/(1.48*size));
        while(left.length&&lines>(first?1:0)){
          const take=Math.min(left.length,first?lines-1:lines);
          if(!put(townTable(p,left.slice(0,take),size,first),strip,.3,0))break;
          left=left.slice(take);first=false;
        }
      }
      if(left.length)sheet.missing.push('');
    });
    // La letra mayor con la que caben todas. Si ni con 0,6 mm, se quedan fuera las últimas.
    for(let count=rows.length;count&&!out.towns;count--)
      for(const size of count===rows.length?range(1.2*big,.6):[.6])if(fits(rows.slice(0,count),size)){out.towns=count;break}
    sheet.missing.push(...rows.slice(out.towns).map(q=>q.name));
  }
  return out;
}
