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
  window.sunringSeason=seasonAt;
  window.sunringOrdinal=ordinal;
  window.siteFor=(p,face)=>p.mode==='movil2'&&face==='B'&&Number.isFinite(p.latB)?
    {...p,lat:p.latB,lon:p.lonB,place:p.placeB,elev:p.elevB}:p;
  window.minuteCorrection=(lon,m,d)=>-4*lon-season(starts[m-1]+d-15).eot;
  function angle(p,m,face) {
    const whole=p;
    if(onPedestal(p))return 90;
    p=siteFor(p,face);
    if (p.mode === 'fijo') return +p.angle;
    const a = calibratedAngle(p,seasonAt(m).dec,Math.abs(readingZ(whole,m,'A')-ringGeometry(p).center));
    return p.mode === 'movil2' && face === 'B' ? 180-a : a;
  }
  window.sunringAngle=(p,m,face)=>angle(p,dateIndex(m,Math.min(p.day||15,monthDays(m))),face);
  const axialFraction=delta=>Math.max(-1,Math.min(1,Math.sin(delta)/Math.sin(23.44*rad)));
  // Fila en la que cae el punto de luz. Se elige girando el anillo, así que puede ser cualquiera.
  // Ida y vuelta: diciembre y junio en los extremos y dos fechas por fila. Seguidos: una fila por día, de enero a diciembre.
  let trial=null;
  function readingZ(p,m,face){
    const {half,straight}=trial||sunringRows(p),{center}=readingBand(p),sense=face==='B'?-1:1,day=ordinal(m);
    if(straight)return sense*(center+half*(1-2*(day+.5)/365));
    if(p.mode!=='fijo')return sense*(center-half*axialFraction(seasonAt(m).dec));
    const phase=mod(day-354,365),seasonal=phase<=182?phase/182:(365-phase)/183;
    return half*(2*seasonal-1);
  }
  // La gráfica más ancha que no pierde ninguna lectura respecto a la estrecha.
  const rowsCache=new Map();
  window.sunringRows=p=>{
    if(onPedestal(p))return {half:p.w/2,straight:false};
    const key=[p.mode,p.d,p.t,p.w,p.g,p.clearance,p.angle,p.ap,p.shape,p.gnomon,p.collars,p.middle,p.scale,p.lat,p.latB,p.order].join('/');
    if(rowsCache.has(key))return rowsCache.get(key);
    const {most,least,band}=readingBand(p),faces=p.mode==='movil2'?['A','B']:['A'];
    // El día 15 de cada mes y los dos solsticios, donde el Sol llega más alto y más bajo.
    const dates=[...Array(12).keys()].map(i=>i+1).concat(dateIndex(6,21),dateIndex(12,21));
    // Doce rótulos seguidos con letra de 0,6 mm piden 5,95 mm a cada lado del centro.
    const straightFor=half=>p.order==='seguidos'||p.order!=='doblados'&&half>=5.95;
    const count=(half,straight,sun=false)=>{
      trial={half,straight};let n=0;
      for(const face of faces)for(const m of dates)for(let h=4;h<=20;h+=.25){const r=ray(p,m,h,face);n+=sun?r.alt>0:r.valid}
      trial=null;return n;
    };
    // Si la estrecha ya las tenía todas, no se pierde ni una. Si no, se admite un 0,4 % menos.
    const low=Math.min(least,most),now=count(low,false),goal=now<count(low,false,true)?now*.996:now;
    let rows=null;
    for(let i=0;i<10&&!rows;i++){
      const half=most-(most-low)*i/10,straight=straightFor(half);
      if(count(half,straight)>=goal)rows={half,straight};
    }
    rows=rows||{half:low,straight:straightFor(low)};
    if(rowsCache.size>64)rowsCache.clear();
    rowsCache.set(key,rows);return rows;
  };
  const angleCache=new Map(),unreachable=new Set();
  const calibrationKey=(p,delta,dz)=>[p.d,p.t,p.g,p.clearance,p.w,p.mode,p.lat,p.angle,ringGeometry(p).center,delta,dz].join("/");
  function calibratedAngle(p,delta,dz){
    const key=calibrationKey(p,delta,dz);
    if(angleCache.has(key))return angleCache.get(key);
    const {inner, optical}=ringGeometry(p),a0=p.angle*rad;
    const noon=(90-Math.abs(p.lat))*rad;
    const projection=optical*Math.cos(a0-noon);
    const chord=projection+Math.sqrt(Math.max(0,inner**2-optical**2+projection**2));
    const beta=Math.atan2(optical*Math.sin(a0)-chord*Math.sin(noon),optical*Math.cos(a0)-chord*Math.cos(noon));
    const goal=Math.sin((90-Math.abs(p.lat-delta/rad))*rad);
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
    if(onPedestal(p))return {center:90,half:0,lo:90,hi:90,jump:0};
    const loc=siteFor(p,face),geo=ringGeometry(p),rows=trial||sunringRows(p),key=[p.mode,geo.center,p.d,p.t,p.g,p.clearance,p.w,loc.lat,p.angle,p.ap,face,rows.half,rows.straight].join('/');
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
  window.sunringFromOrdinal=fromOrdinal;
  window.dayNumber=p=>starts[p.month-1]+p.day;
  window.dayParts=n=>{const month=starts.filter(i=>i<n).length;return {month,day:n-starts[month-1]}};
  window.dayRay=(p,n)=>ray(p,fromOrdinal(n-1),p.hour,p.face,true);
  function ray(p,m,hour,face,manual=false) {
    if(onPedestal(p))return pedestalRay(p,m,hour);
    const two = p.mode === 'movil2', b = two && face === 'B';
    const geo=ringGeometry(p),ri=geo.inner,rg=geo.optical;
    const a = angle(p,m,face), ar = a*rad, z = two ? (b?-1:1)*geo.center : 0;
    const latitude = siteFor(p,face).lat*rad, delta = seasonAt(m).dec;
    const altitude = Math.asin(Math.max(-1,Math.min(1, Math.sin(latitude)*Math.sin(delta) +
      Math.cos(latitude)*Math.cos(delta)*Math.cos((hour-12)*15*rad))));
    const alt = altitude/rad, sunAngle = b ? Math.PI-altitude : altitude;
    const nx = Math.cos(ar), ny = Math.sin(ar);
    const sy=Math.sin(sunAngle),horizontal=Math.cos(sunAngle);
    const targetZ=readingZ(p,m,face);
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
    let solution=chord(0),lo=0,hi=0,nearest=0,reach=0;
    if(solution&&axial>1e-8){
      let found=false;
      for(let i=1;i<=60;i++){hi=i*Math.PI/120;const candidate=chord(hi);
        if(candidate&&candidate.dz>reach){reach=candidate.dz;nearest=hi}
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
    if (alt <= 0) reason = tx("sol-bajo-el-horizonte");
    else if(p.mode!=='fijo'&&unreachable.has(calibrationKey(siteFor(p,face),delta,Math.abs(readingZ(p,m,'A')-geo.center))))reason=tx("sin-calibracion-de-mediodia-para");
    else if (!solution) reason = tx("el-rayo-no-alcanza-la");
    else if (shift > p.ap/2) reason = tx("rayo-central-recortado-por-el");
    if (!reason && p.mode==='fijo' && Math.max(0,incline-Math.sqrt(3))*(p.t-thickness)+shift>p.ap/2)
      reason = tx("rayo-central-recortado-por-el-2");
    let hit = reason ? null : mod(Math.atan2(rg*ny-length*sy,rg*nx-length*sx)/rad,360);
    if(hit!==null && p.mode!=='fijo') {
      const {center:windowCenter,half}=sunringWindow(p,face);
      const opposite=two?sunringWindow(p,b?'A':'B'):null;
      const near=solution.near;
      const entry=Math.atan2(rg*ny-near*sy,rg*nx-near*sx)/rad;
      if(Math.abs((targetZ-z)*near/length)>geo.windowHalf || Math.abs(mod(entry-windowCenter+180,360)-180)>half){
        reason=tx("rayo-central-recortado-por-la");hit=null;
      }else if((Math.abs(targetZ-z)<geo.windowHalf && Math.abs(mod(hit-windowCenter+180,360)-180)<=half) ||
        (two && Math.abs(targetZ+z)<geo.windowHalf && Math.abs(mod(hit-opposite.center+180,360)-180)<=opposite.half)) {
        reason=tx("el-impacto-cae-en-la");hit=null;
      }
    }
    const yaw=solution?Math.sign(targetZ-z)*hi/rad:null;
    // Sin lectura posible, el anillo se queda en el giro que más se acerca, sin volver de golpe al centro.
    const pose=Math.sign(targetZ-z)*(solution?hi:nearest)/rad;
    // turn: el mismo giro visto por la cámara. En la cara B el Sol llega por el otro lado y cambia de signo.
    return {yaw,turn:b?-pose:pose,alt,angle:a,rg,ri,z,targetZ,hit,length,valid:!reason,reason};
  }
  // Precisión de lectura, en minutos: medio borde borroso del Sol y un cuarto de
  // milímetro de vista, entre lo que avanza el punto de luz por minuto. No cuenta la fabricación.
  // Cerca del mediodía el Sol casi no sube, el punto se frena y la duda crece.
  function doubt(p,m,hour,face,manual){
    if(onPedestal(p))return pedestalDoubt(p,m,hour);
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
    const place=siteFor(p,p.face),key=[p.mode,p.scale,p.d,p.t,p.w,p.middle,p.g,p.clearance,p.angle,p.ap,p.gnomon,p.collars,p.months,p.order,p.face,place.lat].join('/');
    if(key===typicalKey)return typical;
    const all=[];
    for(let m=1;m<=12;m++)for(let h=4;h<=20;h+=.5){const e=doubt(p,m,h,p.face,false);if(e!==null)all.push(e)}
    all.sort((a,b)=>a-b);typicalKey=key;
    return typical=all.length?all[all.length>>1]:null;
  };
  let lastKey='',lastPattern;
  window.solar = function(p) {
    if(onPedestal(p))return pedestalSolar(p);
    const key=JSON.stringify([p.d,p.w,p.t,p.mode,p.angle,p.offset,p.lat,p.lon,p.place,p.latB,p.lonB,p.placeB,p.shape,p.g,p.clearance,p.gnomon,p.ap,p.hook,p.flourish,p.months,p.town,p.order,p.guides,p.collars,p.middle,p.scale,SunLang.engraving||SunLang.lang]);
    if(key!==lastKey){lastPattern=ringEngravings(p,ray,angle);lastKey=key;}
    const date=dateIndex(p.month,p.day||15),season=seasonAt(date),spot=ray(p,date,p.hour,p.face,true);
    const preview=ringDatePreview(p,spot,lastPattern);
    return {...lastPattern,...preview,...spot,dec:season.dec/rad,eot:season.eot,
      utc:mod(p.hour-(4*siteFor(p,p.face).lon+season.eot)/60,24)};
  };
})();
