/* Orthographic instrument viewer. Coordinates and lengths follow the CAD model. */
(() => {
  const states = new WeakMap();
  const TAU = Math.PI * 2, DEG = Math.PI / 180;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const tick = state => {
    if (!state.pending) state.pending = requestAnimationFrame(() => {
      state.pending = 0;
      render(state);
    });
  };
  function setup(canvas) {
    const st = {canvas,yaw:.67,pitch:.24,magnify:1,active:new Map(),options:{}};
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    const distance = () => {
      const [a,b] = st.active.values();
      return b ? Math.hypot(a[0]-b[0],a[1]-b[1]) : 0;
    };
    canvas.addEventListener('pointerdown',e => {
      canvas.setPointerCapture(e.pointerId);
      st.active.set(e.pointerId,[e.clientX,e.clientY]);
      canvas.style.cursor='grabbing';
    });
    canvas.addEventListener('pointermove',e => {
      if (!st.active.has(e.pointerId)) return;
      const old = st.active.get(e.pointerId), span = distance();
      st.active.set(e.pointerId,[e.clientX,e.clientY]);
      if (span>0) st.magnify=clamp(st.magnify*distance()/span,.45,2.8);
      else if(st.options.joint&&st.options.joint!=='camera'){
        const slider=document.querySelector('[data-joint="'+st.options.joint+'"]');
        if(slider){slider.value=String(+slider.value+(e.clientX-old[0]+old[1]-e.clientY)*.5);slider.dispatchEvent(new Event('input',{bubbles:true}))}
      }else {
        st.yaw -= (e.clientX-old[0])*.009;
        st.pitch = clamp(st.pitch+(e.clientY-old[1])*.009,-1.42,1.42);
      }
      tick(st);
    });
    const finish = e => {st.active.delete(e.pointerId); if (!st.active.size) canvas.style.cursor='grab';};
    canvas.addEventListener('lostpointercapture',finish);
    canvas.addEventListener('pointercancel',finish);
    canvas.addEventListener('pointerup',finish);
    canvas.addEventListener('wheel',e => {
      e.preventDefault(); st.magnify=clamp(st.magnify*Math.exp(-e.deltaY*.0012),.45,2.8); tick(st);
    },{passive:false});
    if (typeof ResizeObserver === 'function') {
      st.observer=new ResizeObserver(()=>tick(st));
      st.observer.observe(canvas);
    }
    return st;
  }
  window.drawRing = (canvas,p,s,options={}) => {
    let st=states.get(canvas);
    if (!st) {st=setup(canvas);states.set(canvas,st);}
    if (options.view!==st.options.view || options.reset!==st.options.reset) {
      st.yaw=options.view==='front'?0:.67;
      st.pitch=options.view==='front'?0:.24;
      st.magnify=1;
    }
    Object.assign(st,{p,s,options:{...options}});
    tick(st);
  };
  function render(st) {
    const {canvas,p,s,options}=st;
    if (!p || !s) return;
    const box=canvas.getBoundingClientRect(), W=box.width,H=box.height;
    if (!W || !H) return;
    const dpr=Math.min(window.devicePixelRatio || 1,2);
    if(canvas.width!==Math.round(W*dpr) || canvas.height!==Math.round(H*dpr)) {
      canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    }
    const ctx=canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#f4f3ec';ctx.fillRect(0,0,W,H);
    const R=p.d/2, Ri=R-p.t, half=p.w/2;
    const cy=Math.cos(st.yaw),sy=Math.sin(st.yaw),cp=Math.cos(st.pitch),sp=Math.sin(st.pitch);
    const vx=[cy,0,-sy],vy=[-sp*sy,cp,-sp*cy],eye=[cp*sy,sp,cp*cy];
    const scale=Math.min(W*.72/(p.d+p.w*.4),H*.68/(p.d*1.15))*st.magnify*(options.zoom||1);
    const cx=W*.5,ccy=H*.535;
    const project=q=>[cx+scale*dot(q,vx),ccy-scale*dot(q,vy),dot(q,eye)];
    const point=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
    const parts=[];
    const grid=22;
    for(let i=0;i<W+grid;i+=grid) for(let j=0;j<H+grid;j+=grid) {
      ctx.fillStyle=i%(grid*5)===0 && j%(grid*5)===0?'#c4c5b9':'#d7d8cd';
      ctx.fillRect(i,j,1.05,1.05);
    }
    const shadowY=Math.min(H*.965,ccy+scale*(R+.10*p.w));
    ctx.save();ctx.translate(cx,shadowY);ctx.scale(1,.105);
    const rad=R*scale*.86;
    const shadow=ctx.createRadialGradient(0,0,0,0,0,rad);
    shadow.addColorStop(0,'rgba(54,43,24,.22)');shadow.addColorStop(.48,'rgba(54,43,24,.10)');shadow.addColorStop(1,'rgba(54,43,24,0)');
    ctx.fillStyle=shadow;ctx.fillRect(-rad,-rad,rad*2,rad*2);ctx.restore();
    function finishColor(n,a,material,band=0) {
      const facing=dot(n,eye);
      const rx=2*facing*n[0]-eye[0],ry=2*facing*n[1]-eye[1],rz=2*facing*n[2]-eye[2];
      const soft=.5+.5*(n[0]*-.48+n[1]*.69+n[2]*.53);
      const strip=Math.exp(-Math.pow((rx*.68+ry*.48+rz*.40-.14)/.24,2));
      const bounce=Math.exp(-Math.pow((rx*.18-ry*.78+rz*.22+.38)/.3,2));
      const wave=.5+.5*Math.cos(a*2.1-.5);
      const brush=.012*Math.sin(a*73+.4*band)+.014*Math.cos(a*41+band);
      let light=clamp(.18+.35*soft+.30*strip+.16*bounce+.07*wave+brush+band*.012,0,1);
      const palette=material==='collar'?[[71,49,25],[241,202,126]]:material==='edge'?[[98,73,38],[255,233,177]]:[[66,48,25],[243,206,139]];
      if(material==='inside') light=clamp(light*.83+.018,0,1);
      return 'rgb('+palette[0].map((v,i)=>Math.round(v+(palette[1][i]-v)*light)).join(',')+')';
    }
    function poly(vertices,normal,fill) {
      if (normal && dot(normal,eye)<-.002) return;
      const v=vertices.map(project);
      parts.push({z:v.reduce((sum,q)=>sum+q[2],0)/v.length,v,fill});
    }
    function line(a,b,color,width=1,bias=0) {
      const q=project(a),r=project(b);
      parts.push({z:(q[2]+r[2])/2+bias,v:[q,r],color,width});
    }
    // Fine circumferential tool marks follow the turned edges.
    function sleeve(ro,ri,z0,z1,mat='body',center=[0,0],sx=1,sy=1,holeRatio=null,tri=false) {
      const steps=tri?3:144;
      const phases=tri?Math.PI/2:0;
      const pos=(r,a,z,inner)=>[center[0]+r*sx*Math.cos(a),center[1]+r*(inner && holeRatio?holeRatio:sy)*Math.sin(a),z];
      for(let i=0;i<steps;i++) {
        const a=phases+TAU*i/steps,b=a+TAU/steps,m=(a+b)/2;
        const norm=[Math.cos(m)/sx,Math.sin(m)/sy,0],len=Math.hypot(...norm);
        norm[0]/=len;norm[1]/=len;
        const walls=[[ro,norm,mat,false],[ri,norm.map(x=>-x),mat==='body'?'inside':mat,true]];
        for (const [r,n,color,inner] of walls) {
          if (dot(n,eye)<=0) continue;
          const q=(aa,zz)=>pos(r,aa,zz,inner);
          let intervals=[[z0,z1]];
          if(mat==='body' && mobile){
            for(const f of (dual?['A','B']:['A'])){
              const middle=(f==='A'?p.angle:180-p.angle)*DEG;
              const sweep=Math.min(175*DEG,Math.abs(p.offset)*DEG+Math.acos(Ri/(R+.25))+Math.asin(Math.min(.95,p.ap/(2*Ri)))+DEG);
              if(Math.abs(Math.atan2(Math.sin(m-middle),Math.cos(m-middle)))>sweep)continue;
              const at=dual?(f==='A'?1:-1)*p.w/4:0;
              const track=dual?p.w/2:p.w,slot=p.shape==='ranura'?2.4*p.ap:p.ap;
              const hwin=Math.min(.72*track,Math.max(1.25,slot+1.2,.50*track))/2;
              intervals=intervals.flatMap(([u,v])=>[[u,Math.min(v,at-hwin)],[Math.max(u,at+hwin),v]].filter(([u,v])=>v>u));
            }
          }
          for(const [u,v] of intervals)poly([q(a,u),q(b,u),q(b,v),q(a,v)],n,finishColor(n,m,color));
          if (!tri && !inner && (z1-z0)>p.w*.12) {
            for (const f of [.07,.15,.86,.94]) line(q(a,z0+(z1-z0)*f),q(b,z0+(z1-z0)*f),f<.1||f>.9?'rgba(72,47,22,.27)':'rgba(255,231,171,.3)',.55,.002);
          }
        }
        for(const [z,sign] of [[z0,-1],[z1,1]]) {
          const n=[0,0,sign];
          if(dot(n,eye)<=0) continue;
          const q=(r,aa)=>pos(r,aa,z,r===ri);
          poly([q(ro,a),q(ro,b),q(ri,b),q(ri,a)],n,finishColor(n,m,mat==='collar'?mat:'edge',Math.cos(m)*2));
          line(q(ro,a),q(ro,b),'rgba(255,241,197,.72)',.75,.005);
          line(q(ri,a),q(ri,b),'rgba(65,46,23,.54)',.75,.005);
        }
      }
    }
    const mobile=p.mode!=='fijo',dual=p.mode==='movil2';
    const gap=options.explode?p.w*.56:0;
    const rc=mobile?R+p.clearance+p.g:R;
    sleeve(R,Ri,-half,half);
    if(mobile) {
      const lip=.08*p.w,edgeR=rc+.35;
      sleeve(edgeR,R-.15,-half-3*gap,-half+lip-3*gap,'edge');
      sleeve(edgeR,R-.15,half-lip,half,'edge');
      const lo=-half+lip+.18,hi=half-lip-.18;
      if(dual) {sleeve(rc,R+p.clearance,lo-2*gap,-.18-2*gap,'collar');sleeve(rc,R+p.clearance,.18-gap,hi-gap,'collar');}
      else sleeve(rc,R+p.clearance,lo-gap,hi-gap,'collar');
    }
    const oval=p.hook==='oval',tri=p.hook==='triangular',hookY=R+(oval?.10:.075)*p.d;
    const hookWidth=mobile?.08*p.w:.23*p.w;
    const hookCentres=mobile?[-half+hookWidth/2,half-hookWidth/2]:[0];
    for(const z of (p.hook==='muescas'?[]:hookCentres)) {
      const rx=.078*p.d,ry=(oval?.092:.073)*p.d,root=(mobile?rc+.6:R)-.029*p.d;
      const base=root-hookY,outline=tri?
        [[-1.22*rx,base],[1.22*rx,base],[.65*rx,.42*ry],[0,ry],[-.65*rx,.42*ry]]:
        Array.from({length:85},(_,i)=>{const a=(-25+i*230/84)*DEG;return [rx*Math.cos(a),ry*Math.sin(a)];}).concat([[-.65*rx,base],[.65*rx,base]]);
      const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
      const boundary=new Map();
      const facePoint=(a,inner,zz)=>{
        const d=[Math.cos(a),Math.sin(a)];
        let length=Infinity;
        if(inner)length=1/Math.hypot(d[0]/(.039*p.d),d[1]/((oval?.053:.034)*p.d));
        else if(boundary.has(a))length=boundary.get(a);
        else { outline.forEach((q,i)=>{
          const next=outline[(i+1)%outline.length],e=[next[0]-q[0],next[1]-q[1]],den=cross(d,e);
          if(Math.abs(den)<1e-10)return;
          const t=cross(q,e)/den,u=cross(q,d)/den;
          if(t>0 && u>=0 && u<=1)length=Math.min(length,t);
        });boundary.set(a,length);}
        if(!Number.isFinite(length))length=rx;
        return [d[0]*length,hookY+d[1]*length,zz];
      };
      const steps=96;
      for(let i=0;i<steps;i++){
        const a=TAU*i/steps,b=TAU*(i+1)/steps,lo=z-hookWidth/2,hi=z+hookWidth/2;
        for(const [zz,n] of [[lo,[0,0,-1]],[hi,[0,0,1]]]) {
          poly([facePoint(a,false,zz),facePoint(b,false,zz),facePoint(b,true,zz),facePoint(a,true,zz)],n,finishColor(n,(a+b)/2,'edge'));
        }
        for(const inner of [true,false]){
          const q=facePoint(a,inner,lo),v=facePoint(b,inner,lo),dx=v[0]-q[0],dy=v[1]-q[1],l=Math.hypot(dx,dy)||1,sg=inner?-1:1;
          const n=[sg*dy/l,-sg*dx/l,0];
          poly([q,v,facePoint(b,inner,hi),facePoint(a,inner,hi)],n,finishColor(n,(a+b)/2,'edge'));
        }
      }
    }
    // An aperture on the visible wall, including a shallow machined rim.
    function opening(theta,z) {
      const a=theta*DEG,n=[Math.cos(a),Math.sin(a),0];
      if(dot(n,eye)<=0) return;
      const rr=rc+.015,sz=Math.max(.1,p.ap)/2;
      const thickness=mobile?p.g:p.t, diaphragm=Math.min(p.g,thickness);
      const relief=((p.gnomon==='cónico'?diaphragm:0)+Math.max(0,thickness-diaphragm))*Math.sqrt(3);
      const make=(u,v)=>point(rr,a+u/rr,z+v);
      const square=p.shape==='cuadrado';
      const pos=(i,pad=0)=>{
        if(square) {
          const xy=[[-1,-1],[1,-1],[1,1],[-1,1]][i%4];
          return make(xy[0]*(sz+pad),xy[1]*(sz+pad));
        }
        const t=TAU*i/28;
        return make((sz+pad)*Math.cos(t),(sz+pad)*Math.sin(t)+(p.shape==='ranura'?Math.sign(Math.sin(t))*.7*p.ap:0));
      };
      const count=square?4:28;
      const dots=Array.from({length:count},(_,i)=>pos(i,relief));
      const q=dots.map(project),dep=project(point(rr,a,z))[2]+.05;
      parts.push({z:dep,v:q,fill:relief>.04?'#826237':'#332919'});
      if(relief>.04)parts.push({z:dep+.005,v:Array.from({length:count},(_,i)=>project(pos(i))),fill:'#332919'});
      for(let i=0;i<count;i++)line(pos(i,relief+.05),pos((i+1)%count,relief+.05),i<count/2?'#6b512c':'#e0c28a',.8,.065);
    }
    if(p.hook==='muescas'){
      const r=Math.min(.4,.21*p.t),y=R-p.t/2,z=half+r+.18,h=R+2.6;
      const wirePoint=(height,axial)=>[-(height-y)*Math.sin(p.pivot*DEG),y+gap+(height-y)*Math.cos(p.pivot*DEG),axial];
      const pts=[[h,-r-.08],[h,-z+.9],[h-.9,-z],[y,-z],[y,z],[h-.9,z],[h,z-.9],[h,r+.08]];
      pts.slice(1).forEach((v,i)=>line(wirePoint(...pts[i]),wirePoint(...v),'#a8b2b3',Math.max(1,2*r*scale)));
    }
    opening(s.angle,(Number(s.z)||0)-(mobile?(dual&&p.face==='B'?2:1)*gap:0));
    if(dual && window.sunringAngle) {
      const other=p.face==='B'?'A':'B';
      opening(window.sunringAngle(p,p.month,other)+(other==='A'?p.trimA:p.trimB),other==='A'?p.w/4-gap:-p.w/4-2*gap);
    }
    // Draw only on the visible inside wall. Skip half hours when densely grouped.
    const inside=(a)=>dot([-Math.cos(a),-Math.sin(a),0],eye)>0;
    const marks=Array.isArray(s.marks)?s.marks:[];
    const groups=new Map();
    for(const m of marks) {
      if(!Number.isFinite(m.angle) || !Number.isFinite(m.z))continue;
      const a=m.angle*DEG,key=[m.face,m.hour].join('|');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(m);
      if(inside(a)) {
        const h=.012*p.w;
        line(point(Ri-.018,a,m.z-h),point(Ri-.018,a,m.z+h),'#564529',.65,.025);
      }
    }
    for(const list of groups.values()) {
      list.sort((a,b)=>a.z-b.z);
      for(let j=1;j<list.length;j++) {
        const m=list[j-1],k=list[j],a=m.angle*DEG;
        const delta=Math.atan2(Math.sin((k.angle-m.angle)*DEG),Math.cos((k.angle-m.angle)*DEG));
        if(Math.abs(delta)>.6 || Math.abs(k.z-m.z)>.24*p.w || k.z===m.z)continue;
        const N=Math.max(1,Math.ceil(Math.abs(delta)*20));
        for(let i=0;i<N;i++){
          const u=i/N,v=(i+1)/N;
          if(inside(a+delta*(u+v)/2))line(point(Ri-.03,a+u*delta,m.z+(k.z-m.z)*u),point(Ri-.03,a+v*delta,m.z+(k.z-m.z)*v),'#58462d',.8,.035);
        }
      }
      const m=list[Math.floor(list.length/2)];
      if(!m || !Number.isInteger(m.hour) || m.hour%2 || !inside(m.angle*DEG))continue;
      const a=m.angle*DEG,z=m.z,r=Ri-.09,base=project(point(r,a,z));
      const tangent=project(point(r,a+1/r,z)),axial=project(point(r,a,z+1));
      parts.push({z:base[2]+.11,label:String(m.hour),base,tangent,axial,font:Math.min(p.w*.10,p.d*.03)});
    }
    if(options.rays && !gap && s.valid!==false && Number.isFinite(s.hit) && s.alt>0) {
      const a=s.angle*DEG,b=s.hit*DEG,z=Number(s.z)||0,start=point(s.rg||Ri,a,z),end=point(Ri-.08,b,s.targetZ);
      const direction=end.map((v,i)=>v-start[i]);
      for(let i=-12;i<45;i++) {
        const u=i/45,v=(i+1)/45;
        line(start.map((x,j)=>x+direction[j]*u),start.map((x,j)=>x+direction[j]*v),i<0?'rgba(209,133,27,.8)':'rgba(250,174,54,.88)',i<0?1.2:1.8,.045);
      }
      const v=project(end);
      parts.push({z:v[2]+.12,spot:v});
    }
    parts.sort((a,b)=>a.z-b.z);
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const item of parts) {
      if(item.label) {
        const [x,y]=item.base,t=item.tangent,v=item.axial;
        ctx.save();ctx.transform(t[0]-x,t[1]-y,v[0]-x,v[1]-y,x,y);
        ctx.fillStyle='#44321e';ctx.font=item.font+'px Georgia';ctx.textAlign='center';
        ctx.fillText(item.label,0,0);ctx.restore(); continue;
      }
      if(item.spot) {
        ctx.beginPath();ctx.arc(item.spot[0],item.spot[1],3,0,TAU);ctx.fillStyle='#fff3b9';ctx.fill();continue;
      }
      const v=item.v;
      ctx.beginPath();ctx.moveTo(v[0][0],v[0][1]);
      for(let i=1;i<v.length;i++)ctx.lineTo(v[i][0],v[i][1]);
      if(item.fill) {
        ctx.closePath();ctx.fillStyle=item.fill;ctx.fill();ctx.strokeStyle=item.fill;ctx.lineWidth=.55;ctx.stroke();
      } else {ctx.strokeStyle=item.color;ctx.lineWidth=item.width;ctx.stroke();}
    }
  }
})();
