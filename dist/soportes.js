// Soportes del SunRing sobre pedestal. Cada pieza se describe una sola vez, con cuerpos sencillos, y de esa
// lista salen el dibujo 3D (GLSL), los sólidos de OpenSCAD y la comprobación de sombras y choques.
//
// Medidas en radios exteriores del anillo. Ejes del suelo: +Y arriba, +Z hacia el Sol de mediodía, +X como el
// anillo. Una pieza con frame 'ring' va unida al anillo y se inclina con él.
(() => {
  'use strict';
  const rad=Math.PI/180;
  const box=(c,h)=>({k:'box',c,h}),cyl=(ax,c,r,h)=>({k:'cyl',ax,c,r,h}),ball=(c,r)=>({k:'ball',c,r});
  const arc=(ax,c,r1,r2,h)=>({k:'arc',ax,c,r1,r2,h}),cone=(c,r1,r2,h)=>({k:'cone',c,r1,r2,h});
  const bar=(a,b,r)=>({k:'bar',a,b,r}),blade=(a,b,ra,rb,h)=>({k:'blade',a,b,ra,rb,h});
  const half=(n,d)=>({k:'half',n,d});                 // deja lo que cumple n·p < d
  const solid=(add,{cut=[],keep=[]}={})=>({add:[].concat(add),cut,keep});
  const both=f=>[-1,1].map(f);
  const three=f=>[90,210,330].map(a=>f(Math.cos(a*rad),Math.sin(a*rad)));
  // El anillo cabe en una esfera de este radio, a cualquier latitud.
  const CLEAR=Math.hypot(.95,1);
  const RING=cyl('z',[0,0,0],1.0005,3),COLLAR=cyl('z',[0,0,0],1.02,.16);

  // Base redonda con tres patas regulables y nivel.
  function plate(f,r,spot=.5){
    return [{id:'base',mat:'base',frame:'world',solids:[solid(cyl('y',[0,f-.05,0],r,.05),{cut:[...three((x,z)=>cyl('y',[x*r*.86,f,z*r*.86],.034,.3)),cyl('y',[r*spot,f+.012,-r*spot],.088,.03)]})]},
      {id:'patas',mat:'metal',frame:'world',solids:three((x,z)=>solid([cyl('y',[x*r*.86,f-.05,z*r*.86],.032,.14),cyl('y',[x*r*.86,f-.21,z*r*.86],.075,.03),cyl('y',[x*r*.86,f+.02,z*r*.86],.062,.02)]))},
      {id:'nivel',mat:'level',frame:'world',solids:[solid(cyl('y',[r*spot,f+.012,-r*spot],.085,.03))]}];
  }
  // Placas atornilladas a los lados del anillo, con un puente que deja pasar el aro deslizante.
  const cheeks=()=>({id:'placas',mat:'metal',frame:'ring',solids:both(s=>solid(
    [box([s*1.075,0,0],[.03,.12,.31]),...both(t=>box([s*1.02,0,t*.235],[.045,.12,.075]))],{cut:[RING]}))});
  const pins=()=>({id:'ejes',mat:'metal',frame:'world',solids:both(s=>solid([cyl('x',[s*1.32,0,0],.07,.24),cyl('x',[s*1.6,0,0],.115,.045)]))});
  const fork=()=>({id:'horquilla',mat:'metal',frame:'world',solids:[solid([arc('z',[0,0,0],1.44,1.54,.1)],{keep:[half([0,1,0],.0)],cut:both(s=>cyl('x',[s*1.5,0,0],.072,.2))}),
    ...both(s=>solid(cyl('x',[s*1.49,0,0],.155,.05),{cut:[cyl('x',[s*1.5,0,0],.072,.2)]}))]});

  const builds={
    // Un aro en el plano del mediodía rodea el anillo y corre dentro de una mordaza. Ese plano nunca se
    // cruza entre el Sol y el agujero que toca, y queda abierto por el lado desde el que se lee.
    armilar(L){
      const f=-2.38;
      return [{id:'meridiano',mat:'metal',frame:'ring',solids:[solid(arc('x',[0,0,0],1.44,1.54,.07),{cut:[box([0,0,-1.6],[.5,1.12,1])]}),
          ...both(s=>solid(both(t=>cyl('y',[0,s*1.22,t*.235],.05,.235)),{cut:[RING]})),
          ...(L<65?[solid([cyl('z',[0,0,1.57],.03,.06),ball([0,0,1.67],.09)])]:[])]},
        {id:'mordaza',mat:'metal',frame:'world',solids:[solid([box([0,-1.55,0],[.14,.13,.2]),cyl('x',[.2,-1.5,0],.03,.09),cyl('x',[.29,-1.5,0],.075,.03)],{cut:[arc('x',[0,0,0],1,1.543,.073)]})]},
        {id:'columna',mat:'metal',frame:'world',solids:[solid([cone([0,-1.77,0],.09,.15,.09),ball([0,-1.96,0],.17),cone([0,-2.2,0],.24,.1,.1),cyl('y',[0,-2.005,0],.085,.325)])]},
        {id:'zocalo',mat:'wood',frame:'world',solids:[solid([cyl('y',[0,f+.05,0],.46,.05),cyl('y',[0,f+.02,0],.54,.02)])]},
        ...plate(f,1.05)];
    },
    // Una lámina inclinada con una sola articulación.
    lamina(L){
      const f=-2.2,c=Math.cos(L*rad),s=Math.sin(L*rad),H=[-1.2*c,-1.2*s];
      // Lejos del ecuador el anillo se tumba: el pie se aparta para que la lámina no roce el borde bajo.
      const heel=-.12-Math.max(0,Math.min(20,L-45))*.0305;
      return [{id:'zapata',mat:'metal',frame:'ring',solids:[solid(both(t=>box([0,-1.03,t*.235],[.15,.05,.075])),{cut:[RING]}),
          ...both(t=>solid(box([t*.085,-1.15,0],[.028,.13,.31]),{cut:[COLLAR,cyl('x',[0,-1.2,0],.05,.4)]}))]},
        {id:'eje',mat:'metal',frame:'ring',solids:[solid([cyl('x',[0,-1.2,0],.048,.17),...both(t=>cyl('x',[t*.15,-1.2,0],.09,.03))])]},
        {id:'lamina',mat:'metal',frame:'world',solids:[solid(blade(H,[f,heel],.13,.33,.05),{keep:[half([0,-1,0],-f)],cut:[cyl('x',[0,...H],.05,.4)]})]},
        ...plate(f,1.1)];
    },
    // Dos patines de canto redondo se apoyan en un bloque tallado con el mismo radio: al deslizarlos cambia la latitud.
    piedra(L,slab=1.42){
      const f=-1.95,R=CLEAR+.04,edge=a=>[0,Math.cos(a*rad),-Math.sin(a*rad)];
      return [{id:'patines',mat:'metal',frame:'ring',solids:both(t=>solid(arc('x',[t*.5,0,0],0,R,.05),
          // Un sector de 80° alrededor del punto más bajo.
          {keep:[half(edge(L-50),0),half(edge(L+50),0)],cut:[cyl('z',[0,0,0],1.0005,.9505),cyl('z',[0,0,0],.93,3),COLLAR]}))},
        {id:'bloque',mat:'stone',frame:'world',solids:[solid(box([0,(f-.94)/2,0],[.72,(-.94-f)/2,.92]),{cut:[cyl('x',[0,0,0],R-.035,2),...both(t=>cyl('x',[t*.5,0,0],R+.003,.054))]})]},
        ...plate(f,slab,slab>1.5?.62:.58)];
    },
    tripode(){
      const f=-1.76;
      return [pins(),cheeks(),fork(),
        {id:'cubo',mat:'metal',frame:'world',solids:[solid([cyl('y',[0,-1.62,0],.12,.11),cyl('y',[0,-1.93,0],.25,.1)])]},
        {id:'patas',mat:'wood',frame:'world',solids:three((x,z)=>solid(bar([x*.2,-1.95,z*.2],[x*1.24,-3.2,z*1.24],.062)))},
        {id:'conteras',mat:'metal',frame:'world',solids:three((x,z)=>solid([bar([x*1.2,-3.152,z*1.2],[x*1.27,-3.236,z*1.27],.07)]))},
        {id:'base',mat:'base',frame:'world',solids:[solid(cyl('y',[0,f-.035,0],.62,.035))]},
        {id:'nivel',mat:'level',frame:'world',solids:[solid(cyl('y',[.26,f+.01,-.26],.07,.025))]}];
    },
    horquilla(){
      const f=-2.25;
      return [pins(),cheeks(),fork(),
        {id:'columna',mat:'metal',frame:'world',solids:[solid([cone([0,-1.88,0],.2,.12,.36),cyl('y',[0,-1.55,0],.12,.05)])]},
        {id:'zocalo',mat:'wood',frame:'world',solids:[solid(cyl('y',[0,f+.055,0],.42,.055))]},
        ...plate(f,1.08)];
    }
  };
  // Altura de la cara de la base y su radio, para poner la rosa de los vientos.
  const tops={armilar:[-2.38,1.05],lamina:[-2.2,1.1],piedra:[-1.95,1.42],tripode:[-1.76,.62],horquilla:[-2.25,1.08]};
  const floors={armilar:-2.62,lamina:-2.44,piedra:-2.19,tripode:-3.31,horquilla:-2.49};
  window.standNames=Object.keys(builds);
  // Con base giratoria, todo lo que está sobre la base gira en un plato con su eje, y la base baja lo que ocupa.
  const discs={armilar:.62,lamina:.66,piedra:1.21,tripode:.3,horquilla:.5},DISC=.07;
  const still=new Set(['base','patas','nivel','conteras']);
  // El anillo de la base fija se inclina con la latitud. El de la giratoria está siempre derecho.
  window.standTilt=p=>pedestalSwivels(p)?0:Math.abs(p.lat);
  window.standTop=p=>{const [y,r]=tops[p.stand];return pedestalSwivels(p)?{y:y-DISC,r:p.stand==='piedra'?1.75:r}:{y,r}};
  window.standFloor=p=>floors[p.stand]-(pedestalSwivels(p)?DISC:0);
  const lower=o=>o.k==='half'?{...o,d:o.d-DISC*o.n[1]}:o.k==='bar'?{...o,a:[o.a[0],o.a[1]-DISC,o.a[2]],b:[o.b[0],o.b[1]-DISC,o.b[2]]}:{...o,c:[o.c[0],o.c[1]-DISC,o.c[2]]};
  // La base y el cubo llevan el alojamiento del eje, con holgura para que gire.
  const socket=o=>['base','cubo'].includes(o.id)?[cyl('y',[0,-1.9,0],.058,.6)]:[];
  const down=piece=>({...piece,still:true,solids:piece.solids.map(q=>({add:q.add.map(lower),cut:[...q.cut.map(lower),...socket(piece)],keep:q.keep.map(lower)}))});
  window.standPieces=p=>{
    if(!pedestalSwivels(p))return builds[p.stand](Math.abs(p.lat));
    const f=tops[p.stand][0],r=discs[p.stand],list=p.stand==='piedra'?builds.piedra(0,1.75):builds[p.stand](0),y=f-DISC;
    // Un índice en el plato señala el rumbo en la rosa. El hueco del eje llega hasta media base.
    const plato={id:'plato',mat:'metal',frame:'world',solids:[solid([cyl('y',[0,f-DISC/2+.003,0],r,DISC/2-.003),blade([y+.018,r],[y+.018,r+.07],.012,.004,.02)])]};
    const pivote={id:'pivote',mat:'metal',frame:'world',solids:[solid(cyl('y',[0,f-.055,0],.055,.055))]};
    if(p.stand!=='tripode')return [pivote,...list.filter(o=>!still.has(o.id)),plato,...list.filter(o=>still.has(o.id)).map(down)];
    // En el trípode se quedan quietas las patas y el cubo que las une.
    const cubo=list.find(o=>o.id==='cubo'),[top,hub]=cubo.solids[0].add;
    return [pivote,...list.filter(o=>['ejes','placas','horquilla'].includes(o.id)),{id:'columna',mat:'metal',frame:'world',solids:[solid(cyl('y',[0,-1.635,0],top.r,.125))]},plato,
      ...list.filter(o=>['patas','conteras','base','nivel'].includes(o.id)).map(down),down({...cubo,solids:[solid(hub)]})];
  };
  // Latitud máxima de cada forma: más allá el patín cae frente a la boca del anillo y la lámina roza el borde.
  window.standLimit=p=>{const most={piedra:55,lamina:66}[p.stand];return most&&standTilt(p)>most?most:0};

  // Colores: del acabado elegido o del propio soporte.
  const paints={verde:[.055,.30,.25],acero:[.66,.70,.72],corten:[.44,.20,.09],azul:[.08,.16,.31]};
  const own={armilar:'verde',lamina:'acero',piedra:'corten',tripode:'azul',horquilla:'verde'};
  window.standPalette=p=>({ring:paints[p.finish]||paints[own[p.stand]],
    metal:p.stand==='lamina'?[.075,.085,.095]:p.stand==='piedra'?[.44,.20,.09]:[.86,.62,.27],
    band:p.band==='acero'?[.8,.85,.88]:[.99,.72,.31],base:p.stand==='piedra'?[.22,.24,.24]:[.10,.15,.18],
    wood:p.stand==='tripode'?[.50,.28,.13]:[.40,.17,.09],stone:[.72,.67,.56],level:[.62,.80,.30]});

  // --- Distancia con signo, para las comprobaciones ---
  const axes={x:[1,2,0],y:[0,2,1],z:[0,1,2]},hyp=Math.hypot;
  function reach(o,q){
    if(o.k==='half')return o.n[0]*q[0]+o.n[1]*q[1]+o.n[2]*q[2]-o.d;
    if(o.k==='bar'||o.k==='blade'){
      const flat=o.k==='blade',P=flat?[q[1],q[2]]:q,d=o.b.map((v,i)=>v-o.a[i]);
      const t=Math.max(0,Math.min(1,P.reduce((n,v,i)=>n+(v-o.a[i])*d[i],0)/d.reduce((n,v)=>n+v*v,0)));
      const gap=hyp(...P.map((v,i)=>v-o.a[i]-t*d[i]));
      return flat?Math.max(gap-o.ra-(o.rb-o.ra)*t,Math.abs(q[0])-o.h):gap-o.r;
    }
    const v=q.map((x,i)=>x-o.c[i]);
    if(o.k==='ball')return hyp(...v)-o.r;
    if(o.k==='box'){const e=v.map((x,i)=>Math.abs(x)-o.h[i]);return hyp(...e.map(x=>Math.max(x,0)))+Math.min(Math.max(...e),0)}
    if(o.k==='cone'){const t=Math.max(0,Math.min(1,.5+v[1]/(2*o.h)));return Math.max((hyp(v[0],v[2])-o.r1-(o.r2-o.r1)*t)*.9,Math.abs(v[1])-o.h)}
    const [i,j,k]=axes[o.ax],r=hyp(v[i],v[j]);
    return Math.max(o.k==='cyl'?r-o.r:Math.max(r-o.r2,o.r1-r),Math.abs(v[k])-o.h);
  }
  window.toRing=(p,[x,y,z])=>{const c=Math.cos(standTilt(p)*rad),s=Math.sin(standTilt(p)*rad);return [x,y*c+z*s,z*c-y*s]};
  window.standDistance=(p,q,pieces=standPieces(p))=>{
    const tilted=toRing(p,q);let best=Infinity;
    for(const piece of pieces)for(const {add,cut,keep} of piece.solids){
      const at=piece.frame==='ring'?tilted:q;
      best=Math.min(best,Math.max(Math.min(...add.map(o=>reach(o,at))),...keep.map(o=>reach(o,at)),...cut.map(o=>-reach(o,at))));
    }
    return best;
  };

  // --- GLSL ---
  const n=v=>{const t=(+v).toFixed(5);return t.includes('.')?t:t+'.'},vec=a=>'vec'+a.length+'('+a.map(n).join(',')+')';
  const swizzle={x:'yzx',y:'xzy',z:'xyz'};
  const glsl=(o,q)=>o.k==='half'?`(dot(${q},${vec(o.n)})-${n(o.d)})`:o.k==='bar'?`sBar(${q},${vec(o.a)},${vec(o.b)},${n(o.r)})`:
    o.k==='blade'?`sBlade(${q},${vec(o.a)},${vec(o.b)},${vec([o.ra,o.rb,o.h])})`:o.k==='ball'?`(length(${q}-${vec(o.c)})-${n(o.r)})`:
    o.k==='box'?`sBox(${q}-${vec(o.c)},${vec(o.h)})`:o.k==='cone'?`sCone(${q}-${vec(o.c)},${vec([o.r1,o.r2,o.h])})`:
    o.k==='cyl'?`sCyl((${q}-${vec(o.c)}).${swizzle[o.ax]},${n(o.r)},${n(o.h)})`:`sArc((${q}-${vec(o.c)}).${swizzle[o.ax]},${vec([o.r1,o.r2,o.h])})`;
  const fold=(list,op)=>list.reduce((a,b)=>`${op}(${a},${b})`);
  // Función stand(suelo, suelo girado con el anillo, anillo): distancia y número de material, en radios.
  window.standShader=(p,mats)=>{
    const body=standPieces(p).flatMap(piece=>piece.solids.map(({add,cut,keep})=>{
      const q=piece.frame==='ring'?'q':piece.still?'f':'w',all=[fold(add.map(o=>glsl(o,q)),'min'),...keep.map(o=>glsl(o,q)),...cut.map(o=>'-'+glsl(o,q))];
      return ` d=${fold(all,'max')};if(d<r.x)r=vec2(d,${n(mats.indexOf(piece.mat))});`;
    })).join('\n');
    return `float sBox(vec3 p,vec3 h){vec3 d=abs(p)-h;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
float sCyl(vec3 p,float r,float h){vec2 d=vec2(length(p.xy)-r,abs(p.z)-h);return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sArc(vec3 p,vec3 s){vec2 d=vec2(abs(length(p.xy)-.5*(s.x+s.y))-.5*(s.y-s.x),abs(p.z)-s.z);return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sCone(vec3 p,vec3 s){float t=clamp(.5+p.y/(2.*s.z),0.,1.);return max((length(p.xz)-mix(s.x,s.y,t))*.9,abs(p.y)-s.z);}
float sBar(vec3 p,vec3 a,vec3 b,float r){vec3 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r;}
float sBlade(vec3 p,vec2 a,vec2 b,vec3 s){vec2 d=b-a,q=p.yz-a;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return max((length(q-d*t)-mix(s.x,s.y,t))*.95,abs(p.x)-s.z);}
vec2 stand(vec3 f,vec3 w,vec3 q){vec2 r=vec2(1000.,0.);float d;
${body}
 return r;}`;
  };

  // --- OpenSCAD, en milímetros reducidos: R es el radio exterior del anillo ---
  const turnTo={x:'rotate([0,90,0])',y:'rotate([-90,0,0])',z:''};
  const scad=(o,gap=false)=>{
    const at=c=>`translate(R*${JSON.stringify(c.map(v=>+v.toFixed(5)))})`,m=v=>`R*${+v.toFixed(5)}`;
    if(o.k==='box')return `${at(o.c)}cube(R*${JSON.stringify(o.h.map(v=>+(2*v).toFixed(5)))},center=true);`;
    if(o.k==='ball')return `${at(o.c)}sphere(${m(o.r)});`;
    // Un hueco grande tallado en caras planas se come parte del anillo: se agranda hasta que las caras lo rodean.
    if(o.k==='cyl'&&gap&&o.r>=.9)return `${at(o.c)}${turnTo[o.ax]}cylinder(r=R*${+(o.r/Math.cos(Math.PI/240)).toFixed(6)},h=${m(2*o.h)},center=true,$fn=240);`;
    if(o.k==='cyl')return `${at(o.c)}${turnTo[o.ax]}cylinder(r=${m(o.r)},h=${m(2*o.h)},center=true);`;
    if(o.k==='cone')return `${at(o.c)}${turnTo.y}cylinder(r1=${m(o.r1)},r2=${m(o.r2)},h=${m(2*o.h)},center=true);`;
    if(o.k==='arc')return o.r1>0?`${at(o.c)}${turnTo[o.ax]}difference(){cylinder(r=${m(o.r2)},h=${m(2*o.h)},center=true);cylinder(r=${m(o.r1)},h=${m(2*o.h+.1)},center=true);}`:
      `${at(o.c)}${turnTo[o.ax]}cylinder(r=${m(o.r2)},h=${m(2*o.h)},center=true);`;
    if(o.k==='bar')return `hull(){${[o.a,o.b].map(c=>at(c)+`sphere(${m(o.r)});`).join('')}}`;
    if(o.k==='blade')return `hull(){${[[o.a,o.ra],[o.b,o.rb]].map(([c,r])=>at([0,...c])+turnTo.x+`cylinder(r=${m(r)},h=${m(2*o.h)},center=true);`).join('')}}`;
    // Medio espacio: un cubo grande girado hacia su normal.
    const [x,y,z]=o.n,len=hyp(x,y,z);
    return `rotate([0,${+(Math.acos(z/len)/rad).toFixed(5)},${+(Math.atan2(y,x)/rad).toFixed(5)}])translate([0,0,R*${+(o.d/len-4).toFixed(5)}])cube(R*8,center=true);`;
  };
  const oneSolid=({add,cut,keep})=>{
    const base=add.length>1?`union(){${add.map(o=>scad(o)).join('')}}`:scad(add[0]);
    const kept=keep.length?`intersection(){${base}${keep.map(o=>scad(o)).join('')}}`:base;
    return cut.length?`difference(){${kept}${cut.map(o=>scad(o,true)).join('')}}`:kept;
  };
  // Un módulo por pieza, en su sitio del montaje. Con acostada=true sale en los ejes del anillo.
  // Donde dos se cruzan, la segunda lleva el hueco de la primera: así encajan espigas, ejes y niveles.
  window.standCad=p=>standPieces(p).map((piece,i,all)=>{
    const list=piece.solids.map(oneSolid).join('\n  '),tilt=piece.frame==='ring'?'inclinado()':'';
    return `module ${piece.id}_(){${tilt}{\n  ${list}\n}}\nmodule ${piece.id}(){difference(){${piece.id}_();${all.slice(0,i).map(o=>o.id+'_();').join('')}}}`;
  }).join('\n');
})();
