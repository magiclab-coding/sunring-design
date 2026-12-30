// Parametric solid geometry. Units are millimetres throughout the CAD model.
(function () {
  "use strict";
  const number = value => {
    if (!Number.isFinite(Number(value))) throw new Error("Parámetro CAD no finito.");
    return Number(Number(value).toFixed(7));
  };
  const literal = value => JSON.stringify(String(value));
  window.cad = function cad(p) {
    const geo=ringGeometry(p),A=sunringWindow(p),B=sunringWindow(p,'B'),hook=suspension(p);
    const months=Array.from({length:12},(_,i)=>number(window.sunringAngle(p,i+1,"A")));
    return `// SunRing · modelo óptico y mecánico · unidades: milímetros
// OpenSCAD: elegir pieza, renderizar (F6) y exportar STL.
// Eje Z axial, +Y arriba. Ángulo desde +X en sentido antihorario.
// Diámetro exterior acabado. La cadena apoya en las muescas de los cantos.
// El SVG del proyecto se graba en la pared interior antes del montaje final.
// Un anillo grande se dibuja reducido y se amplía al final: cada cota de este archivo se multiplica por escala.
escala = ${number(p.scale||1)}; // conjunto acabado: Ø ${number(real(p,p.d))} × ${number(real(p,p.w))} mm, pared ${number(real(p,p.t))} mm
d = ${number(p.d)};
w = ${number(p.w)};
t = ${number(p.t)};
enganche = ${literal(p.hook)}; // [muescas,redondo,oval,triangular]
modo = ${literal(p.mode)}; // [fijo,movil1,movil2]
forma = ${literal(p.shape)}; // [circular,ranura,cuadrado]
diafragma = ${literal(p.gnomon)}; // [plano,cónico]
apertura = ${number(p.ap)}; // ancho tangencial
g = ${number(p.g)}; // espesor radial del diafragma
angulo = ${number(p.angle)};
recorrido = ${number(p.offset)};
// Posiciones para el día ${number(p.day||15)} de cada mes, limitado al último día del mes.
posiciones = ${JSON.stringify(months)};
posiciones_B = ${JSON.stringify(months.map((_,i)=>number(sunringAngle(p,i+1,"B"))))};
mes = ${number(p.month)}; // [1:12]
collares = ${literal(['juntos','medida'].includes(p.collars)?p.collars:'separados')}; // [separados,medida,juntos] tres aros iguales, aro central a medida o sin él
central = ${number(p.middle||3.8)}; // ancho del aro central con collares="medida"
meses = ${literal(geo.bothSides?'dos':'uno')}; // [dos,uno] lados del collar con meses
pieza = "montaje"; // [montaje,cuerpo,collar_A,collar_B,anillo_central,retenedor,retenedor_A,retenedor_B,chaveta,colgante]
// Holguras radiales (por lado) y axiales, adaptables al proceso.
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
// Cada collar del doble mide lo que pide su agujero. El resto son tres aros iguales, desde 3,8 mm cada uno.
boca=apertura/2+(diafragma=="plano" ? 0 : anillo*tan(60));
alargo=forma=="ranura" ? 0.7*apertura : 0;
justo=2*(boca+alargo+0.225+juego_axial);
acero=(w-2*justo)/3;
minimo=3.8/escala;
tope=w-2*justo-6; // deja 3 mm a cada aro extremo
separador=!doble || collares=="juntos" ? 0 : // aro central, desmontable
  collares=="medida" ? (tope>=minimo ? max(minimo,min(tope,central)) : 0) : acero>=3.8 ? acero : 0;
zona=doble ? (separador>0 ? justo : w*0.20) : w*0.32;
span=doble ? 2*zona+separador : zona;
labio=(w-span)/2;
asiento=doble ? Rc : Rc-min(0.28,(Rc-Ri)*0.38); // en el doble, los tres aros tienen el mismo grosor
ancho_col=zona-2*juego_axial;
// Achata el avellanado a lo ancho si no cabe en el collar. Deja 0,12 mm de borde.
achatado=movil && boca>apertura/2 ? max(0,min(1,(ancho_col/2-0.12-alargo-apertura/2)/(boca-apertura/2))) : 1;
assert(Ri>0 && t>0 && g>0 && w>0 && apertura>0,"Dimensiones incompatibles");
assert(!movil || ancho_col>0,"Anchura insuficiente para las holguras");
function posicion(B) = B ? posiciones_B[mes-1]+${number(p.trimB)} : posiciones[mes-1]+${number(p.trimA)};
function zopt(B) = doble ? (B ? -1 : 1)*(zona+separador)/2 : 0;
function axial(B) = zopt(B);
function ventana_z()=ancho_col-0.20;
function barrido(B)=B?${number(B.half)}:${number(A.half)};
function centro(B)=B?${number(B.center)}:${number(A.center)};
// Taladros ciegos de fondo plano. Verificar tolerancias antes de soldar.
module patas(hueco){
  prof=${number(hook.depth)}-(hueco?0:.05);
  for(sign=[-1,1]) translate([0,R-prof,sign*(w+span)/4]) rotate([-90,0,0])
    cylinder(r=hueco?${number(hook.pocket)}:${number(hook.pin)},h=prof+.35,$fn=48);
}
module aro(r1,r2,z1,z2) {
  redondeo=min(0.12,(r2-r1)*0.14,(z2-z1)*0.06);
  rotate_extrude(convexity=8)
    translate([r1+redondeo,z1+redondeo])
    offset(r=redondeo,$fn=16) square([r2-r1-2*redondeo,z2-z1-2*redondeo]);
}
module muescas(){
  if(enganche!="muescas")patas(true);
  radio=min(1.45,w*.09);
  if(enganche=="muescas")for(sign=[-1,1]) hull(){
    for(prof=[-radio,radio*.42])translate([0,R+1,sign*(w/2-prof)]) rotate([90,0,0])
      cylinder(r=radio,h=t+2,$fn=64);
  }
}
// Ajustar el asa sobre los dos hombros después de colocar el retenedor.
module colgante(){
  patas(false);
  a=(w+span)/4; hilo=min(.85,w*.052); h=a*(enganche=="oval"?1.35:.85);
  function punto(i)=let(u=i/6-1) enganche=="triangular" ? [0,R+.15+h*(1-abs(u)),-a*u] :
    [0,R+.15+h*sin(15*i),a*cos(15*i)];
  difference(){
    union()for(i=[0:11])hull(){for(j=[i,i+1])translate(punto(j))sphere(r=hilo,$fn=24);}
    translate([0,0,-w])cylinder(r=R,h=2*w);
  }
}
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
  entrada=diafragma=="plano" ? 0 : esp*tan(60);
  // Un cono recto dejaría ovalada la boca sobre el cilindro. Cada estación se curva con el anillo para que
  // salga redonda. En paredes muy gruesas no cabe y se vuelve poco a poco al cono recto.
  final=r+tpared+0.2;
  fondo=diafragma=="plano" ? (largo>eps ? largo+0.2 : 0)*tan(60) : (tpared+0.2)*tan(60);
  u=min(1,max(0,((apertura/2+fondo)/(r+tpared)-0.4)/0.3)); redonda=1-u*u*(3-2*u);
  function curva(s,y)=s-redonda*(s-sqrt(max(0,s*s-y*y)));
  // One watertight cutter, with a single vertex per profile station.
  // Estación: radio, ensanche y si es plana. La primera y la última lo son, para cerrar con caras planas.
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
// Una sola chaveta, de cara a cara, abajo y frente al colgante. Impide que giren los tres aros.
// Bajo los collares va rebajada. Cada collar tiene una ranura interior que la deja pasar al montar.
// Al girar los collares a su fecha, los dientes los sujetan a lo largo y ellos retienen la chaveta.
ch_hondo=min(0.5,0.4*(Rc-Ri));
ch_alto=juego_radial+anillo/2-0.05;
ch_ancho=max(1,min(2,d/30));
// Bloque entre los radios r1 y r2, y entre z1 y z2, sobre la generatriz inferior.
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
// El doble lleva un aro desmontable en cada extremo: A en +Z y B en -Z.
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
    // Con los meses a los dos lados, la muesca se repite en ambos bordes.
    for(lado=doble && meses=="dos" ? [-1,1] : [indice]) rotate([0,0,a]) translate([Rg+anillo-min(0.24,anillo/3),-0.14,
      lado>0 ? z+ancho_col/2-min(0.65,ancho_col*0.10) : z-ancho_col/2-eps])
      cube([0.6,0.28,min(0.65,ancho_col*0.10)+2*eps]);
  }
}
// En el doble, deslizar el aro central, los collares y los retenedores. Con todas las ranuras abajo, meter la chaveta por una cara.
// Después girar los collares a su fecha y fijar los dos retenedores.
// En el simple todo entra por -Z y se fija solo el retenedor sobre su asiento.
scale(escala){
if (enganche!="muescas" && (pieza=="montaje" || pieza=="colgante")) colgante();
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
