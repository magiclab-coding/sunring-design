/* SunRing: geometry in millimetres, angles counterclockwise from +X. */
(() => {
  'use strict';
  const rad = Math.PI / 180;
  const mod = (v, n) => (v % n + n) % n;
  const starts = [0,31,59,90,120,151,181,212,243,273,304,334];
  const seasons = starts.map(start => {
    const y = 2 * Math.PI * (start + 14) / 365;
    const c = n => Math.cos(n*y), s = n => Math.sin(n*y);
    return {
      dec: 0.006918 - 0.399912*c(1) + 0.070257*s(1) - 0.006758*c(2)
        + 0.000907*s(2) - 0.002697*c(3) + 0.00148*s(3),
      eot: 229.18*(0.000075+0.001868*c(1)-0.032077*s(1)-0.014615*c(2)-0.040849*s(2))
    };
  });
  function angle(p,m,face) {
    if (p.mode === 'fijo') return +p.angle;
    const a = +p.angle + p.offset * Math.sin(seasons[m-1].dec) / Math.sin(23.44*rad);
    return p.mode === 'movil2' && face === 'B' ? 180-a : a;
  }
  window.sunringAngle = angle;
  function ray(p,m,hour,face,manual=false) {
    const two = p.mode === 'movil2', b = two && face === 'B';
    const ri = p.d/2-p.t, rg = p.mode === 'fijo' ? ri : p.d/2+p.clearance;
    const a = angle(p,m,face)+(manual&&p.mode!=='fijo'?(b?p.trimB:p.trimA):0), ar = a*rad, z = two ? (b?-1:1)*p.w/4 : 0;
    const latitude = p.lat*rad, delta = seasons[m-1].dec;
    const altitude = Math.asin(Math.max(-1,Math.min(1, Math.sin(latitude)*Math.sin(delta) +
      Math.cos(latitude)*Math.cos(delta)*Math.cos((hour-12)*15*rad))));
    const alt = altitude/rad, sunAngle = b ? Math.PI-altitude : altitude;
    const nx = Math.cos(ar), ny = Math.sin(ar);
    const sy=Math.sin(sunAngle),horizontal=Math.cos(sunAngle);
    const band=p.w/(two?2:1);
    const targetZ=p.w/2-(b?band:0)-(m+.55)*band/14;
    // Yaw the suspended ring around vertical until the spot reaches the month row.
    const axial=Math.abs(targetZ-z);
    function chord(yaw){
      const sx=horizontal*Math.cos(yaw),sz=Math.abs(horizontal)*Math.sin(yaw);
      const plane=sx*sx+sy*sy,dot=nx*sx+ny*sy;
      const disc=(rg*dot)**2-plane*(rg*rg-ri*ri);
      if(dot<=0||disc<=0||plane<1e-10)return null;
      const length=(rg*dot+Math.sqrt(disc))/plane;
      return {length,sx,dot,dz:length*sz};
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
    const {sx=0,dot=0,length=0}=solution||{};
    const incline=Math.sqrt(Math.max(0,1-dot*dot))/Math.max(1e-9,dot);
    const thickness = p.mode === 'fijo' ? Math.min(p.g,p.t) : p.g;
    const slope = p.gnomon === 'cónico' ? Math.sqrt(3) : 0;
    const shift = Math.max(0,incline-slope)*thickness;
    let reason = '';
    if (alt <= 0) reason = 'Sol bajo el horizonte';
    else if (!solution) reason = 'El rayo no alcanza la banda del mes';
    else if (shift > p.ap/2) reason = 'Rayo central recortado por el diafragma';
    if (!reason && p.mode==='fijo' && Math.max(0,incline-Math.sqrt(3))*(p.t-thickness)+shift>p.ap/2)
      reason = 'Rayo central recortado por el cuerpo';
    let hit = reason ? null : mod(Math.atan2(rg*ny-length*sy,rg*nx-length*sx)/rad,360);
    if(hit!==null && p.mode!=='fijo') {
      const windowCenter=b?180-p.angle:+p.angle;
      const half=Math.min(175,Math.abs(p.offset)+Math.acos(ri/rg)/rad+
        Math.asin(Math.min(.95,p.ap/(2*ri)))/rad+1);
      if(Math.abs(mod(hit-windowCenter+180,360)-180)<=half) {
        reason='El impacto cae en la ventana del cuerpo';hit=null;
      }
    }
    return {alt,angle:a,rg,ri,z,targetZ,hit,length,valid:!reason,reason};
  }
  // A single-stroke digit alphabet keeps the laser geometry independent of fonts.
  const glyphs = {
    '0':['103041433414030110'], '1':['01202024','0444'],
    '2':['0110304142120444'], '3':['003041322242433404'],
    '4':['3034','300342'], '5':['4000023242433404'],
    '6':['3010010304143443423202'], '7':['004014'],
    '8':['1030413222120110','123242433414030212'],
    '9':['4232120101103041433404'], A:['042044','1232'], B:['040030413202','023242433404'],
    '/':['0440'], '-':['0242']
  };
  const fmt = v => Number(v.toFixed(4));
  function label(s,x,y,h) {
    let path = '';
    for (const ch of String(s)) {
      for (const line of glyphs[ch] || []) {
        for (let i=0; i+1<line.length;i+=2)
          path += (i?'L':'M') + fmt(x+Number(line[i])*h*.17)+' '+fmt(y+Number(line[i+1])*h*.25);
      }
      x += .88*h;
    }
    return '<path d="'+path+'"/>';
  }
  function poly(x1,y1,x2,y2) {
    return '<path d="M'+fmt(x1)+' '+fmt(y1)+'L'+fmt(x2)+' '+fmt(y2)+'"/>';
  }
  function svg(w,h,parts,title) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+fmt(w)+'mm" height="'+fmt(h)+'mm" viewBox="0 0 '+fmt(w)+' '+fmt(h)+'"><title>'+title+'</title><desc>Milímetros. Origen angular +Y, avance antihorario mirando desde +Z. Arriba = +Z.</desc><g fill="none" stroke="#1b2632" stroke-width="0.065" stroke-linecap="round" stroke-linejoin="round">'+parts.join('')+'</g></svg>';
  }
  const devX = (a,r) => mod(a-90,360)*rad*r;
  const names='ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC'.split(' ');
  const inscription=(value,x,y,size,italic=false)=>`<text x="${fmt(x)}" y="${fmt(y)}" font-family="Georgia,serif" font-style="${italic?'italic':'normal'}" font-size="${fmt(size)}" fill="#202827" stroke="none">${value}</text>`;
  const signature=p=>`✧ SunRing ✧　${Math.abs(p.lat).toFixed(4)}°${p.lat<0?'S':'N'}　${Math.abs(p.lon).toFixed(4)}°${p.lon<0?'O':'E'}`;
  function rose(x,y,r){
    let petals='';
    for(let i=0;i<8;i++)petals+=`<path transform="rotate(${i*45})" d="M0 0 Q-.24 -.48 0 -1 Q.24 -.48 0 0Z"/>`;
    return `<g transform="translate(${x} ${y}) scale(${r})" stroke-width=".045">${petals}<circle r=".19"/><circle r="1.14" stroke-dasharray=".13 .11"/></g>`;
  }
  function pattern(p) {
    const ri=p.d/2-p.t, length=2*Math.PI*ri, width=+p.w;
    const faces=p.mode==='movil2'?['A','B']:['A'];
    const paths=[], marks=[], bh=width/faces.length;
    for (const [idx,face] of faces.entries()) {
      const y0=idx*bh, step=bh/14, font=Math.min(.75*step,1.7);
      const row=m=>y0+(m+.55)*step;
      if(idx) paths.push(poly(0,y0,length,y0));
      paths.push(label(face,.22,y0+.14*step,font));
      for(let m=1;m<=12;m++) {
        const y=row(m);
        paths.push(inscription(names[m-1],.3,y+font*.35,font*1.13));
      }
      const occupied=[];
      for (let h=12;h>=0;h--) {
        const points=[];
        let prev=null;
        for(let m=1;m<=12;m++) {
          const r=ray(p,m,h,face);
          if (!r.valid) {prev=null;continue;}
          const x=devX(r.hit,ri), y=row(m);
          points.push({x,y,m});
          marks.push({angle:r.hit,z:width/2-y,hour:h,month:m,face});
          paths.push(poly(x,Math.max(y0,y-.13*step),x,Math.min(y0+bh,y+.13*step)));
          if(prev) {
            const dx=x-prev.x;
            if(Math.abs(dx)<length/2) paths.push(poly(prev.x,prev.y,x,y));
            else {
              const end=dx>0?0:length, virtual=x+(dx>0?-length:length);
              const mid=prev.y+(y-prev.y)*(end-prev.x)/(virtual-prev.x);
              paths.push(poly(prev.x,prev.y,end,mid),poly(length-end,mid,x,y));
            }
          }
          prev={x,y};
        }
        for(const point of points) {
          const text=String(h), tw=(text.length*.88+.22)*font;
          const x=point.x+.18*font,y=point.y-.85*font;
          if(x<3*font || x+tw>=length || occupied.some(box=>x<box.x+box.w&&x+tw>box.x&&Math.abs(y-box.y)<font*1.2)) continue;
          paths.push(inscription(text,x,y+font*.85,font*1.14)); occupied.push({x,y,w:tw}); break;
        }
      }
    }
    paths.push(inscription(signature(p),length*.12,width*.055,width*.049,true));
    return {marks,svg:svg(length,width,paths,'SunRing · Interior · base anual, día 15 · horas de mañana; tarde = 24 − lectura')};
  }
  function calendar(p) {
    const fixed=p.mode==='fijo';
    const r=p.d/2+(fixed?0:p.clearance+Number(p.g)+.35),w=+p.w, length=2*Math.PI*r,paths=[];
    if(fixed){
      paths.push(inscription('SunRing',length*.30,w*.55,w*.265,true),
        inscription(signature(p).split('　').slice(1).join('　'),length*.30,w*.69,w*.064));
      for(const cx of [.22,.66])paths.push(rose(length*cx,w*.48,w*.095));
      for(const y of [.13,.87]){
        paths.push(poly(.4,w*y,length-.4,w*y),poly(.4,w*y+.23,length-.4,w*y+.23));
        for(let j=0;j<12;j++){
          const x=(j+.5)*length/12,dir=y<.5?1:-1;
          paths.push(`<path transform="translate(${x} ${w*y}) scale(${w*.052} ${dir*w*.052})" stroke-width=".085" d="M-3 0 Q-2.1 .1 -1.5 .75 T0 .6 Q.6 1.3 1.5 .75 T3 0 M-.42 .68 L0 1.25 .42 .68"/>`);
        }
      }
      return svg(length,w,paths,'SunRing · Firma exterior del cuerpo fijo');
    }
    const faces=p.mode==='movil2'?['A','B']:['A'];
    for (const [i,face] of faces.entries()) {
      const base=i*w/faces.length,bh=w/faces.length;
      // Transfer template wraps around the finished lips, spanning the collar.
      const dates=names.map((name,j)=>({name,x:devX(angle(p,j+1,face),r)})).sort((a,b)=>a.x-b.x);
      const lip=.08*w, edge=i===0?lip:w-lip,sign=i===0?-1:1;
      const centre=(dates[0].x+dates[11].x)/2, spacing=Math.min(length*.047,lip*2.1);
      dates.forEach(({name,x},j)=>{
        const start=Math.max(spacing*.4,Math.min(length-11.6*spacing,centre-5.5*spacing));
        const target=start+j*spacing;
        paths.push(poly(x,edge,target,edge+sign*lip*.47));
        paths.push(inscription(name,target-.32*spacing,edge+sign*lip*.72+lip*.14,lip*.43));
      });
      paths.push(inscription('❧ SunRing ❧',length*.46,i===0?lip*.72:w-lip*.23,lip*.65,true));
    }
    return svg(length,w,paths,'SunRing · Plantilla de transferencia sobre los labios fijos; índice en el borde del collar');
  }
  let lastKey='',lastPattern;
  window.solar = function(p) {
    const key=JSON.stringify([p.d,p.w,p.t,p.mode,p.angle,p.offset,p.lat,p.lon,p.g,p.clearance,p.gnomon,p.ap]);
    if(key!==lastKey){lastPattern={...pattern(p),calendarSvg:calendar(p)};lastKey=key;}
    const season=seasons[p.month-1];
    return {...lastPattern,...ray(p,p.month,p.hour,p.face,true),dec:season.dec/rad,eot:season.eot,
      utc:mod(p.hour-(4*p.lon+season.eot)/60,24)};
  };
})();
