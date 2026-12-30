'use strict';
// Controles, avisos y ficha del SunRing sobre pedestal. ui.js los llama cuando ese es el modelo.
const standLabels={armilar:tx("armilar"),lamina:tx("lamina"),piedra:tx("piedra"),tripode:tx("tripode"),horquilla:tx("horquilla")};
const zoneName=v=>'UTC'+(v<0?'−':'+')+Math.floor(Math.abs(v))+(v%1?':'+String(Math.round(Math.abs(v%1)*60)).padStart(2,'0'):'');
const zoneSteps=[...Array(27)].map((_,i)=>i-12).concat([-9.5,-3.5,3.5,4.5,5.5,5.75,6.5,8.75,9.5,10.5,12.75]).sort((a,b)=>a-b);
// Las piezas del pedestal, con el mismo nombre que en OpenSCAD.
const pedestalNames=(ids=>Object.fromEntries(ids.map((id,i)=>[id,tx("pedestal-nombres").split('|')[i]])))(
 'cuerpo|aro_am|aro_pm|boquilla|meridiano|mordaza|columna|zocalo|base|patas|nivel|zapata|eje|lamina|patines|bloque|placas|ejes|horquilla|cubo|conteras|plato|pivote'.split('|'));

function pedestalForms(){
 return '<div class="fields">'+select('stand',tx("pedestal"),standLabels)+select('base',tx("base"),{fija:tx("base-fija"),giratoria:tx("base-giratoria")})+num('d',tx("o-exterior-mm"),0,0,5)+
  select('reading',tx("lectura"),pedestalSwivels(p)?{aro:tx("hora-oficial"),punto:tx("hora-solar")}:{aro:tx("aro-deslizante-hora-oficial"),punto:tx("punto-fijo-hora-solar")})+
  select('finish',tx("acabado"),{auto:tx("automatico-orden"),verde:tx("verde"),acero:tx("acero-satinado"),corten:tx("corten"),azul:tx("azul")})+
  (pedestalSwivels(p)?'':select('band',tx("aro-deslizante"),{oro:tx("laton"),acero:tx("acero-pulido")})+
  select('curves',tx("curvas-de-fecha"),{si:tx("si"),no:tx("no")}))+language()+'</div>';
}
const zoneOptions=on=>zoneSteps.map(v=>`<option value="${v}"${v===on?' selected':''}>${zoneName(v)}</option>`).join('');
// Zona del lugar y hasta seis ciudades más.
function pedestalCities(){
 const box=document.createElement('section');box.id='cities';
 const auto=zoneAt(p.lat,p.lon);
 box.innerHTML=`<div>${select('zone',tx("hora-oficial-de-invierno"),{'':tx("automatico-zona",[zoneName(auto)]),...Object.fromEntries(zoneSteps.map(v=>[v+' ',zoneName(v)]))})}</div>
 <h3>${tx("otras-ciudades",[p.cities.length,6])}</h3>
 ${p.cities.map((c,i)=>`<div class="city"><span></span><select data-city="${i}" aria-label="${tx("hora-oficial-de-invierno")}">${zoneOptions(c.zone)}</select><button data-drop="${i}" aria-label="${tx("quitar")}">×</button></div>`).join('')}
 ${p.cities.length<6?`<label>${tx("anadir-ciudad")}<input id="cityAdd" type="search" autocomplete="off" maxlength="24" placeholder="${tx("buscar-ciudad")}"></label><div class="matches"></div>`:''}`;
 // El nombre se escribe como texto: puede venir de un archivo.
 box.querySelectorAll('.city span').forEach((el,i)=>el.textContent=p.cities[i].place);
 const zone=box.querySelector('[data-key=zone]');zone.value=p.zone===''?'':p.zone+' ';
 // Los espacios evitan que el navegador ordene las claves numéricas del menú.
 zone.oninput=e=>{e.stopPropagation();p.zone=zone.value.trim();schedule()};
 const again=()=>{box.replaceWith(pedestalCities());forms();schedule()};
 box.onchange=e=>{const i=e.target.dataset.city;if(i!==undefined){p.cities[i].zone=+e.target.value;schedule()}};
 box.onclick=e=>{const i=e.target.dataset.drop;if(i!==undefined){p.cities=p.cities.filter((c,j)=>j!=i);again()}};
 const add=box.querySelector('#cityAdd'),matches=box.querySelector('.matches');
 if(add)add.oninput=()=>{
  matches.replaceChildren();
  for(const [name,cc,,,i] of findCities(add.value)){
   const b=document.createElement('button');b.textContent=name+' · '+cc+' · '+zoneName(cityZone(i));
   b.onclick=e=>{e.stopPropagation();p.cities=[...p.cities,{place:name.slice(0,24),zone:cityZone(i)}];again();$('cityAdd')?.focus()};matches.append(b);
  }
 };
 return box;
}
// Hora que marca el punto y la que es a la vez en cada ciudad.
function pedestalTimes(p,s){
 if(!s.valid)return '';
 const home=pedestalOfficial(p)?homeZone(p):0;
 return [tx("el-punto-marca",[pedestalClock(s.label)]),...p.cities.map(c=>c.place+' '+pedestalClock(s.label+c.zone-home))].join(' · ');
}
// Peso del anillo en aluminio, sin el soporte.
const pedestalWeight=p=>{const g=ringGeometry(p);return Math.PI*(g.outer**2-g.inner**2)*p.w*(p.scale||1)**3*2.7e-6};
function pedestalCorners(p,s){
 const I=SunIdentity,year=sunringTypical(p),kg=pedestalWeight(p),open=options.explode;
 return {state:open?[tx("cuerpo")+' → '+(pedestalSlides(p)?tx("aro-deslizante")+' → ':'')+standLabels[p.stand]]:
   [I.day(p.day,p.month),tx("hora-solar-corta",[$('time').textContent]),s.valid?tx("el-punto-marca",[pedestalClock(s.label)]):s.reason],
  reading:[[tx("precision-ahora"),I.margin(sunringPrecision(p))],year!==null&&[tx("precision-tipica"),I.margin(year)]],
  setup:[[tx("anillo"),'Ø '+shown('d')+' × '+shown('w')+' mm'],[tx("pared"),shown('t')+' mm'],[tx("peso-en-aluminio"),I.figure(kg,kg<10?1:0)+' kg'],
   [tx("latitud"),I.latitude(p.lat)],[tx("hora"),pedestalOfficial(p)?tx("oficial-de-invierno",[zoneName(homeZone(p))]):tx("solar")],[tx("abertura"),I.figure(real(p,p.ap),2)+' mm']]};
}
function pedestalWarnings(p,s){
 const out=[],lat=Math.abs(p.lat);
 if(standLimit(p))out.push(tx("forma-hasta-latitud",[standLimit(p)]));
 if(p.stand==='tripode'&&real(p,p.d)>400)out.push(tx("tripode-hasta-400"));
 if(lat<5&&!pedestalSwivels(p))out.push(tx("cerca-del-ecuador"));
 if(p.reading!=='aro'&&p.cities.length)out.push(pedestalSwivels(p)?tx("con-ciudades-oficial"):tx("con-ciudades-aro"));
 if(pedestalSwivels(p))out.push(tx("gira-hasta-la-fecha"));
 if(pedestalSlides(p))out.push(tx("pon-la-raya-en-la-fecha"));
 const share=playing?1:readable();
 if(share<.9)out.push(tx("con-estas-medidas-solo-se",[Math.round(100*share)]));
 if(s.missing.length)out.push(tx("sin-espacio-de-grabado-para",[[...new Set(s.missing)].join(', ')]));
 return out.join(' ');
}
// Ficha: una fila por cota, como en los demás modelos.
function pedestalRows(p){
 const g=ringGeometry(p),mm=v=>+real(p,v).toFixed(3),out=[[tx("pieza-2"),tx("proceso-propuesto"),tx("control"),"mm"]];
 const add=(...row)=>out.push(row);
 add(tx("cuerpo"),tx("curvar-o-tornear"),tx("diametro-exterior-del-conjunto"),mm(p.d));
 add(tx("cuerpo"),'',tx("ancho"),mm(p.w));add(tx("cuerpo"),'',tx("pared-total"),mm(p.t));
 if(pedestalSwivels(p)){const [hole]=pedestalHoles(p);add(tx("cuerpo"),tx("fresar"),tx("agujeros-altura"),+(90-hole.turn).toFixed(3));add(tx("cuerpo"),'',tx("agujeros-al-centro"),mm(hole.z))}
 else add(tx("cuerpo"),tx("fresar"),tx("agujeros-a-60"),mm(g.outer*Math.PI/3));
 if(g.slides){
  add(pedestalNames.aro_am+' + '+pedestalNames.aro_pm,tx("tornear-y-partir"),tx("ancho"),mm(2*g.halfBand));
  add(pedestalNames.aro_am+' + '+pedestalNames.aro_pm,'',tx("diametro-interior"),mm(2*(g.floor+.0012*g.outer)));
  add(pedestalNames.boquilla+' × 2',tx("microtaladro-o-fresado"),tx("abertura"),mm(p.ap));
 }else add(tx("cuerpo"),tx("microtaladro-o-fresado"),tx("abertura"),mm(p.ap));
 if(!pedestalSwivels(p))add(tx("anillo"),tx("inclinar-hacia-el-polo"),tx("latitud")+' (°)',+Math.abs(p.lat).toFixed(4));
 for(const piece of standPieces(p))add(pedestalNames[piece.id],{stone:tx("tallar-piedra"),wood:tx("tornear-madera"),level:tx("comprar-nivel")}[piece.mat]||tx("mecanizar-metal"),tx("cuerpos-solidos"),piece.solids.length);
 add(standLabels[p.stand],'',tx("alto-total"),mm((1.54-standFloor(p))*g.outer));
 return out;
}
