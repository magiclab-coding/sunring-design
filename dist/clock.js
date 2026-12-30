'use strict';
// Hora oficial. El navegador sabe qué diferencia tiene cada huso en cada fecha, con las leyes al día.
// Por eso solo se guarda el nombre del huso, y las cifras se calculan al dibujar.
const zoneClocks=new Map();
function zoneOffset(zone,time){
  if(!zoneClocks.has(zone))zoneClocks.set(zone,new Intl.DateTimeFormat('en-US',{timeZone:zone,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}));
  const q=Object.fromEntries(zoneClocks.get(zone).formatToParts(time).map(({type,value})=>[type,+value]));
  return Math.round((Date.UTC(q.year,q.month-1,q.day,q.hour,q.minute)-time)/60000);
}
// Minutos sobre UTC de cada día de este año, a mediodía. En años bisiestos se salta el 29 de febrero.
const zoneYears=new Map();
function zoneYear(zone){
  if(zoneYears.has(zone))return zoneYears.get(zone);
  const year=new Date().getUTCFullYear();
  const days=Array.from({length:365},(_,i)=>{const {month,day}=dayParts(i+1);return zoneOffset(zone,Date.UTC(year,month-1,day,12))});
  const value={days,winter:Math.min(...days),summer:Math.max(...days),january:days[14],july:days[195]};
  zoneYears.set(zone,value);return value;
}
const clockText=(minutes,short=false)=>{
  const m=Math.abs(Math.round(minutes)),rest=m%60;
  return (minutes<0&&m?'−':'+')+Math.floor(m/60)+(short&&!rest?'':':'+String(rest).padStart(2,'0'));
};
// CET, GMT, EST… Muchos husos no tienen siglas: entonces, UTC y su diferencia.
const zoneName=(zone,offset)=>zoneLetters[zone]?.find(q=>q[1]===offset)?.[0]||'UTC'+(offset?clockText(offset,true):'');
const cityZone=i=>zoneNames[parseInt(cityZones.slice(2*i,2*i+2),36)];
// Sin elegir huso, el de la ciudad más cercana del atlas. Junto a una frontera puede no ser el del lugar.
let nearest=['',''];
function zoneAt(lat,lon){
  const key=lat+'/'+lon;
  if(nearest[0]!==key){
    const r=Math.PI/180;let best=0,least=Infinity;
    cities.forEach((c,i)=>{
      const turn=Math.abs((c[3]-lon+540)%360-180),far=(c[2]-lat)**2+(turn*Math.cos((c[2]+lat)/2*r))**2;
      if(far<least){least=far;best=i}
    });
    nearest=[key,cityZone(best)];
  }
  return nearest[1];
}
const zoneFor=(p,face='A')=>{const site=siteFor(p,face);return (p.mode==='movil2'&&face==='B'?p.zoneB:p.zone)||zoneAt(site.lat,site.lon)};
// Las ciudades se guardan como «nombre|país», tal como están en el atlas.
const townMost=12;
const townIndex=id=>cities.findIndex(c=>c[0]+'|'+c[1]===id);
const townNames=new Map();
function townName(id,text){
  if(!townNames.has(text))townNames.set(text,new Map(text.split('|').map(q=>q.split('='))));
  const name=id.split('|')[0];
  return townNames.get(text).get(name)||name;
}
// Diferencia de cada ciudad con la hora oficial del lugar, en enero y en julio.
function townRows(p){
  const home=zoneYear(zoneFor(p));
  return p.towns.map(id=>[id,townIndex(id)]).filter(q=>q[1]>=0).map(([id,i])=>{
    const there=zoneYear(cityZone(i));
    return {name:townName(id,gx('ciudades')).toLocaleUpperCase('es'),january:clockText(there.january-home.january,true),july:clockText(there.july-home.july,true)};
  });
}
