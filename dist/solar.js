/* SunRing: geometry in millimetres, angles counterclockwise from +X. */
(() => {
  'use strict';
  const rad = Math.PI / 180;
  const mod = (v, n) => (v % n + n) % n;
  const starts = [0,31,59,90,120,151,181,212,243,273,304,334];
  // Series cortas del Astronomical Almanac, las mismas de SunEngine. SunRing no
  // pide año: 2026 queda en mitad del ciclo de bisiestos y reparte el desfase.
  function season(start) {
    const n = Date.UTC(2026,0,1+start+14,12)/864e5-10957.5, r = v => v*rad;
    const mean = 280.46+0.9856474*n, g = r(357.528+0.9856003*n), tilt = r(23.439-4e-7*n);
    const lon = r(mean+1.915*Math.sin(g)+0.02*Math.sin(2*g));
    const ascension = Math.atan2(Math.cos(tilt)*Math.sin(lon),Math.cos(lon))/rad;
    return {dec:Math.asin(Math.sin(tilt)*Math.sin(lon)), eot:4*(mod(mean-ascension+180,360)-180)};
  }
  const seasons=starts.map(season);
  const monthDays=m=>(starts[m]??365)-starts[m-1];
  window.sunringDays=monthDays;
  const dateIndex=(m,d)=>m+(d-15)/monthDays(d<15?(m===1?12:m-1):m);
  window.sunringDate=dateIndex;
  function ordinal(m){
    m=1+mod(m-1,12);
    const i=Math.floor(m)-1;
    return mod(starts[i]+14+(m-i-1)*monthDays(i+1),365);
  }
  function seasonAt(m){
    if(Number.isInteger(m)&&m>=1&&m<=12)return seasons[m-1];
    return season(ordinal(m)-14);
  }
  window.siteFor=(p,face)=>p.mode==='movil2'&&face==='B'&&Number.isFinite(p.latB)?
    {...p,lat:p.latB,lon:p.lonB,place:p.placeB,elev:p.elevB}:p;
  window.minuteCorrection=(lon,m,d)=>-4*lon-season(starts[m-1]+d-15).eot;
  function angle(p,m,face) {
    p=siteFor(p,face);
    if (p.mode === 'fijo') return +p.angle;
    const a = calibratedAngle(p,seasonAt(m).dec);
    return p.mode === 'movil2' && face === 'B' ? 180-a : a;
  }
  window.sunringAngle=(p,m,face)=>angle(p,dateIndex(m,Math.min(p.day||15,monthDays(m))),face);
  const axialFraction=delta=>Math.max(-1,Math.min(1,Math.sin(delta)/Math.sin(23.44*rad)));
  function readingZ(p,delta,face){
    const dual=p.mode==='movil2',sense=face==='B'?-1:1;
    return sense*((dual?p.w*.25:0)-axialFraction(delta)*p.w*(dual?.125:.25));
  }
  const angleCache=new Map(),unreachable=new Set();
  const calibrationKey=(p,delta)=>[p.d,p.t,p.g,p.clearance,p.w,p.mode,p.lat,p.angle,ringGeometry(p).center,delta].join("/");
  function calibratedAngle(p,delta){
    const key=calibrationKey(p,delta);
    if(angleCache.has(key))return angleCache.get(key);
    const {inner, optical,center}=ringGeometry(p),a0=p.angle*rad;
    const noon=(90-Math.abs(p.lat))*rad;
    const projection=optical*Math.cos(a0-noon);
    const chord=projection+Math.sqrt(Math.max(0,inner**2-optical**2+projection**2));
    const beta=Math.atan2(optical*Math.sin(a0)-chord*Math.sin(noon),optical*Math.cos(a0)-chord*Math.cos(noon));
    const goal=Math.sin((90-Math.abs(p.lat-delta/rad))*rad),dz=readingZ(p,delta,'A')-center;
    const error=a=>(optical*Math.sin(a*rad)-inner*Math.sin(beta))/Math.hypot(optical*Math.cos(a*rad)-inner*Math.cos(beta),optical*Math.sin(a*rad)-inner*Math.sin(beta),dz)-goal;
    let best=p.angle,min=Infinity;
    const expected=p.angle+2*(p.lat<0?-1:1)*delta/rad;
    for(let a=-89;a<=179;a+=1){
      if(optical*Math.cos(a*rad)<inner*Math.cos(beta))continue;
      const score=Math.abs(error(a))+.00000001*Math.abs(a-expected);
      if(score<min){best=a;min=score}
      if(error(a)*error(a+1)>0)continue;
      let l=a,h=a+1;
      for(let j=0;j<24;j++){const mid=(l+h)/2;if(error(l)*error(mid)<=0)h=mid;else l=mid}
      const root=(l+h)/2,scoreRoot=1e-8*Math.abs(root-expected);
      if(scoreRoot<min){best=root;min=scoreRoot}
    }
    if(angleCache.size>5000){angleCache.clear();unreachable.clear()}
    if(Math.abs(error(best))>1e-6)unreachable.add(key);
    angleCache.set(key,best);return best;
  }
  const envelopes=new Map();
  window.sunringWindow=(p,face='A')=>{
    const loc=siteFor(p,face),geo=ringGeometry(p),key=[p.mode,geo.center,p.d,p.t,p.g,p.clearance,p.w,loc.lat,p.angle,p.ap,face].join('/');
    if(envelopes.has(key))return envelopes.get(key);
    let lo=Infinity,hi=-Infinity,jump=0,last;
    for(let i=0;i<365;i++){
      const a=angle(p,fromOrdinal(i),face);
      if(i)jump=Math.max(jump,Math.abs(a-last));
      lo=Math.min(lo,a);hi=Math.max(hi,a);last=a;
    }
    const margin=Math.acos(geo.inner/geo.optical)/rad+Math.asin((p.ap/2+.1)/geo.inner)/rad;
    const value={center:(lo+hi)/2,half:Math.min(175,(hi-lo)/2+margin),lo,hi,jump};
    if(envelopes.size>32)envelopes.clear();
    envelopes.set(key,value);return value;
  };
  window.sunringSweep=p=>sunringWindow(p).half;
  function fromOrdinal(i){const m=starts.filter(n=>n<=i).length;return dateIndex(m,i-starts[m-1]+1)}
  window.dayNumber=p=>starts[p.month-1]+p.day;
  window.dayParts=n=>{const month=starts.filter(i=>i<n).length;return {month,day:n-starts[month-1]}};
  window.dayRay=(p,n)=>ray(p,fromOrdinal(n-1),p.hour,p.face,true);
  function ray(p,m,hour,face,manual=false) {
    const two = p.mode === 'movil2', b = two && face === 'B';
    const geo=ringGeometry(p),ri=geo.inner,rg=geo.optical;
    const a = angle(p,m,face)+(manual&&p.mode!=='fijo'?(b?p.trimB:p.trimA):0), ar = a*rad, z = two ? (b?-1:1)*geo.center : 0;
    const latitude = siteFor(p,face).lat*rad, delta = seasonAt(m).dec;
    const altitude = Math.asin(Math.max(-1,Math.min(1, Math.sin(latitude)*Math.sin(delta) +
      Math.cos(latitude)*Math.cos(delta)*Math.cos((hour-12)*15*rad))));
    const alt = altitude/rad, sunAngle = b ? Math.PI-altitude : altitude;
    const nx = Math.cos(ar), ny = Math.sin(ar);
    const sy=Math.sin(sunAngle),horizontal=Math.cos(sunAngle);
    // Two calendar scales share the wall between the December and June solstices.
    const phase=mod(ordinal(m)-354,365);
    const seasonal=phase<=182?phase/182:(365-phase)/183;
    const targetZ=p.mode==='fijo'?p.w*.64*(seasonal-.5):readingZ(p,delta,face);
    // Yaw the suspended ring around vertical until the spot reaches the month row.
    const axial=Math.abs(targetZ-z);
    function chord(yaw){
      const sx=horizontal*Math.cos(yaw),sz=Math.abs(horizontal)*Math.sin(yaw);
      const plane=sx*sx+sy*sy,dot=nx*sx+ny*sy;
      const disc=(rg*dot)**2-plane*(rg*rg-ri*ri);
      if(dot<=0||disc<=0||plane<1e-10)return null;
      const length=(rg*dot+Math.sqrt(disc))/plane;
      return {length,near:(rg*dot-Math.sqrt(disc))/plane,sx,sz,dot,dz:length*sz};
    }
    let solution=chord(0),lo=0,hi=0;
    if(solution&&axial>1e-8){
      let found=false;
      for(let i=1;i<=60;i++){hi=i*Math.PI/120;const candidate=chord(hi);
        if(candidate&&candidate.dz>=axial){found=true;break}lo=hi;
      }
      if(found){for(let i=0;i<27;i++){const mid=(lo+hi)/2,c=chord(mid);if(c&&c.dz>=axial)hi=mid;else lo=mid}solution=chord(hi)}
      else solution=null;
    }
    const {sx=0,sz=0,dot=0,length=0}=solution||{};
    const incline=Math.sqrt(Math.max(0,1-dot*dot))/Math.max(1e-9,dot);
    const thickness = p.mode === 'fijo' ? Math.min(p.g,p.t) : geo.bandWall;
    const slope = p.gnomon === 'cónico' ? Math.sqrt(3) : 0;
    // El avellanado achatado de un collar estrecho recorta antes el rayo a lo ancho.
    const axialIncline=sz/Math.max(1e-9,dot),axialSlope=slope*sunlightEngraving(p).flat;
    const shift = Math.max(0,incline-slope,axialIncline-axialSlope)*thickness;
    let reason = '';
    if (alt <= 0) reason = 'Sol bajo el horizonte';
    else if(p.mode!=='fijo'&&unreachable.has(calibrationKey(siteFor(p,face),delta)))reason='Sin calibración de mediodía para esta fecha y latitud';
    else if (!solution) reason = 'El rayo no alcanza la banda del mes';
    else if (shift > p.ap/2) reason = 'Rayo central recortado por el diafragma';
    if (!reason && p.mode==='fijo' && Math.max(0,incline-Math.sqrt(3))*(p.t-thickness)+shift>p.ap/2)
      reason = 'Rayo central recortado por el cuerpo';
    let hit = reason ? null : mod(Math.atan2(rg*ny-length*sy,rg*nx-length*sx)/rad,360);
    if(hit!==null && p.mode!=='fijo') {
      const {center:windowCenter,half}=sunringWindow(p,face);
      const opposite=two?sunringWindow(p,b?'A':'B'):null;
      const near=solution.near;
      const entry=Math.atan2(rg*ny-near*sy,rg*nx-near*sx)/rad;
      if(Math.abs((targetZ-z)*near/length)>geo.windowHalf || Math.abs(mod(entry-windowCenter+180,360)-180)>half){
        reason='Rayo central recortado por la ventana de entrada';hit=null;
      }else if((Math.abs(targetZ-z)<geo.windowHalf && Math.abs(mod(hit-windowCenter+180,360)-180)<=half) ||
        (two && Math.abs(targetZ+z)<geo.windowHalf && Math.abs(mod(hit-opposite.center+180,360)-180)<=opposite.half)) {
        reason='El impacto cae en la ventana del cuerpo';hit=null;
      }
    }
    const yaw=solution?Math.sign(targetZ-z)*hi/rad:null;
    // turn: el mismo giro visto por la cámara. En la cara B el Sol llega por el otro lado y cambia de signo.
    return {yaw,turn:b?-yaw:yaw,alt,angle:a,rg,ri,z,targetZ,hit,length,valid:!reason,reason};
  }
  // Precisión de lectura, en minutos: medio borde borroso del Sol y un cuarto de
  // milímetro de vista, entre lo que avanza el punto de luz por minuto. No cuenta la fabricación.
  // Cerca del mediodía el Sol casi no sube, el punto se frena y la duda crece.
  function doubt(p,m,hour,face,manual){
    const now=ray(p,m,hour,face,manual);
    if(!now.valid)return null;
    // Si un lado se queda sin luz, basta con el otro.
    const side=[-1,1].map(i=>({h:hour+i/12,r:ray(p,m,hour+i/12,face,manual)})).filter(o=>o.r.valid);
    if(!side.length)return null;
    const a=side[0],b=side[1]||{h:hour,r:now};
    const turn=Math.abs(mod(a.r.hit-b.r.hit+180,360)-180)*rad*real(p,now.ri),pace=turn/(Math.abs(a.h-b.h)*60);
    // A las 12 el punto se da la vuelta: el avance medido es cero y no hay hora que leer.
    return pace>1e-4?Math.min(60,Math.hypot(.0093*real(p,now.length)/2,.25)/pace):60;
  }
  window.sunringPrecision=p=>doubt(p,dateIndex(p.month,p.day||15),p.hour,p.face,true);
  let typicalKey='',typical=null;
  // Mediana del año, cada media hora del día 15 de cada mes.
  window.sunringTypical=p=>{
    const place=siteFor(p,p.face),key=[p.mode,p.scale,p.d,p.t,p.w,p.middle,p.g,p.clearance,p.angle,p.ap,p.gnomon,p.collars,p.months,p.face,place.lat].join('/');
    if(key===typicalKey)return typical;
    const all=[];
    for(let m=1;m<=12;m++)for(let h=4;h<=20;h+=.5){const e=doubt(p,m,h,p.face,false);if(e!==null)all.push(e)}
    all.sort((a,b)=>a-b);typicalKey=key;
    return typical=all.length?all[all.length>>1]:null;
  };
  let lastKey='',lastPattern;
  window.solar = function(p) {
    const key=JSON.stringify([p.d,p.w,p.t,p.mode,p.angle,p.offset,p.lat,p.lon,p.place,p.latB,p.lonB,p.placeB,p.shape,p.g,p.clearance,p.gnomon,p.ap,p.hook,p.flourish,p.months,p.collars,p.middle,p.scale]);
    if(key!==lastKey){lastPattern=ringEngravings(p,ray,angle);lastKey=key;}
    const date=dateIndex(p.month,p.day||15),season=seasonAt(date),spot=ray(p,date,p.hour,p.face,true);
    const preview=ringDatePreview(p,spot,lastPattern);
    return {...lastPattern,...preview,...spot,dec:season.dec/rad,eot:season.eot,
      utc:mod(p.hour-(4*siteFor(p,p.face).lon+season.eot)/60,24)};
  };
})();
