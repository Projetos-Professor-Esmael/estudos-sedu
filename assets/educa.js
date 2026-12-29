/* Navegação global do site SEDU. Uso: <script src="assets/educa.js" data-base="" defer></script>
   Em subpastas: data-base="../" (dia-XX, banco-questoes, simulados). */
(function(){
  var s=document.currentScript, base=(s&&s.dataset.base)||"";
  var path=location.pathname;
  var links=[
    ["Início","index.html"],["Planejador","plano.html"],["Painel","painel.html"],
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
      }).join("")+'</div></div>';
  document.body.prepend(nav);
  var main=document.querySelector("main")||document.body;
  if(!main.id) main.id="conteudo";
  var foot=document.createElement("footer");
  foot.className="educa-footer";
  foot.innerHTML="Material original de estudo · questões estilo FCC · <a href=\""+base+"index.html\">voltar ao início</a>";
  document.body.appendChild(foot);
})();
