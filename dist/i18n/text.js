// Textos de SunRing. Este taller no se compila: cada zona es un archivo por idioma que se carga con la página.
(()=>{
 const words={},engraved={};
 const find=(list,key)=>{if(!list||!(key in list))throw Error("Falta el texto "+key);return list[key]};
 globalThis.SunText={
  add:list=>Object.assign(words,list),
  // Lo que se graba puede ir en otro idioma que la página: se cargan los dos.
  engraving(lang,list){engraved[lang]=list},
  // El navegador lee el archivo del idioma antes de seguir con la página.
  load(area){for(const lang of area==="grabado"?["es","en"]:[SunLang.lang])document.write('<script src="i18n/'+lang+'/'+area+'.js?v=0340"><\/script>')},
  // Rellena los elementos con data-tx (contenido) y data-tx-label, -title, -placeholder y -alt (atributos).
  fill(root=document){
   for(const e of root.querySelectorAll("[data-tx]"))e.innerHTML=tx(e.dataset.tx);
   for(const [name,at] of [["label","aria-label"],["title","title"],["placeholder","placeholder"],["alt","alt"]])
    for(const e of root.querySelectorAll("[data-tx-"+name+"]"))e.setAttribute(at,tx(e.getAttribute("data-tx-"+name)));
  }
 };
 // Texto por su clave. Los huecos {0}, {1}… se rellenan en orden.
 globalThis.tx=(key,values)=>{
  const text=find(words,key);
  return values?text.replace(/\{(\d+)\}/g,(_,i)=>values[i]):text;
 };
 // Texto en el idioma del grabado.
 globalThis.gx=key=>find(engraved[SunLang.engraving||SunLang.lang],key);
})();
