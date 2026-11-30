// Shared dimensions in millimetres. d and t describe the finished envelope.
function ringGeometry(p){
  const outer=p.d/2,inner=outer-p.t,dual=p.mode==='movil2',mobile=p.mode!=='fijo';
  const bandWall=Math.min(p.g,.42*p.t),gap=Math.min(p.clearance,.18*p.t);
  const optical=mobile?outer-.04-bandWall:inner,track=optical-gap;
  const span=p.w*(dual?.40:.32),axialGap=Math.min(.09,.006*p.w);
  const halfBand=(span/(dual?2:1))*.5-axialGap;
  const center=dual?span*.25:0;
  return {outer,inner,optical,track,bandWall,gap,span,center,halfBand,axialGap,
    seat:track-Math.min(.28,(track-inner)*.38),notch:Math.min(1.05,p.w*.072),
    windowHalf:Math.min(halfBand-.10,Math.max(.48,p.ap*(p.shape==='ranura'?1.25:.65)+.22))};
}
function sunlightEngraving(p){
  const g=ringGeometry(p),depth=p.mode==='fijo'?p.t:g.bandWall;
  const mouth=p.ap*.5+Math.sqrt(3)*(p.gnomon==='cónico'?depth:Math.max(0,depth-p.g));
  return {mouth,start:mouth+.15,end:Math.max(mouth+.28,p.mode==='fijo'?.40*p.w:g.halfBand-.10)};
}
