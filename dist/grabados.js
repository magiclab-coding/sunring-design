'use strict';
// Archivos para láser: cada superficie grabada, con los bordes y los agujeros
// de la pieza en la capa de referencia. La pieza llega ya mecanizada.
let laserReady;
const laserTool=()=>laserReady??=new Promise((ok,no)=>{
 const e=document.createElement('script');
 e.src='laser.js?v=0340';
 e.onload=()=>ok(globalThis.sunLaserZip);
 e.onerror=()=>{laserReady=null;no(Error(tx("archivos-para-laser-no-disponibles")))};
 document.head.append(e);
});
// Un SVG importado puede traer los estilos en «style». El convertidor lee atributos.
function plainStyles(svg){
 if(!svg.includes('style='))return svg;
 const doc=new DOMParser().parseFromString(svg,'image/svg+xml');
 for(const n of doc.querySelectorAll('[style]')){
   for(const name of ['fill','stroke','stroke-width','font-size','font-family','font-style','text-anchor','dominant-baseline']){
     const v=n.style.getPropertyValue(name);if(v)n.setAttribute(name,v);
   }
   n.removeAttribute('style');
 }
 return new XMLSerializer().serializeToString(doc);
}
// Tramos de la lámina que son una pieza con su propio borde, de +Z a -Z.
function laserBands(p,key){
 const {g,y,collar}=mount(p,key),h=p.w;
 if(collar)return [[y-g.halfBand,y+g.halfBand]];
 if(key==='interior'||p.mode==='fijo'||onPedestal(p))return [[0,h]];
 return [[0,(h-g.span)/2],...(g.separator?[[(h-g.separator)/2,(h+g.separator)/2]]:[]),[(h+g.span)/2,h]];
}
function laserSheets(p,s){
 const sheets=Object.keys(s.art).map(key=>{
   const svg=s.art[key],[w,h]=dimensions(svg),{radius,collar}=mount(p,key),bands=laserBands(p,key);
   const [top,end]=[bands[0][0],bands.at(-1)[1]],tall=roundMM(end-top),size='Ø '+SunLang.number(real(p,2*radius).toFixed(2))+' mm';
   const edges=bands.map(([a,b])=>`<rect y="${a}" width="${w}" height="${b-a}"/>`).join('');
   // El cierre repite los trazos que lo cruzan: se recorta para no grabarlos dos veces.
   // Un anillo grande se amplía aquí a su medida: el convertidor toma el viewBox como milímetros.
   const f=p.scale||1,grow=f!==1,W=roundMM(w*f),H=roundMM(tall*f);
   const sheet=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 ${grow?0:top} ${W} ${H}">`+
     (grow?`<g transform="scale(${f}) translate(0 ${-top})">`:'')+
     `<clipPath id="lamina"><rect y="${top}" width="${w}" height="${tall}"/></clipPath><g clip-path="url(#lamina)">`+
     `<g fill="none" stroke="#0000ff" stroke-width=".05" data-capa="referencia">${edges}${tooling(p,key,w,h).holes}</g>`+
     insideSvg(plainStyles(svg))+'</g>'+(grow?'</g>':'')+'</svg>';
   const note=key==='interior'?tx("cara-interior-de-vista-desde",[size]):
     collar?tx("exterior-del-collar-de-sirve",[size]):
     tx("exterior-de-un-cilindro-de",[size,bands.length>1?` ${tx("graba-los-aros-montados-o")}`:'']);
   return {name:key==='collarA'?(onPedestal(p)?'aro':'collar-a'):key==='collarB'?'collar-b':key,title:surfaceName(p,key),note:tx("el-inicio-a-la-izquierda",[note]),sources:sheet};
 });
 // La cara de la base del pedestal es plana: su rosa va en un disco aparte.
 if(onPedestal(p)){
   const svg=pedestalCompass(p),[w]=dimensions(svg),W=roundMM(w*(p.scale||1));
   sheets.push({name:'base',title:tx("rosa-de-la-base"),note:tx("rosa-de-la-base-nota"),sources:`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${W}mm" viewBox="0 0 ${W} ${W}"><g transform="scale(${p.scale||1})"><circle cx="${w/2}" cy="${w/2}" r="${w/2}" fill="none" stroke="#0000ff" stroke-width=".05" data-capa="referencia"/>${insideSvg(svg)}</g></svg>`});
 }
 return sheets;
}
