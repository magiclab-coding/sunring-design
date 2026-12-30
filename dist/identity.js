// Idioma de la suite: español o inglés. Lo comparten los cinco talleres.
// Manda ?lang= en la dirección, después lo elegido en la cabecera y, si no hay nada, el navegador.
(()=>{
 if(globalThis.SunLang)return;
 const known=["es","en"],valid=v=>known.includes(v)?v:null;
 // Fuera de una página (pruebas o cálculos en segundo plano) se usa el español.
 const page=typeof document!=="undefined";
 const read=(store,k)=>{try{return valid(globalThis[store].getItem(k))}catch{return null}};
 let lang="es";
 if(page){
  const asked=valid(new URLSearchParams(location.search).get("lang"));
  // El idioma de un enlace vale para esta visita y no cambia la preferencia guardada.
  if(asked)try{sessionStorage.setItem("solar.lang",asked)}catch{}
  lang=asked||read("sessionStorage","solar.lang")||read("localStorage","solar.lang")||(/^es\b/i.test(navigator.language||"es")?"es":"en");
  document.documentElement.lang=lang;
 }
 globalThis.SunLang={
  lang,known,
  // Idioma de lo que se graba en las piezas. Lo guarda cada proyecto y, si no se elige, es el de la página.
  engraving:null,
  get decimal(){return this.lang==="en"?".":","},
  // Número ya redondeado, con el signo decimal del idioma.
  number(v){return String(v).replace(".",this.decimal)},
  // Se vuelve a cargar la página: así cambian también los dibujos y los textos ya creados.
  set(v){
   if(!valid(v)||v===lang)return;
   try{localStorage.setItem("solar.lang",v);sessionStorage.removeItem("solar.lang")}catch{}
   const url=new URL(location.href);url.searchParams.delete("lang");
   // Asignar una dirección que solo cambia tras la almohadilla no recarga.
   history.replaceState(null,"",url);location.reload();
  }
 };
})();
// Textos: los escribe i18n/embed.js.
SunLang.words=(all=>(k,v)=>(all[SunLang.lang][k]??all.es[k]).replace(/\{(\d+)\}/g,(_,i)=>v[i]))({"es":{"personalizado":"Personalizado",
"fijo":"Fijo",
"movil":"Móvil",
"doble":"Doble",
"automatico":"Automático",
"claro":"Claro",
"oscuro":"Oscuro",
"tema-cambiar":"Tema · {0} · Cambiar",
"idioma-language":"Idioma · Language",
"taller":"Taller",
"manual":"Manual",
"instrumentos":"Instrumentos",
"sunplanar":"SunPlanar ·",
"manual-2":"{0}Manual · {1}{2}",
"modo-de":"Modo de {0}",
"versiones-e-historial-de-sunmagic":"Versiones e historial de SunMagic",
"una-luz-reune-las-sombras":"Una luz reúne las sombras de las piezas en una figura.",
"alinea-los-fragmentos-para-ver":"Alinea los fragmentos para ver la imagen desde el foco puntual.",
"de-dos-a-cuatro-luces":"De dos a cuatro luces alternas proyectan figuras distintas con las mismas piezas.",
"gira-cada-pieza-sobre-su":"Gira cada pieza sobre su centro y observa cómo cambia la sombra.",
"recupera-la-figura-girando-los":"Recupera la figura girando los fragmentos. Solución restablece la orientación.",
"elige-latitud-fecha-y-hora":"Elige latitud, fecha y hora solar para proyectar sobre el plano.",
"proyecta-las-horas-mediante-canales":"Proyecta las horas mediante canales orientados hacia el Sol.",
"convierte-el-movimiento-de-un":"Convierte el movimiento de un vídeo en fotogramas solares.",
"alterna-imagenes-de-alto-contraste":"Alterna imágenes de alto contraste a distintas horas.",
"asigna-un-verso-a-cada":"Asigna un verso a cada posición del Sol.",
"usa-la-declinacion-solar-para":"Usa la declinación solar para distinguir estaciones.",
"dibuja-o-importa-matrices-para":"Dibuja o importa matrices para definir tu secuencia.",
"orificio-fijo-y-escalas-interiores":"Orificio fijo y escalas interiores para leer cada mes.",
"gira-el-collar-hasta-la":"Gira el collar hasta la fecha de uso para leer la hora.",
"centra-la-rendija-e-iguala":"Centra la rendija e iguala la luz de dos ventanas.",
"aros-cruzados-y-una-esfera":"Aros cruzados y una esfera que señala la fecha.",
"escala-uniforme-en-un-semicilindro":"Escala uniforme en un semicilindro.",
"un-espejo-proyecta-el-sol":"Un espejo proyecta el Sol sobre una cúpula.",
"disco-ecuatorial-con-un-mapa":"Disco ecuatorial con un mapa en cada cara.",
"horas-y-estaciones-sobre-una":"Horas y estaciones sobre una pared.",
"un-rayo-refractado-cruza-un":"Un rayo refractado cruza un bloque transparente.",
"tu-propia-sombra-da-la":"Tu propia sombra da la hora en el suelo.",
"dos-caras-de-lectura-para":"Dos caras de lectura para dos ubicaciones. Elige la cara que corresponde.",
"ctrl":"Ctrl",
"usa-ruleta-para-ampliar":"Usa {0} + ruleta para ampliar",
"arrastra-para-girar-pellizca-o":"Arrastra para girar. Pellizca o usa {0} + ruleta para ampliar.",
"falta-el-icono-de":"Falta el icono de {0}",
"salir-de-la-vista-maximizada":"Salir de la vista maximizada",
"maximizar-la-vista-3d":"Maximizar la vista 3D",
"perspectiva":"Perspectiva",
"datos-del-instrumento":"Datos del instrumento",
"lectura":"Lectura",
"diseno":"Diseño",
"sin-luz":"sin luz",
"ene-feb-mar-abr-may":"ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC",
"cerrar":"Cerrar",
"informacion":"Información · {0}",
"tamano":"tamaño",
"proyecto":"Proyecto",
"este-navegador-recuerda-tu-ultimo":"Este navegador recuerda tu último diseño. El archivo sirve para conservar varios o llevarlos a otro dispositivo.",
"guardar-archivo":"Guardar archivo",
"abrir-archivo":"Abrir archivo",
"restaurar-modelo":"Restaurar modelo",
"copiar-enlace":"Copiar enlace",
"archivo-de-proyecto":"Archivo de proyecto",
"tu-diseno-cabe-en-un":"Tu diseño cabe en un archivo pequeño. Guárdalo antes de hacer pruebas y podrás volver a este punto.",
"descarga-el-diseno-completo-sirve":"Descarga el diseño completo. Sirve para seguir otro día o en otro ordenador.",
"recupera-un-diseno-guardado-si":"Recupera un diseño guardado. Si es de otro instrumento de SunMagic, te lleva a él.",
"prepara-una-direccion-con-el":"Prepara una dirección con el diseño dentro, incluido el lugar. Quien la abra lo verá en su navegador. No se sube a ningún servidor.",
"vuelve-a-las-medidas-de":"Vuelve a las medidas de partida. Guarda antes si quieres conservar lo que tienes.",
"proyecto-guardado-en":"Proyecto guardado en {0}.",
"no-se-pudo-guardar-el":"No se pudo guardar el proyecto.",
"modelo-restaurado":"Modelo restaurado.",
"proyecto-abierto":"Proyecto abierto.",
"no-se-pudo-abrir-se":"No se pudo abrir. Se conserva el diseño que tenías.",
"este-proyecto-es-de-sun":"Este proyecto es de Sun{0}{1}. Ábrelo desde ese taller.",
"el-archivo-no-es-un":"El archivo no es un proyecto de SunMagic.",
"enlace-copiado-lleva-el-diseno":"Enlace copiado. Lleva el diseño completo, incluido el lugar.",
"este-diseno-no-cabe-en":"Este diseño no cabe en un enlace. Usa Guardar archivo y envíalo.",
"no-se-pudo-crear-el":"No se pudo crear el enlace.",
"enlace-del-diseno":"Enlace del diseño",
"copia-este-enlace":"Copia este enlace:",
"estas-viendo-un-diseno-compartido":"Estás viendo un diseño compartido.",
"volver-al-mio":"Volver al mío",
"quedarme-con-este-diseno":"Quedarme con este diseño",
"cerrar-aviso":"Cerrar aviso",
"el-enlace-no-contiene-un":"El enlace no contiene un diseño válido. Se conserva el tuyo.",
"elige-modalidad":"{0} · Elige modalidad",
"modo":"Modo · {0}",
"pedestal":"Pedestal",
"anillo-inclinado-sobre-una-base":"Anillo grande sobre una base fija o giratoria, con escalas de mañana y tarde y hasta siete ciudades."},"en":{"personalizado":"Custom",
"fijo":"Fixed",
"movil":"Moving",
"doble":"Double",
"automatico":"Automatic",
"claro":"Light",
"oscuro":"Dark",
"tema-cambiar":"Theme · {0} · Change",
"idioma-language":"Language · Idioma",
"taller":"Workshop",
"manual":"Manual",
"instrumentos":"Instruments",
"sunplanar":"SunPlanar ·",
"manual-2":"{0}Manual · {1}{2}",
"modo-de":"{0} mode",
"versiones-e-historial-de-sunmagic":"SunMagic versions and changelog",
"una-luz-reune-las-sombras":"One light gathers the shadows of the pieces into a figure.",
"alinea-los-fragmentos-para-ver":"Align the fragments to see the image from the point light.",
"de-dos-a-cuatro-luces":"Two to four alternating lights cast different figures with the same pieces.",
"gira-cada-pieza-sobre-su":"Turn each piece about its center and watch the shadow change.",
"recupera-la-figura-girando-los":"Recover the figure by turning the fragments. Solution restores the orientation.",
"elige-latitud-fecha-y-hora":"Choose latitude, date and solar time to project onto the plane.",
"proyecta-las-horas-mediante-canales":"Projects the hours through channels aimed at the Sun.",
"convierte-el-movimiento-de-un":"Turns the movement of a video into solar frames.",
"alterna-imagenes-de-alto-contraste":"Alternates high-contrast images at different hours.",
"asigna-un-verso-a-cada":"Assigns a verse to each position of the Sun.",
"usa-la-declinacion-solar-para":"Uses the solar declination to tell the seasons apart.",
"dibuja-o-importa-matrices-para":"Draw or import matrices to define your sequence.",
"orificio-fijo-y-escalas-interiores":"Fixed pinhole and inner scales to read each month.",
"gira-el-collar-hasta-la":"Turn the collar to today's date to read the time.",
"centra-la-rendija-e-iguala":"Center the slit and balance the light of two windows.",
"aros-cruzados-y-una-esfera":"Crossed rings and a bead that marks the date.",
"escala-uniforme-en-un-semicilindro":"Uniform scale on a half cylinder.",
"un-espejo-proyecta-el-sol":"A mirror projects the Sun onto a dome.",
"disco-ecuatorial-con-un-mapa":"Equatorial disc with a map on each face.",
"horas-y-estaciones-sobre-una":"Hours and seasons on a wall.",
"un-rayo-refractado-cruza-un":"A refracted ray crosses a transparent block.",
"tu-propia-sombra-da-la":"Your own shadow tells the time on the ground.",
"dos-caras-de-lectura-para":"Two reading faces for two locations. Choose the matching face.",
"ctrl":"Ctrl",
"usa-ruleta-para-ampliar":"Use {0} + wheel to zoom",
"arrastra-para-girar-pellizca-o":"Drag to rotate. Pinch or use {0} + wheel to zoom.",
"falta-el-icono-de":"Missing icon for {0}",
"salir-de-la-vista-maximizada":"Exit maximized view",
"maximizar-la-vista-3d":"Maximize the 3D view",
"perspectiva":"Perspective",
"datos-del-instrumento":"Instrument data",
"lectura":"Reading",
"diseno":"Design",
"sin-luz":"no light",
"ene-feb-mar-abr-may":"JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC",
"cerrar":"Close",
"informacion":"Information · {0}",
"tamano":"size",
"proyecto":"Project",
"este-navegador-recuerda-tu-ultimo":"This browser remembers your latest design. Use the file to keep several designs or take them to another device.",
"guardar-archivo":"Save file",
"abrir-archivo":"Open file",
"restaurar-modelo":"Reset model",
"copiar-enlace":"Copy link",
"archivo-de-proyecto":"Project file",
"tu-diseno-cabe-en-un":"Your design fits in a small file. Save it before experimenting and you can come back to this point.",
"descarga-el-diseno-completo-sirve":"Downloads the whole design. Use it to carry on another day or on another computer.",
"recupera-un-diseno-guardado-si":"Recovers a saved design. If it belongs to another SunMagic instrument, it takes you there.",
"prepara-una-direccion-con-el":"Prepares an address with the design inside, including the location. Whoever opens it will see it in their browser. Nothing is uploaded to a server.",
"vuelve-a-las-medidas-de":"Goes back to the starting dimensions. Save first if you want to keep what you have.",
"proyecto-guardado-en":"Project saved in {0}.",
"no-se-pudo-guardar-el":"The project could not be saved.",
"modelo-restaurado":"Model reset.",
"proyecto-abierto":"Project opened.",
"no-se-pudo-abrir-se":"It could not be opened. Your current design is kept.",
"este-proyecto-es-de-sun":"This project belongs to Sun{0}{1}. Open it from that workshop.",
"el-archivo-no-es-un":"The file is not a SunMagic project.",
"enlace-copiado-lleva-el-diseno":"Link copied. It carries the whole design, including the location.",
"este-diseno-no-cabe-en":"This design does not fit in a link. Use Save file and send it.",
"no-se-pudo-crear-el":"The link could not be created.",
"enlace-del-diseno":"Design link",
"copia-este-enlace":"Copy this link:",
"estas-viendo-un-diseno-compartido":"You are viewing a shared design.",
"volver-al-mio":"Back to mine",
"quedarme-con-este-diseno":"Keep this design",
"cerrar-aviso":"Close notice",
"el-enlace-no-contiene-un":"The link does not contain a valid design. Yours is kept.",
"elige-modalidad":"{0} · Choose a mode",
"modo":"Mode · {0}",
"pedestal":"Pedestal",
"anillo-inclinado-sobre-una-base":"Large ring on a fixed or rotating base, with morning and afternoon scales and up to seven cities."}});
// Fin de los textos.
(()=>{
const tx=SunLang.words;
const names={dial:'Dial',shadow:'Shadow',planar:'Planar',custom:tx("personalizado"),digital:'Digital',video:'Video',poem:'Poem',picture:'Picture',calendar:'Calendar',ring:'Ring'};
const paths={dial:'<circle cx="5" cy="5" r="2.4"/><path d="M12 18V7" stroke-width="2.4"/><path d="M12 18l8.5-3"/><ellipse cx="12" cy="18" rx="10" ry="4"/>',shadow:'<circle cx="6" cy="5" r="3"/><path d="M3 11 8 21h14L12 6M7 15l6-6 4 6-7 3z" /><path d="m8 21 9-6 5 6" fill="currentColor"/>',
planar:'<path d="m2 8 13-5 7 4-13 5Zm0 4 7 4 13-5M2 16l7 4 13-5M7 8l7-3m-4 4 7-3"/>',
custom:'<path d="M3 4h8M3 4v17h17v-8M7 16l1-4L18 2l4 4-10 10-5 1ZM15 5l4 4"/>',
magic:'<circle cx="12" cy="12" r="10" stroke-dasharray="1 2.14" stroke-width="3"/><circle cx="12" cy="12" r="7"/><path d="M5 15 18 7 11 19Z" fill="currentColor"/>',
digital:'<g transform="rotate(22 12 12)"><path d="M6 5q6-6 12 0v13q-6 6-12 0Z M6 5q6 5 12 0 M9 10v7m3-7v8m3-8v7" stroke-dasharray="65 0"/><path d="M8 12h8m-8 3h8" stroke="#151e21"/></g>',
video:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M3 8h18M3 16h18M7 5v3m5-3v3m5-3v3M7 16v3m5-3v3m5-3v3M10 10l4 2-4 2z"/>',
poem:'<path d="M3 21 16 8M6 18Q5 5 21 3q0 6-3 9l-5 1 3 1q-3 4-10 4ZM12 21h9"/>',
picture:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 17 6-6 5 5 3-3 5 5"/><circle cx="16" cy="9" r="2"/>',
calendar:'<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="11" ry="7" transform="rotate(-36 12 12)"/><circle cx="18" cy="4" r="2" fill="currentColor"/>',
ring:'<g transform="rotate(28 12 12)"><ellipse cx="12" cy="13" rx="7" ry="9"/><ellipse cx="13" cy="13" rx="5" ry="8"/><path d="M10 4V2h4v2M2 7l15 10"/><circle cx="17" cy="17" r="1" fill="currentColor"/></g>',
lab:'<path d="M3 19 12 3l9 16ZM1 11h10l10 4m-10-4 11-2m-11 2 11 1"/>'
}
const icon=k=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+paths[k]+'</svg>';
const families=['digital','planar','shadow','ring','dial'];
const programs=['digital','video','poem','picture','calendar','custom'];
const rings={fijo:tx("fijo"),movil1:tx("movil"),movil2:tx("doble"),pedestal:tx("pedestal")};
const label=k=>k==='custom'?names[k]:'Sun'+names[k];
// La primera modalidad del taller tiene nombre propio. Su clave no cambia.
const program=k=>k==='digital'?'SunClock':label(k);
function get(k){try{return localStorage.getItem('solar.nav.'+k)}catch{}}
function remember(k,v){try{localStorage.setItem('solar.nav.'+k,v)}catch{}}
function last(k){const v=get(k);return programs.includes(v)?v:'digital'}
function hash(family,mode){return '#'+(family==='ring'?'ring':(family==='planar'?'planar/':'')+mode)}
function route(){
 const key=location.hash.slice(1)||new URLSearchParams(location.search).get("mode")||get('last')||'digital';
 const [first,second]=key.split('/');
 const family=first==='planar'||first==='lab'?'planar':first==='ring'?'ring':'digital';
 const program=family==='planar'?second:second&&first==='digital'?second:first;
 return {family,mode:programs.includes(program)?program:last(family)}
}
function mount(mode,lab=false,guide=false){
const q=s=>document.querySelector(s),key=lab?'lab':mode;
const css=document.createElement('style');
css.textContent=`
header#bar,nav#tools{margin:auto;box-sizing:border-box;width:100%;max-width:1480px;background:#111719;color:#f4efe6;gap:4px;padding:7px 0;display:flex;align-items:center;justify-content:space-between;flex-wrap:nowrap;border:0;border-bottom:1px solid #354044;height:auto}
header#bar{position:sticky;top:0;z-index:25}
#bar #brand,#bar .actions,.instrument{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;margin:0;padding:0}
#bar #brand,.instrument{font:normal clamp(19px,4vw,27px) Georgia,serif;color:#f4efe6;text-decoration:none}
#bar #brand svg,#tools svg,.instrument svg,#guide h2 svg{color:#edc489;vertical-align:middle;width:24px;height:24px;flex:none}
#bar .actions>*,.instrument a,#tools>*{display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:0;min-height:40px;padding:5px 9px;border-radius:10px;font:500 14px system-ui;color:#efeee9;background:#131a1c;border:1px solid #354044;text-decoration:none;cursor:pointer}
#bar #export{background:#edc489;color:#181917;font-weight:700}
nav#tools{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));position:static;overflow:visible}
#tools>*{flex-direction:row;gap:6px;border-color:transparent;padding:4px 0}
#tools>[aria-current],#tools>*:hover,.instrument a:hover{color:#f5d399;border-color:#a68756;background:#382f25}
.instrument{margin:12px auto;max-width:1480px}.instrument a{margin-left:auto;font-size:13px;min-height:36px}
@media(max-width:780px){#tools>*{flex-direction:column;gap:2px;font-size:clamp(10px,2.95vw,13px)}#bar .actions>*{font-size:13px;padding:5px 7px}nav#tools{gap:1px}}
@media(max-width:340px){#bar #brand{font-size:16px}#bar .actions>*{font-size:12px;padding:4px}#bar .actions{gap:2px}}
@media(prefers-reduced-motion:no-preference){#tools [aria-current] svg,.instrument svg{animation:sundial .55s ease-out}@keyframes sundial{from{transform:rotate(-25deg);opacity:.4}}}
@media print{header#bar,nav#tools{display:none}}`;
css.textContent+=`
html[data-theme] body{--paper:#111719;--ink:#f3f4ed;--panel:#1b2225;--muted:#b3bfc1;--gold:#edc489;--line:#415052;background:var(--paper);color:var(--ink);color-scheme:dark}
html[data-theme=light] body{--paper:#f5f4ed;--panel:#fffef9;--ink:#193831;--muted:#48635e;--gold:#865320;--line:#c5cec5;color-scheme:light}
html[data-theme] body :is(header#bar,nav#tools,dialog,summary,.panel,details,.instrument,#guide,.settings,.toolbar,.controls,article,aside,.card,section,.pad,.mainbar,.matrix,.matrix tr:nth-child(even),.matrix thead,.matrix th:first-child){color:var(--ink);background:var(--panel);border-color:var(--line)}
html[data-theme] body :is(#brand,.instrument,h1,h2,h3,label,summary,th,td){color:var(--ink)!important}
html[data-theme] body .hero h1{color:#fff4db!important}
html[data-theme] body :is(small,.intro,.hint,.locnote,dialog p,dialog li){color:var(--muted)}
html[data-theme] body :is(button,input,select,textarea,.actions a,#tools a,.instrument a,.close){background:var(--paper);color:var(--ink);border-color:var(--line)}
html[data-theme] body :is(a,output,#tools svg,.instrument svg,#brand svg,h2 svg){color:var(--gold)}
html[data-theme] body :is(.primary,#export,button[aria-pressed=true],#tools [aria-current],.local-tabs .active,.matrix .current){background:#edc489!important;color:#221e15!important;border-color:#ce9b58}
html[data-theme] body #tools [aria-current] svg{color:#694016}
.folio{background:#172d2c;color:#fff4db;border-radius:18px;padding:24px;margin:12px 0 22px}
.folio strong{font:normal clamp(27px,4vw,45px)/1.07 Georgia;display:block;margin:18px 0}
.folio em{color:#ecc683;font:11px system-ui;letter-spacing:2px;text-transform:uppercase}
#guide{max-width:min(780px,96vw);line-height:1.6}#guide h3{margin-top:24px}#guide .folio svg{width:44px;height:44px;vertical-align:middle}
#bar #tone{font-size:18px!important;min-width:32px;padding:4px!important;cursor:pointer}
#bar #lang{position:relative;gap:4px;font-size:13px;font-weight:600;padding:4px 7px}
#bar #lang select{position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;padding:0;border:0;opacity:0;cursor:pointer;font-size:16px}
#bar #lang:focus-within{outline:2px solid var(--gold);outline-offset:2px}
@media(max-width:480px){#bar #lang svg{display:none}#bar #lang{padding:4px 5px}}
@media(max-width:410px){#bar #brand{font-size:16px!important;gap:3px}#bar #brand svg{width:20px}#bar .actions{gap:3px!important}#bar .actions>*:not(#tone){font-size:12px!important;padding:4px!important}#bar #tone{min-width:28px}}
@media(max-width:335px){#brand span{display:none}}
`
document.head.append(css)
const tone=document.createElement("button"),scheme=matchMedia("(prefers-color-scheme: light)")
tone.id="tone";q("#help").before(tone)
let pref="auto";try{pref=localStorage.getItem("solar.theme")||pref}catch{}
function paint(){
 document.documentElement.dataset.theme=pref==="auto"?(scheme.matches?"light":"dark"):pref
 const glyph=path=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;pointer-events:none" aria-hidden="true">'+path+'</svg>'
 tone.innerHTML=glyph(({auto:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',dark:'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>'})[pref])
 const reset=q("button#reset:is([aria-label*=Restablecer],[aria-label^=Reset])")
 if(reset)reset.innerHTML=glyph('<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>')
 tone.title=tx("tema-cambiar",[({auto:tx("automatico"),light:tx("claro"),dark:tx("oscuro")})[pref]])
 tone.setAttribute("aria-label",tone.title)
}
// Idioma: el código a la vista y la lista del sistema encima, transparente, para que funcione igual en el móvil.
const tongue=document.createElement("label"),tongues={es:"Español",en:"English"};tongue.id="lang";
tongue.innerHTML=`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3q-8 9 0 18q8-9 0-18"/></svg><span aria-hidden="true">${SunLang.lang.toUpperCase()}</span><select aria-label="${tx("idioma-language")}" title="${tx("idioma-language")}">${SunLang.known.map(k=>'<option value="'+k+'" lang="'+k+'"'+(k===SunLang.lang?' selected':'')+'>'+tongues[k]+'</option>').join('')}</select>`;
tongue.lastChild.onchange=e=>SunLang.set(e.target.value);tone.before(tongue)
tone.onclick=()=>{pref=({auto:"light",light:"dark",dark:"auto"})[pref];try{localStorage.setItem("solar.theme",pref)}catch{}paint()}
scheme.addListener(paint);paint();document.addEventListener('DOMContentLoaded',paint)
addEventListener("storage",e=>{if(e.key==="solar.theme"){pref=e.newValue||"auto";paint()}})
q('header').id='bar';q('#brand').href='/sunmagic/';q('#brand').innerHTML=icon('magic')+'<span>SunMagic</span>'
q('#help').textContent=guide?tx("taller"):tx("manual")
const nav=q('nav');nav.id='tools';nav.setAttribute('aria-label',tx("instrumentos"))

const title=q('h1');title.className=guide?'guideTitle':'instrument';
css.textContent+=`
#tools a{font:500 clamp(13px,3vw,15px) system-ui;gap:6px;min-height:44px}
.instrument{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:transparent!important}
.instrument select{font:500 15px system-ui;min-height:40px;margin:0;padding:5px 10px;width:auto;max-width:100%;border-radius:9px}
.instrument label{display:flex;align-items:center;gap:8px;margin:0}
.instrument .caption{font:14px/1.45 system-ui;color:var(--muted);max-width:75ch}
#forms .model .tabs,#forms .model h1,#forms .model .eyebrow{display:none}
#bar #brand{cursor:pointer}
@media(max-width:600px){.instrument .caption{display:none}#tools a{flex-direction:row;gap:3px;font-size:12px}#tools a svg{width:18px}}
@media(max-width:600px){#tools a{flex-direction:column;font-size:clamp(9px,2.77vw,12px);letter-spacing:-.025em;padding-inline:0}}
`;
const embedded=location.pathname.startsWith('/sunring-design/')&&window.parent!==window;
const links={};
for(const k of families){
 const a=links[k]=document.createElement('a');
 a.innerHTML=icon(k)+'<span>'+label(k)+'</span>';
 a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  if((k==='shadow'||k==='dial')&&mode!==k)return;
  if(embedded&&k!=='ring'){e.preventDefault();parent.postMessage({sunFamily:k},location.origin)}
  else if(!guide&&a.hasAttribute('aria-current'))e.preventDefault()
 };
 nav.append(a)
}
const fav=q('link[rel=icon]')||document.createElement('link');fav.rel='icon';document.head.append(fav);
function refresh(family,current,caption=''){
 const ring=family==='ring';
 if(!guide&&family!=='shadow'&&family!=='dial'){
  remember('last',hash(family,current).slice(1));
  if(!ring)remember(family,current)
 }
 for(const k of families){
  const a=links[k];a.removeAttribute('aria-current');
  if(k===family)a.setAttribute('aria-current','page');
  a.href=k==='dial'||k==='shadow'?'/sunmagic/'+k+'/':(guide||ring||mode==='shadow'||mode==='dial'?'/sunmagic/':'')+hash(k,last(k));
  if(embedded)a.target='_top'
 }
 title.innerHTML='';
 const selected=ring?'ring':current;
 if(guide)title.innerHTML=tx("manual-2",[icon(selected),family==='planar'?`${tx("sunplanar")} `:'',program(selected)]);
 else if(family==='dial'){
  title.innerHTML='';
  const span=document.createElement('span');span.className='caption';span.textContent=caption;title.append(span);
 }else{
  const group=document.createElement('label'),select=document.createElement('select');
  group.innerHTML=icon(selected);select.id='variant';select.setAttribute('aria-label',tx("modo-de",[label(family)]));
  for(const k of ring?Object.keys(rings):programs)select.add(new Option(ring?rings[k]:program(k),k));
  select.value=current;
  select.onchange=()=>{
   if(ring)q('#forms [data-mode="'+select.value+'"]')?.click();
   else location.hash=hash(family,select.value)
  };
  group.append(select);title.append(group);
  const span=document.createElement('span');span.className='caption';span.textContent=caption;title.append(span);
 }
 fav.href='data:image/svg+xml,'+encodeURIComponent(icon(family).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" color="#e5ac55" '));
}
SunIdentity.refresh=refresh;
const family=mode==='dial'?'dial':mode==='shadow'?'shadow':mode==='ring'?'ring':lab?'planar':'digital';
refresh(family,mode==='ring'?'movil1':mode);
q('#brand').href='/sunmagic/changelog.html#magic';
q('#brand').title=tx("versiones-e-historial-de-sunmagic");
if(guide&&embedded)q('#help').href='./';
}
globalThis.SunIdentity={mount,icon,route,last,hash,label,program}
})();

;
// Controles comunes de SunMagic. El selector nativo mantiene el estado del programa.
(()=>{
const tx=SunLang.words;
const modes={
 Silueta:[tx("una-luz-reune-las-sombras"), "M5 10L45 22 5 35M32 9V35M55 6V39"],
 Anamorfosis:[tx("alinea-los-fragmentos-para-ver"), "M3 22L57 4M3 22L57 40M21 18V26M39 10V30M56 5V39"],
 Multisombra:[tx("de-dos-a-cuatro-luces"), "M3 5L54 37M3 37L54 5M30 13V31M55 4V38"],
 Articulado:[tx("gira-cada-pieza-sobre-su"), "M8 32L29 21 51 9M24 21a5 5 0 1 0 10 0a5 5 0 1 0-10 0"],
 Puzle:[tx("recupera-la-figura-girando-los"), "M5 7H25V19H35V34H5ZM38 9H55V26H42"],
 Solar:[tx("elige-latitud-fecha-y-hora"), "M4 35Q30 -18 56 35M4 36H58M30 8L42 35"],
 digital:[tx("proyecta-las-horas-mediante-canales"),"M8 9V34M20 9V34M32 9V34M44 9V34M6 4L54 39"],
 video:[tx("convierte-el-movimiento-de-un"),"M14 5L47 22 14 39Z"],
 picture:[tx("alterna-imagenes-de-alto-contraste"),"M4 5H55V37H4ZM5 32L21 15 34 29 44 20 55 31"],
 poem:[tx("asigna-un-verso-a-cada"),"M7 9H50M7 18H39M7 27H55M7 36H30"],
 calendar:[tx("usa-la-declinacion-solar-para"),"M4 34Q30 -19 56 34M4 34Q30 5 56 34M4 34H56"],
 custom:[tx("dibuja-o-importa-matrices-para"),"M8 6H49V37H8ZM21 6V37M35 6V37M8 21H49"],
 fijo:[tx("orificio-fijo-y-escalas-interiores"),"M29 4a18 18 0 1 0 .1 0M14 12L43 32"],
 movil1:[tx("gira-el-collar-hasta-la"),"M30 4a18 18 0 1 0 .1 0M4 22H56"],
 libra:[tx("centra-la-rendija-e-iguala"),"M8 6L27 11V34L8 29ZM33 11L52 6V29L33 34ZM13 15V25M18 16V26M22 17V27"],
 cielo:[tx("aros-cruzados-y-una-esfera"),"M30 4a18 18 0 1 0 .1 0M12 24Q30 34 48 19M20 38L40 6"],
 chronos:[tx("escala-uniforme-en-un-semicilindro"),"M8 12Q12 38 52 30M8 20Q14 46 52 38M8 12V20M52 30V38M23 38L27 31M38 11L42 4M27 31C22 22 29 12 38 11C43 20 36 30 27 31Z"],
 subsolaris:[tx("un-espejo-proyecta-el-sol"),"M5 27C9 3 45 -1 56 22C42 10 19 12 5 27ZM25 31H35M30 31V40M21 40H39M50 27L30 31 25 11"],
 polaris:[tx("disco-ecuatorial-con-un-mapa"),"M30 8a22 13 0 1 0 .1 0M30 2V40M8 21H52M15 12L45 30M45 12L15 30"],
 vetro:[tx("horas-y-estaciones-sobre-una"),"M8 5H52V39H8ZM30 11L14 34M30 11L24 35M30 11L36 35M30 11L46 34"],
 orbis:[tx("un-rayo-refractado-cruza-un"),"M23 8H37L52 34H8ZM18 2L30 8 36 34"],
 patio:[tx("tu-propia-sombra-da-la"),"M30 5a3 3 0 1 0 .1 0M30 12V24M30 24L25 33M30 24L35 33M24 17H36M30 22a24 9 0 1 0 .1 0"],
 movil2:[tx("dos-caras-de-lectura-para"),"M30 4a18 18 0 1 0 .1 0M5 16H55M5 27H55"],
 pedestal:[tx("anillo-inclinado-sobre-una-base"),"M36 2a13 13 0 1 0 .1 0M19 23L47 7M30 28V38M18 39H42"]
};
const style=document.createElement('style');
style.textContent=`
@media(min-width:961px){
body .adjust>.splitter{align-self:stretch!important;position:relative;display:flex;align-items:center;justify-content:center;min-height:100%;background:linear-gradient(90deg,transparent 45%,var(--line) 45% 55%,transparent 55%)}
body .adjust>.splitter button{position:sticky;top:48vh;align-self:flex-start;flex:none;margin:0;min-height:54px;border-radius:12px}
body .adjust>.splitter:is(:hover,:focus-within,:active){background:linear-gradient(90deg,transparent,#d5994844 35%,var(--gold) 48% 52%,#d5994844 65%,transparent)}
}
html body :is(button,select,a,input):is(:hover,:focus-visible),html body .infoBtn:hover{box-shadow:0 0 0 2px var(--gold,#dcad62),0 3px 12px #cd873944!important;z-index:2}
html body button:active,html body button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #ad712c!important;filter:brightness(1.09)}
.touchPending{box-shadow:inset 0 0 0 3px #efc477;outline:2px solid #efc47788;outline-offset:-3px}
/* Botón de ayuda y su ventana. Son los mismos en los cinco talleres. */
html[data-theme] body button.infoBtn{box-sizing:border-box;display:inline-grid;place-items:center;flex:none;width:36px;min-width:36px;height:36px;min-height:36px;margin:0;padding:0;border:0!important;border-radius:50%;background:transparent!important;color:var(--gold)!important}
html[data-theme] body button.infoBtn svg{display:block;width:20px;height:20px;color:inherit}
html body summary{position:relative!important}
html[data-theme] body summary>button.infoBtn{position:absolute;right:4px;top:50%;transform:translateY(-50%)}
/* Un apartado dentro de un panel es una sección sencilla, sin otra caja. */
html[data-theme] body aside details details{margin:16px 0 0!important;padding:10px 0 0!important;border:0!important;border-top:1px solid var(--line)!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;overflow:visible}
html body aside details details>summary{padding:4px 0!important;font-size:15px!important}
html body aside details>button{margin:4px 6px 4px 0}
.projectInset{padding:4px 14px 14px}#forms~#project .projectInset{padding-inline:0}#project small{display:block;margin:10px 0 0;line-height:1.5}.projectActions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.projectActions button{width:100%;min-height:42px;margin:0!important}#projectNote{margin:10px 0 0;font-size:14px}#projectNote:empty{display:none}
html body aside details>small{display:block;margin:4px 0 12px}
/* Los campos de una misma fila se alinean por abajo, aunque un rótulo ocupe dos líneas. */
html body :is(.pair,.fields,.grid,.row,#controls,.coordinates):has(>label>:is(select,input:not([type=range],[type=checkbox],[type=radio],[type=file]))){align-items:end!important}
/* Una nota larga ocupa toda la fila, para no separar un campo de los demás. */
html body .pair>:is(p,small){grid-column:1/-1}
/* El título queda centrado con su botón y no se mueve al abrir el panel. */
html[data-theme] body:has(:is(#viewport,#view)) aside details>summary:has(>.infoBtn){padding-block:9px!important}
html[data-theme] body:has(:is(#viewport,#view)) aside>details:not([open]){padding-block:6px!important}
html[data-theme] body aside details p{color:var(--muted)}
.shareNote{position:fixed;z-index:60;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);box-sizing:border-box;display:flex;align-items:center;gap:10px;width:max-content;max-width:min(560px,94vw);padding:10px 10px 10px 18px;border:1px solid var(--gold);border-radius:14px;background:var(--panel);color:var(--ink);font:15px/1.4 system-ui;box-shadow:0 10px 40px #0005}
.shareNote span{flex:1}html[data-theme] body .shareNote button{flex:none;min-height:40px;margin:0;padding:6px 12px;border:1px solid var(--line);border-radius:10px;background:var(--paper);color:var(--ink);font:600 14px system-ui;cursor:pointer}html[data-theme] body .shareNote button:last-child{width:40px;padding:0;font-size:20px}
@media print{.shareNote{display:none}}
html body dialog#helpBox{box-sizing:border-box;inset:0;margin:auto;width:min(480px,93vw);max-width:93vw;max-height:84dvh;overflow:auto;padding:0;border:1px solid var(--line);border-radius:18px;background:var(--panel);color:var(--ink);font:15px/1.5 system-ui}
#helpBox::backdrop{background:#071719b0}
#helpBox .helpBar{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:10px;padding:12px 14px 12px 20px;background:var(--panel);border-bottom:1px solid var(--line)}
#helpBox .helpBar h2{flex:1;min-width:0;margin:0;font:normal 22px/1.25 Georgia,serif}
html[data-theme] body #helpBox .helpBar button{flex:none;width:40px;min-width:40px;height:40px;min-height:40px;margin:0;padding:0;border:1px solid var(--line);border-radius:10px;background:var(--paper)!important;color:var(--ink)!important;font-size:20px}
#helpBox .helpText{padding:16px 20px 20px}
#helpBox figure{margin:0 0 14px;padding:12px;border-radius:12px;background:radial-gradient(ellipse at 48% 40%,#355357,#15292e 70%,#0d1a1e);color:#cfe3dc}
html[data-theme] body #helpBox figure svg{color:#cfe3dc!important;display:block;width:100%;height:auto;max-height:118px}
#helpBox p{margin:0 0 12px}#helpBox dl{margin:0;border-top:1px solid var(--line)}
#helpBox dt{margin-top:11px;font-weight:650}#helpBox dd{margin:1px 0 0;color:var(--muted)}
#helpBox h3{margin:20px 0 4px;font:normal 19px/1.3 Georgia,serif}
#helpBox a{display:inline-block;margin-top:16px;color:var(--gold);text-decoration:underline}
body .modeMenu{box-sizing:border-box;width:min(760px,94vw);max-width:94vw;max-height:88dvh;margin:auto;padding:0;overflow:auto;border:1px solid var(--line);border-radius:18px;background:var(--panel);color:var(--ink)}
body .modeMenu::backdrop{background:#071719b0;touch-action:none}
.menuGrid{position:relative;z-index:0;isolation:isolate}
.menuBar{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;padding:12px 14px 12px 18px;background:var(--panel);border-bottom:1px solid var(--line)}
.menuBar strong{font:normal 20px Georgia,serif}
body .menuBar button{width:40px;min-height:40px;padding:0;font:22px/1 system-ui;border:1px solid var(--line);border-radius:10px;background:var(--paper);color:var(--ink);cursor:pointer}
.menuGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(158px,44%),1fr));gap:10px;padding:14px}
body .menuGrid button{display:flex;flex-direction:column;align-items:stretch;gap:9px;width:100%;margin:0;padding:8px 8px 11px;text-align:left;white-space:normal;border-radius:13px;cursor:pointer}
.menuGrid i{display:grid;place-items:center;aspect-ratio:3/2;overflow:hidden;border-radius:9px;background:radial-gradient(ellipse at 48% 40%,#355357,#15292e 70%,#0d1a1e);color:#f3cd8a}
.menuGrid i svg{width:44%;height:auto;color:#f3cd8a!important}
.menuGrid span{display:grid;gap:3px;padding:0 3px}.menuGrid strong{font:600 15px/1.25 system-ui}.menuGrid small{font:13px/1.35 system-ui;color:var(--muted)}html[data-theme] body .menuGrid button[aria-pressed=true] :is(strong,small){color:#221e15!important}
html[data-theme] body :is(.menuGrid button,.modeOpen,button.lock){color:var(--ink)!important;background:var(--panel)!important;border:1px solid var(--line)!important;opacity:1!important;filter:none}
html[data-theme] body .menuGrid button[aria-pressed=true]{border-color:var(--gold)!important;box-shadow:inset 0 0 0 1px var(--gold)!important}
html[data-theme] body :is(button.lock,#tools [aria-current],button[aria-pressed=true]:not(.menuGrid button)) :is(svg,strong,span,small){color:inherit!important;opacity:1!important}
html[data-theme] body button.lock{display:inline-grid;place-items:center;min-width:31px;min-height:30px;padding:3px!important;opacity:1!important}
html[data-theme] body button.lock svg{width:20px;height:20px;stroke:currentColor!important;fill:none!important}
body .instrument select.enhanced{position:absolute!important;width:1px!important;height:1px!important;opacity:0;pointer-events:none;min-height:1px!important;padding:0;order:-1}
.instrument label:has(.modeOpen)>svg,.instrument:has(#mode)>svg{display:none}
/* Barra de taller. Una sola línea en los cinco instrumentos y a cualquier ancho. */
html body h1.instrument{position:relative;display:flex;flex-wrap:nowrap;align-items:center;gap:8px;width:100%;max-width:1480px;margin:10px auto;padding:0;min-width:0;height:42px;box-sizing:border-box;font:500 14px system-ui;overflow:visible}
html body h1.instrument>*{flex:none;margin:0}
html body h1.instrument>label{display:flex;min-width:0;flex:0 1 auto}
html body h1.instrument :is(button,select:not(.enhanced)){box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:42px;min-height:42px;margin:0;padding:0 12px;border:1px solid var(--line)!important;border-radius:10px;background:var(--panel)!important;color:var(--ink)!important;font:500 14px system-ui;white-space:nowrap;letter-spacing:0;cursor:pointer}
html body h1.instrument .modeOpen{font-weight:650;min-width:0;max-width:100%;order:1;border-color:var(--gold)!important}
html body h1.instrument .modeOpen span{overflow:hidden;text-overflow:ellipsis}
html body h1.instrument .modeOpen em{font:normal 11px system-ui;opacity:.7}
html body h1.instrument .modeOpen svg{width:30px;height:22px;flex:none;color:var(--gold)}
html body h1.instrument>select.jump.jump.jump{order:2;flex:0 1 170px;min-width:64px;appearance:none;-webkit-appearance:none;padding-right:26px;text-overflow:ellipsis;background:var(--panel) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='7' fill='none' stroke='%23a8793f' stroke-width='1.8'%3E%3Cpath d='m1 1 4 4 4-4'/%3E%3C/svg%3E") no-repeat right 10px center!important}
html body h1.instrument>.caption{order:3;flex:1 1 0;min-width:0;max-width:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:14px system-ui;color:var(--muted)}
html body h1.instrument>:is(#reference,#defaults){order:4;margin-left:auto}
html body h1.instrument>.caption~:is(#reference,#defaults),html body h1.instrument:has(>.caption)>:is(#reference,#defaults){margin-left:0}
html body h1.instrument>.teachLauncher{order:5}html body h1.instrument .teachLauncher .short{display:none}
html body h1.instrument :is(#reference,#defaults,.teachLauncher) svg{width:18px;height:18px;flex:none;color:var(--gold)}
@media(max-width:900px){
 html body h1.instrument>.caption{display:none}
 html body h1.instrument{gap:6px;margin-block:8px}
 html body h1.instrument>select.jump.jump.jump{flex:1 1 0}
 html body h1.instrument>:is(#reference,#defaults){width:42px;padding:0;margin-left:0}
 html body h1.instrument>:is(#reference,#defaults) span,html body h1.instrument .teachLauncher .long{display:none}html body h1.instrument .teachLauncher .short{display:inline}
}
@media(max-width:480px){
 html body h1.instrument :is(button,select:not(.enhanced)){padding-inline:9px;font-size:13px;gap:5px}
 html body h1.instrument>label,html body h1.instrument>.modeOpen{flex:1 1 auto;max-width:none}
 html body h1.instrument .modeOpen svg{width:24px}
 /* En el móvil Secciones queda en un botón con icono y deja sitio al nombre. */
 html body h1.instrument>select.jump.jump.jump{flex:none;min-width:42px;width:42px;padding:0;color:transparent!important;background-position:center!important;background-size:20px!important;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23b8792f' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'/%3E%3C/svg%3E")!important}
 html body h1.instrument>select.jump option{color:var(--ink)}
}
@media(max-width:345px){html body h1.instrument .teachLauncher{width:42px;padding:0}html body h1.instrument .teachLauncher span.short.short{display:none}html body h1.instrument .modeOpen svg{display:none}}
@media print{html body h1.instrument{display:none}}
html body h1.guideTitle{display:flex;align-items:center;gap:10px;margin:16px 0;font:normal clamp(21px,5vw,28px) Georgia,serif;color:var(--ink)}html body h1.guideTitle svg{width:28px;height:28px;color:var(--gold)}
/* Cabecera, márgenes y tipografía iguales en toda la suite. */
html body{box-sizing:border-box;max-width:1480px;margin-inline:auto;padding-inline:clamp(12px,2.2vw,32px);font-family:system-ui,sans-serif}
html body :is(header#bar,nav#tools){width:100%;padding-inline:0;margin-inline:0}
html body header#bar{height:56px;background:var(--paper)!important}
html body #bar .actions>*{height:40px;min-height:40px;border-radius:10px}
html body #bar #tone{width:40px;min-width:40px;padding:0!important}html body #bar #tone svg{color:var(--gold)}
html[data-theme] body #bar .actions>*:not(#export){color:var(--ink)!important;background:var(--panel)!important;border:1px solid var(--line)}
body dialog.guideBook{margin:auto;padding:0;width:min(860px,96vw);max-width:96vw;max-height:92dvh;overflow:auto;background:var(--panel);color:var(--ink);font:16px/1.55 system-ui}
body dialog.guideBook .guideBar{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:11px 16px;background:var(--panel);border-bottom:1px solid var(--line)}
body dialog.guideBook .guideBar h2{flex:1;min-width:0;margin:0;font:normal clamp(19px,4.6vw,25px)/1.2 Georgia,serif}
body dialog.guideBook .guideBar button{flex:none}body dialog.guideBook .guideBar button:last-child{width:40px;padding:0;font-size:21px}
body .guideBook .guideText{padding:16px clamp(14px,3.4vw,30px) 28px}
body dialog.guideBook img{display:block;width:100%;height:auto;border-radius:14px;background:#15292e}
body dialog.guideBook .lead{font:normal clamp(20px,3.4vw,26px)/1.35 Georgia,serif;margin:20px 0 10px}
body dialog.guideBook h3{font:600 18px/1.3 system-ui;margin:28px 0 8px}
body dialog.guideBook .trio{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:22px;margin-top:22px}body dialog.guideBook .trio h3{margin-top:0}
body dialog.guideBook ol{counter-reset:n;list-style:none;margin:16px 0 0;padding:0}
body dialog.guideBook li{counter-increment:n;position:relative;margin:0 0 13px;padding-left:40px;min-height:28px}
body dialog.guideBook li::before{content:counter(n);position:absolute;left:0;top:0;width:27px;height:27px;border-radius:50%;background:#edc489;color:#221e15;font:600 14px/27px system-ui;text-align:center}
body dialog.guideBook table{width:100%;border-collapse:collapse;font-size:14px}body dialog.guideBook :is(th,td){padding:8px 10px 8px 0;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}body dialog.guideBook th{font-weight:600}body dialog.guideBook td:nth-child(n+3){color:var(--muted)}
body dialog.guideBook .warn{margin-top:26px;padding:13px 16px;border-radius:12px;background:var(--paper);font-weight:600}
/* Mandos del visor con la misma forma en todos los talleres. */
html body :is(#stage .toolbar,#tools3d,#lens){gap:6px}
html body :is(#stage .toolbar,#tools3d,#lens) button{width:40px;min-width:40px;height:40px;min-height:40px;padding:0;border-radius:10px;border:1px solid var(--line);background:var(--panel)!important;color:var(--ink)!important;font:18px/1 system-ui;display:grid;place-items:center}
html body :is(#stage .toolbar,#tools3d,#lens) button svg{color:inherit}
html body :is(#stage .toolbar,#tools3d,#lens) button[aria-pressed=true]{background:#edc489!important;color:#221e15!important}
html[data-theme] body #perspective:disabled{opacity:.38;filter:grayscale(1);cursor:default;box-shadow:none!important}
#perspective svg{display:block}
/* Vistas y acciones: columna de iconos en el borde izquierdo del visor, frente a los mandos de la cámara. */
html[data-theme] body .dock{position:absolute;z-index:4;left:10px;top:calc(50% + 15px);transform:translateY(-50%);box-sizing:border-box;display:flex;flex-direction:column;flex-wrap:nowrap;gap:2px;width:auto;max-height:calc(100% - 42px);margin:0;padding:4px;overflow:hidden auto;scrollbar-width:none;border:1px solid var(--line);border-radius:13px;background:color-mix(in srgb,var(--panel) 94%,transparent)}
html[data-theme] body .dock[hidden],html[data-theme] body .dock button[hidden]{display:none}
html[data-theme] body .dock button{box-sizing:border-box;flex:none;display:flex;align-items:center;justify-content:center;gap:0;width:36px;min-width:36px;height:36px;min-height:36px;margin:0;padding:0;border:0!important;border-radius:9px;background:transparent!important;color:var(--ink)!important;font-size:0;box-shadow:none!important}
html[data-theme] body .dock button:hover{background:var(--paper)!important}
html[data-theme] body .dock.dock button[aria-pressed=true]{background:#edc489!important;color:#221e15!important;border:0!important;box-shadow:none!important}
html[data-theme] body .dock button:not(:focus-visible){outline:0!important}
html body .dock button::before{content:"";flex:none;width:21px;height:21px;background:currentColor;-webkit-mask:var(--icon) center/contain no-repeat;mask:var(--icon) center/contain no-repeat}
.dockTip{position:absolute;z-index:5;left:62px;transform:translateY(-50%);padding:6px 10px;border-radius:8px;background:#0d1a1ef2;color:#fff4db;font:500 13px/1.2 system-ui;white-space:nowrap;pointer-events:none}
.dockTip[hidden]{display:none}
/* Datos del visor: arriba a la izquierda lo que cambia; el resto, en una ficha que abre la (i). */
.corner{position:absolute;z-index:3;top:10px;left:10px;box-sizing:border-box;max-width:calc(100% - 72px);margin:0;padding:4px 10px;border-radius:9px;background:#0d1a1e8c;color:#f2eadd;font:400 13px/1.45 system-ui,sans-serif;font-variant-numeric:tabular-nums;pointer-events:none}
.corner::before{content:"";display:inline-block;width:7px;height:7px;margin-right:7px;border-radius:50%;background:#ecbc62;box-shadow:0 0 12px #ecbc62}
.corner[hidden],.cornerPanel[hidden]{display:none}
html[data-theme] body .cornerInfo{position:absolute;z-index:6;top:10px;right:20px;box-sizing:border-box;display:block;width:28px;min-width:28px;height:27px;min-height:27px;margin:0;padding:0;border:0!important;border-radius:9px;background:#0d1a1e8c!important;color:#f2eadd!important;font:400 14px/27px system-ui,sans-serif;text-align:center;box-shadow:none!important}
/* La letra es pequeña, pero se pulsa en 44 px. */
.cornerInfo::after{content:"";position:absolute;inset:-9px -8px}
html[data-theme] body .cornerInfo:is(:hover,[aria-expanded=true]){background:#0d1a1ed0!important}
.cornerPanel{position:absolute;z-index:5;top:10px;right:62px;box-sizing:border-box;width:222px;max-height:calc(100% - 20px);overflow:hidden auto;scrollbar-width:thin;padding:7px 12px 9px;border-radius:9px;background:#0d1a1eb8;backdrop-filter:blur(5px);color:#f2eadd;font:400 13px/1.45 system-ui,sans-serif;font-variant-numeric:tabular-nums;text-align:left}
.cornerPanel.cornerPanel b{display:block;margin:7px 0 1px;color:inherit;font-weight:400;opacity:.62}.cornerPanel.cornerPanel b:first-child{margin-top:0}
.cornerPanel p{display:flex;justify-content:space-between;gap:12px;margin:0;padding:1px 0;font:inherit;color:inherit}
.cornerPanel p span+span{text-align:right}
@media(max-width:480px){.corner{top:6px;left:6px;max-width:calc(100% - 58px);padding:3px 8px;font-size:11px}html[data-theme] body .cornerInfo{top:6px;right:10px;width:26px;min-width:26px;height:22px;min-height:22px;font-size:12px;line-height:22px}.cornerPanel{top:34px;right:48px;width:190px;max-height:calc(100% - 40px);padding:5px 9px 6px;font-size:11px}.cornerPanel.cornerPanel b{margin-top:4px}}
@media(max-width:480px){html[data-theme] body .dock{left:6px;padding:3px}.dockTip{left:54px}}
/* Visor con las esquinas redondeadas en todos los talleres. */
html:root body :is(#viewport,#stage .view),html body .visual #stage{margin:0;border-radius:12px;overflow:hidden}
/* La vista 3D va en su propia tarjeta y los mandos en otra, igual en los cinco talleres. */
html:root[data-theme] body .splitCards.splitCards{border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none;overflow:visible!important}
html[data-theme] body article:has(>.splitCards){background:transparent!important}
html:root[data-theme] body :is(.visorCard,.underCard){box-sizing:border-box;border:1px solid var(--line);border-radius:16px;background:var(--panel)!important}
html:root[data-theme] body .visorCard{margin:0 0 12px;padding:7px}
html:root[data-theme] body .underCard{overflow:hidden}
html body .underCard>:first-child{border-top:0}
html.pageHeld{overflow:hidden!important;padding-right:var(--bar,0px)}
.wheelTip{position:absolute;z-index:20;display:flex;align-items:center;gap:7px;padding:6px 11px 6px 9px;border-radius:9px;background:rgba(13,26,30,.82);color:#f2eadd;font:500 13px/1.4 system-ui;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .2s}
.wheelTip.on{opacity:1}.wheelTip svg{width:17px;height:17px;flex:none;color:#ecbc62}
@media(prefers-reduced-motion:reduce){.wheelTip{transition:none}}
html body .visorCard .visorHint{margin:2px 0;padding:0 8px;color:var(--muted);font-size:13px;line-height:19px}
html body .visorCard:has(#scene[hidden]) .visorHint{visibility:hidden}
html body .visorCard:has(>#stage[hidden]),html body .underCard:not(:has(>:not([hidden],:empty))){display:none}
@media(max-width:600px){html:root[data-theme] body .visorCard{padding:4px}html body .visorCard .visorHint{font-size:12px;padding:0 6px}}
html body #stage .toolbar{background:transparent!important}
/* Vista maximizada: el visor llena la ventana y la simulación completa queda debajo. */
html.maxed,html.maxed body{overflow:hidden!important}html.maxed [inert]{visibility:hidden!important}
html:root[data-theme] body .maxBox.maxBox{position:fixed!important;inset:0!important;z-index:1000;box-sizing:border-box;display:flex!important;flex-direction:column;gap:10px;width:100%!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left))!important;border-radius:0!important;background:var(--paper)!important;overflow:hidden auto!important;overscroll-behavior:contain}
html body .maxBox>.splitCards{display:contents!important}
html:root[data-theme] body .maxBox .visorCard.visorCard{flex:1 0 0;min-height:max(47dvh,min(300px,100dvh - 100px));position:sticky;top:0;z-index:2;box-shadow:0 0 0 10px var(--paper);display:flex;flex-direction:column;margin:0;padding:5px}
/* El visor llena lo que sobra. Si no cabe todo, queda fijo arriba con sitio para sus mandos y se desplaza lo de abajo. */
/* La altura elegida con el tirador va en línea y con !important: en el visor la anula flex-basis y en el lienzo, los límites. */
html body .maxBox .visorCard>.maxView.maxView{flex:1 1 0;min-height:0!important;max-height:none;width:100%}
html body .maxBox .maxView>canvas:first-of-type{position:absolute;inset:0;width:100%!important;min-height:100%!important;max-height:100%!important}
html body .maxBox :is(.sizer,.visorHint,#history,aside.zone){display:none!important}
html:root[data-theme] body .maxBox :is(.underCard,.underCard~*,.splitCards~*,.visorCard~section){flex:none;margin:0!important}
/* En pantallas anchas la gráfica del día va al lado de los mandos, y todo cabe sin desplazarse. */
@media(min-width:1100px){html body .maxBox .pad:has(>#quality){display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);column-gap:26px;align-items:start}html body .maxBox .pad>*{grid-column:1;min-width:0}html body .maxBox .pad>#quality{grid-column:2;grid-row:1/span 7;margin:0;padding:0;border:0}}
/* Con poca altura, como en un móvil apaisado, los mandos se juntan para que quepan todos. */
@media(max-height:480px){html body .maxBox :is(#stage .toolbar,#tools3d,#lens,#stage .row){gap:3px}html body .maxBox :is(#stage .toolbar,#tools3d,#lens,#stage .row) button{height:36px;min-height:36px}}
/* SunRing tiene siete mandos: en un visor bajo se estrechan para no tapar la (i). */
@media(max-height:480px),(max-width:600px) and (max-height:740px){html body #stage .toolbar:has(>:nth-child(7)){gap:2px!important}html body #stage .toolbar:has(>:nth-child(7)) button{height:32px!important;min-height:32px!important}}
@media(max-height:480px){html body .maxBox #stage:not(.flat) .toolbar:has(>:nth-child(7)){margin-top:17px}}
#maximize svg{width:20px;height:20px;display:block}
@media(prefers-reduced-motion:no-preference){.maxBox{animation:maxIn .2s ease-out}@keyframes maxIn{from{opacity:.3}}}
/* Las horas usan la letra de la interfaz y cifras del mismo ancho, para que no bailen al simular. */
html body output{font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums}
html body output.readout{font:500 clamp(24px,2.3vw,32px)/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
/* Cada panel lleva su propia caja: entre ellos se ve el fondo de la página. */
html[data-theme] body :is(main,.workspace)>aside:not(.panel){background:transparent!important}
/* Los navegadores terminan la barra en negro sobre fondo claro: se dibuja aquí. */
html[data-theme] body input[type=range]{appearance:none;-webkit-appearance:none;height:24px;padding:0;background:transparent!important;border:0!important}
html[data-theme] body input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:var(--line)}
html[data-theme] body input[type=range]::-moz-range-track{height:6px;border-radius:3px;background:var(--line)}
html[data-theme] body input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;box-sizing:border-box;width:20px;height:20px;margin-top:-7px;border-radius:50%;background:#c19452;border:3px solid var(--panel);box-shadow:0 0 0 1px #a5763b}
html[data-theme] body input[type=range]::-moz-range-thumb{box-sizing:border-box;width:20px;height:20px;border-radius:50%;background:#c19452;border:3px solid var(--panel);box-shadow:0 0 0 1px #a5763b}
html body nav#tools{gap:6px;padding-block:8px;background:transparent!important}
html body nav#tools a{border:1px solid var(--line);background:var(--panel);border-radius:10px;height:46px}
@media(max-width:600px){html body nav#tools{gap:4px}html body nav#tools a{height:50px}html body #bar #tone{width:36px;min-width:36px}html body #bar .actions>*:not(#tone){padding-inline:10px!important;font-size:13px!important}html body #bar .actions{gap:5px!important}}
@media(max-width:540px){body .sizer{height:25px;line-height:24px}body #stage #scene{height:clamp(240px,45dvh,460px)}}
@media(prefers-reduced-motion:no-preference){button,select{transition:box-shadow .16s,filter .16s}.menuGrid button:is(:hover,:focus-visible) svg,#helpBox svg .moving{animation:solarPulse 2.4s ease-in-out infinite alternate;transform-origin:center;transform-box:fill-box}@keyframes solarPulse{to{transform:translateX(4px) rotate(9deg)}}}
`;
document.head.append(style);
// Iconos de la columna del visor, por id del botón o por su vista.
const cube='<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',split='<path d="M12 2.5l7 3-7 3-7-3zM5 12l7 3 7-3M5 18l7 3 7-3"/>',spin='<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5"/>',zoom='<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',beams='<path d="M3 4l12 12M9 3l9 9M3 10l9 9M18 21h-6M21 18v-6"/>',shade='<circle cx="8" cy="7" r="4"/><path d="M11 11l9 9M4 20h16M7 11.5V20"/>';
const icons={
 sceneView:cube,scene:cube,detail:zoom,piece:zoom,shadow:shade,rays:beams,beamView:beams,explode:split,splitView:split,spin,turn:spin,
 readView:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l4 2.5"/>',
 mounted:'<circle cx="12" cy="8" r="5"/><path d="M12 13v5M5 21h14M8 18h8"/>',
 fold:'<path d="M12 5v15M12 5C9 3 5 3 3 4v14c3-1 6-1 9 2 3-3 6-3 9-2V4c-2-1-6-1-9 1"/>',
 flat:'<path d="M3 6h18v12H3zM8 6v12M13 6v12M18 6v12"/>',
 follow:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1.5V6M12 18v4.5M1.5 12H6M18 12h4.5"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
 aim:'<circle cx="12" cy="17" r="4"/><circle cx="12" cy="17" r=".8"/><path d="M20 3l-6.5 10M13 9.5v4l4-1"/>',
 source:'<path d="M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0v1.5h-7z"/>',
 orbit:'<ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"/><circle cx="12" cy="12" r="2.5"/>'
};
// Con ⌘ en Mac, porque allí Ctrl + ruleta puede ser el zoom del sistema.
const zoomKey=/Mac/.test(navigator.platform)?'⌘':tx("ctrl");
// La ruleta sola desplaza la página; sobre un visor se recuerda un momento cómo ampliar.
let wheelTip,wheelTimer;
document.addEventListener('solarwheel',e=>{
 if(!wheelTip){
  wheelTip=document.createElement('div');wheelTip.className='wheelTip';wheelTip.setAttribute('aria-hidden','true');
  wheelTip.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 21.5 20h-19zM12 10v4.5M12 17.2v.1"/></svg>';
  wheelTip.append(tx("usa-ruleta-para-ampliar",[zoomKey]));
 }
 // Se cuelga de la caja del visor para que se desplace con él y no tape lo de abajo.
 const home=e.target.offsetParent||document.body,r=e.target.getBoundingClientRect(),o=home.getBoundingClientRect();
 if(wheelTip.parentElement!==home)home.append(wheelTip);
 // Esquina inferior derecha de lo que se ve: el visor puede estar a medio desplazar.
 const pane=e.target.closest('article,dialog')?.getBoundingClientRect().bottom??innerHeight;
 const w=wheelTip.offsetWidth,h=wheelTip.offsetHeight,top=Math.min(r.bottom,pane,innerHeight)-h-12;
 let left=r.right-w-12;
 // Si allí hay botones, se queda a su izquierda.
 for(const b of home.querySelectorAll('button')){
  const q=b.getBoundingClientRect();
  if(q.width&&q.left>r.left+r.width/2&&q.bottom>top-6&&q.top<top+h+6)left=Math.min(left,q.left-w-12);
 }
 wheelTip.style.left=Math.max(left,r.left+6)-o.left+home.scrollLeft+'px';wheelTip.style.top=top-o.top+home.scrollTop+'px';
 wheelTip.classList.add('on');clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>wheelTip.classList.remove('on'),1400);
});
// Con un modal abierto la página de detrás no se mueve. Se mide antes la barra de
// desplazamiento y se guarda su hueco para que nada cambie de anchura.
function holdPage(){
 const root=document.documentElement,open=!!document.querySelector('dialog:modal');
 if(open===root.classList.contains('pageHeld'))return;
 if(open)root.style.setProperty('--bar',Math.max(0,innerWidth-root.clientWidth)+'px');
 root.classList.toggle('pageHeld',open);
}
new MutationObserver(holdPage).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']});
const zoomHint=tx("arrastra-para-girar-pellizca-o",[zoomKey]);
// Dos tarjetas: arriba el visor con su tirador y la ayuda, debajo lo demás.
// SunDial ya las trae en su página, y allí solo hay que reconocer la primera.
function separate(box){
 const own=box.closest('.visorCard');
 if(own){const text=own.querySelector('.visorHint');if(text)text.textContent=zoomHint;return}
 const outer=box.parentElement,card=document.createElement('div'),under=document.createElement('div'),hint=document.createElement('p');
 card.className='visorCard';under.className='underCard';hint.className='visorHint';
 hint.textContent=zoomHint;
 let next=box.nextElementSibling;box.before(card);card.append(box);
 // El tirador puede llegar antes o después; si llega después, se pone tras el visor.
 while(next){const e=next;next=e.nextElementSibling;(e.matches('.sizer')?card:under).append(e)}
 card.append(hint);card.after(under);outer.classList.add('splitCards');
}
// Lleva los botones al interior del visor. El texto sigue en el botón, invisible:
// lo leen los lectores de pantalla y sale al pasar el ratón, al tocar o con el tabulador.
SunIdentity.dock=function(bar,box){
 const tip=document.createElement('span');let timer;
 tip.className='dockTip';tip.hidden=true;tip.setAttribute('aria-hidden','true');bar.className='dock';
 const hide=()=>{clearTimeout(timer);tip.hidden=true};
 const show=(b,time)=>{
  hide();tip.textContent=b.textContent.trim();tip.hidden=false;
  const r=b.getBoundingClientRect(),o=box.getBoundingClientRect();tip.style.top=r.top-o.top+r.height/2+'px';
  if(time)timer=setTimeout(hide,time);
 };
 for(const b of bar.querySelectorAll('button')){
  const art=icons[b.dataset.view||b.id];if(!art)throw Error(tx("falta-el-icono-de",[b.textContent]));
  b.style.setProperty('--icon','url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+art+'</svg>')+'")');
  // La explicación larga queda como descripción: con title saldrían dos rótulos.
  if(b.title){b.setAttribute('aria-description',b.title);b.removeAttribute('title')}
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(b)});
  b.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hide()});
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))show(b)});
  b.addEventListener('blur',hide);
  // Después de la acción, por si cambia el nombre del botón.
  b.addEventListener('click',()=>setTimeout(()=>show(b,1400)));
 }
 box.append(bar,tip);separate(box);depth(box);maximize(box);snug(box);
};
// En un visor bajo, los mandos de la derecha bajan y se estrechan lo justo para no tapar la (i).
function snug(box){
 const column=box.querySelector('#maximize').parentElement,free=42;
 const put=(e,k,v)=>v===null?e.style.removeProperty(k):e.style.setProperty(k,v,'important');
 const fit=()=>{
  const keys=[...column.children],high=box.clientHeight;
  const lay=(top,gap,size)=>{
   for(const [k,v] of [['top',top],['transform',top&&'none'],['margin',top&&'0'],['gap',gap]])put(column,k,v);
   for(const b of keys){put(b,'height',size);put(b,'min-height',size)}
  };
  lay(null,null,null);
  const seen=keys.filter(b=>b.offsetHeight),n=seen.length,tall=column.offsetHeight;
  if(!high||n<2||seen[1].offsetTop<=seen[0].offsetTop||(column.offsetParent===box&&column.getBoundingClientRect().top-box.getBoundingClientRect().top>=free))return;
  const room=high-free-6;
  if(tall<=room)lay(free+'px',null,null);
  else lay(free+'px','2px',Math.min(40,Math.floor((room-2*(n-1))/n))+'px');
 };
 const watch=new ResizeObserver(()=>requestAnimationFrame(fit));
 watch.observe(box);watch.observe(column);
}
// Último mando de la columna derecha: el visor ocupa la ventana, con la simulación debajo.
// No se mueve ningún elemento de sitio, así que se conservan la hora, la cámara y lo que esté animándose.
const corners={max:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',min:'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5'};
function maximize(box){
 const column=box.querySelector('#lens,#tools3d,.toolbar,.row'),b=document.createElement('button'),root=document.documentElement;
 let back=null;
 b.id='maximize';b.type='button';box.classList.add('maxView');column.append(b);
 const paint=()=>{
  const name=back?tx("salir-de-la-vista-maximizada"):tx("maximizar-la-vista-3d");
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+corners[back?'min':'max']+'"/></svg>';
  b.title=name;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',!!back);
 };
 const enter=()=>{
  const card=box.closest('.visorCard'),host=card.closest('.left')||card.parentElement,still=[],scrolls=[];
  // Lo que queda tapado no debe recibir el foco. Los diálogos y el aviso de cálculo sí se usan aquí.
  for(let e=host;e!==document.body;e=e.parentElement){
   scrolls.push([e.parentElement,e.parentElement.scrollTop]);
   for(const other of e.parentElement.children)if(other!==e&&!other.inert&&!other.matches('dialog,script,style,#working')){other.inert=true;still.push(other)}
  }
  scrolls.push([root,root.scrollTop]);
  host.classList.add('maxBox');root.classList.add('maxed');
  // Sin página que desplazar, la ruleta sola amplía el visor.
  root.dataset.wheel='zoom';
  back=()=>{host.classList.remove('maxBox');root.classList.remove('maxed');delete root.dataset.wheel;for(const e of still)e.inert=false;for(const [e,y] of scrolls)e.scrollTop=y};
 };
 b.onclick=()=>{if(back){back();back=null}else enter();paint()};
 // Con un diálogo abierto, Escape cierra solo el diálogo.
 addEventListener('keydown',e=>{if(e.key==='Escape'&&back&&!e.defaultPrevented&&!document.querySelector('dialog[open]')){b.click();b.focus({preventScroll:true})}});
 paint();
}
// Perspectiva de los visores: un solo mando y la misma intensidad en los cinco talleres.
// La cámara se aleja 3,2 veces el radio que envuelve lo que se ve: lo más cercano se ve
// como mucho 1,9 veces mayor que lo más lejano. Cada visor se repinta con el evento "perspective".
const lens='solar.viewer.perspective';let near=true;
try{near=(localStorage.getItem(lens)??localStorage.getItem('sunring.perspective'))!=='no'}catch{}
SunIdentity.perspective={
 get on(){return near},
 distance:radius=>near?3.2*radius:0,
 // Algunas vistas son paralelas por definición, como la que se toma desde el Sol.
 lock(on){const b=document.getElementById('perspective');if(b)b.disabled=on}
};
function depth(box){
 const b=document.createElement('button');b.id='perspective';b.type='button';b.title=tx("perspectiva");
 b.setAttribute('aria-label',tx("perspectiva"));b.setAttribute('aria-pressed',near);
 b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M3 3.5h18v17H3ZM9 9h6v6H9ZM3 3.5 9 9M21 3.5 15 9M21 20.5 15 15M3 20.5 9 15"/></svg>';
 b.onclick=()=>{
  near=!near;b.setAttribute('aria-pressed',near);
  try{localStorage.setItem(lens,near?'sí':'no')}catch{}
  dispatchEvent(new Event('perspective'));
 };
 box.querySelector('#lens,#tools3d,.toolbar,.row').append(b);
}
// Datos del visor, iguales en los cinco talleres. Devuelve una función:
// {state:[textos], reading:[[nombre,valor]], setup:[[nombre,valor]]}. La ficha recuerda si estaba abierta.
SunIdentity.corners=function(box){
 const make=(tag,name)=>{const e=document.createElement(tag);e.className=name;return e},key='solar.viewer.info';
 const state=make('p','corner cornerState'),button=make('button','cornerInfo'),panel=make('div','cornerPanel');
 button.type='button';button.setAttribute('aria-label',tx("datos-del-instrumento"));button.title=tx("datos-del-instrumento");
 button.textContent='i';
 panel.setAttribute('role','region');panel.setAttribute('aria-label',tx("datos-del-instrumento"));
 box.append(state,button,panel);
 const open=(on,save=true)=>{panel.hidden=!on;button.setAttribute('aria-expanded',on);if(save)try{localStorage.setItem(key,on?'1':'')}catch{}};
 let start='';try{start=localStorage.getItem(key)}catch{}
 // En un móvil la ficha tapa medio reloj: allí empieza cerrada.
 open(!!start&&innerWidth>700,false);
 button.onclick=()=>open(panel.hidden);
 // Que arrastrar o usar la rueda sobre la ficha no mueva el reloj.
 for(const type of ['pointerdown','wheel','touchstart','dblclick'])for(const e of [button,panel])e.addEventListener(type,v=>v.stopPropagation(),{passive:true});
 box.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();open(false);button.focus()}});
 let last;
 return d=>{
  const text=d.state.filter(Boolean).join(' · ');if(state.textContent!==text)state.textContent=text;
  const groups=[[tx("lectura"),d.reading],[tx("diseno"),d.setup]].map(([t,l])=>[t,(l||[]).filter(Boolean)]).filter(g=>g[1].length);
  const now=JSON.stringify(groups);if(now===last)return;last=now;
  panel.replaceChildren(...groups.flatMap(([title,list])=>{
   const head=make('b','');head.textContent=title;
   return [head,...list.map(row=>{const p=make('p','');p.append(...row.map(t=>{const e=make('span','');e.textContent=t;return e}));return p})];
  }));
 };
};
// Cifra con coma, sin decimales inútiles. La precisión baja a segundos cuando no llega al minuto.
SunIdentity.figure=(n,d=1)=>String(+(+n).toFixed(d)).replace('.',SunLang.decimal).replace('-','−');
SunIdentity.margin=m=>m===null||!Number.isFinite(m)?tx("sin-luz"):m<.95?'±'+Math.round(m*60)+' s':'±'+SunIdentity.figure(m,m<10?1:0)+' min';
SunIdentity.latitude=v=>SunIdentity.figure(Math.abs(v))+'° '+(v<0?'S':'N');
SunIdentity.day=(day,month)=>+day+' '+tx("ene-feb-mar-abr-may").split(' ')[month-1];
const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 60 44" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+modes[k][1]+'"/></svg>';
SunIdentity.glyph=glyph;SunIdentity.about=k=>modes[k]?.[0]||'';
// Ayuda: {title, art, lead, rows:[[control, texto]], link:[texto, dirección]}.
SunIdentity.help=function({title,art,lead,rows=[],more=[],link}){
 let box=document.getElementById('helpBox');
 const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 if(!box){box=el('dialog');box.id='helpBox';box.onclick=e=>{if(e.target===box)box.close()};document.body.append(box)}
 const bar=el('div'),close=el('button','×'),text=el('div');
 bar.className='helpBar';close.type='button';close.setAttribute('aria-label',tx("cerrar"));close.onclick=()=>box.close();
 bar.append(el('h2',title),close);text.className='helpText';
 if(art){const f=el('figure');f.innerHTML='<svg aria-hidden="true" viewBox="0 0 268 100" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+art+'</svg>';text.append(f)}
 for(const p of [lead].flat().filter(Boolean))text.append(el('p',p));
 const table=rows=>{const list=el('dl');for(const [name,about] of rows)list.append(el('dt',name),el('dd',about));text.append(list)};
 if(rows.length)table(rows);
 for(const part of more){text.append(el('h3',part.title),el('p',part.lead));if(part.rows?.length)table(part.rows)}
 if(link){const a=el('a',link[0]);a.href=link[1];text.append(a)}
 box.setAttribute('aria-label',title);box.replaceChildren(bar,text);box.showModal();box.scrollTop=0;
};
SunIdentity.infoButton=function(title,open){
 const b=document.createElement('button');b.type='button';b.className='infoBtn';b.setAttribute('aria-label',tx("informacion",[title]));
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.5"/></svg>';
 b.onclick=e=>{e.preventDefault();e.stopPropagation();open()};
 return b;
};
// Guardar, abrir y restaurar funcionan igual en los cinco talleres. Cada uno
// aporta su contenido y aquí se resuelven el archivo, los avisos y el traslado
// de un proyecto que pertenece a otro instrumento.
const STASH='solar.open',BEFORE='solar.before',LINK='/sunmagic/abrir/';
// Un diseño viaja en el enlace, detrás de #, que el navegador nunca envía al
// servidor. La primera letra indica el formato: z comprimido, j sin comprimir.
const LONGEST=16000,OPENED=3e7;
const to64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')};
const from64=text=>Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
async function pump(stream){
 const chunks=[],reader=stream.getReader();let size=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  // Un enlace pequeño puede contener un archivo enorme. Se corta a tiempo.
  size+=value.length;if(size>OPENED){reader.cancel();throw Error(tx("tamano"))}
  chunks.push(value);
 }
 return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
SunIdentity.pack=async function(data){
 const bytes=new TextEncoder().encode(JSON.stringify(data));
 if(!globalThis.CompressionStream)return 'j'+to64(bytes);
 return 'z'+to64(await pump(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))));
};
SunIdentity.unpack=async function(code){
 let bytes=from64(code.slice(1));
 if(code[0]==='z')bytes=await pump(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
 else if(code[0]!=='j')throw Error('formato');
 return JSON.parse(new TextDecoder().decode(bytes));
};
// Página /abrir/: comprueba el enlace y lleva el diseño a su taller.
SunIdentity.receive=async function(fail){
 try{
  const data=await SunIdentity.unpack(location.hash.slice(1)),to=SunIdentity.owner(data);
  if(!to)throw Error('tipo');
  sessionStorage.setItem(STASH,JSON.stringify(data));sessionStorage.setItem(STASH+'.shared','1');
  location.replace(to.url);
 }catch(e){console.warn(e);fail()}
};
SunIdentity.owner=function(d){
 if(!d||typeof d!=='object')return null;
 if(typeof d.type==='string'&&d.type.startsWith('sundial-')){const k=d.model||'libra';return /^[a-z]+$/.test(k)?{family:'dial',mode:k,url:'/sunmagic/dial/#'+k}:null}
 if(d.type==='sunshadow-1'||d.state?.parts&&Array.isArray(d.solution))return {family:'shadow',mode:'shadow',url:'/sunmagic/shadow/'};
 if(d.type==='sunring-1')return {family:'ring',mode:'ring',url:'/sunmagic/#ring'};
 if(typeof d.mode==='string'&&d.values&&typeof d.values==='object'){
  const family=d.planar?'planar':'digital';
  return ['digital','video','poem','picture','calendar','custom'].includes(d.mode)?{family,mode:d.mode,url:'/sunmagic/'+SunIdentity.hash(family,d.mode)}:null
 }
 return null;
};
SunIdentity.project=function({panel,here,save,open,restore,inset=false}){
 const make=(tag,id,text)=>{const e=document.createElement(tag);if(id&&!document.getElementById(id))e.id=id;if(text)e.textContent=text;return e};
 const summary=make('summary','',tx("proyecto")),row=make('div'),note=make('p','projectNote'),small=make('small','',tx("este-navegador-recuerda-tu-ultimo"));
 const store=make('button','save',tx("guardar-archivo")),load=make('button','open',tx("abrir-archivo")),back=make('button','',tx("restaurar-modelo")),share=make('button','share',tx("copiar-enlace")),file=make('input','load');
 for(const b of [store,load,share,back])b.type='button';
 row.className='projectActions';note.setAttribute('role','status');file.type='file';file.accept='.json,application/json';file.hidden=true;file.setAttribute('aria-label',tx("archivo-de-proyecto"));
 const body=make('div');body.className=inset?'projectInset':'';row.append(store,load,share,back);body.append(row,file,note,small);panel.append(summary,body);
 const say=t=>note.textContent=t;
 summary.append(SunIdentity.infoButton(tx("proyecto"),()=>SunIdentity.help({title:tx("proyecto"),
  art:'<path d="M74 12H116L132 28V88H74ZM116 12V28H132M86 44H120M86 56H120M86 68H108"/><path class="moving" stroke="#edc489" stroke-width="3" d="M148 50H196M184 38L196 50 184 62"/>',
  lead:tx("tu-diseno-cabe-en-un"),
  rows:[[tx("guardar-archivo"),tx("descarga-el-diseno-completo-sirve")],[tx("abrir-archivo"),tx("recupera-un-diseno-guardado-si")],[tx("copiar-enlace"),tx("prepara-una-direccion-con-el")],[tx("restaurar-modelo"),tx("vuelve-a-las-medidas-de")]]})));
 store.onclick=()=>{
  try{
   const at=here(),data=save(),a=document.createElement('a'),day=new Date(),two=n=>String(n).padStart(2,'0');
   a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));
   a.download='sun'+at.family+(at.mode===at.family?'':'-'+at.mode)+'-'+day.getFullYear()+two(day.getMonth()+1)+two(day.getDate())+'.json';
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);say(tx("proyecto-guardado-en",[a.download]));
  }catch(e){say(tx("no-se-pudo-guardar-el"));console.error(e)}
 };
 load.onclick=()=>file.click();back.onclick=()=>{restore();say(tx("modelo-restaurado"))};
 async function take(data){
  try{await open(data);say(tx("proyecto-abierto"));return true}
  catch(e){say(tx("no-se-pudo-abrir-se"));console.warn(e)}
 }
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  try{
   if(f.size>3e7)throw Error(tx("tamano"));
   const data=JSON.parse(await f.text()),to=SunIdentity.owner(data),at=here();
   if(!to)throw Error('tipo');
   if(to.family===at.family&&(to.mode===at.mode||!['digital','planar'].includes(to.family)))return await take(data);
   try{sessionStorage.setItem(STASH,JSON.stringify(data))}
   catch{return say(tx("este-proyecto-es-de-sun",[to.family[0].toUpperCase(),to.family.slice(1)]))}
   const w=window.top,same=new URL(to.url,location.origin).pathname===w.location.pathname;
   w.location.href=to.url;if(same)w.location.reload();
  }catch(e){say(tx("el-archivo-no-es-un"));console.warn(e)}
  finally{file.value=''}
 };
 async function link(){
  const code=await SunIdentity.pack(save());
  if(code.length>LONGEST)throw RangeError('largo');
  return location.origin+LINK+'#'+code;
 }
 share.onclick=async()=>{
  share.disabled=true;
  try{
   // Safari solo deja copiar si la promesa se entrega dentro del propio toque.
   const made=link();let copied=true;
   try{await navigator.clipboard.write([new ClipboardItem({'text/plain':made.then(t=>new Blob([t],{type:'text/plain'}))})])}
   catch{const text=await made;try{await navigator.clipboard.writeText(text)}catch{copied=false;manual(text)}}
   await made;
   if(copied)say(tx("enlace-copiado-lleva-el-diseno"));
  }catch(e){
   say(e instanceof RangeError?tx("este-diseno-no-cabe-en"):tx("no-se-pudo-crear-el"));
   if(!(e instanceof RangeError))console.error(e);
  }finally{share.disabled=false}
 };
 // Sin permiso para copiar, el enlace queda seleccionado en una casilla.
 function manual(text){
  const box=make('input');box.readOnly=true;box.value=text;box.setAttribute('aria-label',tx("enlace-del-diseno"));
  note.replaceChildren(tx("copia-este-enlace"),box);box.focus();box.select();
 }
 // Al abrir un enlace se guarda antes el diseño que había, para poder volver.
 // Hay una copia por instrumento. SunRing y SunShadow recuerdan un solo diseño.
 const before=()=>{const {family,mode}=here();return BEFORE+'.'+(['ring','shadow'].includes(family)?family:family+'.'+mode)};
 function offer(){
  const key=before();let old;try{old=JSON.parse(localStorage.getItem(key))}catch{}
  if(SunIdentity.owner(old))notice(tx("estas-viendo-un-diseno-compartido"),old,key);
 }
 function notice(message,old,key){
  document.querySelector('.shareNote')?.remove();
  const bar=make('div'),text=make('span','',message),mine=make('button','',tx("volver-al-mio")),close=make('button','','×');
  bar.className='shareNote';bar.setAttribute('role','status');close.setAttribute('aria-label',old?tx("quedarme-con-este-diseno"):tx("cerrar-aviso"));
  for(const b of [mine,close])b.type='button';
  const end=()=>{bar.remove();if(key)localStorage.removeItem(key)};
  mine.onclick=async()=>{mine.disabled=true;await take(old);end()};close.onclick=end;
  bar.append(...old?[text,mine,close]:[text,close]);document.body.append(bar);
 }
 // Proyecto que llega desde otro taller o desde un enlace. Se consume una sola vez.
 return {say,resume(){
  let data;try{data=JSON.parse(sessionStorage.getItem(STASH))}catch{}
  const to=SunIdentity.owner(data),at=here();
  if(!to||to.family!==at.family||['digital','planar'].includes(to.family)&&to.mode!==at.mode){offer();return false}
  const shared=sessionStorage.getItem(STASH+'.shared');
  sessionStorage.removeItem(STASH);sessionStorage.removeItem(STASH+'.shared');panel.open=true;
  if(shared){
   // Con varios enlaces seguidos se conserva el diseño propio, no el ajeno anterior.
   const key=before();
   try{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save()))}catch{}
   take(data).then(ok=>{if(ok)offer();else{localStorage.removeItem(key);notice(tx("el-enlace-no-contiene-un"))}});
  }else take(data);
  return true;
 }};
};
// Mismo diálogo de elección en los cinco talleres: cabecera, tarjetas y cierre.
SunIdentity.chooser=function(title,items,pick){
 const box=document.createElement('dialog');box.className='modeMenu';box.setAttribute('aria-label',title);
 const bar=document.createElement('div'),h=document.createElement('strong'),close=document.createElement('button'),grid=document.createElement('div');
 bar.className='menuBar';h.textContent=title;close.type='button';close.textContent='×';close.setAttribute('aria-label',tx("cerrar"));close.onclick=()=>box.close();bar.append(h,close);
 grid.className='menuGrid';box.append(bar,grid);document.body.append(box);
 box.onclick=e=>{if(e.target===box)box.close()};
 box.fill=current=>{
  grid.replaceChildren();
  for(const it of items()){
   const b=document.createElement('button'),span=document.createElement('span'),strong=document.createElement('strong'),small=document.createElement('small'),art=document.createElement('i');
   b.type='button';b.dataset.model=it.key;
   art.innerHTML=glyph(it.key);
   strong.textContent=it.name;small.textContent=it.text||modes[it.key][0];span.append(strong,small);b.append(art,span);
   b.setAttribute('aria-pressed',String(it.key===current));b.onclick=()=>{box.close();if(it.key!==current)pick(it.key)};
   grid.append(b);
  }
 };
 box.show_=current=>{box.fill(current);box.showModal();box.querySelector('[aria-pressed=true]')?.focus()};
 return box;
};
SunIdentity.face=(b,key,name)=>{b.innerHTML=glyph(key)+'<span></span><em aria-hidden="true">▾</em>';b.children[1].textContent=name};
function build(s){
 const trigger=document.createElement('button');
 trigger.type='button';trigger.className='modeOpen';trigger.setAttribute('aria-haspopup','dialog');
 const family=document.querySelector('#tools [aria-current]')?.textContent.trim()||'SunMagic';
 const box=SunIdentity.chooser(tx("elige-modalidad",[family]),()=>[...s.options].map(o=>({key:o.value,name:o.text})),k=>{s.value=k;s.dispatchEvent(new Event('change',{bubbles:true}))});
 s.after(trigger);s.classList.add('enhanced');s.tabIndex=-1;s.setAttribute('aria-hidden','true');
 function sync(){const o=s.selectedOptions[0];if(!o||!modes[o.value])return;SunIdentity.face(trigger,o.value,o.text);trigger.setAttribute('aria-label',tx("modo",[o.text]))}
 s.addEventListener('change',()=>queueMicrotask(sync));s.syncMenu=sync;sync();
 trigger.onclick=e=>{e.preventDefault();box.show_(s.value)};
 const cleanup=new MutationObserver(()=>{if(!s.isConnected){box.remove();cleanup.disconnect()}});
 cleanup.observe(s.closest('h1')||s.parentNode,{childList:true,subtree:true});
}
function scan(){
 for(const s of document.querySelectorAll('select#variant:not(.enhanced),select#mode:not(.enhanced)'))
  if(s.options.length&&[...s.options].every(o=>modes[o.value]))build(s);
}
addEventListener('DOMContentLoaded',()=>{scan();new MutationObserver(scan).observe(document.body,{childList:true,subtree:true})});
})();
