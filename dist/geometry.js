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
  const top=p.hook==='muescas'?p.d/2:Math.max(...suspension(p).points.map(q=>q[1]))+gap;
  const radius=Math.hypot(half,top);
  // Marco: de ancho y de alto. Un anillo largo o un despiece largo piden más que el diámetro.
  const pieces=p.d*1.37+p.w*(p.hook==='muescas'?.24:.48);
  let wide,tall;
  if(gap&&dual){wide=Math.max(pieces+2*half-p.w,2.24*half+.5*p.d);tall=pieces+(p.hook==='muescas'?0:2*gap)}
  else wide=tall=Math.max(pieces+gap*2.45,2*radius*(near?1.08:1));
  // En perspectiva lo cercano crece y necesita aire.
  const air=near?1.05:1;
  return {radius,distance:3.2*radius,far:Math.max(2*p.d,1.1*radius),wide:wide*air,tall:tall*air};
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
