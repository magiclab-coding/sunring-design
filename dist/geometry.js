// Shared dimensions in millimetres. d and t describe the finished envelope.
// Un anillo grande se calcula reducido: p guarda d, w, t y el resto divididos entre p.scale.
// Así letras, trazos, holguras y visor guardan la proporción que tienen en un anillo de mano.
// Solo se multiplica al enseñar cotas y al exportar. Hasta 120 × 40 × 5 mm la escala es 1.
const ringLimits={d:[20,1000],w:[10,2000],t:[1,300]};
const real=(p,x)=>+(x*(p.scale||1)).toFixed(4);
function ringScale(d,w,t){
  // De 120 mm a 1 m crece de 1 a 25, sin dejar el ancho reducido por debajo de 14 ni la pared de 1,2.
  return Math.max(1,Math.min(1+Math.max(0,d-120)*24/880,w/14,t/1.2));
}
// Tope de ancho y pared para un diámetro: el Sol no llega más allá de dos diámetros
// y la pared tiene que dejar hueco para leer.
const ringMost=(key,d)=>key==='w'?Math.min(2000,Math.max(40,2*d)):Math.min(300,Math.max(5,.35*d));
// Cambia una medida real y vuelve a repartir la escala. Abertura, espesor óptico y juego la siguen.
function resizeRing(p,key,value){
  const size={d:real(p,p.d),w:real(p,p.w),t:real(p,p.t),[key]:value};
  // El de pedestal guarda sus proporciones: con el diámetro cambian el ancho y la pared.
  if(onPedestal(p)&&key==='d')Object.assign(size,pedestalSize(p,value));
  for(const k of ['w','t'])size[k]=Math.min(size[k],ringMost(k,size.d));
  const scale=+ringScale(size.d,size.w,size.t).toFixed(6);
  p.scale=scale;
  for(const k of ['d','w','t'])p[k]=+(size[k]/scale).toFixed(6);
}
// Radio exterior del avellanado de 60° y alargamiento axial de la ranura.
const funnelMouth=(p,depth)=>p.ap*.5+Math.sqrt(3)*(p.gnomon==='cónico'?depth:Math.max(0,depth-p.g));
const slotReach=p=>p.shape==='ranura'?.7*p.ap:0;
function ringGeometry(p){
  if(onPedestal(p))return pedestalGeometry(p);
  const outer=p.d/2,inner=outer-p.t,dual=p.mode==='movil2',mobile=p.mode!=='fijo';
  const bandWall=Math.min(p.g,.42*p.t),gap=Math.min(p.clearance,.18*p.t);
  const optical=mobile?outer-.04-bandWall:inner,track=optical-gap;
  const axialGap=Math.min(.09,.006*p.w);
  // En el doble cada collar mide lo que pide su agujero, con 0,225 mm de borde.
  // El resto se reparte en tres aros iguales. Con menos de 3,8 mm por aro no hay aro central.
  let collar=p.w*(dual?.20:.32),separator=0;
  if(dual&&p.collars!=='juntos'){
    const fitted=2*(funnelMouth(p,bandWall)+slotReach(p)+.225+axialGap),steel=(p.w-2*fitted)/3;
    if(p.collars==='medida'){
      // Con el ancho a mano, los aros extremos se reparten el resto y conservan al menos 3 mm para el colgante.
      // A mano, el central baja hasta 2 mm.
      const least=2/(p.scale||1),most=p.w-2*fitted-6;
      if(most>=least){collar=fitted;separator=Math.max(least,Math.min(most,p.middle))}
    }else if(steel>=3.8){collar=fitted;separator=steel}
  }
  const span=dual?2*collar+separator:collar,halfBand=collar*.5-axialGap;
  const center=dual?(collar+separator)*.5:0;
  // Si no se elige otra cosa, los meses van a los dos lados con aro central y a uno sin él.
  // «En los extremos» también son dos lados: el aro central solo lleva las líneas que los unen.
  const bothSides=dual&&(p.months==='dos'||p.months==='extremos'||p.months!=='uno'&&separator>0);
  const apart=bothSides&&separator>0&&p.months==='extremos';
  return {outer,inner,optical,track,bandWall,gap,span,separator,bothSides,apart,center,halfBand,axialGap,
    // En el doble los tres aros de acero apoyan en el mismo diámetro y tienen el mismo grosor.
    seat:dual?track:track-Math.min(.28,(track-inner)*.38),notch:Math.min(1.45,p.w*.09),
    windowHalf:halfBand-.10};
}
// Margen del aro central a medida, en milímetros reducidos. Vacío si no cabe.
function middleRange(p){
  const g=ringGeometry({...p,collars:'medida',middle:1e9});
  return g.separator?[2/(p.scale||1),g.separator]:null;
}
// Despiece del doble: cuánto sale cada pieza para que el hueco entre vecinas sea siempre el mismo.
// Hacia +Z salen el aro central, el collar A y el aro A. Hacia -Z, el collar B y el aro B.
function ringSpread(p){
  const g=ringGeometry(p),gap=.42*p.d,half=p.w/2;
  const beyond=edge=>{
    const collar=edge+gap+g.halfBand-g.center,end=edge+gap+2*g.halfBand+gap-g.span/2;
    return {collar,end,edge:end+half};
  };
  const middle=g.separator?half+gap+g.separator/2:0;
  const a=beyond(g.separator?middle+g.separator/2:half),b=beyond(half);
  return {gap,middle:g.separator?middle:a.end,collarA:a.collar,ringA:a.end,collarB:b.collar,ringB:b.end,
    length:a.edge+b.edge,shift:(a.edge-b.edge)/2};
}
// Chaveta del doble: una sola, de cara a cara, abajo y frente al colgante.
// deep entra en el cuerpo y high sobresale para encajar en los aros de acero, hasta medio collar.
// Bajo los collares queda rebajada para que giren. Al meterla cruza cada collar por una ranura interior.
function ringKey(p){
  const g=ringGeometry(p),deep=Math.min(.5,.4*(g.track-g.inner)),high=g.gap+.5*g.bandWall-.05;
  return {deep,high,width:Math.max(1,Math.min(2,p.d/30)),length:p.w,height:deep+high};
}
// Giro de esa ranura respecto al agujero. Queda arriba a mitad de año, lejos de la chaveta en cualquier fecha.
function collarSlot(p,face){
  const turn=90-sunringWindow(p,face).center;
  return face==='B'?Math.min(-25,turn):Math.max(25,turn);
}
function sunlightEngraving(p){
  const g=ringGeometry(p),depth=p.mode==='fijo'?p.t:g.bandWall;
  const mouth=funnelMouth(p,depth),base=p.ap*.5;
  // En un collar estrecho el avellanado se achata solo a lo ancho, dejando 0,12 mm de borde.
  // A lo largo del collar conserva los 60°, que son los que dejan pasar el Sol bajo.
  const flat=p.mode==='fijo'||mouth<=base?1:Math.max(0,Math.min(1,(g.halfBand-.12-slotReach(p)-base)/(mouth-base)));
  return {mouth,flat,mouthZ:base+flat*(mouth-base),start:mouth+.15,end:Math.max(mouth+.28,p.mode==='fijo'?.40*p.w:g.halfBand-.10)};
}

// Gráfica interior. Cada cara lee en su mitad del doble y en todo el ancho de los demás.
// La cifra de cada hora va en los extremos de su línea: el resto del ancho es para la gráfica.
function readingBand(p){
  const dual=p.mode==='movil2',band=dual?p.w/2:p.w,digit=Math.min(1.38,band*(dual?.095:.08));
  return {center:dual?p.w/4:0,band,digit,most:band/2-1.66*digit-.2,least:p.mode==='fijo'?.32*p.w:dual?.125*p.w:.25*p.w};
}
// Encuadre: radio que envuelve lo que se ve y distancia de la cámara en perspectiva.
// A 3,2 radios, lo más cercano se ve como mucho 1,9 veces mayor que lo más lejano.
function ringView(p,gap,near){
  const dual=p.mode==='movil2',half=!gap?p.w/2:dual?ringSpread(p).length/2:1.5*gap+p.w/2;
  const above=pendant(p).top-p.d/2,top=p.d/2+(above?above+gap:0);
  const radius=Math.hypot(half,top);
  // Marco: de ancho y de alto. Un anillo largo o un despiece largo piden más que el diámetro.
  const pieces=p.d*1.37+p.w*.24+.9*above;
  let wide,tall;
  if(gap&&dual){wide=Math.max(pieces+2*half-p.w,2.24*half+.5*p.d);tall=pieces+(above?2*gap:0)}
  else wide=tall=Math.max(pieces+gap*2.45,2*radius*(near?1.08:1));
  // En perspectiva lo cercano crece y necesita aire.
  const air=near?1.05:1;
  return {radius,distance:3.2*radius,far:Math.max(2*p.d,1.1*radius),wide:wide*air,tall:tall*air};
}
// Colgantes. «muescas» y «asa» usan las muescas en U; «pomo» y «fronton» van sobre dos patas; «marca» no cuelga.
const pendantKinds=['muescas','asa','pomo','fronton','marca'];
const hasNotches=p=>p.hook==='muescas'||p.hook==='asa';
// Piezas sueltas de cada colgante, con su nombre en OpenSCAD.
const pendantParts=p=>({asa:['colgante'],pomo:['colgante','pomo','remache'],fronton:['colgante','argolla']})[p.hook]||[];
const hasLegs=p=>p.hook==='pomo'||p.hook==='fronton';
// Cuánto se aparta el centro de gravedad del eje, hacia un lado. El vaciado del cuerpo o el avellanado
// quitan peso de uno de ellos: para que lo alto quede arriba, el punto de cuelgue se aparta lo mismo.
function balance(p){
  const g=ringGeometry(p),rad=Math.PI/180;
  let volume=Math.PI*(g.outer**2-g.inner**2)*p.w,moment=0;
  if(p.mode==='fijo'){
    const m=funnelMouth(p,p.t),a=p.ap/2,v=Math.PI/3*(m*m+m*a+a*a)*p.t;
    volume-=v;moment-=v*(g.outer-p.t/3)*Math.cos(p.angle*rad);
  }else{
    volume-=Math.PI*(g.optical**2-g.track**2)*g.span;
    for(const face of p.mode==='movil2'?['A','B']:['A']){
      const win=sunringWindow(p,face),half=win.half*rad,wide=2*g.windowHalf;
      volume-=half*(g.track**2-g.inner**2)*wide;
      moment-=(g.track**3-g.inner**3)/3*wide*2*Math.sin(half)*Math.cos(win.center*rad);
    }
  }
  return moment/volume;
}
// Punto de una curva de Bézier cuadrática.
const curve=(a,b,c,t)=>a.map((v,i)=>(1-t)**2*v+2*t*(1-t)*b[i]+t*t*c[i]);
// Medidas del colgante, en milímetros reducidos. u es su módulo: crece con el anillo sin comérselo.
// Las alturas se cuentan desde el eje del anillo y shift lo lleva a la vertical del centro de gravedad.
function pendant(p){
  const g=ringGeometry(p),u=Math.min(p.w/14,p.d/20),R=g.outer,foot=(p.w+g.span)/4,lip=(p.w-g.span)/2;
  const wire=Math.min(.52*u,.45*g.notch),pin=.42*u;
  const shape={kind:p.hook,u,foot,wire,pin,pocket:pin+.035,shoe:Math.min(1.35*u,lip/2-.1),
    // Las patas entran casi tres cuartos de pared: cruzan el retenedor y lo sujetan al cuerpo.
    depth:Math.min(.7*p.t,2.6*u),shift:p.hook==='marca'?0:balance(p),
    mark:{depth:Math.min(.75*u,.4*p.t),length:2.3*u},top:R};
  if(p.hook==='asa'){
    // Fuera del centro la pared cae: las puntas bajan lo justo para no rozarla.
    const under=g.inner-Math.sqrt(g.inner**2-(Math.abs(shape.shift)+1.2*wire)**2)+.02*u;
    shape.under=shape.depth=under;
    const z=p.w/2-1.42*g.notch+wire+.12*u,eye=R+6.55*u;
    shape.eye=eye;shape.top=eye+1.15*u+wire;shape.reach=z;
    // Tramos [extremo, tirador, extremo, radio, radio] en el plano (z,y), para +z. El otro lado es su espejo.
    shape.wires=[[[z-1.7*u,g.inner-wire-under],[z,g.inner-wire-under-.1*u],[z,g.inner+.35*u],.92*wire,wire],
      [[z,g.inner+.35*u],[z,R+.4*u],[z+.1*u,R+u],wire,wire],
      [[z+.1*u,R+u],[z+.35*u,R+3.1*u],[z-2.4*u,R+3.5*u],wire,.9*wire],
      [[z-2.4*u,R+3.5*u],[.9*u,R+3.9*u],[.62*u,eye-.97*u],.9*wire,.8*wire]];
  }
  if(p.hook==='pomo'){shape.bridge=[[foot+.3*u,R-.1*u],[.62*foot,R+2.1*u],[0,R+2.05*u]];shape.top=R+7.9*u}
  if(p.hook==='fronton'){shape.height=5*u;shape.top=R+8.95*u}
  return shape;
}
// Media anchura del frontón a cada altura: cae recto en las zapatas y sube fino hasta la corona.
function pedimentHalf(h,k){
  const f=h.foot+.35*h.u;
  return k<.42?f*(.5+.5*Math.sqrt(Math.max(0,1-(k/.42)**2))):f*.5+(.5*h.u-f*.5)*Math.sin(Math.PI/2*(k-.42)/.58);
}
