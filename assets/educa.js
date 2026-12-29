/* Navegação global do site SEDU. Uso: <script src="assets/educa.js" data-base="" defer></script>
   Em subpastas: data-base="../" (dia-XX, banco-questoes, simulados).
   Também aplica o tema salvo (sedu-prefs) em todas as páginas. */
(function(){
  var s=document.currentScript, base=(s&&s.dataset.base)||"";
  var path=location.pathname;

  /* Tema claro/escuro/auto salvo neste aparelho (personalização) */
  function prefs(){try{return JSON.parse(localStorage.getItem("sedu-prefs")||"{}")}catch(e){return{}}}
  function temaEfetivo(){var t=prefs().tema;
    if(t==="claro"||t==="escuro")return t;
    return (window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"escuro":"claro"}
  function aplicarTema(){document.documentElement.setAttribute("data-tema",temaEfetivo())}
  aplicarTema();
  if(window.matchMedia){var mq=matchMedia("(prefers-color-scheme: dark)");
    if(mq.addEventListener)mq.addEventListener("change",aplicarTema)}

  var links=[
    ["▶ Sessão","sessao.html"],["Início","index.html"],["Planejador","plano.html"],["Painel","painel.html"],
    ["Banco","banco-questoes/index.html"],["Flashcards","flashcards.html"],["Pomodoro","pomodoro.html"]
  ];
  function current(href){
    if(href==="index.html") return /(^|\/)(index\.html)?$/.test(path)&&path.indexOf("banco-questoes")===-1;
    return path.indexOf(href.replace("index.html",""))>-1 && path.endsWith(href.split("/").pop());
  }
  var nav=document.createElement("nav");
  nav.className="educa-nav"; nav.setAttribute("aria-label","Navegação principal");
  nav.innerHTML='<a class="educa-skip" href="#conteudo">Pular para o conteúdo</a><div class="wrap">'
    +'<a class="educa-logo" href="'+base+'index.html"><span class="mark" aria-hidden="true">🎓</span>'
    +'<span>SEDU-ES<small>Professor B · Matemática</small></span></a>'
    +'<div class="educa-links">'+links.map(function(l){
        return '<a href="'+base+l[1]+'"'+(current(l[1])?' aria-current="page"':'')+'>'+l[0]+'</a>';
      }).join("")
    +'<button type="button" class="educa-tema" id="educa-tema" aria-label="Alternar tema claro e escuro"></button>'
    +'</div></div>';
  document.body.prepend(nav);
  var btn=document.getElementById("educa-tema");
  function rotuloTema(){btn.textContent=temaEfetivo()==="escuro"?"☀️":"🌙";
    btn.title=temaEfetivo()==="escuro"?"Tema claro":"Tema escuro"}
  rotuloTema();
  btn.addEventListener("click",function(){
    var p=prefs(); p.tema=temaEfetivo()==="escuro"?"claro":"escuro";
    try{localStorage.setItem("sedu-prefs",JSON.stringify(p))}catch(e){}
    aplicarTema(); rotuloTema();
    if(window.SEDU&&SEDU.aplicarTema)SEDU.aplicarTema();
  });
  var main=document.querySelector("main")||document.body;
  if(!main.id) main.id="conteudo";
  /* Pomodoro global: overlay persistente em todas as páginas */
  if(!window.PomoGlobal){
    var pg=document.createElement("script");
    pg.src=base+"assets/pomodoro-global.js";
    document.body.appendChild(pg);
  }
  var foot=document.createElement("footer");
  foot.className="educa-footer";
  foot.innerHTML="Material original de estudo · questões estilo FCC · <a href=\""+base+"sessao.html\">sessão guiada</a> · <a href=\""+base+"index.html\">voltar ao início</a>";
  document.body.appendChild(foot);
})();
