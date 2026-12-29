// Textos de SunRing. Este taller no se compila: cada zona es un archivo por idioma que se carga con la página.
(()=>{
 const words={};
 globalThis.SunText={
  add:list=>Object.assign(words,list),
  // El navegador lee el archivo del idioma antes de seguir con la página.
  load(area){document.write('<script src="i18n/'+SunLang.lang+'/'+area+'.js"><\/script>')},
  // Rellena los elementos con data-tx (contenido) y data-tx-label (nombre accesible).
  fill(root=document){
   for(const e of root.querySelectorAll("[data-tx]"))e.innerHTML=tx(e.dataset.tx);
   for(const e of root.querySelectorAll("[data-tx-label]"))e.setAttribute("aria-label",tx(e.dataset.txLabel));
  }
 };
 // Texto por su clave. Los huecos {0}, {1}… se rellenan en orden.
 globalThis.tx=(key,values)=>{
  if(!(key in words))throw Error("Falta el texto "+key);
  return values?words[key].replace(/\{(\d+)\}/g,(_,i)=>values[i]):words[key];
 };
})();
