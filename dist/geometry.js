// Shared dimensions in millimetres. d and t describe the finished envelope.
// Radio exterior del avellanado de 60° y alargamiento axial de la ranura.
const funnelMouth=(p,depth)=>p.ap*.5+Math.sqrt(3)*(p.gnomon==='cónico'?depth:Math.max(0,depth-p.g));
const slotReach=p=>p.shape==='ranura'?.7*p.ap:0;
function ringGeometry(p){
  const outer=p.d/2,inner=outer-p.t,dual=p.mode==='movil2',mobile=p.mode!=='fijo';
  const bandWall=Math.min(p.g,.42*p.t),gap=Math.min(p.clearance,.18*p.t);
  const optical=mobile?outer-.04-bandWall:inner,track=optical-gap;
  const axialGap=Math.min(.09,.006*p.w);
  // En el doble cada collar mide lo que pide su agujero, con 0,225 mm de borde.
  // El resto se reparte en tres aros iguales. Con menos de 3,8 mm por aro no hay aro central.
  let collar=p.w*(dual?.20:.32),separator=0;
  if(dual){
    const fitted=2*(funnelMouth(p,bandWall)+slotReach(p)+.225+axialGap),steel=(p.w-2*fitted)/3;
    if(steel>=3.8){collar=fitted;separator=steel}
  }
  const span=dual?2*collar+separator:collar,halfBand=collar*.5-axialGap;
  const center=dual?(collar+separator)*.5:0;
  return {outer,inner,optical,track,bandWall,gap,span,separator,center,halfBand,axialGap,
    seat:track-Math.min(.28,(track-inner)*.38),notch:Math.min(1.45,p.w*.09),
    windowHalf:halfBand-.10};
}
// Chavetas del doble: una por aro de acero, todas iguales, abajo y frente al colgante.
// deep entra en el cuerpo y high en el aro. El ajuste deja 0,03 mm por lado y 0,05 mm encima.
function ringKeys(p){
  const g=ringGeometry(p),steel=(p.w-g.span)/2;
  const deep=Math.min(.5,.4*(g.seat-g.inner)),high=Math.min(.35,.5*(g.outer-g.track-.06));
  const width=Math.max(1,Math.min(2,p.d/30)),length=Math.min(6,steel*.5);
  return {deep,high,width,length,height:deep+.06+high-.05,z:g.span/2+.4+length/2};
}
function sunlightEngraving(p){
  const g=ringGeometry(p),depth=p.mode==='fijo'?p.t:g.bandWall;
  const mouth=funnelMouth(p,depth),base=p.ap*.5;
  // En un collar estrecho el avellanado se achata solo a lo ancho, dejando 0,12 mm de borde.
  // A lo largo del collar conserva los 60°, que son los que dejan pasar el Sol bajo.
  const flat=p.mode==='fijo'||mouth<=base?1:Math.max(0,Math.min(1,(g.halfBand-.12-slotReach(p)-base)/(mouth-base)));
  return {mouth,flat,mouthZ:base+flat*(mouth-base),start:mouth+.15,end:Math.max(mouth+.28,p.mode==='fijo'?.40*p.w:g.halfBand-.10)};
}

function suspension(p){
  const g=ringGeometry(p),r=Math.min(.85,p.w*.052),a=(p.w+g.span)*.25;
  const y=g.outer+.15,h=p.hook==='oval'?a*1.35:a*.85;
  const points=Array.from({length:13},(_,i)=>{
    const t=Math.PI*i/12;
    return p.hook==='triangular'?[a*(1-i/6),y+h*(1-Math.abs(1-i/6))]:[a*Math.cos(t),y+h*Math.sin(t)];
  });
  const depth=Math.min(.48,(p.mode==='fijo'?p.t:g.outer-g.seat-.06)*.57);
  return {r,points,depth,pin:r*.58,pocket:r*.58+.035};
}
