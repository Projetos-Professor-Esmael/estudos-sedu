/* Tema inicial do site SEDU — carregado no <head>, antes do CSS, para não
   piscar a cor errada ao navegar. Preferências ficam em sedu-prefs:
   temaFamilia (educa|sepia|azul|lavanda|contraste), tema (claro|escuro|auto)
   e fonteEscala (100|112|125). */
(function(){
  "use strict";
  var FAMILIAS=["educa","sepia","azul","lavanda","contraste"];
  var CORES={
    educa:{claro:"#0b7a43",escuro:"#0d1f14"},
    sepia:{claro:"#8a5a2b",escuro:"#21180f"},
    azul:{claro:"#256d8f",escuro:"#0d1b26"},
    lavanda:{claro:"#6d5aa8",escuro:"#191525"},
    contraste:{claro:"#005c36",escuro:"#101210"}
  };
  function prefs(){try{return JSON.parse(localStorage.getItem("sedu-prefs")||"{}")}catch(e){return{}}}
  function normalizar(p){
    p=p||{};
    return {
      familia:FAMILIAS.indexOf(p.temaFamilia)>-1?p.temaFamilia:"educa",
      modo:(p.tema==="claro"||p.tema==="escuro"||p.tema==="auto")?p.tema:"auto",
      fonte:([100,112,125].indexOf(+p.fonteEscala)>-1)?+p.fonteEscala:100
    };
  }
  function efetivo(modo){
    if(modo==="claro"||modo==="escuro")return modo;
    return (window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"escuro":"claro";
  }
  function aplicar(){
    var p=normalizar(prefs()), modo=efetivo(p.modo), raiz=document.documentElement;
    raiz.setAttribute("data-familia",p.familia);
    raiz.setAttribute("data-tema",modo);
    raiz.setAttribute("data-tema-modo",p.modo);
    raiz.setAttribute("data-fonte",String(p.fonte));
    raiz.style.colorScheme=modo==="escuro"?"dark":"light";
    var meta=document.querySelector('meta[name="theme-color"]');
    if(!meta&&document.head){meta=document.createElement("meta");meta.name="theme-color";document.head.appendChild(meta)}
    if(meta)meta.setAttribute("content",CORES[p.familia][modo]);
    return {familia:p.familia,modo:p.modo,efetivo:modo,fonte:p.fonte};
  }
  aplicar();
  if(window.matchMedia){
    var mq=matchMedia("(prefers-color-scheme: dark)");
    if(mq.addEventListener)mq.addEventListener("change",aplicar);
  }
  window.SEDUTema={FAMILIAS:FAMILIAS,CORES:CORES,normalizar:normalizar,aplicar:aplicar};
})();
