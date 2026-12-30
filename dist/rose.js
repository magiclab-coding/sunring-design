// Rosa de los vientos en la esquina del visor: el aro es el horizonte. El Sol se levanta sobre él hasta su
// altura real. En el plano del aro van el anillo con su orificio y el giro sobre el colgante que lo separa
// del Sol para que el rayo caiga en la fila de la fecha.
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
    // Con la cámara baja la rosa se vería de canto y con la cámara alta no se vería la altura: la inclinación
    // se queda entre medias, donde se distinguen el giro y el arco.
    const tilt=(Math.sin(pitch)<0?-1:1)*Math.min(.8,Math.max(.62,Math.abs(Math.sin(pitch)))),rise=Math.sqrt(1-tilt*tilt);
    const back=p.mode==='movil2'&&p.face==='B',show=(X,Z,Y=0)=>[X*co-Z*so,tilt*(X*so+Z*co)-rise*Y].map(v=>v.toFixed(1)).join(' ');
    // at: desde el norte hacia el este. show: ejes del anillo, con el orificio hacia +X (o −X en la cara B).
    const at=(a,r,Y)=>show(r*Math.cos(north+a),r*Math.sin(north+a),Y);
    const arc=(from,to,r)=>'M'+Array.from({length:49},(_,i)=>at(from+(to-from)*i/48,r)).join('L');
    const R=21,high=s.alt*rad,sky=h=>at(sun,R*Math.cos(h),R*Math.sin(h)),sun=azimuth(siteFor(p,p.face).lat*rad,s.dec*rad,p.hour),hole=(back?Math.PI:0)-north,day=s.alt>0;
    const [sx,sy]=sky(high).split(' ').map(Number),fit=10/Math.hypot(p.d/2,p.w/2),x=p.d/2*fit,z=p.w/2*fit,side=back?-1:1;
    const turn=Math.abs(s.turn||0),read=day&&s.valid;
    const html='<path d="'+arc(0,2*Math.PI,R)+'Z" class="dial"/>'+
      '<path d="M'+at(0,R-2.5)+'L'+at(0,R+2.5)+'" class="tick"/>'+
      (read&&turn>=.5?'<path d="'+arc(sun,hole,R)+'L0 0Z" class="wedge"/><path d="'+arc(sun,hole,R)+'" class="turn"/>':'')+
      // El anillo desde arriba es un rectángulo: a lo largo, el diámetro; a lo ancho, su anchura.
      '<path d="M'+[[x,z],[x,-z],[-x,-z],[-x,z]].map(q=>show(...q)).join('L')+'Z" class="ring"/>'+
      '<path d="M'+show(side*x,-z*.32)+'L'+show(side*x*.45,0)+'L'+show(side*x,z*.32)+'Z" class="hole"/>'+
      (day?'<path d="M'+show(side*(x+1),0)+'L'+at(hole,R)+'" class="aim"/>':'')+
      // Del horizonte al Sol, por su vertical. De noche baja, a trazos.
      '<path d="M'+Array.from({length:25},(_,i)=>sky(high*i/24)).join('L')+'" class="'+(day?'climb':'climb night')+'"/>'+
      '<circle cx="'+sx+'" cy="'+sy+'" r="3" class="'+(day?'sun':'sun night')+'"/>'+
      ['N','E','S',tx("oeste")].map((t,i)=>{const [X,Y]=at(i*Math.PI/2,R).split(' ').map(Number),size=Math.hypot(X,Y);let far=1+9.5/size;
        // La letra se aparta hacia fuera si el Sol le pasa por encima.
        while(Math.hypot(X*far-sx,Y*far-sy)<8.5)far+=.5/size;
        const x=(X*far).toFixed(1),y=(Y*far).toFixed(1);return '<text x="'+x+'" y="'+y+'"'+(i?'':' class="north"')+'>'+t+'</text>'}).join('')+
      (day?[tx("altura-del-sol-grados",[SunIdentity.figure(s.alt,0)]),read?tx("giro-grados",[SunIdentity.figure(turn,0)]):tx("sin-lectura-util")]:[tx("sol-bajo-el-horizonte")])
        .map((t,i,all)=>'<text x="45" y="'+(all.length>1?i*13-6.5:0)+'" class="note">'+t+'</text>').join('');
    if(html!==last)box.innerHTML=last=html;
  };
})();
