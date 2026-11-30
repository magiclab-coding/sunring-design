// Developments use arc length from +Y; top edge is +Z.
function ringEngravings(p,calculate,angle){
  const g=ringGeometry(p),w=p.w,inside=2*Math.PI*g.inner,outside=2*Math.PI*g.outer;
  const names='ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC'.split(' ');
  const f=n=>Number(n.toFixed(4)),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const arc=(a,r)=>((a-90)%360+360)%360*Math.PI*r/180;
  const line=(x,y,X,Y)=>`<path d="M${f(x)} ${f(y)}L${f(X)} ${f(Y)}"/>`;
  const text=(s,x,y,h,anchor='middle')=>`<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-family="DejaVu Sans,Arial,sans-serif" font-size="${f(h)}" fill="#171b1d" stroke="none">${esc(s)}</text>`;
  const make=(length,parts,title)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${f(length)}mm" height="${w}mm" viewBox="0 0 ${f(length)} ${w}"><title>${title}</title><g fill="none" stroke="#22272b" stroke-width=".078" stroke-linecap="round">${parts.join('')}</g></svg>`;
  const coord=(n,pos,neg)=>{const minutes=Math.round(Math.abs(n)*60);return Math.floor(minutes/60)+'°'+String(minutes%60).padStart(2,'0')+'′'+(n<0?neg:pos)};
  const fixed=p.mode==='fijo',dual=p.mode==='movil2',faces=dual?['A','B']:['A'];
  const marks=[],inner=[],outer=[];
  function wrappedLine(x,y,X,Y,L){
    if(Math.abs(X-x)<L/2)return line(x,y,X,Y);
    const edge=X>x?0:L,next=X+(X>x?-L:L),cross=y+(Y-y)*(edge-x)/(next-x);
    return line(x,y,edge,cross)+line(L-edge,cross,X,Y);
  }
  for(const [i,face] of faces.entries()){
    const band=w/faces.length,mid=(i+.5)*band;
    if(dual&&i)inner.push(line(0,mid-band/2,inside,mid-band/2));
    if(fixed)for(let m=1;m<=12;m++)inner.push(text(names[m-1],inside*.045,(m+.8)*w/14,w*.056));
    const labelSlots=[];
    for(let h=4;h<=12;h++){
      const samples=[];
      for(let j=0;j<=44;j++){const m=1+j/4,r=calculate(p,m,h,face);samples.push({m,r,y:w/2-r.targetZ})}
      if(!fixed)samples.sort((a,b)=>a.y-b.y);
      let last=null;const printed=[];
      for(const {m,r,y} of samples){
        if(!r.valid){last=null;continue}
        const x=arc(r.hit,g.inner);
        marks.push({angle:r.hit,z:r.targetZ,hour:h,month:m,face});
        if(last)inner.push(wrappedLine(last.x,last.y,x,y,inside));
        if(!last||(fixed&&Number.isInteger(m)))inner.push(line(x-.045,y,x+.045,y));
        last={x,y};printed.push(last);
      }
      if(!printed.length)continue;
      const size=Math.min(band*.095,1.24);
      for(const [j,pt] of [printed[0],printed[printed.length-1]].entries()){
        const number=j?(24-h)%12||12:h, y=Math.max(size,Math.min(w-.15,pt.y+(j?size*1.05:-.23)));
        let x=pt.x;
        for(let k=0;k<15&&labelSlots.some(b=>Math.abs(b.x-x)<size*1.45&&Math.abs(b.y-y)<size);k++)x+=size*.55;
        if(x!==pt.x)inner.push(line(pt.x,pt.y,x,y-size*.4));
        inner.push(text(number,x,y,size));labelSlots.push({x,y});
      }
    }
    if(!fixed){inner.push(text('AM',inside*.025,mid-band*.27,band*.065),text('PM',inside*.025,mid+band*.34,band*.065))}
  }
  const legend=inside*.77;
  inner.push(text((p.place||'').toLocaleUpperCase('es'),legend,w*.38,w*.115),text(coord(p.lat,'N','S'),legend,w*.53,w*.102),
    text(coord(p.lon,'E','O'),legend,w*.65,w*.073),text('SunRing',legend,w*.80,w*.086));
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
  return {marks,svg:make(inside,inner,'SunRing · Escala horaria interior'),calendarSvg:make(outside,outer,fixed?'SunRing · Gnomon fijo':'SunRing · Calendario exterior'),bandSvg};
}
