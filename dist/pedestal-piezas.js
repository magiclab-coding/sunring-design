// Piezas del SunRing sobre pedestal: medidas de partida, mecanizados para las láminas, rosa de la base y OpenSCAD.
(() => {
  'use strict';
  const rad=Math.PI/180,HOLE=60,CONE=65;
  // Ancho de 0,95 diámetros: con menos se pierden horas en los solsticios. La pared conserva su proporción.
  window.pedestalSize=(p,d)=>({d:Math.max(80,d),w:.95*Math.max(80,d),t:Math.max(80,d)*Math.min(.06,Math.max(.012,p.t/p.d))});
  window.pedestalPreset=p=>{Object.assign(p,{scale:1,d:300,w:285,t:7.5,ap:.3,hook:'muescas'});resizeRing(p,'d',300)};
  window.pedestalPieces=p=>['cuerpo',...(pedestalSlides(p)?['aro_am','aro_pm','boquilla']:[]),...standPieces(p).map(piece=>piece.id)];

  // Mecanizados sobre cada lámina desplegada, en milímetros reducidos.
  window.pedestalTooling=(p,key,w,h)=>{
    const g=pedestalGeometry(p),inner=key==='interior',collar=key==='collarA',r=inner?g.inner:g.outer,slot=pedestalSlot(p);
    const n=v=>+v.toFixed(4),line=(x,y,X,Y)=>`<path d="M${n(x)} ${n(y)}L${n(X)} ${n(Y)}"/>`;
    const rect=(x,y,b,d)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(b)}" height="${n(d)}"/>`;
    let holes='',refs='',limits='';
    for(const {turn,z} of pedestalHoles(p)){
      const x=(((inner?turn:-turn)%360+360)%360)*rad*r;
      if(g.slides&&inner)holes+=rect(x-slot.angle*rad*r,h/2-slot.z,2*slot.angle*rad*r,2*slot.z);
      else if(collar||!g.slides){const [a,b]=inner?[p.ap/2,p.ap/2]:pedestalMouth(p,p.t);holes+=`<ellipse cx="${n(x)}" cy="${n(h/2-z)}" rx="${n(a)}" ry="${n(b)}"/>`}
      refs+=line(x,h/2-z-.08*r,x,h/2-z+.08*r);
    }
    if(collar){limits+=rect(0,0,w,h/2-g.halfBand)+rect(0,h/2+g.halfBand,w,h/2-g.halfBand);refs+=line(w/2,h/2-g.halfBand,w/2,h/2+g.halfBand)}
    else if(g.slides&&!inner)limits+=rect(0,h/2-g.span/2,w,g.span);
    if(g.slides&&!inner)for(const s of [-1,1])refs+=line(0,h/2+s*g.halfBand,w,h/2+s*g.halfBand);
    refs+=line(0,h/2,w,h/2)+line(w/2,0,w/2,h);
    return {holes,refs,limits,angle:0};
  };

  // Rosa de la base, vista desde arriba. El lado del Sol de mediodía queda abajo y las letras se leen
  // desde el otro, que es donde se pone quien mira la hora.
  let roseKey='',rose='';
  window.pedestalCompass=p=>{
    const key=[p.stand,p.base,p.d,p.lat<0,SunLang.engraving||SunLang.lang].join('/');if(key===roseKey)return rose;
    const r=standTop(p).r*p.d/2,far=p.stand==='piedra'&&pedestalSwivels(p)?.775:.725,f=v=>+v.toFixed(3),south=p.lat<0;let art='';
    const at=(a,q)=>{const t=(a+(south?180:0))*rad;return f(r+q*Math.sin(t))+' '+f(r-q*Math.cos(t))};
    for(let a=0;a<360;a+=5)art+=`<path d="M${at(a,r*(a%30?a%10?.945:.93:.915))}L${at(a,r*.965)}" stroke-width="${f(r*(a%30?.005:.01))}"/>`;
    ['N','E','S',gx('oeste')].forEach((t,i)=>{const [x,y]=at(90*i,r*far).split(' ').map(Number),size=r*(far>.75?.105:.15);
      art+=`<text transform="translate(${x} ${y}) rotate(180)" y="${f(size*.35)}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-size="${f(size)}" fill="#121918" stroke="none">${t}</text>`});
    for(const s of [0,180])art+=`<path d="M${at(s,r*(far+.075))}L${at(s,r*.9)}" stroke-width="${f(r*.014)}"/>`;
    roseKey=key;
    return rose=`<svg xmlns="http://www.w3.org/2000/svg" width="${f(2*r)}mm" height="${f(2*r)}mm" data-sunring="base" viewBox="0 0 ${f(2*r)} ${f(2*r)}"><title>SunRing · ${tx("rosa-de-la-base")}</title><g fill="none" stroke="#181d1e" stroke-linecap="round">${art}</g></svg>`;
  };

  window.pedestalCad=p=>{
    const g=pedestalGeometry(p),slot=pedestalSlot(p),v=x=>+Number(x).toFixed(6),pieces=pedestalPieces(p),stand=standPieces(p);
    const paint=standPalette(p),hue=m=>JSON.stringify(paint[m].map(c=>+Math.sqrt(c).toFixed(3)));
    const tint={cuerpo:hue('ring'),aro_am:hue('band'),aro_pm:hue('band'),boquilla:hue('band')};
    for(const piece of stand)tint[piece.id]=hue(piece.mat);
    return `// ${pedestalSwivels(p)?tx("cad-pedestal-gira"):tx("cad-pedestal-1")}
// ${tx("cad-pedestal-2")}
// ${tx("cad-pedestal-3")}
escala = ${v(p.scale||1)}; // ${tx("cad-conjunto",[v(real(p,p.d)),v(real(p,p.w)),v(real(p,p.t))])}
pieza = "montaje"; // [montaje,${pieces.join(',')}]
R = ${v(g.outer)};
Ri = ${v(g.inner)};
w = ${v(p.w)};
abertura = ${v(p.ap)};
latitud = ${v(standTilt(p))}; // ${tx("cad-pedestal-latitud")}
${g.slides?`giro_aro = ${v(pedestalSlide(p))}; // ${tx("cad-pedestal-giro",[p.day,p.month])}
`:''}fondo = ${v(g.floor)}; // ${tx("cad-pedestal-fondo")}
medio_aro = ${v(g.halfBand)};
juego = ${v(.0012*g.outer)};
pared = ${v(pedestalWall(p))};
$fn = 120;
module inclinado(){rotate([latitud,0,0])children();}
module tubo(r1,r2,h){difference(){cylinder(r=r2,h=h,center=true,$fn=240);cylinder(r=r1,h=h+1,center=true,$fn=240);}}
// ${tx("cad-pedestal-sector")}
module sector(r1,r2,h,desde,hasta){translate([0,0,-h/2])rotate([0,0,90-hasta])rotate_extrude(angle=hasta-desde,$fn=240)translate([r1,0])square([r2-r1,h]);}
// ${tx("cad-pedestal-cono")}
module cono(giro,extra,alto){
  a=abertura/2+extra;b=abertura/2+extra;
  rotate([0,0,-giro])rotate([-90,0,0])translate([0,0,Ri]){
    linear_extrude(height=alto,scale=[(a+alto*tan(${CONE}))/a,(b+alto*1.05)/b])circle(r=a);
    if(extra==0)translate([0,0,-R*.04])cylinder(r=a,h=R*.0401);
  }
}
module cuerpo(){difference(){
  tubo(Ri,R,w);
${g.slides?`  tubo(fondo,R+1,2*medio_aro+${v(.012*g.outer)});
  for(lado=[-1,1])sector(Ri-1,R+1,${v(2*slot.z)},lado*${HOLE}-${v(slot.angle)},lado*${HOLE}+${v(slot.angle)});`:
pedestalHoles(p).map(o=>`  translate([0,0,${v(o.z)}])cono(${v(o.turn)},0,R-Ri+R*.03);`).join('\n')}
}}
${g.slides?`// ${tx("cad-pedestal-boquilla")}
module boquilla(){difference(){
  intersection(){cono(0,pared,R-Ri+R*.03);tubo(Ri+${v(.0015*g.outer)},R,w);}
  cono(0,0,R-Ri+R*.03);
}}
// ${tx("cad-pedestal-solape")}
module medio(lado){
  medio=(fondo+R)/2;h=2*medio_aro;
  difference(){
    union(){
      if(lado<0){sector(fondo+juego,R,h,-178,-2);sector(medio+juego/2,R,h,-182,2);}
      else{sector(fondo+juego,R,h,2.05,177.95);sector(fondo+juego,medio-juego/2,h,-1.95,181.95);}
    }
    cono(lado*${HOLE},pared+juego*.5,R-Ri+R*.03);
    for(s=[-1,1])rotate([90,0,0])cylinder(r=R*.007,h=4*R,center=true,$fn=24);
  }
}
module aro_am(){medio(${p.lat<0?-1:1});}
module aro_pm(){medio(${p.lat<0?1:-1});}`:''}
${standCad(p)}
module ver(id,tono){if(pieza=="montaje"||pieza==id)color(tono)children();}
scale(escala){
  ver("cuerpo",${tint.cuerpo})inclinado()cuerpo();
${g.slides?`  ver("aro_am",${tint.aro_am})inclinado()rotate([0,0,-giro_aro])aro_am();
  ver("aro_pm",${tint.aro_pm})inclinado()rotate([0,0,-giro_aro])aro_pm();
  ver("boquilla",${tint.boquilla})for(lado=pieza=="montaje"?[-1,1]:[1])inclinado()rotate([0,0,-giro_aro-lado*${HOLE}])boquilla();`:''}
${stand.map(piece=>`  ver("${piece.id}",${tint[piece.id]})${piece.id}();`).join('\n')}
}
`;
  };
})();
