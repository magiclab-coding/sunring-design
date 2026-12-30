// Parametric solid geometry. Units are millimetres throughout the CAD model.
(function () {
  "use strict";
  const number = value => {
    if (!Number.isFinite(Number(value))) throw new Error(tx("parametro-cad-no-finito"));
    return Number(Number(value).toFixed(7));
  };
  const literal = value => JSON.stringify(String(value));
  window.cad = function cad(p) {
    if(onPedestal(p))return pedestalCad(p);
    const geo=ringGeometry(p),A=sunringWindow(p),B=sunringWindow(p,'B'),hook=pendant(p),n=number;
    const months=Array.from({length:12},(_,i)=>number(window.sunringAngle(p,i+1,"A")));
    return `// ${tx("cad-01")}
// ${tx("cad-02")}
// ${tx("cad-03")}
// ${tx("cad-04")}
// ${tx("cad-05")}
// ${tx("cad-06")}
escala = ${number(p.scale||1)}; // ${tx("cad-conjunto",[number(real(p,p.d)),number(real(p,p.w)),number(real(p,p.t))])}
d = ${number(p.d)};
w = ${number(p.w)};
t = ${number(p.t)};
enganche = ${literal(p.hook)}; // [muescas,asa,pomo,fronton,marca]
modo = ${literal(p.mode)}; // [fijo,movil1,movil2]
forma = ${literal(p.shape)}; // [circular,ranura,cuadrado]
diafragma = ${literal(p.gnomon)}; // [plano,cónico]
apertura = ${number(p.ap)}; // ${tx("cad-07")}
g = ${number(p.g)}; // ${tx("cad-08")}
angulo = ${number(p.angle)};
recorrido = ${number(p.offset)};
// ${tx("cad-posiciones",[number(p.day||15)])}
posiciones = ${JSON.stringify(months)};
posiciones_B = ${JSON.stringify(months.map((_,i)=>number(sunringAngle(p,i+1,"B"))))};
mes = ${number(p.month)}; // [1:12]
collares = ${literal(['juntos','medida'].includes(p.collars)?p.collars:'separados')}; // [separados,medida,juntos] ${tx("cad-09")}
central = ${number(p.middle||3.8)}; // ${tx("cad-10")}
meses = ${literal(geo.bothSides?'dos':'uno')}; // [dos,uno] ${tx("cad-11")}
pieza = "montaje"; // [montaje,cuerpo,collar_A,collar_B,anillo_central,retenedor,retenedor_A,retenedor_B,chaveta,colgante,pomo,remache,argolla]
// ${tx("cad-12")}
// ${tx("cad-32")}
desvio = ${n(balance(p))};
u = ${n(hook.u)}; // ${tx("cad-33")}
juego_radial = ${number(geo.gap)};
juego_axial = ${number(geo.axialGap)};
juego_encolado = 0.06/sqrt(escala);
$fn = 180;
eps = 0.025;
R = d/2;
Ri = R-t;
movil = modo != "fijo";
doble = modo == "movil2";
Rg = movil ? R-0.04-min(g,0.42*t) : Ri;
Rc = Rg-juego_radial;
Rlip = R;
anillo = movil ? min(g,0.42*t) : g;
// ${tx("cad-13")}
boca=apertura/2+(diafragma=="plano" ? 0 : anillo*tan(60));
alargo=forma=="ranura" ? 0.7*apertura : 0;
justo=2*(boca+alargo+0.225+juego_axial);
acero=(w-2*justo)/3;
minimo=2/escala;
tope=w-2*justo-6; // ${tx("cad-14")}
separador=!doble || collares=="juntos" ? 0 : // ${tx("cad-15")}
  collares=="medida" ? (tope>=minimo ? max(minimo,min(tope,central)) : 0) : acero>=3.8 ? acero : 0;
zona=doble ? (separador>0 ? justo : w*0.20) : w*0.32;
span=doble ? 2*zona+separador : zona;
labio=(w-span)/2;
asiento=doble ? Rc : Rc-min(0.28,(Rc-Ri)*0.38); // ${tx("cad-16")}
ancho_col=zona-2*juego_axial;
// ${tx("cad-17")}
achatado=movil && boca>apertura/2 ? max(0,min(1,(ancho_col/2-0.12-alargo-apertura/2)/(boca-apertura/2))) : 1;
assert(Ri>0 && t>0 && g>0 && w>0 && apertura>0,"${tx("cad-dimen")}");
assert(!movil || ancho_col>0,"${tx("cad-anchu")}");
function posicion(B) = B ? posiciones_B[mes-1] : posiciones[mes-1];
function zopt(B) = doble ? (B ? -1 : 1)*(zona+separador)/2 : 0;
function axial(B) = zopt(B);
function ventana_z()=ancho_col-0.20;
function barrido(B)=B?${number(B.half)}:${number(A.half)};
function centro(B)=B?${number(B.center)}:${number(A.center)};
// ${tx("cad-18")}
module patas(hueco){
  prof=${n(hook.depth)}-(hueco?0:.05);
  for(sign=[-1,1]) translate([desvio,R-prof,sign*(w+span)/4]) rotate([-90,0,0])
    cylinder(r=hueco?${n(hook.pocket)}:${n(hook.pin)},h=prof+(hueco?1:.35),$fn=48);
}
module aro(r1,r2,z1,z2) {
  redondeo=min(0.12,(r2-r1)*0.14,(z2-z1)*0.06);
  rotate_extrude(convexity=8)
    translate([r1+redondeo,z1+redondeo])
    offset(r=redondeo,$fn=16) square([r2-r1-2*redondeo,z2-z1-2*redondeo]);
}
module muescas(){
  if(enganche=="pomo"||enganche=="fronton")patas(true);
  radio=min(1.45,w*.09);
  if(enganche=="muescas"||enganche=="asa")for(sign=[-1,1]) hull(){
    for(prof=[-radio,radio*.42])translate([desvio,R+1,sign*(w/2-prof)]) rotate([90,0,0])
      cylinder(r=radio,h=t+2,$fn=64);
  }
  // ${tx("cad-34")}
  if(enganche=="marca")for(sign=[-1,1])let(h=${n(hook.mark.depth)},l=${n(hook.mark.length)},e=.5,k=h+e)
    polyhedron(points=[[-k-h*e/l,R+e,sign*(w/2+e)],[0,R-h-h*e/l,sign*(w/2+e)],[k+h*e/l,R+e,sign*(w/2+e)],
      [-e,R+e,sign*(w/2-l)],[0,R,sign*(w/2-l)],[e,R+e,sign*(w/2-l)]],
      faces=[for(f=[[0,1,2],[5,4,3],[0,3,4],[0,4,1],[1,4,5],[1,5,2],[2,5,3],[2,3,0]])sign>0?f:[f[2],f[1],f[0]]]);
}
// ${tx("cad-19")}
function curva2(a,b,c,k)=(1-k)*(1-k)*a+2*k*(1-k)*b+k*k*c;
// ${tx("cad-35")}
module hilo(a,b,c,r1,r2,n=10)for(i=[0:n-1])hull()for(j=[i,i+1])let(q=curva2(a,b,c,j/n))
  translate([0,q[1],q[0]])sphere(r=r1+(r2-r1)*j/n,$fn=24);
module toro(a,r)rotate_extrude($fn=64)translate([a,0])circle(r=r,$fn=24);
module colgante(){translate([desvio,0,0]){
  if(enganche=="asa")asa();
  if(enganche=="pomo")puente();
  if(enganche=="fronton")fronton();
}
if(enganche=="pomo"||enganche=="fronton")patas(false);}
module asa(){
  union(){
${(hook.wires||[]).map(([a,b,c,r1,r2])=>`    for(m=[0,1])mirror([0,0,m])hilo([${a.map(n)}],[${b.map(n)}],[${c.map(n)}],${n(r1)},${n(r2)});`).join('\n')}
    for(m=[0,1])mirror([0,0,m])translate([0,Ri-${n(1.2*hook.wire+(hook.under||0))},${n((hook.reach||0)-1.75*hook.u)}])sphere(r=${n(1.18*hook.wire)},$fn=32);
    translate([0,${n(hook.eye||0)},0])rotate([0,90,0])toro(1.15*u,${n(.8*hook.wire)});
  }
}
pie=${n(hook.foot)}; zapata=${n(hook.shoe)};
module zapatas(alto)for(z=[-pie,pie])intersection(){
  translate([0,0,z])rotate([-90,0,0])cylinder(r=zapata,h=R+2*u,$fn=48);
  translate([-desvio,0,0])cylinder(r=R+alto,h=2*w,center=true);
}
// ${tx("cad-36")}
module libre(alto)translate([-desvio,0,0])union(){cylinder(r=R,h=3*w,center=true);cylinder(r=R+alto,h=span+.2*u,center=true);}
module puente(){difference(){
  union(){
    for(m=[0,1])mirror([0,0,m])for(i=[0:15])hull()for(j=[i,i+1])let(k=j/16,s=k*k*(3-2*k),
      q=curva2([pie+.3*u,R-.1*u],[.62*pie,R+2.1*u],[0,R+2.05*u],k),b=(zapata-.1*u)*(1-s)+1.15*u*s)
      translate([0,q[1],q[0]])rotate([0,90,0])cylinder(r=.42*u,h=2*b,center=true,$fn=24);
    zapatas(.3*u);
    translate([0,R+1.7*u,0])rotate([-90,0,0])cylinder(r=1.45*u,h=1.05*u,$fn=64);
  }
  libre(.4*u);
  translate([0,R,0])rotate([-90,0,0])cylinder(r=.65*u,h=4*u,$fn=48);
}}
// ${tx("cad-37")}
module pomo()translate([desvio,R,0])rotate([-90,0,0]){
  rotate_extrude($fn=64)polygon(concat([[0,1.1*u],[.38*u,1.1*u],[.38*u,1.47*u],[.55*u,1.47*u],[.55*u,2.9*u],[1.05*u,2.9*u],[1.15*u,3*u],[1.15*u,3.18*u],[1.05*u,3.28*u],[.6*u,3.34*u]],
    [for(i=[-5:7])[.98*u*cos(i*10),4.15*u+.8*u*sin(i*10)]],[[.5*u,4.9*u],[.62*u,5*u],[.62*u,5.1*u],[.42*u,5.25*u],[0,5.3*u]]));
  translate([0,0,6.35*u])rotate([0,90,0])toro(1.15*u,.36*u);
}
module remache()translate([desvio,R+1.05*u,0])rotate([-90,0,0])difference(){cylinder(r=.85*u,h=.4*u,$fn=48);translate([0,0,-1])cylinder(r=.42*u,h=3,$fn=32);}
// ${tx("cad-38")}
module silueta(){
  f=pie+.35*u; H=5*u;
  function media(k)=k<.42 ? f*(.5+.5*sqrt(max(0,1-pow(k/.42,2)))) : f*.5+(.5*u-f*.5)*sin(90*(k-.42)/.58);
  // [z,y]
  difference(){
    offset(r=-.3*u,$fn=32)offset(delta=.3*u)union(){
      polygon(concat([for(i=[0:32])[media(i/32),i/32*H]],[for(i=[32:-1:0])[-media(i/32),i/32*H]]));
      translate([0,H])circle(r=1.05*u,$fn=48);
      for(s=[-1,1])translate([s*.56*f,2.35*u])circle(r=.5*u,$fn=32);
    }
    translate([0,H+.12*u])circle(r=.46*u,$fn=32);
    hull(){translate([0,1.85*u])circle(r=.66*u,$fn=32);translate([0,3.3*u])circle(r=.1*u,$fn=16);}
    for(s=[-1,1])for(i=[0:7])hull()for(j=[i,i+1])let(q=curva2([1.55*u,1.28*u],[.52*f,1.42*u],[.75*f,u],j/8))
      translate([s*q[0],q[1]])circle(r=.26*u,$fn=20);
  }
}
module fronton(){difference(){
  union(){
    intersection(){
      translate([0,R,0])rotate([0,-90,0])linear_extrude(height=2*u,center=true,convexity=8)silueta();
      linear_extrude(height=2*w,center=true)polygon([[-.8*u,R-u],[.8*u,R-u],[.8*u,R],[.42*u,R+5*u],[.42*u,R+7*u],[-.42*u,R+7*u],[-.42*u,R+5*u],[-.8*u,R]]);
    }
    zapatas(.42*u);
  }
  libre(.5*u);
}}
// ${tx("cad-39")}
module argolla()translate([desvio,R+6.9*u,0])difference(){toro(1.75*u,.3*u);translate([0,1.75*u,0])cube([.12*u,2*u,2*u],center=true);}
// Local extrusion axis X, local profile axes tangential Y and axial Z.
// A slot is a capsule elongated axially; apertura is always tangential width.
function perfil(e) = let(q=apertura/2+e,v=apertura/2+achatado*e)
  forma=="cuadrado" ? [[q,v],[-q,v],[-q,-v],[q,-v]] :
  forma=="ranura" ? concat([for(i=[0:24]) [q*cos(7.5*i),v*sin(7.5*i)+0.7*apertura]],
                           [for(i=[0:24]) [q*cos(180+7.5*i),v*sin(180+7.5*i)-0.7*apertura]]) :
  [for(i=[0:47]) [q*cos(7.5*i),v*sin(7.5*i)]];
module perforacion(r,tpared,a,z) {
  esp=min(g,tpared);
  largo=max(0,tpared-esp);
  // ${tx("cad-29")}
  // ${tx("cad-30")}
  final=r+tpared+0.2;
  fondo=diafragma=="plano" ? (largo>eps ? largo+0.2 : 0)*tan(60) : (tpared+0.2)*tan(60);
  u=min(1,max(0,((apertura/2+fondo)/(r+tpared)-0.4)/0.3)); redonda=1-u*u*(3-2*u);
  function curva(s,y)=s-redonda*(s-sqrt(max(0,s*s-y*y)));
  // One watertight cutter, with a single vertex per profile station.
  // ${tx("cad-31")}
  arranque=diafragma=="plano" ? r+esp : r;
  estaciones=concat([[r-max(0.25,apertura*apertura/r),0,true]],
    fondo>0 ? [for(i=[0:8]) [arranque+(final-arranque)*i/8,fondo*i/8,false]] : [],
    [[final+0.2,fondo,true]]);
  n=len(perfil(0)); m=len(estaciones);
  puntos=[for(s=estaciones) for(q=perfil(s[1])) [s[2] ? s[0] : curva(s[0],q[0]),q[0],q[1]]];
  tapas=[[for(i=[0:n-1]) i],[for(i=[n-1:-1:0]) (m-1)*n+i]];
  lados=[for(j=[0:m-2]) for(i=[0:n-1]) let(v=j*n+i,u=j*n+(i+1)%n)
    each [[v,v+n,u+n],[v,u+n,u]]];
  rotate([0,0,a]) translate([0,0,z]) polyhedron(points=puntos,faces=concat(tapas,lados),convexity=8);
}
module ventana(B) {
  base=centro(B);
  apertura_angular=barrido(B);
  rotate([0,0,base-apertura_angular]) rotate_extrude(angle=2*apertura_angular,convexity=10)
    translate([Ri-0.3,zopt(B)-ventana_z()/2]) square([t+0.8,ventana_z()]);
}
module cuerpo(){
  difference(){
    if(movil)union(){
      aro(Ri,Rc,doble ? -w/2 : -span/2,w/2);
      if(!doble)aro(Ri,asiento,-w/2,-span/2+eps);
      if(!doble)aro(Ri,R,span/2,w/2);
    }else aro(Ri,R,-w/2,w/2);
    muescas();
    if(doble)ranura_cuerpo();
    if(movil){ventana(false);if(doble)ventana(true);}
    else perforacion(Ri,t,angulo,0);
  }
}
// ${tx("cad-20")}
// ${tx("cad-21")}
// ${tx("cad-22")}
ch_hondo=min(0.5,0.4*(Rc-Ri));
ch_alto=juego_radial+anillo/2-0.05;
ch_ancho=max(1,min(2,d/30));
// ${tx("cad-23")}
module bloque(r1,r2,z1,z2,ancho){translate([-ancho/2,-r2,z1])cube([ancho,r2-r1,z2-z1]);}
module ranura_cuerpo(){bloque(Rc-ch_hondo-0.03,R,-w,w,ch_ancho+0.06);}
module ranura_aro(){bloque(Ri,Rc+ch_alto+0.05,-w,w,ch_ancho+0.06);}
function giro_ranura(B)=B ? min(-25,90-centro(B)) : max(25,90-centro(B));
module chaveta(){difference(){
  bloque(Rc-ch_hondo,Rc+ch_alto,-w/2,w/2,ch_ancho);
  if(separador>0)for(lado=[0,1])mirror([0,0,lado])bloque(Rc-0.05,R,separador/2,span/2,ch_ancho+1);
  else bloque(Rc-0.05,R,-span/2,span/2,ch_ancho+1);}}
module anillo_central(){difference(){
  aro(Rc+juego_encolado,R,-separador/2,separador/2);
  ranura_aro();}}
// ${tx("cad-24")}
module retenedor(A=false){difference(){
  if(A)aro(asiento+juego_encolado,R,span/2+0.035,w/2);else aro(asiento+juego_encolado,R,-w/2,-span/2-0.035);
  if(doble)ranura_aro();
  muescas();}}
module collar(B) {
  a=posicion(B); z=axial(B); indice=B ? -1 : 1;
  difference(){
    aro(Rg,Rg+anillo,z-ancho_col/2,z+ancho_col/2);
    perforacion(Rg,anillo,a,zopt(B));
    if(doble)rotate([0,0,a+giro_ranura(B)+90])ranura_aro();
    // Tiny index nick at the collar edge adjacent to its fixed date scale.
    // ${tx("cad-25")}
    for(lado=doble && meses=="dos" ? [-1,1] : [indice]) rotate([0,0,a]) translate([Rg+anillo-min(0.24,anillo/3),-0.14,
      lado>0 ? z+ancho_col/2-min(0.65,ancho_col*0.10) : z-ancho_col/2-eps])
      cube([0.6,0.28,min(0.65,ancho_col*0.10)+2*eps]);
  }
}
// ${tx("cad-26")}
// ${tx("cad-27")}
// ${tx("cad-28")}
scale(escala){
if (pieza=="montaje" || pieza=="colgante") colgante();
if (enganche=="pomo" && (pieza=="montaje" || pieza=="pomo")) color("#DAB56D") pomo();
if (enganche=="pomo" && (pieza=="montaje" || pieza=="remache")) color("#DAB56D") remache();
if (enganche=="fronton" && (pieza=="montaje" || pieza=="argolla")) color("#DAB56D") argolla();
if (pieza=="montaje" || pieza=="cuerpo") color(${literal(p.metal==='bronce'?'#B98753':'#BFC6C9')}) cuerpo();
if (movil && (pieza=="montaje" || pieza=="collar_A")) color(${literal(p.band==='acero'?'#C4CCCE':'#DAB56D')}) collar(false);
if (doble && (pieza=="montaje" || pieza=="collar_B")) color(${literal(p.band==='acero'?'#C4CCCE':'#DAB56D')}) collar(true);
if (separador>0 && (pieza=="montaje" || pieza=="anillo_central")) color(${literal(p.metal==='bronce'?'#B98753':'#BFC6C9')}) anillo_central();
if (doble && (pieza=="montaje" || pieza=="chaveta")) color("#DAB56D") chaveta();
if (doble && (pieza=="montaje" || pieza=="retenedor_A")) color(${literal(p.metal==='bronce'?'#B98753':'#BFC6C9')}) retenedor(true);
if (movil && (pieza=="montaje" || pieza=="retenedor" || pieza=="retenedor_B")) color(${literal(p.metal==='bronce'?'#B98753':'#BFC6C9')}) retenedor();
}
`;
  };
}());
