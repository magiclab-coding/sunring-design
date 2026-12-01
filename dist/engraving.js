// Developments use arc length from +Y; top edge is +Z.
const ringMonthNames='ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC'.split(' ');
const ringArc=(a,r)=>((a-90)%360+360)%360*Math.PI*r/180;
const boreArc=(a,r)=>ringArc(180-a,r);
// The bore is developed looking at its reading surface. Both renderers use
// counterclockwise cylinder coordinates, so reverse U when applying that map.
function boreTexture(svg){
  const width=svg.match(/viewBox="0 0 ([\d.]+)/)[1];
  return svg.replace('</title>',`</title><g transform="translate(${width} 0) scale(-1 1)">`).replace('</svg>','</g></svg>');
}
function ringEngravings(p,calculate,angle){
  const g=ringGeometry(p),w=p.w,inside=2*Math.PI*g.inner,outside=2*Math.PI*g.outer;
  const names=ringMonthNames;
  const f=n=>Number(n.toFixed(4)),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const arc=ringArc;
  const line=(x,y,X,Y)=>`<path d="M${f(x)} ${f(y)}L${f(X)} ${f(Y)}"/>`;
  const text=(s,x,y,h,anchor='middle')=>`<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-family="DejaVu Sans,Arial,sans-serif" font-size="${f(h)}" fill="#171b1d" stroke="none">${esc(s)}</text>`;
  const make=(length,parts,title)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${f(length)}mm" height="${w}mm" viewBox="0 0 ${f(length)} ${w}"><title>${title}</title><g fill="none" stroke="#22272b" stroke-width=".078" stroke-linecap="round">${parts.join('')}</g></svg>`;
  const coord=(n,pos,neg)=>{const minutes=Math.round(Math.abs(n)*60);return Math.floor(minutes/60)+'°'+String(minutes%60).padStart(2,'0')+'′'+(n<0?neg:pos)};
  const fixed=p.mode==='fijo',dual=p.mode==='movil2',faces=dual?['A','B']:['A'];
  const marks=[],inner=[],outer=[],calendarLabels={};
  function wrappedLine(x,y,X,Y,L){
    if(Math.abs(X-x)<L/2)return line(x,y,X,Y);
    const edge=X>x?0:L,next=X+(X>x?-L:L),cross=y+(Y-y)*(edge-x)/(next-x);
    return line(x,y,edge,cross)+line(L-edge,cross,X,Y);
  }
  for(const [i,face] of faces.entries()){
    const band=w/faces.length,mid=(i+.5)*band;
    if(dual&&i)inner.push(line(0,mid-band/2,inside,mid-band/2));
    const labelSlots=[];
    for(let h=4;h<=12;h++){
      const samples=[];
      for(let j=0;j<=72;j++){const m=1+j/6,r=calculate(p,m,h,face);samples.push({m,r,y:w/2-r.targetZ})}
      if(!fixed)samples.sort((a,b)=>a.y-b.y);
      let last=null;const printed=[];
      for(const {m,r,y} of samples){
        if(!r.valid){last=null;continue}
        const x=boreArc(r.hit,g.inner);
        marks.push({angle:r.hit,z:r.targetZ,hour:h,month:m,face});
        if(last)inner.push(wrappedLine(last.x,last.y,x,y,inside));
        if(!last||(fixed&&Number.isInteger(m)))inner.push(line(x-.045,y,x+.045,y));
        last={x,y};printed.push(last);
      }
      if(!printed.length)continue;
      const size=Math.min(band*.095,1.24);
      const byHeight=printed.slice().sort((a,b)=>a.y-b.y);
      for(const [j,pt] of [byHeight[0],byHeight[byHeight.length-1]].entries()){
        const number=j?(24-h)%12||12:h, y=Math.max(size,Math.min(w-.15,pt.y+(j?size*1.05:-.23)));
        let x=pt.x;
        for(let k=0;k<15&&labelSlots.some(b=>Math.abs(b.x-x)<size*1.45&&Math.abs(b.y-y)<size);k++)x+=size*.55;
        if(x!==pt.x)inner.push(line(pt.x,pt.y,x,y-size*.4));
        inner.push(text(number,x,y,size));labelSlots.push({x,y});
      }
    }
    const noon=marks.filter(q=>q.hour===12&&q.face===face);
    const direction=face==='B'?-1:1;
    const lastNoon=noon.length?noon.reduce((best,q)=>direction*q.angle>direction*best.angle?q:best):{angle:250};
    const end=boreArc(lastNoon.angle,g.inner);
    if(fixed){
      for(let m=1;m<=12;m++){
        const x=(end-3-(m>6?3.7:0)+inside)%inside,y=w/2-calculate(p,m,12,face).targetZ;
        calendarLabels[m]={x,y};
        inner.push(text(names[m-1],x,y+.25,Math.min(.92,w*.071)));
      }
    }
    const place=(p.place||'').toLocaleUpperCase('es'),x=end-direction*(fixed?10:2.1);
    const size=Math.min(1.38,band*.14,band*1.48/Math.max(1,place.length));
    for(const wrap of [-inside,0,inside]){
      inner.push(`<g transform="translate(${f(x+wrap)} ${f(mid)}) rotate(${direction*90})">`,
        text(place,0,size*.9,size),text(coord(p.lat,'N','S'),0,size*.9+1.23,Math.min(1.10,band*.108)),
        text(coord(p.lon,'E','O'),0,size*.9+2.25,Math.min(.92,band*.09)),text('SunRing',0,size*.9+3.46,Math.min(1.15,band*.12)),'</g>');
    }
    if(noon.length)inner.push(text('AM',end,mid-band*.40,band*.062),text('PM',end,mid+band*.46,band*.062));
  }
  function sun(target,L,r,a,z){
    const x=arc(a,r),y=w/2-z,{start,end}=sunlightEngraving(p);
    for(let j=0;j<32;j++){
      const t=Math.PI*j/16,limit=end*(j%2?.86:1);
      if(limit<=start)continue;
      for(const off of [-L,0,L])target.push(line(x+off+start*Math.cos(t),y+start*Math.sin(t),x+off+limit*Math.cos(t),y+limit*Math.sin(t)));
    }
  }
  if(fixed)sun(outer,outside,g.outer,p.angle,0);
  else for(const [i,face] of faces.entries()){
    const split=dual?(i===0?-1:1):0;
    for(const side of [-1,1]){
      const months=side<0?[1,2,3,4,5,6]:[7,8,9,10,11,12];
      const edge=w/2+(split||side)*g.span/2,depth=(w-g.span)/2,dir=split||side;
      const font=Math.min(1.18,depth*(dual?.23:.34));
      const lane=dual?(side<0?.32:.77):.64;
      const origin=arc(p.angle===0?0:(face==='B'?180-p.angle:p.angle),g.outer);
      const dates=months.map(m=>{const raw=arc(angle(p,m,face),g.outer);return {m,x:origin+((raw-origin+1.5*outside)%outside)-outside*.5}}).sort((a,b)=>a.x-b.x);
      const spacing=font*2.7,labels=dates.map(d=>d.x);
      for(let k=1;k<6;k++)labels[k]=Math.max(labels[k],labels[k-1]+spacing);
      const shift=(labels[5]-dates[5].x)/2;
      dates.forEach(({m,x},k)=>{
        const X=labels[k]-shift,Y=edge+dir*depth*lane;
        calendarLabels[face+m]={x:X,y:Y,edge,dir};
        for(const day of [1,5,10,20,25]){
          const tick=arc(angle(p,sunringDate(m,day),face),g.outer);
          outer.push(line(tick,edge,tick,edge+dir*(day===1?.40:.22)));
        }
        for(const shift of [-outside,0,outside]){
          const labelSize=Math.min(font,depth*(dual?.21:.27));
          const baseline=edge+dir*depth*(dual?lane:.55);
          outer.push(line(x+shift,edge,x+shift,edge+dir*.22),line(x+shift,edge+dir*.22,X+shift,baseline-dir*labelSize*1.14),
            `<g transform="translate(${f(X+shift)} ${f(baseline)}) rotate(90)">${text(names[m-1],0,labelSize*.32,labelSize)}</g>`);
        }
      });
    }
  }
  const bandR=g.optical+g.bandWall,bandL=2*Math.PI*bandR;
  const bandSvg=faces.map(face=>{const paths=[],z=dual?(face==='B'?-1:1)*g.center:0;
    sun(paths,bandL,bandR,0,z);
    paths.push(line(arc(0,bandR),w/2-z-g.halfBand,arc(0,bandR),w/2-z-g.halfBand+.27));
    return make(bandL,paths,'SunRing · Rayos e índice del collar · cero en el orificio')});
  return {marks,calendarLabels,svg:make(inside,inner,'SunRing · Escala horaria interior'),calendarSvg:make(outside,outer,fixed?'SunRing · Gnomon fijo':'SunRing · Calendario exterior'),bandSvg};
}

// The orange index is a simulator overlay. Laser exports always use the bare engraving.
function ringDatePreview(p,spot,pattern){
  const fixed=p.mode==='fijo',g=ringGeometry(p),face=p.mode==='movil2'?p.face:'A';
  const {x,y,edge,dir}=pattern.calendarLabels[fixed?p.month:face+p.month];
  const radius=fixed?g.inner:g.outer,L=2*Math.PI*radius;
  const active=fixed?x:ringArc(sunringAngle(p,p.month,face),radius);
  const focusAngle=fixed?90-360*x/L:spot.angle;
  const toward=(focusAngle+(fixed?180:0))*Math.PI/180;
  const factor=fixed?.65:.82;
  const orbit=[Math.atan2(factor*Math.cos(toward),Math.sqrt(1-factor*factor)),Math.asin(factor*Math.sin(toward))];
  let overlay='<g fill="#e05224" stroke="#e05224" stroke-linejoin="round">';
  for(const off of [-L,0,L]){
    const a=active+off;
    if(fixed){
      const row=p.w/2-spot.targetZ;
      overlay+=`<path fill="none" stroke-width=".11" stroke-dasharray=".46 .26" d="M${off} ${row}h${L}"/><rect fill="none" stroke-width=".15" x="${a-1.42}" y="${y-.69}" width="2.84" height="1.16" rx=".2"/>`;
    }else{
      overlay+=`<path stroke="none" d="M${a} ${edge}l-.40 ${dir*.66}h.8Z"/><circle cx="${x+off}" cy="${y}" r="1.56" fill="none" stroke-width=".13"/>`;
    }
  }
  overlay+='</g></svg>';
  return {orbit,previewInner:fixed?pattern.svg.replace('</svg>',overlay):pattern.svg,
    previewOuter:fixed?pattern.calendarSvg:pattern.calendarSvg.replace('</svg>',overlay)};
}
