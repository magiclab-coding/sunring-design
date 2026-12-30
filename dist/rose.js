// Rosa de los vientos en la esquina del visor, vista desde arriba: el Sol, el anillo con su orificio
// y el giro sobre el colgante que los separa para que el rayo caiga en la fila de la fecha.
(function(){
  "use strict";
  const rad=Math.PI/180;
  // Acimut del Sol desde el norte hacia el este.
  function azimuth(lat,dec,hour){
    const h=(hour-12)*15*rad;
    return Math.atan2(-Math.sin(h)*Math.cos(dec),Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(h));
  }
  // Norte en el plano horizontal del anillo, de +X hacia +Z, que visto desde arriba es el sentido del reloj.
  // La cara A recibe el Sol por +X y la B por −X. El giro de lectura lo aparta de ese eje.
  window.ringNorth=(p,s)=>{
    const back=p.mode==='movil2'&&p.face==='B';
    return (back?Math.PI:0)-(s.turn||0)*rad-azimuth(siteFor(p,p.face).lat*rad,s.dec*rad,p.hour);
  };
  const box=document.getElementById('rose');
  let last='';
  // orbit y pitch son los de la cámara, ya con el giro del anillo.
  window.drawRose=(p,s,orbit,pitch,visible)=>{
    if(!box)return;
    box.style.display=visible?'':'none';if(!visible)return;
    const north=ringNorth(p,s),so=Math.sin(orbit),co=Math.cos(orbit);
    // Con la cámara baja la rosa se vería de canto: se abre casi del todo para que el giro se distinga.
    const tilt=(Math.sin(pitch)<0?-1:1)*Math.max(.82,Math.abs(Math.sin(pitch)));
    const back=p.mode==='movil2'&&p.face==='B',show=(X,Z)=>[X*co-Z*so,tilt*(X*so+Z*co)].map(v=>v.toFixed(1)).join(' ');
    // at: desde el norte hacia el este. show: ejes del anillo, con el orificio hacia +X (o −X en la cara B).
    const at=(a,r)=>show(r*Math.cos(north+a),r*Math.sin(north+a));
    const arc=(from,to,r)=>'M'+Array.from({length:49},(_,i)=>at(from+(to-from)*i/48,r)).join('L');
    const R=21,sun=azimuth(siteFor(p,p.face).lat*rad,s.dec*rad,p.hour),hole=(back?Math.PI:0)-north,day=s.alt>0;
    const [sx,sy]=at(sun,R).split(' '),fit=10/Math.hypot(p.d/2,p.w/2),x=p.d/2*fit,z=p.w/2*fit,side=back?-1:1;
    const turn=Math.abs(s.turn||0),read=day&&s.valid;
    const html='<path d="'+arc(0,2*Math.PI,R)+'Z" class="dial"/>'+
      '<path d="M'+at(0,R-2.5)+'L'+at(0,R+2.5)+'" class="tick"/>'+
      (read&&turn>=.5?'<path d="'+arc(sun,hole,R)+'L0 0Z" class="wedge"/><path d="'+arc(sun,hole,R)+'" class="turn"/>':'')+
      // El anillo desde arriba es un rectángulo: a lo largo, el diámetro; a lo ancho, su anchura.
      '<path d="M'+[[x,z],[x,-z],[-x,-z],[-x,z]].map(q=>show(...q)).join('L')+'Z" class="ring"/>'+
      '<path d="M'+show(side*x,-z*.32)+'L'+show(side*x*.45,0)+'L'+show(side*x,z*.32)+'Z" class="hole"/>'+
      (day?'<path d="M'+show(side*(x+1),0)+'L'+at(hole,R)+'" class="aim"/>':'')+
      '<circle cx="'+sx+'" cy="'+sy+'" r="3" class="'+(day?'sun':'sun night')+'"/>'+
      ['N','E','S',tx("oeste")].map((t,i)=>{const [X,Y]=at(i*Math.PI/2,R).split(' ').map(Number),far=1+9.5/Math.hypot(X,Y),x=(X*far).toFixed(1),y=(Y*far).toFixed(1);return '<text x="'+x+'" y="'+y+'"'+(i?'':' class="north"')+'>'+t+'</text>'}).join('')+
      '<text x="45" y="0" class="note">'+(read?tx("giro-grados",[SunIdentity.figure(turn,0)]):day?tx("sin-lectura-util"):tx("sol-bajo-el-horizonte"))+'</text>';
    if(html!==last)box.innerHTML=last=html;
  };
})();
