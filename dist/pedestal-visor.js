// Dibujo 3D del SunRing sobre pedestal. Usa el lienzo, la cámara y las láminas de metal.js, con su propio
// programa. Las distancias van en radios exteriores del anillo. w son los ejes del suelo y q los del anillo.
(() => {
'use strict';
const rad=Math.PI/180,mats=['','ring','band','metal','base','wood','stone','level'];
const gloss={ring:.2,band:.85,metal:.8,base:.22,wood:.14,stone:.03,level:.7};
const scene=`precision highp float;
uniform vec2 size,panOffset,orbit;uniform vec3 view;uniform float zoom,fast,probe,accentPart,valid;
uniform vec4 body;      // radio interior, medio ancho, si lleva aro, medio ancho del aro
uniform vec4 bore;      // media abertura, radio del fondo de la ranura, medio ángulo y medio ancho del paso
uniform vec4 turn;      // giro del aro, pared de la boquilla, altura al desmontar, separación del aro
uniform vec4 foot;      // altura y radio de la cara de la base, alto y centro del conjunto
uniform vec2 tilt,spin;uniform vec3 pierce; // seno y coseno del giro de la base; giro y altura de los agujeros, y si es giratoria
uniform vec3 sun,entry,spot,enamel,inkTone,palette[8];uniform float shine[8];
uniform sampler2D innerMap,outerMap,bandA,bandB;
const float pi=3.14159265;
`;
const march=`
vec3 swing(vec3 w){return vec3(w.x*spin.y-w.z*spin.x,w.y,w.z*spin.y+w.x*spin.x);}
vec3 lean(vec3 w){return vec3(w.x,w.y*tilt.x+w.z*tilt.y,w.z*tilt.x-w.y*tilt.y);}
vec3 toRing(vec3 w){return lean(swing(w));}
float tube(vec3 p,float a,float b,float h){vec2 d=vec2(abs(length(p.xy)-.5*(a+b))-.5*(b-a),abs(p.z)-h)+.003;return length(max(d,0.))+min(max(d.x,d.y),0.)-.003;}
// Cono de base ovalada a un ángulo a de lo alto: 65° a lo largo del aro y algo menos a lo ancho.
float cone(vec3 p,float a,float extra){
 vec2 n=vec2(sin(a),cos(a));float u=dot(p.xy,n)-body.x;
 vec2 m=vec2(bore.x+2.1445*max(u,0.),bore.x+1.05*max(u,0.))+extra;
 vec2 d=vec2(dot(p.xy,vec2(n.y,-n.x)),p.z)/m;
 return max((length(d)-1.)*m.y*.7,-u-.3);
}
float passage(vec3 p,float a){
 float t=atan(p.x,p.y)-a;t=abs(atan(sin(t),cos(t)));
 return max((t-bore.z)*body.x,abs(p.z)-bore.w);
}
vec2 ring(vec3 q){
 float d=tube(q,body.x,1.,body.y),side=q.x<0.?-1.:1.,hole=side*pi/3.;
 if(pierce.z>.5){vec3 c=q;c.z=abs(c.z)-pierce.y;return vec2(max(d,-cone(c,pierce.x,0.)),1.);}
 if(body.z<.5)return vec2(max(d,-cone(q,hole,0.)),1.);
 d=max(d,-max(bore.y-length(q.xy),abs(q.z)-body.w-.006));
 d=max(d,-passage(q,hole));
 vec3 c=q;c.x-=side*turn.w;
 float s=turn.x,cs=cos(s),sn=sin(s);c.xy=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs); // deshace el giro del aro
 side=c.x<0.?-1.:1.;hole=side*pi/3.;
 float r=length(c.xy),b=tube(c,bore.y+.002,1.,body.w);
 b=min(b,max(max(cone(c,hole,turn.y),r-1.),body.x+.0015-r));
 b=min(b,max(length(c.xz)-.028,abs(c.y-1.02)-.035));
 b=max(b,-cone(c,hole,0.));
 b=max(b,.0012-abs(c.x));
 return b<d?vec2(b,2.):vec2(d,1.);
}
vec2 scene(vec3 w){
 vec3 up=w-vec3(0.,turn.z,0.);vec3 q=toRing(up);
 vec3 half_=swing(w-vec3(0.,turn.z*.45,0.));vec2 a=ring(q),b=stand(w,swing(w),lean(half_));
 return a.x<b.x?a:b;
}
vec2 trace(vec3 o,vec3 d,float limit){
 float t=0.;for(int i=0;i<190;i++){vec2 s=scene(o+d*t);if(s.x<.0007+.00012*t)return vec2(t,s.y);t+=max(.0006,s.x*.86);if(t>limit)break;}return vec2(t,0.);
}
float shade(vec3 o,vec3 d){
 float t=.012,k=1.;for(int i=0;i<60;i++){float s=scene(o+d*t).x;if(s<.0006)return 0.;k=min(k,24.*s/t);t+=clamp(s,.006,.35);if(t>5.)break;}return clamp(k,0.,1.);
}
vec3 environment(vec3 d){
 float a=atan(d.z,d.x);
 float strips=pow(max(0.,cos(a*3.+d.y*2.)),12.)+1.4*pow(max(0.,cos(a*2.-1.4)),26.);
 return vec3(.21,.23,.27)+vec3(1.,.97,.91)*(strips*1.35+.54*max(d.y,0.)+1.5*smoothstep(.82,.93,abs(d.y)));
}
float noise(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){
 vec3 eye=vec3(sin(orbit.x)*cos(orbit.y),sin(orbit.y),cos(orbit.x)*cos(orbit.y));
 vec3 right=vec3(cos(orbit.x),0.,-sin(orbit.x)),up=cross(eye,right);
 vec2 uv=(gl_FragCoord.xy-panOffset-size*.5)/min(size.x,size.y);
 vec3 aim=vec3(0.,foot.w,0.),pane=right*uv.x*zoom+up*uv.y*zoom;
 vec3 o=view.x>0.?aim+eye*view.x:aim+eye*view.y+pane;
 vec3 d=view.x>0.?normalize(pane-eye*view.x):-eye;vec2 hit=trace(o,d,view.z);
 if(probe>.5){gl_FragColor=vec4(max(hit.y,0.)/8.,0.,0.,1.);return;}
 vec3 col=mix(vec3(.035,.053,.067),vec3(.15,.185,.20),max(0.,1.-dot(uv,uv)*1.7));
 vec3 q0=vec3(0.);vec3 at=vec3(0.); // lámina que toca y su punto
 if(hit.y>.5){
  vec3 p=o+d*hit.x,q=toRing(p-vec3(0.,turn.z,0.));q0=q;vec2 e=vec2(.0012,0.);
  vec3 n=normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));
  vec3 nr=toRing(n),tint=vec3(.5);float polish=0.,ink=0.;vec3 tone=inkTone;
  for(int i=1;i<8;i++)if(abs(hit.y-float(i))<.5){tint=palette[i];polish=shine[i];}
  float r=length(q.xy);
  if(hit.y<1.5){
   float u=fract(atan(q.x,q.y)/(2.*pi)+1.),v=clamp(.5-q.z/(2.*body.y),0.,1.),facing=dot(nr.xy,q.xy)/r;
   if(facing<-.7&&r<body.x+.003){tint=enamel;polish=.05;at=vec3(u,v,1.);}
   else if(facing>.7&&r>.997)at=vec3(1.-u,v,2.);
  }else if(hit.y<2.5){
   vec3 c=q;c.x-=(q.x<0.?-1.:1.)*turn.w;
   float u=fract((atan(c.x,c.y)-turn.x)/(2.*pi)+1.);
   if(dot(nr.xy,c.xy)>.7*length(c.xy)&&length(c.xy)>.997)at=vec3(1.-u,clamp(.5-q.z/(2.*body.y),0.,1.),3.);
  }else if(abs(hit.y-4.)<.5&&n.y>.9&&abs(p.y-foot.x)<.004)at=vec3(.5+.5*p.xz/foot.y,4.);
  // Se leen las cuatro fuera de los «if»: la tarjeta necesita el punto vecino para elegir el detalle.
  vec4 m1=texture2D(innerMap,at.xy),m2=texture2D(outerMap,at.xy),m3=texture2D(bandA,at.xy),m4=texture2D(bandB,at.xy);
  if(at.z>3.5){ink=m4.a;tone=vec3(.82,.74,.58);}
  else if(at.z>2.5){ink=m3.a;tone=vec3(.03);}
  else if(at.z>1.5)ink=m2.a;
  else if(at.z>.5){ink=m1.a;tone=m1.rgb*m1.rgb;}
  if(abs(hit.y-5.)<.5)tint*=.82+.3*noise(vec3(p.x*46.+3.*sin(p.y*5.),p.z*46.,1.));
  if(abs(hit.y-6.)<.5)tint*=.86+.22*noise(p*90.)+.08*noise(p*17.);
  float light=sun.y>0.?max(dot(n,sun),0.):0.;
  if(light>0.&&fast<.5)light*=shade(p+n*.004,sun);
  float sky=.55+.45*n.y;vec3 ref=reflect(d,n),mirror=environment(ref);
  if(fast<.5&&polish>.4){vec2 b=trace(p+n*.006,ref,2.5);if(b.y>.5)mirror=mix(mirror,vec3(.10),.7);}
  float rim=pow(1.-max(-dot(n,d),0.),4.);
  vec3 radiance=tint*(.30+.42*sky+.25*max(dot(n,normalize(eye+vec3(0.,.5,0.))),0.)+1.35*light*vec3(1.,.95,.85))*(1.-.62*polish)+mirror*mix(vec3(.05+.3*rim),tint,polish)*(.12+.88*polish);
  if(ink>.01)radiance=mix(radiance,tone*(.5+.8*sky+.9*light),ink*.96);
  col=1.-exp(-radiance*1.05);
  if(accentPart>.5&&abs(hit.y-accentPart)<.4)col=mix(col,vec3(1.,.68,.22),.10+.55*pow(1.-abs(dot(n,d)),2.));
 }
 if(valid>.5){
  // El rayo, desde fuera del agujero hasta la escala.
  vec3 oq=toRing(o),dq=toRing(d),a=mix(entry,spot,-.42),seg=spot-a,v=seg-dq*dot(seg,dq),h=oq-a;
  float k=clamp(dot(h,v)/max(1e-6,dot(v,v)),0.,1.);vec3 pt=a+k*seg;
  float depth=dot(pt-oq,dq),dist=length(oq+dq*depth-pt);
  if(hit.y>.5&&hit.y<1.5&&length(q0.xy)<body.x+.003){float s=length(q0-spot);col=mix(col,vec3(1.,.99,.86),exp(-pow(s/.022,2.)));col=mix(col,vec3(1.,.55,.08),.8*exp(-pow((s-.036)/.006,2.)));}
  if(hit.y<.5||depth<hit.x+.004)col=mix(col,vec3(1.,.72,.24),.8*exp(-dist*dist/.00007));
 }
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.78)),1.);
}`;
window.pedestalShader=p=>scene+standShader(p,mats)+march;

// Encuadre del conjunto, montado o abierto.
const extent=(p,open)=>{const top=1.54+(open?1:0),floor=standFloor(p);return {mid:(top+floor)/2,tall:top-floor,radius:Math.hypot((top-floor)/2,1.65)}};
window.pedestalUniforms=(gl,loc,u,p,s,o,{yaw,pitch,zoom,w,h})=>{
  const R=p.d/2,g=pedestalGeometry(p),L=Math.abs(p.lat)*rad,T=standTilt(p)*rad,Y=(s.heading||0)*rad,holes=pedestalHoles(p),slot=pedestalSlot(p),top=standTop(p),paint=standPalette(p),open=o.explode?1:0;
  const box=extent(p,open),wide=open?4.6:3.4,air=o.perspective?1.06:1,distance=3.4*box.radius;
  u('orbit',yaw+(o.spinAngle||0),pitch);
  u('body',g.inner/R,p.w/2/R,g.slides?1:0,g.halfBand/R);
  u('bore',p.ap/2/R,g.floor/R,slot.angle*rad,slot.z/R);
  u('turn',pedestalSlide(p)*rad,pedestalWall(p)/R,open,open*.55);
  u('foot',top.y,top.r,box.tall,box.mid);u('tilt',Math.cos(T),Math.sin(T));u('spin',Math.sin(Y),Math.cos(Y));
  u('pierce',holes[0].turn*rad,Math.abs(holes[0].z)/R,pedestalSwivels(p)?1:0);
  // El Sol en los ejes del suelo.
  const H=s.H*rad,c=Math.cos(s.dec*rad*(p.lat<0?-1:1)),d=Math.sin(s.dec*rad*(p.lat<0?-1:1));
  u('sun',-c*Math.sin(H),c*Math.cos(H)*Math.cos(L)+d*Math.sin(L),c*Math.cos(H)*Math.sin(L)-d*Math.cos(L));
  const I=g.inner/R,at=(turn,z)=>[I*Math.sin(turn*rad),I*Math.cos(turn*rad),z/R];
  u('entry',...at(s.hole,s.z));u('spot',...at(90-(s.hit||0),s.targetZ));u('valid',Number(s.valid&&o.rays&&!open));
  u('view',o.perspective?distance:0,3*box.radius,Math.max(6*box.radius,distance+2*box.radius));
  u('zoom',solarFrame(w,h,wide*air,(box.tall*Math.cos(pitch)+(.2+(top.r>1.5?1.7:1.25)*(p.stand==="tripode"?1.8:top.r))*Math.abs(Math.sin(pitch)))*air,1.05)*Math.min(w,h)/h/(zoom*o.zoom));
  const dark=paint.ring.reduce((a,b)=>a+b)<1;
  u('enamel',...(dark?[1.05,1.0,.88]:[.98,1.0,1.0]));u('inkTone',...(dark?[.86,.78,.60]:[.04,.045,.05]));
  gl.uniform3fv(loc('palette[0]'),new Float32Array(mats.flatMap(m=>m?paint[m]:[0,0,0])));
  gl.uniform1fv(loc('shine[0]'),new Float32Array(mats.map(m=>!m?0:m==='metal'&&(p.stand==='piedra'||p.stand==='lamina')?.12:m==='ring'&&!dark?.55:gloss[m])));
};
// Cámara que mira al punto de luz desde el lado por el que se lee.
window.pedestalAim=(p,s)=>{
  const a=s.hit*rad,L=standTilt(p)*rad,q=[-Math.cos(a),-Math.sin(a),-1.25];
  const w=[q[0],q[1]*Math.cos(L)-q[2]*Math.sin(L),q[1]*Math.sin(L)+q[2]*Math.cos(L)],n=Math.hypot(...w);
  return [Math.atan2(w[0],w[2])+(s.heading||0)*rad,Math.asin(w[1]/n)];
};
window.pedestalFront=p=>[Math.PI+(pedestalSwivels(p)?pedestalRay(p,sunringDate(p.month,p.day||15),p.hour).heading*rad:0),standTilt(p)*rad];
})();
