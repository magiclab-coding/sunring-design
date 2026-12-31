// Studio renderer. All distances, including the ray-marching tolerance, are in mm of the reduced ring.
// view: distancia de la cámara en perspectiva o 0 en paralelo, plano de salida y alcance del rayo.
(() => {
const vertex='attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}';
const fragment=`precision highp float;
uniform vec2 size,panOffset,orbit,bailShift; // cuánto se aparta el punto de cuelgue y altura del colgante
uniform float fast;
uniform vec4 bail,bailMark; // módulo, pata, alambre y hondo del pasador (en el asa, lo que bajan las puntas); hondo y largo de la marca, zapata y pasador
uniform vec4 geom,optics,lightRay,other;
uniform vec3 view;uniform float zoom,mode,clearance,split,valid,hook,shape,conic,baseAngle,sweep;
uniform vec3 bodyColor,bandColor;
uniform float probe,accentPart;
uniform sampler2D innerMap,outerMap,bandA,bandB;
uniform float separator,lip0,viewShift;uniform vec3 outA;uniform vec2 outB; // despiece del doble: aro central, collar y aro
uniform vec3 keySize; // medio ancho, hondo en el cuerpo, alto en los aros
uniform vec2 slotAt; // ranura interior de cada collar
uniform vec4 trackSize; // optical radius, half collar width, collar centre, window half width
const float pi=3.14159265;
float R,I,W,G,lip;
float shell(vec3 p,float inner,float outer,float mid,float halfWidth){
 vec2 d=vec2(abs(length(p.xy)-(outer+inner)*.5)-(outer-inner)*.5,abs(p.z-mid)-halfWidth);
 float bevel=min(.20,min((outer-inner)*.18,halfWidth*.12));
 d+=bevel;return length(max(d,0.))+min(max(d.x,d.y),0.)-bevel;
}
// Ranura axial en el ángulo a, entre dos radios.
float slot(vec3 p,float a,float r1,float r2,float play){
 vec2 n=vec2(cos(a),sin(a)),q=abs(vec2(dot(p.xy,vec2(-n.y,n.x)),dot(p.xy,n)-.5*(r1+r2)))-vec2(keySize.x+play,.5*(r2-r1));
 return length(max(q,0.))+min(max(q.x,q.y),0.);
}
float cut(vec3 p,float a,float rad,float z,float depth){
 vec2 n=vec2(cos(a),sin(a)); float along=dot(p.xy,n),u=along-rad;
 // Un cono recto cortado por el cilindro deja una boca ovalada. Si la hondura se mide desde el eje
 // del anillo, la boca es redonda. En paredes muy gruesas no cabe y se vuelve poco a poco al cono.
 float mouth=optics.x*.5+1.732*(conic>.5?depth:max(depth-optics.y,0.));
 u+=(1.-smoothstep(.4,.7,mouth/(rad+depth)))*(length(p.xy)-along);
 vec2 q=vec2(dot(p.xy,vec2(-n.y,n.x)),p.z-z);
 if(shape>1.5)q.y=max(abs(q.y)-.7*optics.x,0.);
 // optics.z achata el avellanado a lo ancho en los collares estrechos.
 float flare=1.732*(conic>.5?max(u,0.):max(u-optics.y,0.));
 q.y*=(optics.x*.5+flare)/(optics.x*.5+optics.z*flare);
 float h=shape>.5&&shape<1.5?max(abs(q.x),abs(q.y)):length(q);
 return max(max(max(-u-.35,u-depth-.35),-along),h-optics.x*.5-flare);
}
float windowCut(vec3 p,float a,float z,float extent){
 float arc=abs(atan(sin(atan(p.y,p.x)-a),cos(atan(p.y,p.x)-a)));
 float track=mode>1.5?W*.5:W;
 float height=min(.72*track,max(max(1.25,(shape>1.5?2.4:1.)*optics.x+1.2),.5*track));
 return max((arc-extent)*I,abs(p.z-z)-trackSize.w);
}
float notch(vec3 p,float a,float z,float r){
 vec2 n=vec2(cos(a),sin(a));return max(max(abs(dot(p.xy,vec2(-n.y,n.x)))-.14,r-dot(p.xy,n)),abs(p.z-z)-.24);
}
#if PENDANT
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// Distancia a una curva de Bézier cuadrática en el plano (z,y). Devuelve distancia y parámetro.
vec2 bez(vec2 pos,vec2 A,vec2 B,vec2 C){
 vec2 a=B-A,b=A-2.*B+C,c=a*2.,d=A-pos;float kk=1./max(dot(b,b),1e-5),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a);
 float P=ky-kx*kx,p3=P*P*P,q=kx*(2.*kx*kx-3.*ky)+kz,h=q*q+4.*p3;
 if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-q)/2.;vec2 uv=sign(x)*pow(abs(x),vec2(1./3.));float t=clamp(uv.x+uv.y-kx,0.,1.);vec2 e=d+(c+b*t)*t;return vec2(length(e),t);}
 float z=sqrt(-P),v=acos(clamp(q/(P*z*2.),-1.,1.))/3.,m=cos(v),n=sin(v)*1.732050808;
 vec2 t=clamp(vec2(m+m,-n-m)*z-kx,0.,1.);vec2 e=d+(c+b*t.x)*t.x,f=d+(c+b*t.y)*t.y;
 float l=length(e),r=length(f);return l<r?vec2(l,t.x):vec2(r,t.y);
}
float tube(vec3 p,vec2 A,vec2 B,vec2 C,float r1,float r2){vec2 h=bez(vec2(abs(p.z),p.y),A,B,C);return length(vec2(h.x,p.x))-mix(r1,r2,h.y);}
float torusX(vec3 p,float y,float a,float r){vec3 q=p-vec3(0.,y,0.);return length(vec2(length(q.yz)-a,q.x))-r;}
float torusZ(vec3 p,float y,float a,float r){vec3 q=p-vec3(0.,y,0.);return length(vec2(length(q.xy)-a,q.z))-r;}
float cyl(vec3 p,float y1,float y2,float r,float b){vec2 d=vec2(length(p.xz)-r,abs(p.y-.5*(y1+y2))-.5*(y2-y1))+b;return length(max(d,0.))+min(max(d.x,d.y),0.)-b;}
// Gota: dos círculos de distinto radio y su envolvente.
float drop(vec2 p,float r1,float r2,float h){
 p.x=abs(p.x);float b=(r1-r2)/h,a=sqrt(1.-b*b),k=dot(p,vec2(-b,a));
 return k<0.?length(p)-r1:k>a*h?length(p-vec2(0.,h))-r2:dot(p,vec2(a,b))-r1;
}
vec2 pick(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
// Colgante. p va centrado en el punto de cuelgue y rim es la distancia real al eje del anillo. 3 acero, 3.3 dorado.
vec2 pendant(vec3 p,float rim){
 vec2 res=vec2(1000.,3.);float u=bail.x,foot=bail.y;
 #if PENDANT==1
   float rw=bail.z,z=W*.5-1.42*min(1.45,.09*W)+rw+.12*u,eye=R+6.55*u;
   float d=tube(p,vec2(z-1.7*u,I-rw-bail.w),vec2(z,I-rw-bail.w-.1*u),vec2(z,I+.35*u),rw*.92,rw);
   d=min(d,length(vec3(p.x,p.y-I+1.2*rw+bail.w,abs(p.z)-z+1.75*u))-rw*1.18);
   d=min(d,tube(p,vec2(z,I+.35*u),vec2(z,R+.4*u),vec2(z+.10*u,R+u),rw,rw));
   d=min(d,tube(p,vec2(z+.10*u,R+u),vec2(z+.35*u,R+3.1*u),vec2(z-2.4*u,R+3.5*u),rw,rw*.9));
   d=min(d,tube(p,vec2(z-2.4*u,R+3.5*u),vec2(.9*u,R+3.9*u),vec2(.62*u,eye-.97*u),rw*.9,rw*.8));
   return pick(res,smin(d,torusX(p,eye,1.15*u,rw*.8),.35*u),3.3);
 #else
 float shoe=bailMark.z,arch=(W-2.*lip)*.5;
 float d,legs=max(length(vec2(p.x,abs(p.z)-foot))-bailMark.w,max(R-bail.w+.05-p.y,p.y-R-.35));
 #if PENDANT==2
   // Puente bajo y pomo torneado que gira sobre la vertical.
   vec2 h=bez(vec2(abs(p.z),p.y),vec2(foot+.3*u,R-.1*u),vec2(foot*.62,R+2.1*u),vec2(0.,R+2.05*u));
   vec2 e=vec2(h.x-.42*u,abs(p.x)-mix(shoe-.1*u,1.15*u,smoothstep(0.,1.,h.y)))+.25*u;
   d=length(max(e,0.))+min(max(e.x,e.y),0.)-.25*u;
   d=smin(d,max(length(vec2(p.x,abs(p.z)-foot))-shoe,max(rim-R-.30*u,R-.05-rim)),.6*u);
   d=smin(d,cyl(p,R+1.7*u,R+2.75*u,1.45*u,.15*u),.5*u);
   d=max(d,min(R+.40*u-rim,arch+.1*u-abs(p.z)));
   float y=R+2.90*u,k=cyl(p,y,y+.38*u,1.15*u,.12*u);
   k=min(k,cyl(p,y-1.6*u,y+1.2*u,.55*u,.05*u));
   vec3 s=p-vec3(0.,y+1.25*u,0.);k=smin(k,(length(s/vec3(1.,.82,1.))-.98*u)*.82,.25*u);
   k=min(k,cyl(p,y+2.*u,y+2.25*u,.62*u,.1*u));
   k=smin(k,torusX(p,y+3.45*u,1.15*u,.36*u),.25*u);
   res=pick(res,min(k,cyl(p,R+1.05*u,R+1.45*u,.85*u,.1*u)),3.3);
 #else
   // Frontón calado sobre los dos aros de acero, con argolla, como el trono de un astrolabio.
   vec2 q=vec2(abs(p.z),p.y-R);float f=foot+.35*u,H=5.*u,k=clamp(q.y/H,0.,1.);
   float side=k<.42?f*(.5+.5*sqrt(max(0.,1.-pow(k/.42,2.)))):mix(f*.5,.5*u,sin(1.5708*(k-.42)/.58));
   d=max((q.x-side)*.55,q.y-H);
   d=smin(d,length(q-vec2(0.,H))-1.05*u,.7*u);
   d=smin(d,length(q-vec2(f*.56,2.35*u))-.5*u,.35*u);
   d=max(d,-min(min(length(q-vec2(0.,H+.12*u))-.46*u,drop(q-vec2(0.,1.85*u),.66*u,.10*u,1.45*u)),bez(q,vec2(1.55*u,1.28*u),vec2(f*.52,1.42*u),vec2(f*.75,1.*u)).x-.26*u));
   vec2 e=vec2(d,abs(p.x)-mix(.80,.42,k)*u)+.16*u;d=length(max(e,0.))+min(max(e.x,e.y),0.)-.16*u;
   d=smin(d,max(length(vec2(p.x,abs(p.z)-foot))-shoe,max(rim-R-.42*u,R-.05-rim)),.6*u);
   d=max(d,min(R+.5*u-rim,arch+.1*u-abs(p.z)));
   res=pick(res,torusZ(p,R+H+1.9*u,1.75*u,.30*u),3.3);
 #endif
 return pick(res,min(max(d,R-rim-.02),legs),3.);
 #endif
}
#endif
vec2 scene(vec3 p){
 float body=shell(p,I,R,0.,W*.5),band=1000.,key=1000.;
 float extra=separator>.01?1.:0.;
 float low=-pi*.5,slotTop=trackSize.x-clearance+keySize.z+.05;
 float dr=trackSize.x,halfBand=trackSize.y,center=trackSize.z;
 vec3 endPoint=p;
 if(mode<.5)body=max(body,-cut(p,lightRay.x,I,0.,geom.y)*.5);
 else{
   float track=dr-clearance,seat=mode>1.5?track:track-min(.28,(track-I)*.38);
   body=min(shell(p,I,track,lip*.5,(W-lip)*.5),shell(p,I,seat,0.,W*.5));
   // El doble abre por los dos lados: aro y collar A salen hacia +Z, aro y collar B hacia -Z.
   if(mode<1.5)body=min(body,shell(p,I,R,W*.5-lip*.5,lip*.5));
   else{
     // Chaveta de cara a cara, rebajada bajo los collares. En el despiece sale por debajo.
     vec3 k=p;k.y+=split>.01?.3*R:0.;float az=abs(p.z);
     body=max(shell(p,I,track,0.,W*.5),-slot(p,low,track-keySize.y-.03,R,.03));
     key=max(slot(k,low,track-keySize.y,track+keySize.z,0.),az-W*.5);
     key=max(key,-max(track-.05+k.y,max((extra>.5?separator*.5:-1.)-az,az-W*.5+lip)));
   }
   body=max(body,-windowCut(p,baseAngle,center,sweep));
   if(mode>1.5)body=max(body,-windowCut(p,other.z,-center,other.w));
   vec3 q=p;q.z+=mode>1.5?outB.y:split*3.;
   float ret=shell(q,seat+.06,R,-W*.5+lip*.5,lip*.5);
   if(mode>1.5)ret=max(ret,-slot(q,low,I,slotTop,.03));
   if(ret<body){body=ret;endPoint=q;}
   if(mode>1.5){
     q=p;q.z-=outA.z;ret=shell(q,seat+.06,R,W*.5-lip*.5,lip*.5);
     ret=max(ret,-slot(q,low,I,slotTop,.03));
     if(ret<body){body=ret;endPoint=q;}
     if(extra>.5){
       q=p;q.z-=outA.x;ret=shell(q,track+.06,R,0.,separator*.5);
       ret=max(ret,-slot(q,low,I,slotTop,.03));
       if(ret<body){body=ret;endPoint=vec3(0.,-R,0.);}
     }
   }
   q=p;q.z+=mode>1.5?-outA.y:split;
   band=max(shell(q,dr,dr+G,center,halfBand),-cut(q,other.x,dr,center,G)*.5);
   if(mode>1.5){band=max(band,-slot(q,slotAt.x,I,slotTop,.03));q=p;q.z+=outB.x;band=min(band,max(max(shell(q,dr,dr+G,-center,halfBand),-slot(q,slotAt.y,I,slotTop,.03)),-cut(q,other.y,dr,-center,G)*.5));}
 }
 // Las muescas en U sirven a la cadena y al asa. La de referencia es un corte en V que muere hacia dentro.
 float side=endPoint.x-bailShift.x;
 if(endPoint.y>0.){
   if(hook<1.5){float r=min(1.45,.09*W);body=max(body,r-length(vec2(side,max(0.,W*.5-abs(endPoint.z)-.42*r))));}
   else if(hook>3.5){float edge=W*.5-abs(endPoint.z);body=max(body,-max((abs(side)-length(endPoint.xy)+R-bailMark.x*(1.-edge/bailMark.y))*.7,-edge-1.));}
   else body=max(body,-max(length(vec2(side,abs(endPoint.z)-bail.y))-bailMark.w-.035,R-bail.w-endPoint.y));
 }
 #if PENDANT
   vec3 q=p;q.y-=split;float rim=length(q.xy);q.x-=bailShift.x;
   float away=max(max(I-2.*bail.x-q.y,q.y-bailShift.y),abs(q.x)-3.*bail.x),least=min(body,band);
   if(away<.25){vec2 it=pendant(q,rim);if(it.x<least)return it;}
   else if(away<least)return vec2(away,3.);
 #endif
 if(key<min(body,band))return vec2(key,4.);
 return band<body?vec2(band,2.):vec2(body,1.);
}
vec2 trace(vec3 o,vec3 d,float limit){
 float t=0.;for(int i=0;i<150;i++){vec2 s=scene(o+d*t);if(s.x<.012)return vec2(t,s.y);t+=max(.009,s.x*.83);if(t>limit)break;}return vec2(t,0.);
}
vec3 environment(vec3 d){
 float a=atan(d.z,d.x);
 float strips=pow(max(0.,cos(a*3.+d.y*2.)),12.)+1.4*pow(max(0.,cos(a*2.-1.4)),26.);
 return vec3(.21,.23,.27)+vec3(1.,.97,.91)*(strips*1.65+.54*max(d.y,0.)+1.7*smoothstep(.82,.93,abs(d.y)));
}
void main(){
 R=geom.x*.5;I=R-geom.y;W=geom.z;G=geom.w;lip=lip0;
 vec3 eye=vec3(sin(orbit.x)*cos(orbit.y),sin(orbit.y),cos(orbit.x)*cos(orbit.y));
 vec3 right=vec3(cos(orbit.x),0.,-sin(orbit.x)),up=cross(eye,right);
 vec2 uv=(gl_FragCoord.xy-panOffset-size*.5)/min(size.x,size.y);
 vec3 aim=vec3(0.,bailShift.y>R?.4*(bailShift.y-R)-.02*R:-R*.06,mode>1.5?viewShift:-1.5*split),pane=right*uv.x*zoom+up*uv.y*zoom;
 vec3 o=view.x>0.?aim+eye*view.x:aim+eye*view.y+pane;
 vec3 d=view.x>0.?normalize(pane-eye*view.x):-eye;vec2 hit=trace(o,d,view.z);
 if(probe>.5){gl_FragColor=vec4(max(hit.y,0.)/8.,0.,0.,1.);return;}
 vec3 col=mix(vec3(.035,.053,.067),vec3(.15,.185,.20),max(0.,1.-dot(uv,uv)*1.7));
 if(hit.y>.5){
   vec3 p=o+d*hit.x;vec2 e=vec2(.018,0.);
   vec3 n=normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));
   vec3 ref=reflect(d,n),tint=hit.y<1.5?bodyColor:hit.y<2.5||hit.y>3.2?bandColor:bodyColor;
   float a=atan(p.y,p.x),u=fract((a-pi*.5)/(2.*pi)+1.);
   float z=p.z;
   if(mode>1.5){if(split>.01&&abs(p.z)>W*.5+.01&&hit.y<1.5)z-=p.z<0.?-outB.y:p.z<outA.y+trackSize.z?outA.x:outA.z;}
   else if(mode>.5&&p.z< -W*.5+lip+.01&&hit.y<1.5)z+=split*3.;
   vec2 tex=vec2(u,clamp(.5-z/W,0.,1.));
   bool inside=dot(n.xy,p.xy)<-.65*I;
   float ink=0.,accent=0.;
   if(hit.y<1.5&&abs(n.z)<.65&&(inside||length(p.xy)>R-.25)){vec4 mark=inside?texture2D(innerMap,vec2(1.-tex.x,tex.y)):texture2D(outerMap,tex);ink=inside&&length(p.xy)>I+.12?0.:mark.a;accent=smoothstep(.15,.43,mark.r-mark.b);}
   if(hit.y>1.5&&hit.y<2.5&&abs(n.z)<.65){
     bool second=mode>1.5&&p.z<0.;
     float moved=mode<1.5?split:second?outB.x:-outA.y;
     float theta=second?other.y:other.x;
     vec2 uvBand=vec2(u,clamp(.5-(p.z+moved)/W,0.,1.));
     ink=second?texture2D(bandB,uvBand).a:texture2D(bandA,uvBand).a;
   }
   float grain=sin(z*170.+sin(a*13.)*.6)*.018;
   vec3 illumination=environment(ref);vec2 bounce=vec2(0.);if(fast<.5)bounce=trace(p+n*.06,ref,geom.x*1.8);
   if(bounce.y>.5)illumination=mix(illumination,(bounce.y>1.5&&bounce.y<2.5?bandColor:bodyColor)*.35,.65);
   vec3 radiance=tint*(.12+.20*max(dot(n,normalize(vec3(-.5,.9,.6))),0.)+illumination+grain);
   col=1.-exp(-radiance*.94);
   col=mix(col,mix(vec3(.054,.046,.04),vec3(.98,.16,.025),accent),ink*.94);
   if(abs(hit.y-accentPart)<.4)col=mix(col,vec3(1.,.68,.22),.17+.7*pow(1.-abs(dot(n,d)),2.));
 }
 if(valid>.5&&split<.01){
   vec3 a=vec3(lightRay.z*vec2(cos(lightRay.x),sin(lightRay.x)),lightRay.w);
   vec3 b=vec3(I*vec2(cos(optics.w),sin(optics.w)),lightRay.y);
   vec3 start=mix(a,b,-.28),seg=b-start,v=seg-d*dot(seg,d),q=o-start;
   float k=clamp(dot(q,v)/max(.001,dot(v,v)),0.,1.);vec3 pt=start+k*seg;
   float depth=dot(pt-o,d),dist=length(o+d*depth-pt);
   if(hit.y>.5)col=mix(col,vec3(1.,.96,.68),exp(-pow(length(o+d*hit.x-b)/.38,2.)));
   if(hit.y<.5||depth<hit.x+.09)col=mix(col,vec3(1.,.69,.20),.82*exp(-dist*dist/max(.001,.000025*geom.x*geom.x)));
 }
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.78)),1.);
}`;
const legacy=window.drawRing;
let render;
function studio(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false});
 if(!gl)return null;
 // Un programa por dibujo: el de los anillos de mano y uno por cada forma de pedestal.
 const programs=new Map();let program;
 function use(source){
   if(program&&programs.get(source)===program)return;
   program=programs.get(source);
   if(!program){
     program=gl.createProgram();
     for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,source]]){
       const shader=gl.createShader(type);gl.shaderSource(shader,text);gl.compileShader(shader);
       if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
       gl.attachShader(program,shader);
     }
     gl.bindAttribLocation(program,0,'position');
     gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
     if(programs.size>12){for(const old of programs.values())gl.deleteProgram(old);programs.clear()}
     programs.set(source,program);
   }
   gl.useProgram(program);
   ['innerMap','outerMap','bandA','bandB'].forEach((name,i)=>gl.uniform1i(gl.getUniformLocation(program,name),i));
 }
 // Cada colgante tiene su programa: compilarlos todos juntos retrasaba el arranque un segundo.
 const ringShader=p=>`#define PENDANT ${[1,2,3].includes(pendantKinds.indexOf(p.hook))?pendantKinds.indexOf(p.hook):0}\n`+fragment;
 use(ringShader({hook:'muescas'}));
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const loc=name=>gl.getUniformLocation(program,name);
 const u=(name,...values)=>gl['uniform'+values.length+'f'](loc(name),...values);
 let params,yaw=.93,pitch=.55,zoom=1,frame=0,prevView,prevReset,prevFocus,frontal=false; // De frente la cámara acompaña al anillo: no se le suma el giro que hace para dar la hora.
 const queue=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})};
 const maps=[0,1,2,3].map(i=>{
   const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
   for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   let previous='';
   return svg=>{if(previous===svg)return;previous=svg;const im=new Image();
     const ratio=Number(svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)/)[2])/Number(svg.match(/viewBox="0 0 ([\d.]+)/)[1]);
     // Las cifras del pedestal son pequeñas para su anillo: más detalle y, para verlas de lejos sin que parpadeen,
     // copias reducidas. WebGL solo las hace si los lados son potencias de dos, y por eso la lámina se estira.
     const fine=onPedestal(params[0]),wide=fine?ratio<.5?Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)):1024:Math.min(2048,Math.floor(4096/ratio));
     const tall=fine?ratio<.5?wide/2:wide:Math.ceil(wide*ratio);
     im.onload=()=>{if(previous!==svg)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,fine?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
       if(fine){gl.generateMipmap(gl.TEXTURE_2D);const sharp=gl.getExtension('EXT_texture_filter_anisotropic');if(sharp)gl.texParameterf(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,8)}
       queue()};
     im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace(/width="[^"]+" height="[^"]+"/,'width="'+wide+'" height="'+tall+'"'+(fine?' preserveAspectRatio="none"':'')));
   };
 });
 let hover=0,selected=0,control=0,down=null,probe=null;
 function sample(e,select){
   const r=canvas.getBoundingClientRect();
   probe={x:(e.clientX-r.left)/r.width,y:(r.bottom-e.clientY)/r.height,select};queue()
 }
 canvas.addEventListener('pointerdown',e=>down=fingers.size?null:[e.clientX,e.clientY]);
 canvas.addEventListener('pointermove',e=>{if(!e.buttons&&e.pointerType==='mouse')sample(e,false)});
 canvas.addEventListener('pointerleave',()=>{hover=0;probe=null;queue()});
 canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5)sample(e,true);down=null});
 for(const event of ['focusin','pointerover','focusout','pointerout'])document.addEventListener(event,e=>{
   const el=e.target.closest?.('label')?.querySelector('[data-key],[data-joint]');if(!el)return;
   const key=el.dataset.key||el.dataset.joint;
   control=/out$/.test(event)?0:key==='hook'?3:/band|annual|clearance|face/.test(key)?2:1;queue()
 });
 function draw(){
   if(!params||!canvas.clientWidth)return;const [p,s,o]=params,deg=Math.PI/180,g=ringGeometry(p);
   const w=canvas.clientWidth,h=canvas.clientHeight,fast=fingers.size>0||o.moving||controls.wheeling;
   const scale=Math.min(fast?.78:Math.min(2,Math.max(1.55,devicePixelRatio)),Math.sqrt((fast?145000:1900000)/(w*h)));
   if(canvas.width!==Math.round(w*scale))canvas.width=Math.round(w*scale);
   if(canvas.height!==Math.round(h*scale))canvas.height=Math.round(h*scale);
   const stand=onPedestal(p);use(stand?pedestalShader(p):ringShader(p));
   if(stand)pedestalUniforms(gl,loc,u,p,s,o,{yaw,pitch,zoom,w,h});
   else{
   const bail=pendant(p);u('bail',bail.u,bail.foot,bail.wire,bail.depth);u('bailMark',bail.mark.depth,bail.mark.length,bail.shoe,bail.pin);u('bailShift',bail.shift,bail.top);
   const orbit=yaw+(o.spinAngle||0)+(o.explode||frontal?0:(s.turn||0)*deg);u('orbit',orbit,pitch);drawRose(p,s,orbit,pitch,!o.explode);u('geom',p.d,p.t,p.w,g.bandWall);u('trackSize',g.optical,g.halfBand,g.center,g.windowHalf);u('separator',g.separator);u('lip0',(p.w-g.span)*.5);
   const key=ringKey(p),slotAngle=face=>(sunringAngle(p,p.month,face)+collarSlot(p,face))*deg;
   u('keySize',key.width/2,key.deep,key.high);u('slotAt',slotAngle('A'),slotAngle('B'));u('optics',p.ap,p.g,sunlightEngraving(p).flat,(s.hit||0)*deg);
   const A=sunringWindow(p),B=sunringWindow(p,'B');
   u('lightRay',s.angle*deg,s.targetZ,s.rg,s.z);u('other',sunringAngle(p,p.month,'A')*deg,sunringAngle(p,p.month,'B')*deg,B.center*deg,B.half*deg);
   u('shape',['circular','cuadrado','ranura'].indexOf(p.shape));u('hook',pendantKinds.indexOf(p.hook));u('conic',Number(p.gnomon==='cónico'));
   u('clearance',g.gap);u('mode',['fijo','movil1','movil2'].indexOf(p.mode));u('valid',Number(s.valid&&o.rays));
   u('baseAngle',A.center*deg);u('sweep',A.half*deg);
   const dual=p.mode==='movil2',out=ringSpread(p),on=o.explode?1:0;
   const split=on*(dual?out.gap:Math.max(p.d*.68,p.w*.85));u('split',split);
   u('outA',on*out.middle,on*out.collarA,on*out.ringA);u('outB',on*out.collarB,on*out.ringB);u('viewShift',on*out.shift);
   // El despiece del doble es apaisado: se encuadra por su ancho y no como un cuadrado.
   const lens=ringView(p,split,o.perspective);u('view',o.perspective?lens.distance:0,lens.far,Math.max(p.d*4,2*lens.far,lens.distance+1.2*lens.radius));
   u('zoom',solarFrame(w,h,lens.wide,lens.tall,1.07)*Math.min(w,h)/h/(zoom*o.zoom));
   u('bodyColor',...(p.metal==='bronce'?[.84,.53,.29]:[.78,.83,.87]));u('bandColor',...(p.band==='acero'?[.8,.85,.88]:[.99,.72,.31]));
   }
   if(stand)drawRose(p,s,0,0,false);
   u('fast',fast?1:0);gl.viewport(0,0,canvas.width,canvas.height);u('size',canvas.width,canvas.height);
   u('panOffset',controls.panX*canvas.width/w,-controls.panY*canvas.height/h);
   if(probe){
     const x=Math.floor(probe.x*canvas.width),y=Math.floor(probe.y*canvas.height),v=new Uint8Array(4);
     gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,1,1);u('probe',1);gl.drawArrays(gl.TRIANGLES,0,3);
     gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,v);gl.disable(gl.SCISSOR_TEST);u('probe',0);
     hover=Math.round(v[0]*8/255);if(probe.select)selected=hover;probe=null
   }
   u('accentPart',control||hover||selected);
   gl.drawArrays(gl.TRIANGLES,0,3);
 }
 const fingers=new Map();
 const controls={panX:0,panY:0,active:fingers,get yaw(){return yaw},set yaw(v){yaw=v},get pitch(){return pitch},set pitch(v){pitch=v},get magnify(){return zoom},set magnify(v){zoom=v}};
 solarCamera(canvas,controls,queue,{pan:true,home:()=>document.getElementById("reset").click(),low:-1.55,high:1.55});
 return (p,s,o)=>{if(prevView!==o.view||prevReset!==o.reset){controls.cancelCamera();[yaw,pitch]=o.view==='front'?onPedestal(p)?pedestalFront(p):[0,0]:[.93,.55];zoom=1;frontal=o.view==='front';controls.panX=controls.panY=0;prevView=o.view;prevReset=o.reset}
   if(prevFocus!==o.dateFocus){[yaw,pitch]=o.explode&&!onPedestal(p)?[1.43,.12]:s.orbit;frontal=false;prevFocus=o.dateFocus}
   params=[{...p},s,o];maps[0](s.previewInner);maps[1](s.previewOuter);if(s.bandSvg[0])maps[2](s.bandSvg[0]);maps[3](onPedestal(p)?pedestalCompass(p):s.bandSvg[1]||s.bandSvg[0]);queue()};
}
window.drawRing=(canvas,p,s,o)=>{
 if(render===undefined){try{render=studio(canvas)}catch(err){console.error(err);render=null}}
 if(render)return render(p,s,o);
 if(canvas.getContext('2d')===null){const copy=canvas.cloneNode();canvas.replaceWith(copy);canvas=copy}
 if(!canvas.closest('[hidden]'))document.getElementById('vunit').textContent='3D / mm';legacy(canvas,p,s,o);
};
})();
