// Shared dimensions in millimetres. d and t describe the finished envelope.
function ringGeometry(p){
  const outer=p.d/2,inner=outer-p.t,dual=p.mode==='movil2',mobile=p.mode!=='fijo';
  const bandWall=Math.min(p.g,.42*p.t),gap=Math.min(p.clearance,.18*p.t);
  const optical=mobile?outer-.04-bandWall:inner,track=optical-gap;
  const span=p.w*(dual?.40:.32),axialGap=Math.min(.09,.006*p.w);
  const halfBand=(span/(dual?2:1))*.5-axialGap;
  const center=dual?span*.25:0;
  return {outer,inner,optical,track,bandWall,gap,span,center,halfBand,axialGap,
    seat:track-Math.min(.28,(track-inner)*.38),notch:Math.min(1.45,p.w*.09),
    windowHalf:halfBand-.10};
}
function sunlightEngraving(p){
  const g=ringGeometry(p),depth=p.mode==='fijo'?p.t:g.bandWall;
  const mouth=p.ap*.5+Math.sqrt(3)*(p.gnomon==='cónico'?depth:Math.max(0,depth-p.g));
  return {mouth,start:mouth+.15,end:Math.max(mouth+.28,p.mode==='fijo'?.40*p.w:g.halfBand-.10)};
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
