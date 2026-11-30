// Parametric solid geometry. Units are millimetres throughout the CAD model.
(function () {
  "use strict";
  const number = value => {
    if (!Number.isFinite(Number(value))) throw new Error("Parámetro CAD no finito.");
    return Number(Number(value).toFixed(7));
  };
  const literal = value => JSON.stringify(String(value));
  window.cad = function cad(p) {
    const months = Array.from({length: 12}, (_, i) =>
      number(window.sunringAngle({...p, mode: "movil1", angle: 0, offset: 1}, i + 1, "A")));
    return `// SunRing · modelo óptico y mecánico · unidades: milímetros
// OpenSCAD: elegir pieza, renderizar (F6) y exportar STL.
// Eje Z axial, +Y arriba. Ángulo desde +X en sentido antihorario.
// El diámetro nominal corresponde al cuerpo; labios y orejetas sobresalen.
// El SVG del proyecto se graba en la pared interior antes del montaje final.
d = ${number(p.d)};
w = ${number(p.w)};
t = ${number(p.t)};
enganche = ${literal(p.hook)}; // [redondo,oval,triangular]
modo = ${literal(p.mode)}; // [fijo,movil1,movil2]
forma = ${literal(p.shape)}; // [circular,ranura,cuadrado]
diafragma = ${literal(p.gnomon)}; // [plano,cónico]
apertura = ${number(p.ap)}; // ancho tangencial
g = ${number(p.g)}; // espesor radial del diafragma
angulo = ${number(p.angle)};
recorrido = ${number(p.offset)};
// Las posiciones del día 15 se recalculan en la app al modificar el emplazamiento.
factores_estacionales = ${JSON.stringify(months)};
posiciones = [for (f=factores_estacionales) angulo+recorrido*f];
mes = ${number(p.month)}; // [1:12]
pieza = "montaje"; // [montaje,cuerpo,collar_A,collar_B,retenedor,estribo]
// Holguras radiales (por lado) y axiales, adaptables al proceso.
juego_radial = ${number(p.clearance)};
juego_axial = 0.18;
juego_encolado = 0.06;
$fn = 180;
eps = 0.025;
R = d/2;
Ri = R-t;
movil = modo != "fijo";
doble = modo == "movil2";
Rg = movil ? R+juego_radial : Ri;
Rlip = R+juego_radial+g+0.35;
labio = 0.08*w;
rebaje = min(t*0.4,0.65);
pista = doble ? w/2 : w;
ancho_col = doble ? (w/2-labio-2*juego_axial) : (w-2*labio-2*juego_axial);
assert(Ri>0 && t>0 && g>0 && w>0 && apertura>0,"Dimensiones incompatibles");
assert(!movil || ancho_col>0,"Anchura insuficiente para las holguras");
function posicion(B) = B ? 180-posiciones[mes-1]+${number(p.trimB)} : posiciones[mes-1]+${number(p.trimA)};
function zopt(B) = doble ? (B ? -w/4 : w/4) : 0;
function axial(B) = doble ? (B ? -1 : 1)*(w/4-labio/2) : 0;
function garganta() = forma=="ranura" ? 2.4*apertura : apertura;
function ventana_z() = min(0.72*pista,max(1.25,garganta()+1.2,0.50*pista));
function barrido() = min(175,abs(recorrido)+acos(Ri/Rg)+asin(min(0.95,apertura/(2*Ri)))+1);
module aro(r1,r2,z1,z2) {
  translate([0,0,z1]) difference() {
    cylinder(r=r2,h=z2-z1);
    translate([0,0,-eps]) cylinder(r=r1,h=z2-z1+2*eps);
  }
}
module oreja(z,ancho) {
  altura = enganche=="oval" ? 0.10*d : 0.075*d;
  rx = 0.078*d;
  ry = enganche=="oval" ? 0.092*d : 0.073*d;
  raiz = (movil ? Rlip : R);
  translate([0,0,z-ancho/2]) linear_extrude(height=ancho)
    difference() {
      if (enganche=="triangular")
        polygon([[-rx*1.22,raiz-0.032*d],[rx*1.22,raiz-0.032*d],
                 [rx*0.65,R+altura+ry*0.42],[0,R+altura+ry],[-rx*0.65,R+altura+ry*0.42]]);
      else hull() {
        translate([0,R+altura]) scale([rx,ry]) circle(r=1,$fn=72);
        translate([-rx*0.65,raiz-0.029*d]) square([rx*1.3,0.031*d]);
      }
      translate([0,R+altura]) scale([0.039*d,enganche=="oval" ? 0.053*d : 0.034*d])
        circle(r=1,$fn=60);
    }
}
// Local extrusion axis X, local profile axes tangential Y and axial Z.
// A slot is a capsule elongated axially; apertura is always tangential width.
function perfil(e) = let(q=apertura/2+e)
  forma=="cuadrado" ? [[q,q],[-q,q],[-q,-q],[q,-q]] :
  forma=="ranura" ? concat([for(i=[0:24]) [q*cos(7.5*i),q*sin(7.5*i)+0.7*apertura]],
                           [for(i=[0:24]) [q*cos(180+7.5*i),q*sin(180+7.5*i)-0.7*apertura]]) :
  [for(i=[0:47]) [q*cos(7.5*i),q*sin(7.5*i)]];
module perforacion(r,tpared,a,z) {
  esp=min(g,tpared);
  largo=max(0,tpared-esp);
  entrada=diafragma=="plano" ? 0 : esp*tan(60);
  // One watertight cutter, with a single vertex per profile station.
  estaciones=concat([[r-max(0.25,apertura*apertura/r),0]],
    diafragma=="plano" ? [] : [[r,0]],
    largo>eps ? [[r+esp,entrada]] : [],
    [[r+tpared+0.2,entrada+(largo>eps || diafragma!="plano" ? largo+0.2 : 0)*tan(60)]]);
  n=len(perfil(0)); m=len(estaciones);
  puntos=[for(s=estaciones) for(q=perfil(s[1])) [s[0],q[0],q[1]]];
  tapas=[[for(i=[0:n-1]) i],[for(i=[n-1:-1:0]) (m-1)*n+i]];
  lados=[for(j=[0:m-2]) for(i=[0:n-1]) let(v=j*n+i,u=j*n+(i+1)%n)
    each [[v,v+n,u+n],[v,u+n,u]]];
  rotate([0,0,a]) translate([0,0,z]) polyhedron(points=puntos,faces=concat(tapas,lados),convexity=8);
}
module ventana(B) {
  base=B ? 180-angulo : angulo;
  apertura_angular=barrido();
  rotate([0,0,base-apertura_angular]) rotate_extrude(angle=2*apertura_angular,convexity=10)
    translate([Ri-0.3,zopt(B)-ventana_z()/2]) square([t+0.8,ventana_z()]);
}
module cuerpo() {
  difference() {
    union(){
      if(movil) {
        aro(Ri,R,-w/2+labio,w/2);
        aro(Ri,R-rebaje,-w/2,-w/2+labio+eps);
        aro(Ri,Rlip,w/2-labio,w/2);
        oreja(w/2-labio/2,labio);
      } else {
        aro(Ri,R,-w/2,w/2);
        if(enganche!="muescas") oreja(0,0.23*w);
      }
    }
    if(movil) {ventana(false); if(doble) ventana(true);}
    else {
      perforacion(Ri,t,angulo,0);
      if(enganche=="muescas"){
        translate([0,R-t/2,-w/2-eps]) cylinder(r=alambre+juego_radial,h=w+2*eps);
        for(k=[-1,1]) hull() for(y=[R-t/2,R+eps])
          translate([0,y,k*w/2]) sphere(r=alambre+juego_radial);
      }
    }
  }
}
module retenedor() {
  // Slide on last, then bond ONLY this thin ring to the reduced diameter of the body.
  difference() {
    union(){aro(R-rebaje+juego_encolado,Rlip,-w/2,-w/2+labio);
            oreja(-w/2+labio/2,labio);}
    translate([0,0,-w/2-eps]) cylinder(r=R-rebaje+juego_encolado,h=labio+2*eps);
  }
}
module collar(B) {
  a=posicion(B); z=axial(B); indice=B ? -1 : 1;
  difference(){
    aro(Rg,Rg+g,z-ancho_col/2,z+ancho_col/2);
    perforacion(Rg,g,a,zopt(B));
    // Tiny index nick at the collar edge adjacent to its fixed date scale.
    rotate([0,0,a]) translate([Rg+g-min(0.24,g/3),-0.14,
      indice>0 ? z+ancho_col/2-min(0.65,ancho_col*0.10) : z-ancho_col/2-eps])
      cube([0.6,0.28,min(0.65,ancho_col*0.10)+2*eps]);
  }
}
// Assembly: slide A (then B if present) onto the body from −Z.
// Align both suspension eyes before bonding the removable end retainer.
// Clearance between the two free-running bands permits slight axial play.
alambre=min(t*0.21,0.4);
module estribo(){
  // Alambre abierto en la corona. Pasar la varilla axial antes de cerrar el segundo brazo.
  y=R-t/2; h=R+2.6; z=w/2+alambre+juego_axial;
  puntos=[[0,h,-alambre-0.08],[0,h,-z+0.9],[0,h-0.9,-z],[0,y,-z],
          [0,y,z],[0,h-0.9,z],[0,h,z-0.9],[0,h,alambre+0.08]];
  for(i=[1:len(puntos)-1]) hull() for(j=[i-1,i]) translate(puntos[j]) sphere(r=alambre,$fn=24);
}
if (!movil && enganche=="muescas" && (pieza=="montaje" || pieza=="estribo")) color("silver")
  translate([0,R-t/2,0]) rotate([0,0,${number(p.pivot)}]) translate([0,-R+t/2,0]) estribo();
if (pieza=="montaje" || pieza=="cuerpo") color(${literal(p.metal==='bronce'?'#B98753':'#BFC6C9')}) cuerpo();
if (movil && (pieza=="montaje" || pieza=="collar_A")) color(${literal(p.band==='acero'?'#C4CCCE':'#DAB56D')}) collar(false);
if (doble && (pieza=="montaje" || pieza=="collar_B")) color("#B38C56") collar(true);
if (movil && (pieza=="montaje" || pieza=="retenedor")) color(${literal(p.metal==='bronce'?'#B98753':'#BFC6C9')}) retenedor();
`;
  };
}());
