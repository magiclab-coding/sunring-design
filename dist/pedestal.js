// SunRing sobre pedestal, con la base fija. El eje del anillo es paralelo al de la Tierra: el punto de luz
// recorre 30° por hora en cualquier fecha y las líneas de las horas son rectas y están a la misma distancia.
// Dos agujeros, uno para la mañana y otro para la tarde, a 60° (4 horas) de lo alto.
//
// Ejes del anillo: +Y es lo alto; +Z baja hacia el lado del Sol de mediodía; +X mira al este en el hemisferio
// norte y al oeste en el sur. Así las dos mitades del mundo usan las mismas fórmulas: en el sur cambian de
// signo el ángulo horario y la declinación. «giro» se mide desde lo alto hacia +X, en grados.
(() => {
  'use strict';
  const rad=Math.PI/180,mod=(v,n)=>(v%n+n)%n;
  const HOLE=60,CONE=65;               // sitio de los agujeros y semiángulo del avellanado
  const TILT=23.44;
  window.onPedestal=p=>p.mode==='pedestal';
  const sense=p=>p.lat<0?-1:1;
  // Con varias ciudades la hora es siempre la oficial. En la base fija la da el aro; en la giratoria va en las curvas.
  window.pedestalOfficial=p=>p.reading==='aro'||p.cities.length>0;
  window.pedestalSlides=p=>pedestalOfficial(p)&&!pedestalSwivels(p);
  // Sitio de los agujeros, por mitades del anillo.
  window.pedestalHoles=p=>pedestalSwivels(p)?swivelHoles(p):[-1,1].map(side=>({name:side<0?'AM':'PM',turn:-(p.lat<0?-1:1)*side*HOLE,z:0}));
  window.homeZone=p=>p.zone===''?zoneAt(p.lat,p.lon):+p.zone;
  // Hora grabada que corresponde al mediodía solar medio.
  const noonLabel=window.pedestalNoon=p=>pedestalOfficial(p)?12+homeZone(p)-p.lon/15:12;
  // El aro adelanta o atrasa los agujeros medio grado por minuto de la ecuación del tiempo.
  const slide=(p,eot)=>pedestalSlides(p)?-sense(p)*eot/2:0;
  window.pedestalSlide=(p,m=sunringDate(p.month,p.day||15))=>slide(p,sunringSeason(m).eot);

  // Medidas en milímetros reducidos. El radio exterior es el del aro, a ras del cuerpo.
  window.pedestalGeometry=p=>{
    const outer=p.d/2,inner=outer-p.t,slides=pedestalSlides(p),halfBand=.115*outer;
    return {outer,inner,optical:inner,track:outer,bandWall:p.t,gap:0,span:slides?2*halfBand+.012*outer:0,separator:0,
      bothSides:false,apart:false,center:0,halfBand,axialGap:.006*outer,seat:outer,notch:0,windowHalf:halfBand,
      // El aro deslizante ocupa algo más de la mitad de la pared.
      floor:inner+.45*p.t,slides};
  };
  // Medio ancho del avellanado a una altura u sobre la cara interior: a lo largo del aro y a lo ancho.
  const mouth=(p,u)=>[p.ap/2+Math.tan(CONE*rad)*u,p.ap/2+1.05*u];
  window.pedestalMouth=mouth;
  const wall=p=>.012*p.d/2;            // pared de la boquilla
  window.pedestalWall=wall;
  // Media ranura del cuerpo bajo el aro: el paso de la boquilla y su recorrido de todo el año.
  window.pedestalSlot=p=>{
    const g=pedestalGeometry(p),[x,z]=mouth(p,g.floor-g.inner);
    return {angle:(x+wall(p))/g.inner/rad+8.8,z:z+wall(p)+.004*g.outer};
  };

  // Rayo que entra por un agujero. hour es la hora solar verdadera.
  function through(p,season,hour,side){
    const s=sense(p),g=pedestalGeometry(p),H=s*(hour-12)*15,dec=s*season.dec;
    const hole=-s*side*HOLE+slide(p,season.eot);
    const c=Math.cos((hole+H)*rad),axial=Math.tan(dec);
    const alt=Math.asin(Math.sin(Math.abs(p.lat)*rad)*Math.sin(dec)+Math.cos(p.lat*rad)*Math.cos(dec)*Math.cos(H*rad))/rad;
    const z=2*g.inner*c*axial,clear=c>Math.cos(CONE*rad)&&Math.abs(axial/c)<1.05;
    let reason='';
    if(alt<=0)reason=tx("sol-bajo-el-horizonte");
    else if(!clear)reason=tx("el-sol-no-entra-por");
    else if(Math.abs(z)>p.w/2-.01*g.outer)reason=tx("el-rayo-no-alcanza-la");
    return {hole,side,H,dec,alt,z,turn:mod(180-2*H-hole,360),length:2*g.inner*c/Math.cos(dec),reason};
  }
  // La mañana por su agujero y la tarde por el suyo. Junto al mediodía vale el que deje pasar la luz.
  window.pedestalRay=(p,m,hour)=>{
    if(pedestalSwivels(p))return swivelRay(p,m,hour);
    const g=pedestalGeometry(p),season=sunringSeason(m),first=hour<12?-1:1;
    let r=through(p,season,hour,first);
    if(r.reason&&r.alt>0){const other=through(p,season,hour,-first);if(!other.reason)r=other}
    return {yaw:0,turn:0,alt:r.alt,angle:90-r.hole,rg:g.inner,ri:g.inner,z:0,targetZ:r.z,hit:r.reason?null:mod(90-r.turn,360),
      length:r.length,valid:!r.reason,reason:r.reason,hole:r.hole,H:r.H,dec:r.dec,
      label:noonLabel(p)+(hour-12)-(pedestalSlides(p)?season.eot/60:0)};
  };
  // El punto avanza siempre lo mismo: solo cambia el borde difuso con el recorrido del rayo.
  window.pedestalDoubt=(p,m,hour)=>{
    if(pedestalSwivels(p))return swivelDoubt(p,m,hour);
    const r=pedestalRay(p,m,hour);
    return r.valid?Math.hypot(.0093*real(p,r.length)/2,.25)/(real(p,r.ri)*.5*rad):null;
  };

  // Horas enteras que se graban para cada agujero, con el giro de su línea.
  function hourLines(p,side,step=1){
    const s=sense(p),noon=noonLabel(p),long=Math.acos(Math.max(-1,Math.min(1,-Math.tan(Math.abs(p.lat)*rad)*Math.tan(TILT*rad))))/rad;
    const out=[],reach=Math.min(long,HOLE+CONE+.5);
    for(let k=Math.ceil((noon-9)/step);k*step<=noon+9;k++){
      const label=k*step,H=(label-noon)*15,own=H*side;      // own>0: dentro de su media jornada
      if(own< -3||own>reach+.01)continue;
      out.push({label,H,turn:mod(180-2*s*H+s*side*HOLE,360)});
    }
    return out;
  }
  const clock=v=>{const m=Math.round(mod(v,24)*60)%1440;return Math.floor(m/60)+(m%60?':'+String(m%60).padStart(2,'0'):'')};
  window.pedestalClock=clock;
  const inks={AM:'#165c7a',PM:'#b2541e'};

  window.pedestalSheets=p=>{
    const g=pedestalGeometry(p),s=sense(p),I=g.inner,mid=p.w/2,inner=engravedSheet(I,p.w),outer=engravedSheet(g.outer,p.w);
    const X=turn=>mod(turn,360)*rad*I,slides=g.slides,home=slides?homeZone(p):0,swivel=pedestalSwivels(p),months=ringMonthNames();
    if(swivel)swivelInner(p,inner);
    else{
    const places=[{place:p.place,shift:0},...p.cities.map(c=>({place:c.place,shift:c.zone-home}))];
    // Los agujeros y sus ranuras.
    const slot=pedestalSlot(p);
    for(const side of [-1,1])inner.block(X(s*-side*HOLE),mid,slides?slot.angle*rad*I+.1:p.ap/2+.2,slides?slot.z+.1:p.ap/2+.2);
    const half=mid-.055*g.outer,rows=places.length,unit=.87*half/(rows+.35);
    const lines={AM:hourLines(p,-1),PM:hourLines(p,1)},texts=[];
    for(const [name,side] of [['AM',-1],['PM',1]]){
      const list=lines[name],start=list.reduce((a,b)=>Math.abs(b.H)<Math.abs(a.H)?b:a),ink=inks[name];
      // Los nombres van más allá del mediodía, donde esta media jornada no tiene horas.
      const away=side*s;                     // hacia dónde queda ese hueco: +1 a la derecha
      let y=side<0?mid-half+.03*half:mid+.05*half;
      places.forEach((c,i)=>{
        const step=unit*(i?1:1.35),em=Math.min(rows===1?.15*I:i?.086*I:.105*I,step*.86),row=y+step/2;y+=step;
        for(const h of list){
          const text=clock(h.label+c.shift),size=em*Math.min(1,2.2/wide(text));
          // A la izquierda de su línea. Junto al cierre de la lámina no cabe y pasa a la derecha.
          const x=X(h.turn),long=size*wide(text),off=long/2+.045*I;
          texts.push([text,x-off-long/2<.15?x+off:x-off,row,size,{fill:ink}]);
        }
        const name=c.place||'',size=Math.min(em*.84,.74*I/Math.max(1,wide(name))),len=size*wide(name);
        const digits=em*Math.min(2.2,Math.max(...list.map(h=>wide(clock(h.label+c.shift)))))+.09*I,from=X(start.turn);
        texts.push([name,away>0?from+.06*I+len/2:from-digits-.03*I-len/2,row,size,{}]);
      });
      const big=Math.min(.36*I,half*.42);
      texts.push([name,X(start.turn)+away*78*rad*I,side<0?mid-half*.52:mid+half*.52,big,{fill:ink}]);
    }
    for(const [text,x,row,size,options] of texts)inner.label(text,x,row,size,0,{uniform:true,range:0,...options});
    // Curvas de fecha: solsticios y equinoccios, con su mes junto al agujero de la mañana.
    const curve=(side,dec)=>{
      const long=Math.acos(Math.max(-1,Math.min(1,-Math.tan(Math.abs(p.lat)*rad)*Math.tan(dec*rad))))/rad,far=Math.min(long,HOLE+CONE-3),path=[];
      for(let k=0;k<=160;k++){
        const own=-1+(far+1)*k/160,H=s*side*own,c=Math.cos((H-s*side*HOLE)*rad);
        path.push([X(180-2*H+s*side*HOLE),mid-2*I*c*Math.tan(dec*rad)]);
      }
      return path;
    };
    if(p.curves==='si')for(const [dec,name] of [[TILT,months[s>0?5:11]],[-TILT,months[s>0?11:5]]])for(const side of [-1,1]){
      const at=curve(side,dec);
      // En el hueco entre dos horas donde quepa.
      for(const k of [98,74,50,122,30]){const q=at[k];if(q&&inner.attempt(()=>inner.label(name,q[0],q[1],.055*I,0,{uniform:true,range:0,fill:inks[side<0?'AM':'PM']})))break}
    }
    // Las líneas se cortan en las letras y en los agujeros.
    const boxes=inner.boxes.slice();
    const upright=(x,weight)=>{
      let from=mid-half;
      for(const [,b,,d] of boxes.filter(q=>x>q[0]-.02&&x<q[2]+.02).sort((a,b)=>a[1]-b[1])){if(b>from+.15)inner.line(x,from,x,Math.min(b,mid+half),weight);from=Math.max(from,d)}
      if(from<mid+half-.15)inner.line(x,from,x,mid+half,weight);
    };
    const drawn=new Set(),put=(list,weight)=>{for(const h of list){const key=h.turn.toFixed(2);if(!drawn.has(key)){drawn.add(key);upright(X(h.turn),weight)}}};
    put([...lines.AM,...lines.PM],.011*I);
    put([-1,1].flatMap(side=>hourLines(p,side,.25)),.0035*I);
    if(p.curves==='si')for(const side of [-1,1])for(const dec of [TILT,0,-TILT])curve(side,dec).reduce((a,b)=>{
      const busy=([x,y])=>boxes.some(q=>x>q[0]&&x<q[2]&&y>q[1]&&y<q[3]);
      if(Math.abs(b[0]-a[0])<I&&!busy(a)&&!busy(b))inner.line(a[0],a[1],b[0],b[1],.005*I);
      return b;
    });
    }
    // Cara exterior: calendario del aro, lugar y firma. Se lee desde el lado alto del anillo.
    const O=g.outer,OX=turn=>mod(-turn,360)*rad*O,edge=g.span/2,plain={uniform:true,range:0};
    if(slides){
      // La ecuación del tiempo va y viene dos veces al año: cuatro tramos, dos a cada lado del aro.
      const eot=n=>sunringSeason(sunringFromOrdinal(mod(n,365))).eot,turns=[];
      for(let n=0;n<365;n++)if((eot(n)-eot(n-1))*(eot(n+1)-eot(n))<0)turns.push(n);
      turns.forEach((from,i)=>{
        const to=turns[(i+1)%4]+(i===3?365:0),deep=.15*O,dir=i%2?1:-1,base=mid+dir*(edge+.012*O+(i>1?deep*1.12:0));
        const at=n=>OX(s*INDEX-s*eot(n)/2);
        let last=null;
        for(let n=from;n<=to;n++){
          const {month,day}=dayParts(mod(n,365)+1),first=day===1;
          if(!first&&day%5||day===30)continue;
          const x=at(n);
          if(!first&&last!==null&&Math.abs(x-last)<.011*O)continue;
          outer.line(x,base,x,base+dir*deep*(first?.36:day===15?.26:.15),first?.0045*O:.0028*O);last=x;
          if(day===15)outer.label(months[month-1],x,base+dir*deep*.7,.036*O,90,{uniform:true,range:.03*O});
        }
      });
    }
    const coord=(v,pos,neg)=>{const a=Math.round(Math.abs(v)*60);return Math.floor(a/60)+'°'+String(a%60).padStart(2,'0')+'′'+(v<0?neg:pos)};
    // En la giratoria los agujeros están siempre hacia +X y el rótulo va al otro lado.
    const upper=mid+(p.w/2+edge)/2,sign=swivel?-32:-s*32;
    [[(p.place||'').toLocaleUpperCase('es'),.115],[coord(p.lat,'N','S')+'  '+coord(p.lon,'E',gx('oeste')),.07],['SunRing',.095]].forEach(([text,size],i)=>{
      outer.label(text,OX(sign),upper+[-.16,.02,.17][i]*O,Math.min(size*O,.85*O/Math.max(1,wide(text))),180,plain);
    });
    if(pedestalOfficial(p))outer.label(gx('hora-de-invierno'),OX(sign),upper+.29*O,.05*O,180,plain);
    // El aro lleva una raya que se pone en la fecha y el nombre de cada agujero.
    const band=engravedSheet(O,p.w),mark=OX(s*INDEX);
    for(const dir of [-1,1])band.line(mark,mid+dir*g.halfBand*.55,mark,mid+dir*g.halfBand,.0045*O);
    for(const side of [-1,1])band.label(side<0?'AM':'PM',OX(-s*side*(HOLE+16)),mid,.1*O,180,plain);
    return {inner,outer,band};
  };
  // Ancho aproximado de un texto, en alturas de letra.
  window.pedestalWide=str=>Array.from(str).reduce((n,c)=>n+('MW'.includes(c)?.89:'1I:'.includes(c)?.5:.66),0);
  const wide=pedestalWide,INDEX=32;
  window.pedestalIndex=p=>sense(p)*INDEX;

  let lastKey='',pattern;
  window.pedestalKey=p=>JSON.stringify([p.d,p.w,p.t,p.ap,p.lat,p.lon,p.place,p.base,p.reading,p.zone,p.cities,p.curves,p.scale,SunLang.engraving||SunLang.lang]);
  window.pedestalSolar=p=>{
    const key=pedestalKey(p);
    if(key!==lastKey){
      const {inner,outer,band}=pedestalSheets(p);
      pattern={marks:[],calendarLabels:{},innerBoxes:inner.boxes,outerBoxes:outer.boxes,moved:[],missing:[...inner.missing,...outer.missing],
        svg:inner.svg(tx("escala-horaria-interior"),'interior'),calendarSvg:outer.svg(tx("exterior"),'exterior'),
        bandSvg:pedestalSlides(p)?[band.svg(tx("aro-deslizante"),'collarA')]:[]};
      lastKey=key;
    }
    const m=sunringDate(p.month,p.day||15),season=sunringSeason(m),spot=pedestalRay(p,m,p.hour);
    return {...pattern,...pedestalPreview(p,spot,pattern),...spot,dec:season.dec/rad,eot:season.eot,utc:mod(p.hour-(4*p.lon+season.eot)/60,24)};
  };
  // Cámara: desde el lado alto del anillo, donde se lee la cara interior. En la giratoria acompaña al anillo.
  window.pedestalPreview=(p,spot,art)=>({orbit:pedestalSwivels(p)?[Math.PI-.62+spot.heading*rad,.42]:[Math.PI-.68,.5],mark:'',previewInner:art.svg,previewOuter:art.calendarSvg});
})();
