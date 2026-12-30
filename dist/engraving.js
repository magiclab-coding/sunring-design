// Developments use arc length from +Y; top edge is +Z.
const ringMonthNames=()=>gx('meses').split(' ');
const ringArc=(a,r)=>((a-90)%360+360)%360*Math.PI*r/180;
const boreArc=(a,r)=>ringArc(180-a,r);
// The bore is developed looking at its reading surface. Both renderers use
// counterclockwise cylinder coordinates, so reverse U when applying that map.
function boreTexture(svg){
  const width=svg.match(/viewBox="0 0 ([\d.]+)/)[1];
  return svg.replace('</title>',`</title><g transform="translate(${width} 0) scale(-1 1)">`).replace('</svg>','</g></svg>');
}

// Reserve lettering on the actual developed surfaces. All dimensions are mm.
const engravedWidth=str=>Array.from(str).reduce((sum,c)=>sum+('MW'.includes(c)?.89:'1I°'.includes(c)?.5:'′ '.includes(c)?.32:.66),0);
function engravedSheet(radius,width){
  const length=2*Math.PI*radius,art=[],boxes=[],segments=[],missing=[];
  const wrap=x=>((x%length)+length)%length;
  const n=x=>+x.toFixed(4);
  function block(x,y,rx,ry){
    for(const k of [-length,0,length])boxes.push([x+k-rx,y-ry,x+k+rx,y+ry]);
  }
  function line(x,y,X,Y,weight=.075){
    let delta=X-x;
    if(Math.abs(delta)>length/2)delta-=Math.sign(delta)*length;
    x=wrap(x);X=x+delta;
    for(const k of [-length,0,length]){
      const a=x+k,b=X+k;
      if(Math.max(a,b)<0||Math.min(a,b)>length)continue;
      segments.push([Math.min(a,b)-weight/2,Math.min(y,Y)-weight/2,Math.max(a,b)+weight/2,Math.max(y,Y)+weight/2]);
      art.push(`<path d="M${n(a)} ${n(y)}L${n(b)} ${n(Y)}" stroke-width="${n(weight)}"/>`);
    }
  }
  function label(value,x,y,size,rotation=90,options={}){
    const str=String(value);if(!str)return null;
    const {dir=1,zone=[0,width],range=1.55,ornament=false,sun=0}=options;
    const escaped=str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    for(const factor of options.uniform?[1]:[1,.90,.80,.69,.58,.48]){
      const h=size*factor;
      const len=h*(ornament?3:sun?1.3:engravedWidth(str));
      const upright=Math.abs(rotation)===90,rx=(upright?1.12*h:len)*.5+.11,ry=(upright?len:1.12*h)*.5+.11;
      for(let step=0;step<=8;step++)for(const side of (step?[1,-1]:[1])){
        const a=wrap(x+side*dir*step*range/8),b=y;
        const x0=a-rx,y0=b-ry,x1=a+rx,y1=b+ry;
        if(x0<.04||x1>length-.04||y0<zone[0]+.03||y1>zone[1]-.03)continue;
        const overlaps=q=>x0<q[2]&&x1>q[0]&&y0<q[3]&&y1>q[1];
        if(boxes.some(overlaps)||segments.some(overlaps))continue;
        boxes.push([x0,y0,x1,y1]);
        const tr=`translate(${n(a)} ${n(b)}) rotate(${rotation})`;
        if(sun){
          // Medio Sol en el horizonte, con sus rayos y una flecha: hacia arriba sale (1) y hacia abajo se pone (−1).
          const t=rotation*Math.PI/180,co=Math.cos(t),si=Math.sin(t),q=(u,v)=>n(a+h*(u*co+v*si))+' '+n(b+h*(u*si-v*co));
          const ray=A=>'M'+q(-.22+.36*Math.cos(A),-.32+.36*Math.sin(A))+'L'+q(-.22+.5*Math.cos(A),-.32+.5*Math.sin(A));
          const tip=.05+.4*sun,arc=Array.from({length:13},(_,i)=>q(-.22+.24*Math.cos(i*Math.PI/12),-.32+.24*Math.sin(i*Math.PI/12)));
          art.push(`<path d="M${q(-.65,-.32)}L${q(.22,-.32)}M${arc.join('L')}${[.6,Math.PI/2,Math.PI-.6].map(ray).join('')}M${q(.45,.05-.4*sun)}L${q(.45,tip)}M${q(.27,tip-.2*sun)}L${q(.45,tip)}L${q(.63,tip-.2*sun)}" stroke-width="${n(Math.max(.05,.08*h))}"/>`);
        }else if(ornament){
          art.push(`<g data-flourish="true" transform="${tr} scale(${n(h)})" stroke-width=".08"><path d="M-1.42 .08Q-.86-.49-.4-.09Q-.17 .13 0 0Q.17-.13 .4 .09Q.86 .49 1.42-.08M-.99-.15Q-.69-.48-.50-.20Q-.68-.04-.99-.15M.99 .15Q.69 .48 .50 .20Q.68 .04 .99 .15"/><path d="M-.15 0L0-.17L.15 0L0 .17Z"/></g>`);
        }else art.push(`<text transform="${tr}" y="${n(h*.33)}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-size="${n(h)}" font-style="${str==='SunRing'?'italic':'normal'}" textLength="${n(len)}" lengthAdjust="spacingAndGlyphs" fill="#121918" stroke="none">${escaped}</text>`);
        return {x:a,y:b,rx,ry};
      }
    }
    missing.push(str);return null;
  }
  // Prueba un grupo de rótulos y lo retira entero si alguno no cabe.
  function attempt(draw){
    const before=[art,boxes,missing].map(list=>list.length);
    draw();
    if(missing.length===before[2])return true;
    [art,boxes,missing].forEach((list,i)=>{list.length=before[i]});
    return false;
  }
  function svg(title,key){
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(length)}mm" height="${width}mm" data-sunring="${key}" viewBox="0 0 ${n(length)} ${width}"><title>${`SunRing · ${title}`}</title><g fill="none" stroke="#181d1e" stroke-linecap="round">${art.join('')}</g></svg>`;
  }
  return {length,line,label,block,attempt,svg,boxes,missing};
}

function ringEngravings(p,calculate,angle){
  const g=ringGeometry(p),w=p.w,fixed=p.mode==='fijo',dual=p.mode==='movil2';
  const faces=dual?['A','B']:['A'],band=w/faces.length;
  const inner=engravedSheet(g.inner,w),outer=engravedSheet(g.outer,w);
  const calendarLabels={},halfDay={},marks=[],legends=[],hours=[];
  const coord=(v,pos,neg)=>{const a=Math.round(Math.abs(v)*60);return Math.floor(a/60)+'°'+String(a%60).padStart(2,'0')+'′'+(v<0?neg:pos)};
  const {mouth}=sunlightEngraving(p),{straight}=sunringRows(p),{digit}=readingBand(p);
  for(const sheet of [inner,outer])for(const y of [0,w]){
    if(p.hook==='muescas')sheet.block(0,y,g.notch+.16,1.42*g.notch+.16);
    else sheet.block(0,y===0?(w-g.span)/4:w-(w-g.span)/4,suspension(p).r+.2,suspension(p).r+.2);
  }
  if(fixed){
    const extra=p.shape==='ranura'?.7*p.ap:0;
    inner.block(boreArc(p.angle,g.inner),w/2,p.ap*.55+.14,p.ap*.55+extra+.14);
    outer.block(ringArc(p.angle,g.outer),w/2,mouth+.15,mouth+extra+.15);
  }else for(const face of faces){
    const {center:a,half}=sunringWindow(p,face),z=dual?(face==='B'?-1:1)*g.center:0;
    inner.block(boreArc(a,g.inner),w/2-z,g.inner*half*Math.PI/180+.08,g.windowHalf+.1);
  }
  // Las líneas de las horas se cortan en los mecanizados.
  const holes=inner.boxes.slice(),free=(x,y)=>!holes.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]);
  const moved=[],wide=v=>Array.from(String(v)).reduce((sum,c)=>sum+(c==='1'?.5:.66),0);
  for(const [i,face] of faces.entries()){
    const mid=(i+.5)*band,dir=face==='B'?-1:1,zone=[i*band,(i+1)*band],ends=[];
    let noon;
    for(let halfHour=8;halfHour<=24;halfHour++){
      const h=halfHour/2,whole=halfHour%2===0,valid=[];
      const start=straight?sunringDate(1,1):fixed?1:sunringDate(12,21),count=straight||fixed?144:90;
      const span=straight?sunringDate(12,31)-start:fixed?12:12+sunringDate(6,21)-start;
      let prev=null,path=[],run=0;
      const trace=()=>{if(whole||run>=.6)for(const q of path)inner.line(...q);path=[];run=0};
      for(let j=0;j<=count;j++){
        const m=start+span*j/count,r=calculate(p,m,h,face);
        if(!r.valid){prev=null;trace();continue}
        const x=boreArc(r.hit,g.inner),y=w/2-r.targetZ;
        if(!free(x,y)){prev=null;trace();continue}
        if(prev&&Math.abs(prev.x-x)<g.inner*.10&&Math.abs(prev.y-y)<w*.05){path.push([prev.x,prev.y,x,y,whole?.12:.051]);run+=Math.hypot(prev.x-x,prev.y-y)}
        if(whole)marks.push({angle:r.hit,z:r.targetZ,hour:h,month:m,face});
        prev={x,y};valid.push(prev);
      }
      // Una media hora que asoma menos de 0,6 mm sería una mota suelta.
      trace();
      if(!whole||!valid.length)continue;
      valid.sort((a,b)=>a.y-b.y);
      if(h===12)noon=valid.reduce((best,q)=>dir*q.x<dir*best.x?q:best);
      if(h===12&&fixed&&(!straight||Math.abs(noon.y-mid)>sunringRows(p).half*.7))noon.side=noon===valid[0]||noon.y<mid?-1:1;
      if(h!==12)ends.push(...[[valid[0],-1],[valid[valid.length-1],1]].map(([pt,side])=>({value:side===-dir?h:24-h,x:pt.x,y:pt.y,side,twin:h})));
    }
    // En el fijo, las curvas que mueren en el horizonte llevan su cifra al lado, en una sola columna.
    const {half}=sunringRows(p),last=Math.max(...ends.map(q=>dir*q.x));
    const column=fixed?ends.filter(q=>half-Math.abs(q.y-mid)>.03*w&&last-dir*q.x<digit*.5).sort((a,b)=>a.y-b.y):[];
    // Al otro lado, las que se cortan junto al mediodía antes de llegar a la primera o la última fila.
    const far=q=>half-Math.abs(q.y-mid)>digit*.8;
    const cut=fixed?[...ends,...(noon?.side?[noon]:[])].filter(q=>!column.includes(q)&&far(q)):[],first=Math.min(...cut.map(q=>dir*q.x));
    // Todas las cifras encogen a la vez hasta que la columna cabe sin mover ninguna.
    let size=digit;
    for(let k=1;k<column.length;k++)size=Math.min(size,(column[k].y-column[k-1].y-.4)/((wide(column[k].value)+wide(column[k-1].value))/2));
    size=Math.max(size,digit*.75);
    // Si alguna no cabe justo en su sitio, encogen todas un poco más.
    // Las cifras de una fila arrancan del mismo borde aunque alguna curva acabe un poco antes.
    const level=(y,side)=>{const edge=mid+side*half;return Math.abs(edge-y)<size*.8?edge:y};
    const place=()=>{
    const hours=[];
    const row=[],put=(value,x,y,side=0)=>{const q={value,x,y,size,dir,zone};hours.push(q);if(side)row.push({q,side});return q},right=[],left=[];
    if(noon){
      // En el fijo, si el 12 acaba en un extremo va en la fila de las demás horas. Si no, junto a su línea.
      if(cut.includes(noon))left.push(put(12,dir*(first-size*.56-.22),noon.y));
      else if(noon.side)put(12,noon.x-dir*size*.75,level(noon.y,noon.side)+noon.side*size,noon.side);
      else put(12,noon.x-dir*size*1.14,straight&&fixed?noon.y:mid);
    }
    for(const q of ends){
      const pair=ends.find(o=>o!==q&&o.twin===q.twin),near=pair&&!column.includes(pair)&&Math.abs(pair.x-q.x)<size*.6;
      if(column.includes(q))right.push(put(q.value,dir*(last+size*.56+.22),q.y));
      else if(cut.includes(q))left.push(put(q.value,dir*(first-size*.56-.22),q.y));
      // La mañana y la tarde de una misma curva quedan enfrentadas.
      else put(q.value,near?(q.x+pair.x)/2:q.x,level(q.y,q.side)+q.side*(String(q.value).length*.34+.32)*size,q.side);
    }
    // Las cifras vecinas de una fila que se pisarían se separan lo mismo cada una, sin perder el orden.
    for(const side of [-1,1]){
      const near=row.filter(o=>o.side===side).map(o=>o.q).sort((a,b)=>a.x-b.x),gap=1.12*size+.26;
      for(let turn=0;turn<200;turn++)for(let k=1;k<near.length;k++){
        const lack=gap-(near[k].x-near[k-1].x);
        if(lack>0&&Math.abs(near[k].y-near[k-1].y)<1.6*size){near[k].x+=lack/2;near[k-1].x-=lack/2}
      }
    }
    // En las columnas, lo mismo a lo ancho del anillo.
    for(const near of [right,left]){
      near.sort((a,b)=>a.y-b.y);
      for(let turn=0;turn<200;turn++)for(let k=1;k<near.length;k++){
        const lack=(wide(near[k].value)+wide(near[k-1].value))/2*size+.26-(near[k].y-near[k-1].y);
        if(lack>0){near[k].y+=lack/2;near[k-1].y-=lack/2}
      }
    }
    return hours;
    };
    const full=size,draw=q=>inner.label(q.value,q.x,q.y,q.size,90*dir,{dir:-dir,zone,range:0,uniform:true});
    let done=false;
    for(let f=1;!done&&f>.6&&full*f>=Math.min(digit,.5);f-=.06){size=full*f;done=inner.attempt(()=>place().forEach(draw))}
    if(!done){size=full;hours.push(...place())}
    const end=noon?noon.x:boreArc(face==='B'?290:250,g.inner);
    legends.push({face,mid,dir,end,zone,size,noon:!!noon});
  }
  for(const a of hours){
    const put=inner.label(a.value,a.x,a.y,a.size,90*a.dir,{dir:-a.dir,zone:a.zone,range:band*.2});
    if(put&&Math.abs(put.x-a.x)>.01)moved.push([a.value,+(put.x-a.x).toFixed(2)]);
  }
  const wanted=p.guides==='no'||p.guides==='solas'?[]:p.guides==='algunos'?[[3,6,9,12]]:
    straight?[[1,2,3,4,5,6,7,8,9,10,11,12],[1,3,5,7,9,11],[3,6,9,12]]:[[1,2,3,4,5,6,7,8,9,10,11,12]];
  const guides=[];
  for(const {face,mid,dir,end,zone,size:figure} of legends){
    // Nombres de los meses al principio de su línea. Con ida y vuelta, en dos columnas: un semestre en cada una.
    const row=m=>w/2-calculate(p,m,12,face).targetZ;
    const pitch=sunringRows(p).half*(straight?56/365:1/3),size=Math.max(.56,Math.min(.84,w*.064,(pitch-.24)/1.12));
    let put={},shift=0,written='';
    const name=m=>put[m]=inner.label(ringMonthNames()[m-1],end-dir*((fixed&&!straight?3.2:4.15)+shift+(!straight&&m>6?2.86*size:0)),row(m),size,0,{dir:-dir,range:0,uniform:true,zone});
    const names=()=>{
      put={};
      if(!wanted.some(list=>inner.attempt(()=>list.forEach(name)))&&wanted.length){
        // Si no caben todos, los solsticios y equinoccios primero y después los que quepan.
        for(const m of p.guides==='algunos'?[6,12,3,9]:[6,12,3,9,4,10,2,8,5,11,1,7])if(!inner.attempt(()=>name(m)))put[m]=null;
      }
    };
    // AM y PM abren las dos filas de cifras, a la misma altura una que otra y con la letra de las horas.
    // Su canto exterior coincide con el de las cifras: miden 1,55 veces la letra y las cifras, 1,32.
    const {half}=sunringRows(p),reach=size=>half+Math.min(.885*size,band/2-half-.775*size-.15);
    const halves=(x,size,sign)=>inner.attempt(()=>{for(const side of [-1,1]){
      const morning=side===-dir;
      inner.label(morning?'AM':'PM',x,mid+side*reach(size),size,90*dir,{dir:-dir,range:0,uniform:true,zone,sun:sign?(morning?1:-1):0});
    }});
    const spots=(factors,sign)=>factors.some(f=>[...Array(25)].some((_,k)=>halves(end-dir*(1.14*figure+k*.1),f*figure,sign)));
    // Si no caben, los nombres de los meses se apartan un poco. Por debajo del 72 % de la letra
    // de las horas se leerían mal: entonces va un Sol que sale y otro que se pone.
    const letters=[[0,[1,.93]],[.6,[1,.93]],[1.2,[1,.93]],[1.8,[1,.93]],[1.8,[.86,.79,.72]]];
    if(!letters.some(([s,factors])=>inner.attempt(()=>{shift=s;names();if(spots(factors))written='letras';else inner.missing.push('')}))){
      shift=0;names();
      if(spots([1,.93,.86,.79,.72],true))written='soles';
      // En un anillo diminuto, cada una donde quepa.
      else for(const side of [-1,1])inner.label(side===-dir?'AM':'PM',end-dir*1.28,mid+side*band*.34,figure,90*dir,{dir:-dir,range:4,zone});
    }
    halfDay[face]=written;
    const shown=Object.values(put).filter(Boolean),edge=shown.length?Math.max(...shown.map(q=>dir*q.x+q.rx)):dir*end;
    for(let m=1;m<=12;m++){
      const y=row(m),label=put[m];
      if(fixed)calendarLabels[m]=label||{x:dir*edge+dir,y,rx:1,ry:.3};
      if(p.guides!=='no')guides.push({y,dir,from:label?dir*label.x+label.rx+.1:edge+.1,face});
    }
    const far=shown.length?Math.max(...shown.map(q=>dir*end-dir*q.x+q.rx)):1.9;
    const site=siteFor(p,face),location=(site.place||'').toLocaleUpperCase('es'),sz=Math.min(1.4,band*.145);
    const clearWidth=fixed?w:(w-g.span)/2-.25;
    const legendY=fixed?mid:dual&&dir===1?clearWidth/2:w-clearWidth/2;
    // Aire entre los nombres de los meses y la ciudad.
    let offset=Math.max(fixed?4:dual?2:3.2,far+Math.min(sz,clearWidth*1.28/Math.max(1,location.length))*.56+(dual?.55:.8));
    for(const [label,limit] of [[location,sz],[coord(site.lat,'N','S'),sz*.80],[coord(site.lon,'E',gx('oeste')),sz*.68],['SunRing',sz*.95]]){
      const size=Math.min(limit,clearWidth*1.28/Math.max(1,label.length));
      inner.label(label,end-dir*offset,legendY,size,90*dir,{dir:-dir,range:dual?3:8,zone});
      offset+=size*1.22+.25;
    }
    if(p.flourish)inner.label('Filigrana',end-dir*(offset+.45),legendY,Math.min(clearWidth*.26,sz),90*dir,{dir:-dir,range:dual?4:10,zone,ornament:true});
  }
  // Interrupt each guide at reserved lettering and at the aperture.
  for(const {y,dir,from,face} of guides){
    const reach=marks.filter(m=>m.face===face).map(m=>dir*boreArc(m.angle,g.inner));
    const stop=Math.min(dir>0?inner.length-.2:-.2,Math.max(...reach));
    let left=from;
    // En tramos cortos: line() une dos puntos por el lado corto del anillo.
    const rule=to=>{while(left<to-.1){const next=Math.min(to,left+inner.length*.3);inner.line(dir*left,y,dir*next,y,.032);left=next}};
    for(const [a,b,c,d] of inner.boxes.map(q=>dir>0?q:[-q[2],q[1],-q[0],q[3]]).sort((a,b)=>a[0]-b[0])){
      if(b>y+.06||d<y-.06||c<left||a>stop)continue;
      if(a-left>.35)rule(a-.06);
      left=Math.max(left,c+.06);
    }
    rule(stop);
  }
  const slots=[];
  // Ciudad y coordenadas de cada collar en el aro exterior de su lado, bajo su calendario con el anillo colgado.
  // Las dos llevan la misma letra y están a la misma altura. Van a lo largo del
  // aro, como en una sortija: a lo ancho, un nombre de ocho letras no pasaría de 0,6 mm de alto.
  function citiesOutside(){
    const L=outer.length,end=(w-g.span)/2;
    const sites=faces.map(face=>{const site=siteFor(p,face);return {face,side:face==='B'?-1:1,name:(site.place||'').trim().toLocaleUpperCase('es'),where:coord(site.lat,'N','S')+'  '+coord(site.lon,'E',gx('oeste'))}});
    const fit=(room,list)=>room/Math.max(1,...list.map(engravedWidth)),names=sites.map(q=>q.name);
    // De la parte de abajo del anillo al calendario que más baja, con su aire.
    const low=Math.min(...slots.map(({m,face})=>{const q=calendarLabels[face+m];return Math.abs(q.x-L/2)-(q.rx||1)}))-.6*letter-.3;
    // Cada propuesta: rótulos con su letra y su sitio, contados desde el calendario (u) y el centro del aro (v).
    const plans=[];
    for(const full of [true,false]){
      const size=Math.min(1.5,end*(full?.3:.42),fit(Math.max(4,low),names)),small=Math.min(.72*size,fit(Math.max(4,low),sites.map(q=>q.where)));
      if(full&&small<.55)continue;
      const half=Math.max(...sites.map(q=>Math.max(size*engravedWidth(q.name),full?small*engravedWidth(q.where):0)))/2+.15,gap=.12*size+.26;
      plans.push(q=>[{t:q.name,size,u:half,v:full?(small+gap)/2:0},...(full?[{t:q.where,size:small,u:half,v:-(size+gap)/2}]:[])]);
    }
    const write=(q,plan,from)=>{
      const {side}=q,zone=side>0?[0,end]:[w-end,w],mid=(zone[0]+zone[1])/2;
      for(const {t,size,u,v} of plan(q))if(t)outer.label(t,L/2+side*(from-u),mid-side*v,size,side>0?0:180,{range:0,uniform:true,zone});
    };
    const steps=Array.from({length:Math.ceil((low+L/2)/.3)},(_,k)=>low-k*.3);
    for(const plan of plans)for(const from of steps)if(outer.attempt(()=>sites.forEach(q=>write(q,plan,from))))return true;
    // Si los calendarios no dejan el mismo hueco a los dos lados, cada ciudad busca el suyo.
    for(const q of sites)if(!steps.some(from=>outer.attempt(()=>write(q,plans.at(-1),from))))outer.missing.push(q.name);
    return false;
  }
  // Con los meses a los dos lados, cada collar tiene medio año a cada lado, como el móvil simple.
  // Los dos calendarios comparten ese aro: suelen ocupar arcos distintos y, si se cruzan, se reparten el ancho.
  // Con los collares juntos, el medio año del otro lado va en el aro opuesto y se lee por encima del otro collar.
  // «En los extremos» hace lo mismo con aro central, y unas líneas lo cruzan para llevar cada mes al otro lado.
  const split=dual&&g.bothSides&&g.separator>0&&!g.apart,across=dual&&g.bothSides&&!split,A=sunringWindow(p),B=sunringWindow(p,'B');
  const clear=Math.abs(((A.lo+A.hi-B.lo-B.hi)/2%360+540)%360-180)>(A.hi-A.lo+B.hi-B.lo)/2+12;
  const packed=dual&&!split&&(!across||!clear);
  if(!fixed)for(const [i,face] of faces.entries()){
    for(const side of [-1,1]){
      const dir=dual&&!g.bothSides?(i?1:-1):side,second=across?dir===(i?-1:1):side>0;
      const edge=w/2+(split?(i?1:-1)*g.center+dir*(g.span-g.separator)/4:dir*g.span/2);
      // El calendario es simétrico respecto al collar: a los dos lados, manda el aro con menos sitio.
      const end=(w-g.span)/2,depth=split?Math.min(end,g.separator*(clear?1:.5)):end;
      const lane=packed?(second?.77:.32):.625;
      const first=side>0?1:7;
      for(let m=first;m<first+6;m++){
        const at=d=>ringArc(angle(p,sunringDate(m,d),face),g.outer);
        for(const day of [1,5,10,15,20,25]){
          const x=at(day),from=packed&&second?.5:0;
          const tick=day===1?(packed?.135:.31):day===15?(packed?.09:.21):(packed?.05:.115);
          outer.line(x,edge+dir*(depth*from+.095),x,edge+dir*(depth*(from+tick)+.095),day===1?.105:.065);
        }
        if(m===6||m===12){
          // Longer twin graduation at the approximate solstice.
          const x=at(21),base=packed&&second?.5:0;
          for(const dx of [-.055,.055])outer.line(x+dx,edge+dir*(depth*base+.095),x+dx,edge+dir*(depth*(base+(packed?.155:.345))+.095),.045);
        }
        if(g.apart&&second){
          // Si los dos calendarios se cruzan, las líneas de B van a trazos.
          const x=at(1),from=(w-g.separator)/2+.095,long=g.separator-.19,dashes=i&&!clear?4:1,step=long/(dashes*1.5-.5);
          for(let n=0;n<dashes;n++)outer.line(x,from+n*step*1.5,x,from+n*step*1.5+step,.105);
        }
        slots.push({m,face,x:at(15),y:edge+dir*depth*lane,edge,dir,depth});
      }
    }
  }
  // Todos los meses llevan la misma letra: la mayor con la que caben los doce.
  let letter=0;
  const months=factor=>{for(const {m,face,x,y,edge,dir,depth} of slots){
    const size=letter=factor*Math.min(1.22,depth*(packed?.145:.245)),zone=dir<0?[edge-depth,edge]:[edge,edge+depth];
    // La cara B se lee por el lado opuesto, con el colgante arriba: su letra va girada media vuelta.
    const label=outer.label(ringMonthNames()[m-1],x,y,size,face==='B'?-90:90,{dir:m<=6?-1:1,range:1.65,zone,uniform:true});
    calendarLabels[face+m]={...(label||{x,y}),edge,dir};
  }};
  if(![1,.93,.86,.79,.72].some(factor=>outer.attempt(()=>months(factor))))months(1);
  const outside=dual&&p.cities!==false?citiesOutside():null;
  const bandR=g.optical+g.bandWall;
  const bandSvg=faces.map(face=>{
    const sheet=engravedSheet(bandR,w);
    return sheet.svg(tx("abanico-del-collar",[face]),'collar'+face);
  });
  return {marks,calendarLabels,innerBoxes:inner.boxes,outerBoxes:outer.boxes,
    moved,halfDay,outside,missing:[...inner.missing,...outer.missing],svg:inner.svg(tx("escala-horaria-interior"),'interior'),
    calendarSvg:outer.svg(fixed?tx("gnomon-fijo"):tx("calendario-exterior"),'exterior'),bandSvg};
}

function ringDatePreview(p,spot,pattern){
  const fixed=p.mode==='fijo',g=ringGeometry(p),face=p.mode==='movil2'?p.face:'A';
  const {x,y,edge,dir,rx=1.5,ry=.7}=pattern.calendarLabels[fixed?p.month:face+p.month];
  const active=fixed?x:ringArc(sunringAngle(p,p.month,face),g.outer);
  const focusAngle=fixed?90-360*x/(2*Math.PI*g.inner):spot.angle;
  const t=(focusAngle+(fixed?180:0))*Math.PI/180,factor=fixed?.65:.82;
  const orbit=[Math.atan2(factor*Math.cos(t),Math.sqrt(1-factor*factor)),Math.asin(factor*Math.sin(t))];
  const mark=fixed?`<rect x="${x-rx}" y="${y-ry}" width="${2*rx}" height="${2*ry}" rx=".14" fill="none" stroke="#e05224" stroke-width=".11"/>`:
    `<path fill="#e05224" d="M${active} ${edge}l-.32 ${dir*.54}h.64Z"/>`;
  return {orbit,mark,previewInner:fixed?pattern.svg.replace('</svg>',mark+'</svg>'):pattern.svg,
    previewOuter:fixed?pattern.calendarSvg:pattern.calendarSvg.replace('</svg>',mark+'</svg>')};
}
