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
      st.yaw=options.view==='front'?0:.93;
      st.pitch=options.view==='front'?0:.55;
      st.magnify=1;
    }
    if(options.dateFocus!==st.options.dateFocus)[st.yaw,st.pitch]=options.explode?[1.43,.12]:s.orbit;
    Object.assign(st,{p,s,options:{...options}});
    tick(st);
  };
  const cached=new Map();
  function texture(svg,refresh){
    if(cached.has(svg))return cached.get(svg);
    if(cached.size>20)cached.clear();
    const img=new Image();cached.set(svg,null);
    const [,w,h]=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)/);
    img.onload=()=>{cached.set(svg,img);refresh()};
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace(/width="[^"]+" height="[^"]+"/,'width="2048" height="'+Math.ceil(2048*h/w)+'"'));
    return null;
  }
  function render(st){
    const {canvas,p,s,options}=st;if(!p||!canvas.clientWidth)return;
    const W=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)}
    const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
    const g=ringGeometry(p),dual=p.mode==='movil2',mobile=p.mode!=='fijo',half=p.w/2;
    const gap=mobile&&options.explode?Math.max(p.d*.68,p.w*.85):0;
    const scale=Math.min(W,H)/(1.26*p.d+.23*p.w+gap*2.45)*st.magnify*(options.zoom||1);
    const cy=Math.cos(st.yaw+(options.spinAngle||0)+(gap?0:(s.yaw||0)*DEG)),sy=Math.sin(st.yaw+(options.spinAngle||0)+(gap?0:(s.yaw||0)*DEG)),cp=Math.cos(st.pitch),sp=Math.sin(st.pitch);
    const eye=[cp*sy,sp,cp*cy],vx=[cy,0,-sy],vy=[-sp*sy,cp,-sp*cy];
    function proj(x,y,z){const q=[x,y,z+1.5*gap];return [W/2+scale*dot(q,vx),H*.51-scale*dot(q,vy),dot(q,eye)]}
    const pt=(r,a,z)=>proj(r*Math.cos(a),r*Math.sin(a),z);
    const back=ctx.createRadialGradient(W*.5,H*.43,0,W*.5,H*.5,W*.75);back.addColorStop(0,'#556168');back.addColorStop(1,'#152126');ctx.fillStyle=back;ctx.fillRect(0,0,W,H);
    const parts=[],img=svg=>texture(svg,()=>tick(st)),ext=img(s.previewOuter),interior=img(boreTexture(s.previewInner));
    function face(v,color,map,uv){parts.push({v,color,map,uv,depth:v.reduce((n,q)=>n+q[2],0)/v.length})}
    function shade(n,metal){
      const e=dot(n,eye),r=n.map((x,j)=>2*e*x-eye[j]);
      const a=Math.atan2(r[2],r[0]),light=.29+.18*Math.max(n[1],0)+.70*Math.pow(Math.max(0,Math.cos(a*2.7+.6*r[1])),8)+.53*Math.pow(Math.max(0,Math.cos(a*2-1.6)),17);
      const tint=metal==='oro'?[237,185,91]:metal==='bronce'?[203,148,101]:[212,222,228];
      return 'rgb('+tint.map(x=>Math.min(255,Math.round(x*Math.sqrt(light)))).join(',')+')';
    }
    function sleeve(ri,ro,lo,hi,shift,metal,map,theta=0,bore=null,body=false,opening=null){
      const N=200;
      function ends(a){const x=ro*Math.cos(a),dip=body&&p.hook==='muescas'&&Math.sin(a)>0&&Math.abs(x)<g.notch?.42*g.notch+Math.sqrt(Math.max(0,g.notch**2-x*x)):0;
        return [lo+(Math.abs(lo+half)<1e-6?dip:0),hi-(Math.abs(hi-half)<1e-6?dip:0)]}
      for(let j=0;j<N;j++){
        const a=Math.PI/2+theta+j*TAU/N,b=a+TAU/N,m=(a+b)/2,normal=[Math.cos(m),Math.sin(m),0];
        if(opening&&Math.cos(m-opening.center)>opening.cosSweep)continue;
        const [l,h]=ends(a),[L,J]=ends(b);
        for(const [r,sign] of [[ro,1],[ri,-1]]){
          const n=normal.map(v=>v*sign);if(dot(n,eye)<=0)continue;
          const v=[pt(r,a,h+shift),pt(r,b,J+shift),pt(r,b,L+shift),pt(r,a,l+shift)];
          const tex=sign===1?map:(body&&Math.abs(ri-g.inner)<.001?interior:null);
          face(v,shade(n,metal),tex,[j/N,(half-h)/p.w,(j+1)/N,(half-l)/p.w]);
        }
        for(const [z,Z,sign] of [[l,L,-1],[h,J,1]])if(eye[2]*sign>0)face([pt(ro,a,z+shift),pt(ro,b,Z+shift),pt(ri,b,Z+shift),pt(ri,a,z+shift)],shade([0,0,sign],metal));
      }
      if(!bore)return;
      const [a,z]=bore,n=[Math.cos(a),Math.sin(a),0];if(dot(n,eye)<.08)return;
      const mouth=sunlightEngraving(p).mouth;
      for(let j=0;j<40;j++){
        const point=(r,t,rad)=>pt(r,a+rad*Math.cos(t)/r,z+shift+rad*Math.sin(t));
        const t=j*TAU/40,u=t+TAU/40;
        const v=[point(ro+.025,t,mouth),point(ro+.025,u,mouth),point(ri,u,p.ap/2),point(ri,t,p.ap/2)];
        face(v,shade([Math.cos(a)*.5-Math.sin(a)*.75*Math.cos(t),Math.sin(a)*.5+Math.cos(a)*.75*Math.cos(t),-.75*Math.sin(t)],metal));
        parts[parts.length-1].depth=pt(ro,a,z+shift)[2]+.16;
      }
    }
    if(!mobile)sleeve(g.inner,g.outer,-half,half,0,p.metal,ext,0,[p.angle*DEG,0],true);
    else{
      sleeve(g.inner,g.outer,g.span/2,half,0,p.metal,ext,0,null,true);
      const windows=(dual?[-g.center,g.center]:[0]).map(z=>{const win=sunringWindow(p,z<0?'B':'A');return {z,center:win.center*DEG,cosSweep:Math.cos(win.half*DEG)}});
      let floor=-g.span/2;
      for(const win of windows){
        sleeve(g.inner,g.track,floor,win.z-g.windowHalf,0,p.metal,null,0,null,true);
        sleeve(g.inner,g.track,win.z-g.windowHalf,win.z+g.windowHalf,0,p.metal,null,0,null,true,win);
        floor=win.z+g.windowHalf;
      }
      sleeve(g.inner,g.track,floor,g.span/2,0,p.metal,null,0,null,true);
      sleeve(g.inner,g.seat,-half,-g.span/2,0,p.metal,null,0,null,true);
      sleeve(g.seat+.06,g.outer,-half,-g.span/2,-3*gap,p.metal,ext,0,null,true);
      (dual?['A','B']:['A']).forEach((side,i)=>{const a=(sunringAngle(p,p.month,side)+(i?p.trimB:p.trimA))*DEG,z=i?-g.center:g.center;
        sleeve(g.optical,g.optical+g.bandWall,z-g.halfBand,z+g.halfBand,-(i+1)*gap,p.band,img(s.bandSvg[i]),0,[a,z])});
    }
    parts.sort((a,b)=>a.depth-b.depth);
    for(const {v,color,map,uv} of parts){
      ctx.beginPath();v.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=.55;ctx.stroke();
      if(!map)continue;
      const [x,y,X,Y]=uv,du=(X-x)*map.width,dv=(Y-y)*map.height;if(du<=0||dv<=0)continue;
      ctx.save();ctx.clip();ctx.transform((v[1][0]-v[0][0])/du,(v[1][1]-v[0][1])/du,(v[3][0]-v[0][0])/dv,(v[3][1]-v[0][1])/dv,v[0][0],v[0][1]);
      ctx.drawImage(map,x*map.width,y*map.height,du,dv,0,0,du,dv);ctx.restore();
    }
    if(p.hook!=='muescas'){
      const bail=suspension(p);
      ctx.beginPath();ctx.lineCap='round';ctx.lineJoin='round';
      bail.points.forEach(([z,y],i)=>{const [X,Y]=proj(0,y+gap,z);if(i)ctx.lineTo(X,Y);else ctx.moveTo(X,Y)});
      ctx.lineWidth=bail.r*scale*2;ctx.strokeStyle=p.metal==='bronce'?'#ad7950':'#a0a9ad';ctx.stroke();
      ctx.lineWidth*=.42;ctx.strokeStyle='#eee4cc';ctx.stroke();
    }
    if(options.rays&&s.valid&&!gap){
      const a=pt(s.rg,s.angle*DEG,s.z),b=pt(g.inner,s.hit*DEG,s.targetZ);ctx.strokeStyle='#e7ae4c';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.fillStyle='#ffefb0';ctx.beginPath();ctx.arc(b[0],b[1],2.4,0,TAU);ctx.fill();
    }
  }
})();
