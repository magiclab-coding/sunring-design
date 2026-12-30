/* Instrument viewer, orthographic or in perspective. Coordinates and lengths follow the CAD model. */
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
    const st = {canvas,yaw:.67,pitch:.24,magnify:1,panX:0,panY:0,active:new Map(),options:{}};
    solarCamera(canvas,st,()=>tick(st),{pan:true,home:()=>document.getElementById("reset").click()});
    return st;
  }
  window.drawRing = (canvas,p,s,options={}) => {
    let st=states.get(canvas);
    if (!st) {st=setup(canvas);states.set(canvas,st);}
    if (options.view!==st.options.view || options.reset!==st.options.reset) {
      // De frente la cámara acompaña al anillo: no se le suma el giro que hace para dar la hora.
      st.frontal=options.view==='front';
      [st.yaw,st.pitch]=options.view==='front'?onPedestal(p)?pedestalFront(p):[0,0]:[.93,.55];
      st.magnify=1;st.panX=st.panY=0;
    }
    if(options.dateFocus!==st.options.dateFocus){[st.yaw,st.pitch]=options.explode?[1.43,.12]:s.orbit;st.frontal=false}
    // Copia de p: el taller lo cambia al momento y el dibujo siguiente aún llega con la solución anterior.
    Object.assign(st,{p:{...p},s,options:{...options}});
    tick(st);
  };
  const cached=new Map();
  function texture(svg,refresh){
    if(cached.has(svg))return cached.get(svg);
    if(cached.size>20)cached.clear();
    const img=new Image();cached.set(svg,null);
    const [,w,h]=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)/);
    img.onload=()=>{cached.set(svg,img);refresh()};
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace(/width="[^"]+" height="[^"]+"/,(wide=>'width="'+wide+'" height="'+Math.ceil(wide*h/w)+'"')(Math.min(2048,Math.floor(4096*w/h)))));
    return null;
  }
  function render(st){
    const {canvas,p,s,options}=st;if(!p||!canvas.clientWidth)return;
    const W=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)}
    const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
    const g=ringGeometry(p),bail=pendant(p),dual=p.mode==='movil2',mobile=p.mode!=='fijo'&&!onPedestal(p),half=p.w/2;
    const gap=mobile&&options.explode?(dual?ringSpread(p).gap:Math.max(p.d*.68,p.w*.85)):0;
    const out=dual&&gap?ringSpread(p):{middle:0,collarA:0,ringA:0,collarB:0,ringB:0,length:p.w,shift:0};
    const frame=ringView(p,gap,options.perspective),scale=H/solarFrame(W,H,frame.wide,frame.tall,1.07)*st.magnify*(options.zoom||1);
    const stand=onPedestal(p),orbit=st.yaw+(options.spinAngle||0)+(gap||st.frontal?0:(s.turn||0)*DEG);drawRose(p,s,orbit,st.pitch,!gap&&!stand);
    const cy=Math.cos(orbit),sy=Math.sin(orbit),cp=Math.cos(st.pitch),sp=Math.sin(st.pitch);
    // En el pedestal el anillo está inclinado: la cámara se pasa a sus ejes. Sin WebGL no se dibuja el soporte.
    const yaw=(s.heading||0)*DEG,turned=([x,y,z])=>[x*Math.cos(yaw)-z*Math.sin(yaw),y,z*Math.cos(yaw)+x*Math.sin(yaw)]; // La base giratoria lleva el anillo consigo.
    const tilted=v=>stand?toRing(p,turned(v)):v;
    const eye=tilted([cp*sy,sp,cp*cy]),vx=tilted([cy,0,-sy]),vy=tilted([-sp*sy,cp,-sp*cy]);
    const lens=options.perspective?frame.distance:0,shiftZ=dual?-out.shift:1.5*gap;
    function proj(x,y,z){const q=[x,y,z+shiftZ],near=dot(q,eye),f=lens?scale*lens/(lens-near):scale;return [W/2+st.panX+f*dot(q,vx),H*.51+st.panY-f*dot(q,vy),near]}
    // En perspectiva una cara se ve si mira hacia la cámara desde donde está, no según su dirección.
    const faces=(n,x,y,z)=>lens?n[0]*(eye[0]*lens-x)+n[1]*(eye[1]*lens-y)+n[2]*(eye[2]*lens-z-shiftZ)>0:dot(n,eye)>0;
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
      function ends(a){const x=ro*Math.cos(a)-bail.shift,dip=body&&hasNotches(p)&&Math.sin(a)>0&&Math.abs(x)<g.notch?.42*g.notch+Math.sqrt(Math.max(0,g.notch**2-x*x)):0;
        return [lo+(Math.abs(lo+half)<1e-6?dip:0),hi-(Math.abs(hi-half)<1e-6?dip:0)]}
      for(let j=0;j<N;j++){
        const a=Math.PI/2+theta+j*TAU/N,b=a+TAU/N,m=(a+b)/2,normal=[Math.cos(m),Math.sin(m),0];
        if(opening&&Math.cos(m-opening.center)>opening.cosSweep)continue;
        const [l,h]=ends(a),[L,J]=ends(b);
        for(const [r,sign] of [[ro,1],[ri,-1]]){
          const n=normal.map(v=>v*sign);if(!faces(n,r*normal[0],r*normal[1],(l+h)/2+shift))continue;
          const v=[pt(r,a,h+shift),pt(r,b,J+shift),pt(r,b,L+shift),pt(r,a,l+shift)];
          const tex=sign===1?map:(body&&Math.abs(ri-g.inner)<.001?interior:null);
          face(v,shade(n,metal),tex,[j/N,(half-h)/p.w,(j+1)/N,(half-l)/p.w]);
        }
        for(const [z,Z,sign] of [[l,L,-1],[h,J,1]])if(faces([0,0,sign],ro*normal[0],ro*normal[1],z+shift))face([pt(ro,a,z+shift),pt(ro,b,Z+shift),pt(ri,b,Z+shift),pt(ri,a,z+shift)],shade([0,0,sign],metal));
      }
      if(!bore)return;
      const [a,z]=bore,n=[Math.cos(a),Math.sin(a),0];if(lens?!faces(n,ro*n[0],ro*n[1],z+shift):dot(n,eye)<.08)return;
      const {mouth,mouthZ}=sunlightEngraving(p);
      for(let j=0;j<40;j++){
        const point=(r,t,rad,tall=rad)=>pt(r,a+rad*Math.cos(t)/r,z+shift+tall*Math.sin(t));
        const t=j*TAU/40,u=t+TAU/40;
        const v=[point(ro+.025,t,mouth,mouthZ),point(ro+.025,u,mouth,mouthZ),point(ri,u,p.ap/2),point(ri,t,p.ap/2)];
        face(v,shade([Math.cos(a)*.5-Math.sin(a)*.75*Math.cos(t),Math.sin(a)*.5+Math.cos(a)*.75*Math.cos(t),-.75*Math.sin(t)],metal));
        parts[parts.length-1].depth=pt(ro,a,z+shift)[2]+.16;
      }
    }
    if(!mobile)sleeve(g.inner,g.outer,-half,half,0,p.metal,ext,0,stand?null:[p.angle*DEG,0],true);
    else{
      // El doble abre por los dos lados. El aro central sale hacia +Z, y la chaveta se enseña bajo el cuerpo.
      if(dual){
        sleeve(g.inner,g.seat,g.span/2,half,0,p.metal,null,0,null,true);
        sleeve(g.seat+.06,g.outer,g.span/2,half,out.ringA,p.metal,ext,0,null,true);
        if(g.separator)sleeve(g.track+.06,g.outer,-g.separator/2,g.separator/2,out.middle,p.metal,ext);
        if(gap){
          const k=ringKey(p),b=k.width/2,drop=.3*g.outer,step=g.track-.05,end=g.span/2;
          const teeth=[[-half,-end],[end,half],...(g.separator?[[-g.separator/2,g.separator/2]]:[])];
          for(const [z0,z1,r1,r2] of [[-half,half,g.track-k.deep,step],...teeth.map(([l,h])=>[l,h,step,g.track+k.high])]){
            const at=(x,y,c)=>proj(x*b,-drop-(y>0?r1:r2),c>0?z1:z0);
            for(const [n,q] of [[[1,0,0],[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],[[0,1,0],[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]]])
              for(const sign of [1,-1])if(faces(n.map(c=>c*sign),n[0]*sign*b,-drop-(n[1]*sign>0?r1:r2),n[2]*sign>0?z1:z0))face(q.map(v=>at(...v.map((c,i)=>n[i]?c*sign:c))),shade(n.map(c=>c*sign),p.band));
          }
        }
      }else sleeve(g.inner,g.outer,g.span/2,half,0,p.metal,ext,0,null,true);
      const windows=(dual?[-g.center,g.center]:[0]).map(z=>{const win=sunringWindow(p,z<0?'B':'A');return {z,center:win.center*DEG,cosSweep:Math.cos(win.half*DEG)}});
      let floor=-g.span/2;
      for(const win of windows){
        sleeve(g.inner,g.track,floor,win.z-g.windowHalf,0,p.metal,null,0,null,true);
        sleeve(g.inner,g.track,win.z-g.windowHalf,win.z+g.windowHalf,0,p.metal,null,0,null,true,win);
        floor=win.z+g.windowHalf;
      }
      sleeve(g.inner,g.track,floor,g.span/2,0,p.metal,null,0,null,true);
      sleeve(g.inner,g.seat,-half,-g.span/2,0,p.metal,null,0,null,true);
      sleeve(g.seat+.06,g.outer,-half,-g.span/2,dual?-out.ringB:-3*gap,p.metal,ext,0,null,true);
      (dual?['A','B']:['A']).forEach((side,i)=>{const a=(sunringAngle(p,p.month,side))*DEG,z=i?-g.center:g.center;
        sleeve(g.optical,g.optical+g.bandWall,z-g.halfBand,z+g.halfBand,dual?(i?-out.collarB:out.collarA):-gap,p.band,img(s.bandSvg[i]),0,[a,z])});
    }
    parts.sort((a,b)=>a.depth-b.depth);
    for(const {v,color,map,uv} of parts){
      ctx.beginPath();v.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=.55;ctx.stroke();
      if(!map)continue;
      const [x,y,X,Y]=uv,du=(X-x)*map.width,dv=(Y-y)*map.height;if(du<=0||dv<=0)continue;
      ctx.save();ctx.clip();ctx.transform((v[1][0]-v[0][0])/du,(v[1][1]-v[0][1])/du,(v[3][0]-v[0][0])/dv,(v[3][1]-v[0][1])/dv,v[0][0],v[0][1]);
      ctx.drawImage(map,x*map.width,y*map.height,du,dv,0,0,du,dv);ctx.restore();
    }
    const gold=p.band==='acero'?'#b9c3c8':'#d8ab5c',steel=p.metal==='bronce'?'#ad7950':'#a0a9ad';
    // Trazos del colgante en el plano (z,y): se dibuja cada uno con su sombra y su brillo.
    function stroke(points,r,color,close=false){
      ctx.beginPath();ctx.lineCap=ctx.lineJoin='round';
      points.forEach(([z,y,x=0],i)=>{const [X,Y]=proj(bail.shift+x,y+gap,z);if(i)ctx.lineTo(X,Y);else ctx.moveTo(X,Y)});
      if(close){ctx.closePath();ctx.fillStyle=color;ctx.fill('evenodd')}
      ctx.lineWidth=Math.max(1,2*r*scale);ctx.strokeStyle=color;ctx.stroke();
      ctx.lineWidth*=.32;ctx.strokeStyle='#ffffff88';ctx.stroke();
    }
    const u=bail.u,R=g.outer,turnOf=(z,y,r)=>Array.from({length:33},(_,i)=>[z+r*Math.cos(i*TAU/32),y+r*Math.sin(i*TAU/32)]);
    const both=list=>[list,list.map(([z,y])=>[-z,y])];
    if(p.hook==='asa'){
      // Lo que queda bajo la pared no se dibuja.
      for(const [a,b,c,r] of bail.wires)for(const half of both(Array.from({length:13},(_,i)=>curve(a,b,c,i/12)).filter(q=>q[1]>R-.4*u)))if(half.length>1)stroke(half,r,gold);
      stroke(turnOf(0,bail.eye,1.15*u),.8*bail.wire,gold);
    }else if(p.hook==='pomo'){
      const [a,b,c]=bail.bridge,arch=Array.from({length:17},(_,i)=>curve(a,b,c,i/16));
      stroke([...arch,...arch.slice(0,-1).reverse().map(([z,y])=>[-z,y])],.42*u,steel);
      stroke([[0,R+2.9*u],[0,R+5.1*u]],.55*u,gold);stroke([[-.6*u,R+3.1*u],[.6*u,R+3.1*u]],.3*u,gold);
      stroke([[0,R+4.05*u],[0,R+4.2*u]],.85*u,gold);stroke(turnOf(0,R+6.35*u,1.15*u),.36*u,gold);
    }else if(p.hook==='fronton'){
      const H=bail.height,edge=Array.from({length:25},(_,i)=>[pedimentHalf(bail,i/24),R+Math.max(.5*u,i/24*H)]);
      stroke([...edge,...edge.slice().reverse().map(([z,y])=>[-z,y])],.1*u,steel,true);
      stroke(turnOf(0,R+H,.75*u),.28*u,steel);stroke(turnOf(0,R+H+1.9*u,1.75*u).map(([x,y])=>[0,y,x]),.3*u,gold);
    }else if(p.hook==='marca'&&!gap)for(const sign of [-1,1]){
      const {depth,length}=bail.mark,tip=[0,R,sign*(half-length)],cut=[[-depth,R,sign*half],[0,R-depth,sign*half],[depth,R,sign*half]].map(q=>proj(...q));
      if(eye[1]<=0)continue;
      ctx.beginPath();for(const [i,q] of [...cut,proj(...tip)].entries())i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);ctx.closePath();ctx.fillStyle='#39444a';ctx.fill();
    }
    if(options.rays&&s.valid&&!gap){
      const a=pt(s.rg,(stand?90-s.hole:s.angle)*DEG,s.z),b=pt(g.inner,s.hit*DEG,s.targetZ);ctx.strokeStyle='#e7ae4c';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.fillStyle='#ffefb0';ctx.beginPath();ctx.arc(b[0],b[1],2.4,0,TAU);ctx.fill();
    }
  }
})();
