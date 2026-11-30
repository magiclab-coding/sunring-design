// Studio renderer. All distances, including the ray-marching tolerance, are in mm.
(() => {
const vertex='attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}';
const fragment=`precision highp float;
uniform vec2 size,orbit;
uniform vec4 geom,optics,lightRay,other;
uniform float zoom,mode,clearance,split,valid,hook,shape,conic,baseAngle,sweep,pivot;
uniform vec3 bodyColor,bandColor;
uniform sampler2D innerMap,outerMap;
const float pi=3.14159265;
float R,I,W,G,lip;
float shell(vec3 p,float inner,float outer,float mid,float halfWidth){
 vec2 d=vec2(abs(length(p.xy)-(outer+inner)*.5)-(outer-inner)*.5,abs(p.z-mid)-halfWidth);
 return length(max(d,0.))+min(max(d.x,d.y),0.);
}
float wire(vec3 p,vec3 a,vec3 b){vec3 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));}
float cut(vec3 p,float a,float rad,float z,float depth){
 vec2 n=vec2(cos(a),sin(a)); float u=dot(p.xy,n)-rad;
 vec2 q=vec2(dot(p.xy,vec2(-n.y,n.x)),p.z-z);
 if(shape>1.5)q.y=max(abs(q.y)-.7*optics.x,0.);
 float h=shape>.5&&shape<1.5?max(abs(q.x),abs(q.y)):length(q);
 return max(max(-u-.35,u-depth-.35),h-optics.x*.5-1.732*(conic>.5?max(u,0.):max(u-optics.y,0.)));
}
float windowCut(vec3 p,float a,float z){
 float arc=abs(atan(sin(atan(p.y,p.x)-a),cos(atan(p.y,p.x)-a)));
 float track=mode>1.5?W*.5:W;
 float height=min(.72*track,max(max(1.25,(shape>1.5?2.4:1.)*optics.x+1.2),.5*track));
 return max((arc-sweep)*I,abs(p.z-z)-height*.5);
}
float notch(vec3 p,float a,float z,float r){
 vec2 n=vec2(cos(a),sin(a));return max(max(abs(dot(p.xy,vec2(-n.y,n.x)))-.14,r-dot(p.xy,n)),abs(p.z-z)-.24);
}
vec2 scene(vec3 p){
 float wireR=min(geom.y*.21,.4),dr=R+clearance;
 float body=shell(p,I,R,0.,W*.5),band=1000.,fitting=1000.;
 if(mode<.5){
   body=max(body,-cut(p,lightRay.x,I,0.,geom.y));
   if(hook<.5){
     float bore=length(p.xy-vec2(0.,R-geom.y*.5));
     body=max(body,wireR+clearance-bore);
     vec3 q=vec3(p.xy,abs(p.z)-split);
     float y=R-geom.y*.5,h=R+2.6,z=W*.5+wireR+.18;
     body=max(body,wireR+clearance-wire(vec3(p.xy,abs(p.z)),vec3(0,y,W*.5),vec3(0,R+.01,W*.5)));
     vec2 rel=p.xy-vec2(0.,y+split);
     q=vec3(mat2(cos(pivot),-sin(pivot),sin(pivot),cos(pivot))*rel+vec2(0.,y),abs(p.z)); 
     fitting=min(wire(q,vec3(0,y,0),vec3(0,y,z)),wire(q,vec3(0,y,z),vec3(0,h-.9,z)));
     fitting=min(fitting,wire(q,vec3(0,h-.9,z),vec3(0,h,z-.9)));
     fitting=min(fitting,wire(q,vec3(0,h,z-.9),vec3(0,h,wireR+.08)))-wireR;
   }
 }else{
   float end=dr+G+.35,stepR=min(.4*geom.y,.65);
   body=min(shell(p,I,R,lip*.5,(W-lip)*.5),shell(p,I,R-stepR,-W*.5+lip*.5,lip*.5));
   body=min(body,shell(p,I,end,W*.5-lip*.5,lip*.5));
   body=min(body,shell(p,R-stepR+.06,end,-W*.5+lip*.5-split*3.,lip*.5));
   body=max(body,-windowCut(p,baseAngle,mode>1.5?W*.25:0.));
   if(mode>1.5)body=max(body,-windowCut(p,pi-baseAngle,-W*.25));
   float halfBand=(mode>1.5?W*.25-lip*.5:W*.5-lip)-.18;
   float center=mode>1.5?W*.25-lip*.5:0.;
   vec3 q=p;q.z+=split;
   band=max(shell(q,dr,dr+G,center,halfBand),-cut(q,other.x,dr,mode>1.5?W*.25:0.,G));
   band=max(band,-notch(q,other.x,center+halfBand-.18,dr+G-min(.24,G/3.)));
   if(mode>1.5){q.z+=split;float second=max(shell(q,dr,dr+G,-center,halfBand),-cut(q,other.y,dr,-W*.25,G));
      band=min(band,max(second,-notch(q,other.y,-center-halfBand+.18,dr+G-min(.24,G/3.))));}
 }
 if(mode>.5||hook>.5){
   float z=mode>.5?min(abs(p.z-(W-lip)*.5),abs(p.z+(W-lip)*.5+split*3.)):abs(p.z);
   float ry=hook>1.5&&hook<2.5?.092:.073;
   vec2 q=(p.xy-vec2(0.,R+geom.x*(ry>.08?.10:.075)))/geom.x;
   float outline=hook>2.5?max(abs(q.x)+q.y*.8-.076,-q.y-.09):length(q/vec2(.078,ry))-1.;
   float wall=max(outline*(hook>2.5?1.:.07),(.039-length(q/vec2(1.,ry>.08?1.36:.87))))*geom.x;
   body=min(body,max(wall,z-(mode>.5?lip*.5:.115*W)));
 }
 vec2 best=band<body?vec2(band,2.):vec2(body,1.);
 if(fitting<best.x)best=vec2(fitting,3.);
 return best;
}
vec2 trace(vec3 o,vec3 d,float limit){
 float t=0.;for(int i=0;i<150;i++){vec2 s=scene(o+d*t);if(s.x<.012)return vec2(t,s.y);t+=max(.009,s.x*.83);if(t>limit)break;}return vec2(t,0.);
}
vec3 environment(vec3 d){
 float a=atan(d.z,d.x);
 float strips=pow(max(0.,cos(a*3.+d.y*2.)),12.)+1.4*pow(max(0.,cos(a*2.-1.4)),26.);
 return vec3(.14,.16,.18)+vec3(.89,.86,.78)*(strips+.42*max(d.y,0.));
}
void main(){
 R=geom.x*.5;I=R-geom.y;W=geom.z;G=geom.w;lip=W*.08;
 vec3 eye=vec3(sin(orbit.x)*cos(orbit.y),sin(orbit.y),cos(orbit.x)*cos(orbit.y));
 vec3 right=vec3(cos(orbit.x),0.,-sin(orbit.x)),up=cross(eye,right);
 vec2 uv=(gl_FragCoord.xy-size*.5)/min(size.x,size.y);
 vec3 o=eye*geom.x*2.+right*uv.x*zoom+up*uv.y*zoom+vec3(0.,R*.1,-split);
 vec3 d=-eye;vec2 hit=trace(o,d,geom.x*4.);
 vec3 col=mix(vec3(.035,.053,.067),vec3(.15,.185,.20),max(0.,1.-dot(uv,uv)*1.7));
 if(hit.y>.5){
   vec3 p=o+d*hit.x;vec2 e=vec2(.018,0.);
   vec3 n=normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));
   vec3 ref=reflect(d,n),tint=hit.y<1.5?bodyColor:hit.y<2.5?bandColor:vec3(.84,.87,.9);
   float a=atan(p.y,p.x),u=fract((a-pi*.5)/(2.*pi)+1.);
   float z=p.z;if(mode>.5&&p.z< -W*.5+lip+.01&&hit.y<1.5)z+=split*3.;
   vec2 tex=vec2(u,clamp(.5-z/W,0.,1.));
   bool inside=dot(n.xy,p.xy)<-.65*I;
   float ink=0.;
   if(hit.y<1.5&&abs(n.z)<.65)ink=inside?texture2D(innerMap,tex).a:texture2D(outerMap,tex).a;
   float grain=sin(z*170.+sin(a*13.)*.6)*.018;
   vec3 illumination=environment(ref);vec2 bounce=trace(p+n*.06,ref,geom.x*1.8);
   if(bounce.y>.5)illumination=mix(illumination,(bounce.y<1.5?bodyColor:bandColor)*.35,.65);
   vec3 radiance=tint*(.12+.20*max(dot(n,normalize(vec3(-.5,.9,.6))),0.)+illumination+grain);
   col=1.-exp(-radiance*.94);
   col=mix(col,vec3(.054,.046,.04),ink*.94);
 }
 if(valid>.5&&split<.01){
   vec3 a=vec3(lightRay.z*vec2(cos(lightRay.x),sin(lightRay.x)),lightRay.w);
   vec3 b=vec3(I*vec2(cos(optics.w),sin(optics.w)),lightRay.y);
   vec3 start=mix(a,b,-.28),seg=b-start,v=seg-d*dot(seg,d),q=o-start;
   float k=clamp(dot(q,v)/max(.001,dot(v,v)),0.,1.);vec3 pt=start+k*seg;
   float depth=dot(pt-o,d),dist=length(o+d*depth-pt);
   if(hit.y<.5||depth<hit.x+.09)col=mix(col,vec3(1.,.69,.20),.82*exp(-dist*dist/max(.001,.000025*geom.x*geom.x)));
 }
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.78)),1.);
}`;
const legacy=window.drawRing;
let render;
function studio(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const loc=name=>gl.getUniformLocation(program,name);
 const u=(name,...values)=>gl['uniform'+values.length+'f'](loc(name),...values);
 let params,yaw=-.94,pitch=.29,zoom=1,frame=0,prevView,prevReset;
 const queue=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)};
 const maps=['innerMap','outerMap'].map((name,i)=>{
   const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
   for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));gl.uniform1i(loc(name),i);
   let previous='';
   return svg=>{if(previous===svg)return;previous=svg;const im=new Image();
     im.onload=()=>{if(previous!==svg)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);queue()};
     const ratio=Number(svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)/)[2])/Number(svg.match(/viewBox="0 0 ([\d.]+)/)[1]);
     im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace(/width="[^"]+" height="[^"]+"/,'width="2048" height="'+Math.ceil(2048*ratio)+'"'));
   };
 });
 function draw(){
   if(!params||!canvas.clientWidth)return;const [p,s,o]=params,deg=Math.PI/180;
   canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight;gl.viewport(0,0,canvas.width,canvas.height);
   u('size',canvas.width,canvas.height);u('orbit',yaw,pitch);u('geom',p.d,p.t,p.w,p.g);u('optics',p.ap,p.g,0,(s.hit||0)*deg);
   u('lightRay',s.angle*deg,s.targetZ,s.rg,s.z);u('other',(sunringAngle(p,p.month,'A')+p.trimA)*deg,(sunringAngle(p,p.month,'B')+p.trimB)*deg,0,0);u('pivot',p.pivot*deg);
   u('shape',['circular','cuadrado','ranura'].indexOf(p.shape));u('hook',['muescas','redondo','oval','triangular'].indexOf(p.hook));u('conic',Number(p.gnomon==='cónico'));
   u('clearance',p.clearance);u('mode',['fijo','movil1','movil2'].indexOf(p.mode));u('valid',Number(s.valid&&o.rays));
   u('baseAngle',p.angle*deg);u('sweep',Math.min(175*deg,Math.abs(p.offset)*deg+Math.acos(s.ri/(p.d/2+p.clearance))+Math.asin(Math.min(.95,p.ap/(2*s.ri)))+deg));
   const split=o.explode?p.w*.56:0;u('split',split);
   u('zoom',(p.d*1.48+p.w*.27+split*2.4)/(zoom*o.zoom));
   u('bodyColor',...(p.metal==='bronce'?[.84,.53,.29]:[.78,.83,.87]));u('bandColor',...(p.band==='acero'?[.8,.85,.88]:[.99,.72,.31]));
   gl.drawArrays(gl.TRIANGLES,0,3);
 }
 const fingers=new Map();
 const span=()=>{const [a,b]=fingers.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
 canvas.onpointermove=e=>{const old=fingers.get(e.pointerId);if(!old)return;const before=span();fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(before)zoom=Math.max(.4,Math.min(3,zoom*span()/before));
   else if(params[2].joint&&params[2].joint!=='camera'){
     const slider=document.querySelector('[data-joint="'+params[2].joint+'"]');
     if(slider){slider.value=String(+slider.value+(e.clientX-old.x+old.y-e.clientY)*.5);slider.dispatchEvent(new Event('input',{bubbles:true}))}
   }else{yaw-=(e.clientX-old.x)*.009;pitch=Math.max(-1.55,Math.min(1.55,pitch+(e.clientY-old.y)*.009))}queue()};
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>fingers.delete(e.pointerId);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.4,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));queue()},{passive:false});
 new ResizeObserver(queue).observe(canvas);
 return (p,s,o)=>{if(prevView!==o.view||prevReset!==o.reset){yaw=o.view==='front'?0:-.94;pitch=o.view==='front'?0:.29;zoom=1;prevView=o.view;prevReset=o.reset}
   params=[p,s,o];maps[0](s.svg);maps[1](s.calendarSvg);queue()};
}
window.drawRing=(canvas,p,s,o)=>{
 if(render===undefined){try{render=studio(canvas)}catch(err){console.error(err);render=null}}
 if(render)return render(p,s,o);
 if(canvas.getContext('2d')===null){const copy=canvas.cloneNode();canvas.replaceWith(copy);canvas=copy}
 document.getElementById('vunit').textContent='Vista básica / mm';legacy(canvas,p,s,o);
};
})();
