// Rosa de los vientos en la esquina del visor. Enseña hacia dónde mira el anillo cuando da la hora.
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
    // Con la cámara baja la rosa se vería de canto: se abre lo justo para leerla.
    const tilt=(Math.sin(pitch)<0?-1:1)*Math.max(.5,Math.abs(Math.sin(pitch)));
    const at=(a,r)=>{const X=Math.cos(north+a),Z=Math.sin(north+a);return [r*(X*co-Z*so),r*tilt*(X*so+Z*co)].map(v=>v.toFixed(1))};
    const ring=Array.from({length:48},(_,i)=>at(i*Math.PI/24,18).join(' ')).join('L');
    const html='<path d="M'+ring+'Z" stroke="#b9c7b8" stroke-width="1.1"/><path d="M'+at(Math.PI,12.5).join(' ')+'L'+at(0,15).join(' ')+'" stroke="#f0c674" stroke-width="1.8"/>'+
      ['N','E','S',tx("oeste")].map((t,i)=>{const [x,y]=at(i*Math.PI/2,29);return '<text x="'+x+'" y="'+y+'"'+(i?'':' class="north"')+'>'+t+'</text>'}).join('');
    if(html!==last)box.innerHTML=last=html;
  };
})();
