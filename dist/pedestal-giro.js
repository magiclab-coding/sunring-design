// Base giratoria del SunRing sobre pedestal. El anillo tiene el eje horizontal y gira sobre la vertical.
// Se lee la altura del Sol: se gira hasta que la luz cae en la línea de la fecha y la curva da la hora.
// Cada mitad del ancho tiene su agujero y su escala, AM y PM, con el año entero de lado a lado. El solsticio
// de verano va en el centro, frente al agujero: con el Sol alto la luz casi no se aparta hacia los lados.
//
// Ejes del anillo: +Y es lo alto y +X el lado de los agujeros. a es la altura del agujero sobre la horizontal.
(() => {
  'use strict';
  const rad=Math.PI/180,mod=(v,n)=>(v%n+n)%n,TILT=23.44,CONE=65;
  window.pedestalSwivels=p=>p.mode==='pedestal'&&p.base==='giratoria';
  // La mitad de la mayor altura del Sol en el lugar, como en el SunRing fijo.
  const height=p=>Math.max(12,(90-Math.max(0,Math.abs(p.lat)-TILT))/2);
  // Sitio de cada agujero: giro desde lo alto hacia +X y distancia al centro del ancho.
  window.swivelHoles=p=>[{name:'AM',turn:90-height(p),z:p.w/4},{name:'PM',turn:90-height(p),z:-p.w/4}];
  const reach=p=>.215*p.w;                       // del agujero a las filas de los extremos
  const rowOf=(p,n)=>{const from=p.lat<0?354:171;return reach(p)*(mod(n-from+182.5,365)-182.5)/182.5};

  window.swivelRay=(p,m,hour)=>{
    const g=pedestalGeometry(p),I=g.inner,season=sunringSeason(m),s=p.lat<0?-1:1,H=s*(hour-12)*15,dec=s*season.dec,L=Math.abs(p.lat)*rad;
    const up=Math.sin(L)*Math.sin(dec)+Math.cos(L)*Math.cos(dec)*Math.cos(H*rad),flat=Math.sqrt(Math.max(0,1-up*up)),alt=Math.asin(up)/rad;
    // Rumbo del Sol en el suelo, de +X hacia +Z.
    const east=-Math.cos(dec)*Math.sin(H*rad),south=Math.cos(dec)*Math.cos(H*rad)*Math.sin(L)-Math.sin(dec)*Math.cos(L),course=Math.atan2(south,east);
    const a=height(p)*rad,hole=swivelHoles(p)[hour<12?0:1],offset=rowOf(p,sunringOrdinal(m)),want=Math.abs(offset)/I;
    const at=turn=>{
      const x=flat*Math.cos(turn),plane=Math.hypot(x,up),e=Math.atan2(up,x),along=2*Math.cos(e-a)/plane;
      return {e,along,side:along*flat*Math.sin(turn)};
    };
    // Se gira el anillo desde el rumbo del Sol hasta que la luz llega a la fila de la fecha.
    let turn=0,found=want<1e-9;
    for(let i=1,last=0;i<=178&&!found;i++){
      const next=i/2*rad;
      if(at(next).side>=want){let lo=last,hi=next;for(let j=0;j<34;j++){const mid=(lo+hi)/2;if(at(mid).side>=want)hi=mid;else lo=mid}turn=hi;found=true}
      last=next;
    }
    const spot=at(turn),face=Math.cos(spot.e-a),axial=flat*Math.sin(turn)/Math.hypot(flat*Math.cos(turn),up)/Math.max(1e-9,face);
    let reason='';
    if(alt<=0)reason=tx("sol-bajo-el-horizonte");
    else if(!found)reason=tx("la-luz-no-llega-a-la-fecha");
    else if(face<=Math.cos(CONE*rad)||axial>1.05)reason=tx("el-sol-no-entra-por");
    const lean=offset>0?-turn:turn,official=pedestalOfficial(p);
    return {yaw:0,turn:0,alt,angle:90-hole.turn,rg:I,ri:I,z:hole.z,targetZ:hole.z+offset,hit:reason?null:mod(180-height(p)+2*spot.e/rad,360),
      length:spot.along*I,valid:!reason,reason,hole:hole.turn,H,dec,heading:(lean-course)/rad,
      label:pedestalNoon(p)+(hour-12)-(official?season.eot/60:0)};
  };
  window.swivelDoubt=(p,m,hour)=>{
    const now=swivelRay(p,m,hour);if(!now.valid)return null;
    // El avance se mide dentro de la misma media jornada: al mediodía la luz vuelve por donde vino.
    const step=1/12,other=[hour-step,hour+step].filter(h=>(h<12)===(hour<12)).map(h=>({h,r:swivelRay(p,m,h)})).find(o=>o.r.valid);
    if(!other)return null;
    const pace=Math.abs(mod(other.r.hit-now.hit+180,360)-180)*rad*real(p,now.ri)/(Math.abs(other.h-hour)*60);
    return pace>1e-4?Math.min(60,Math.hypot(.0093*real(p,now.length)/2,.25)/pace):60;
  };

  const inks={AM:'#165c7a',PM:'#b2541e'};
  const wide=str=>pedestalWide(str);
  window.swivelInner=(p,sheet)=>{
    const g=pedestalGeometry(p),I=g.inner,mid=p.w/2,official=pedestalOfficial(p),noon=pedestalNoon(p),X=hit=>mod(90-hit,360)*rad*I;
    const plain={uniform:true,range:0},eot=n=>official?sunringSeason(sunringFromOrdinal(n)).eot/60:0;
    // Curva de una hora: un punto cada dos días mientras la luz llegue y sea de esta media jornada.
    const days=[...Array(183)].map((_,i)=>mod((p.lat<0?354:171)-182+2*i,365)),from=p.lat<0?354:171;
    const curve=(half,label)=>{
      const out=[];let run=null;
      for(const n of days){
        const hour=label-noon+12+eot(n),r=(half==='AM'?hour<12:hour>=12)&&swivelRay(p,sunringFromOrdinal(n),hour);
        if(r&&r.valid){if(!run)out.push(run=[]);run.push([X(r.hit),mid-r.targetZ])}else run=null;
      }
      return out;
    };
    const holes=swivelHoles(p),all=[];
    for(const {turn,z} of holes)sheet.block(turn*rad*I,mid-z,p.ap/2+.2,p.ap/2+.2);
    const parts=holes.map(({name,z})=>{
      const lines=[];for(let k=Math.ceil((noon-10)*2)/2;k<=noon+10;k+=.5){const runs=curve(name,k);if(runs.length){lines.push({k,runs});all.push(...runs.flat())}}
      return {name,row:mid-z,lines};
    });
    // La gráfica ocupa el lado contrario a los agujeros. En lo que queda van los meses, AM y PM y las demás ciudades.
    const low=Math.min(...all.map(q=>q[0])),high=Math.max(...all.map(q=>q[0])),deep=reach(p);
    const months=ringMonthNames(),month=Math.min(.058*I,deep*2/12*.62);
    for(const {name,row,lines} of parts){
      const ink={...plain,fill:inks[name]},far=high+.09*I+month*1.1;
      for(let m=1;m<=12;m++){const y=row-rowOf(p,sunringOrdinal(sunringDate(m,15)));sheet.label(months[m-1],far,y,month,0,plain)}
      // AM o PM, en grande, junto a su agujero.
      const free=holes[0].turn*rad*I-p.ap/2,big=Math.min(.34*I,deep*1.3,free*.8/1.6);
      sheet.label(name,free/2,row,big,0,ink);
      // Cada hora lleva su cifra en el centro, junto al verano, y otra a cada lado si cabe.
      for(const {k,runs} of lines){
        if(k%1)continue;
        const text=pedestalClock(k),path=runs.flat(),size=.095*I;
        for(const aim of [0,-.62,.62]){
          const near=path.map(q=>[Math.abs(q[1]-row-aim*deep),q]).sort((a,b)=>a[0]-b[0]).filter(o=>o[0]<.3*deep);
          let done=false;
          for(const f of aim?[.8]:[1,.85,.7])for(const [,q] of near.filter((_,i)=>i%4===0)){
            const em=size*f,off=em*wide(text)/2+.03*I;
            if(done||[off,-off].some(d=>sheet.attempt(()=>sheet.label(text,q[0]+d,q[1],em,0,ink)))){done=true;break}
          }
          // Una hora que solo asoma unos días junto al mediodía puede no llevar cifra; las demás, siempre.
          if(!aim&&!done&&path.length>70)sheet.missing.push(text);
        }
      }
      // Tabla: la misma hora en las demás ciudades, una fila por ciudad. Si la diferencia no es de horas
      // enteras, los minutos van junto al nombre para que las cifras no encojan.
      if(p.cities.length){
        const hours=lines.filter(o=>o.k%1===0&&o.runs.flat().length>12).map(o=>o.k),rows=[{place:p.place,shift:0},...p.cities.map(c=>({place:c.place,shift:c.zone-homeZone(p)}))];
        const start=holes[0].turn*rad*I+.09*I,end=low-.24*I,step=Math.min(2*deep/rows.length,.16*I),names=Math.min(.32*(end-start),.62*I),cell=(end-start-names)/hours.length;
        // Todas las cifras de la tabla, del tamaño que admite la más ancha.
        const em=Math.min(step*.72,.1*I,(cell-.035*I)/Math.max(...rows.flatMap(c=>hours.map(k=>wide(pedestalClock(k+Math.floor(c.shift)))))));
        rows.forEach((c,i)=>{
          const y=row+(i-(rows.length-1)/2)*step,odd=Math.round(mod(c.shift,1)*60),place=(c.place||'')+(odd?' +'+odd+'′':'');
          const letter=Math.min(step*.6,.085*I,(names-.04*I)/Math.max(1,wide(place)));
          sheet.label(place,start+letter*wide(place)/2,y,letter,0,plain);
          hours.forEach((k,j)=>{const text=pedestalClock(k+Math.floor(c.shift));sheet.label(text,start+names+(j+.5)*cell,y,em,0,ink)});
        });
      }
    }
    const boxes=sheet.boxes.slice(),busy=([x,y])=>boxes.some(q=>x>q[0]&&x<q[2]&&y>q[1]&&y<q[3]);
    const trace=(path,weight)=>path.reduce((a,b)=>{if(!busy(a)&&!busy(b))sheet.line(a[0],a[1],b[0],b[1],weight);return b});
    for(const {row,lines} of parts){
      for(const {k,runs} of lines)for(const path of runs)if(path.length>1)trace(path,k%1?.0045*I:.0105*I);
      // Mediodía solar: el final de la gráfica.
      const end=days.map(n=>[n,swivelRay(p,sunringFromOrdinal(n),12)]).filter(o=>o[1].valid).map(([n,r])=>[X(r.hit),row-rowOf(p,n)]);
      if(end.length>1)trace(end,.006*I);
      // El primer día de cada mes, y el solsticio de verano más marcado.
      const rule=(n,weight)=>{const y=row-rowOf(p,n),steps=Math.ceil((high-low+.08*I)/(.012*I));trace([...Array(steps+1)].map((_,i)=>[low-.02*I+i*.012*I,y]),weight)};
      for(let m=1;m<=12;m++)rule(sunringOrdinal(sunringDate(m,1)),.0032*I);
      rule(from,.006*I);
    }
  };
})();
