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

  /* ---------- Backup / restauração do progresso ----------
     GitHub Pages é estático: a página não grava no repositório sem uma
     credencial. Por segurança, nunca pedimos token aqui. O progresso salva
     neste aparelho e pode ser baixado/restaurado como JSON. */
  var CHAVES_BACKUP=["sedu-banco-resp","sedu-dias-concluidos","sedu-flashcards-progresso",
    "sedu-pomodoro-sessoes","sedu-pomodoro-estado","sedu-prefs","sedu-sessao",
    "plano-sedu-horas","plano-sedu-prototipo","painel-sedu-trava"];
  function chavesProgresso(){
    var achadas={};
    CHAVES_BACKUP.forEach(function(k){achadas[k]=true});
    try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);
      if(k&&(/^(sedu-|plano-sedu-|painel-sedu-)/.test(k)))achadas[k]=true}}catch(e){}
    return Object.keys(achadas).sort();
  }
  function avisarProgresso(chave){
    window.dispatchEvent(new CustomEvent("sedu:progresso-atualizado",{detail:{chave:chave||""}}));
    if(window.BroadcastChannel){try{var bc=new BroadcastChannel("sedu-progresso");
      bc.postMessage({chave:chave||"",quando:Date.now()});bc.close()}catch(e){}}
  }
  window.addEventListener("storage",function(e){
    if(e.key==="sedu-prefs"){aplicarTema();rotuloTema()}
    if(!e.key||/^(sedu-|plano-sedu-|painel-sedu-)/.test(e.key))
      window.dispatchEvent(new CustomEvent("sedu:progresso-atualizado",{detail:{chave:e.key||""}}));
  });
  if(window.BroadcastChannel){try{var canal=new BroadcastChannel("sedu-progresso");
    canal.onmessage=function(e){window.dispatchEvent(new CustomEvent(
      "sedu:progresso-atualizado",{detail:e.data||{}}))}}catch(e){}}

  var dlg=document.createElement("dialog");
  dlg.className="sedu-backup"; dlg.id="sedu-backup-dialog";
  dlg.setAttribute("aria-labelledby","sedu-backup-titulo");
  dlg.innerHTML='<div class="box"><h2 id="sedu-backup-titulo">💾 Backup do seu progresso</h2>'
    +'<p>Respostas, anotações, flashcards, Pomodoro, plano e painel salvam '
    +'<strong>imediatamente neste aparelho</strong> e se atualizam entre abas abertas.</p>'
    +'<p>O GitHub Pages só publica arquivos: ele <strong>não grava de volta no Git</strong> '
    +'sem uma credencial. Para sua segurança, este site nunca pede token ou senha.</p>'
    +'<div class="acoes"><button type="button" id="sedu-backup-baixar">⬇ Baixar backup JSON</button>'
    +'<button type="button" class="alt" id="sedu-backup-importar">⬆ Importar / restaurar</button>'
    +'<input type="file" id="sedu-backup-arquivo" accept="application/json,.json" hidden></div>'
    +'<p>Para guardar no Git manualmente, baixe o JSON e envie o arquivo pelo GitHub '
    +'para um repositório <strong>privado</strong>. Depois, em outro aparelho, use '
    +'<strong>Importar / restaurar</strong> com esse mesmo arquivo.</p>'
    +'<p class="alerta">⚠️ Não suba o backup no repositório público <strong>estudos-sedu</strong>: '
    +'suas anotações e seu progresso ficariam visíveis para qualquer pessoa.</p>'
    +'<p class="status" id="sedu-backup-status" aria-live="polite"></p>'
    +'<div class="acoes"><button type="button" class="alt" id="sedu-backup-fechar">Fechar</button></div></div>';
  document.body.appendChild(dlg);
  var statusBackup=dlg.querySelector("#sedu-backup-status");
  document.getElementById("educa-backup").addEventListener("click",function(){
    statusBackup.textContent="";
    if(dlg.showModal)dlg.showModal(); else dlg.setAttribute("open","");
  });
  dlg.querySelector("#sedu-backup-fechar").addEventListener("click",function(){dlg.close()});
  dlg.querySelector("#sedu-backup-baixar").addEventListener("click",function(){
    var dados={};
    chavesProgresso().forEach(function(k){var v=localStorage.getItem(k);if(v!==null)dados[k]=v});
    var pacote={app:"estudos-sedu",tipo:"backup-progresso",versao:1,
      exportadoEm:new Date().toISOString(),origem:location.origin,dados:dados};
    var blob=new Blob([JSON.stringify(pacote,null,2)],{type:"application/json"});
    var a=document.createElement("a"),url=URL.createObjectURL(blob);
    var dia=new Date().toISOString().slice(0,10);
    a.href=url;a.download="sedu-backup-"+dia+".json";document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url)},1000);
    statusBackup.textContent="Backup baixado com "+Object.keys(dados).length+" conjunto(s) de dados.";
  });
  var arquivo=dlg.querySelector("#sedu-backup-arquivo");
  dlg.querySelector("#sedu-backup-importar").addEventListener("click",function(){arquivo.click()});
  arquivo.addEventListener("change",function(){
    var f=arquivo.files&&arquivo.files[0]; if(!f)return;
    f.text().then(function(texto){
      var pacote=JSON.parse(texto);
      if(!pacote||pacote.app!=="estudos-sedu"||!pacote.dados||typeof pacote.dados!=="object")
        throw new Error("formato");
      var entradas=Object.entries(pacote.dados).filter(function(par){
        return /^(sedu-|plano-sedu-|painel-sedu-)/.test(par[0])&&typeof par[1]==="string"});
      if(!entradas.length)throw new Error("vazio");
      if(!confirm("Restaurar "+entradas.length+" conjunto(s) deste backup? "+
        "Os dados atuais deste aparelho serão substituídos nesses itens."))return;
      entradas.forEach(function(par){localStorage.setItem(par[0],par[1])});
      aplicarTema();rotuloTema();avisarProgresso("");
      statusBackup.textContent="Backup restaurado. Atualizando a página…";
      setTimeout(function(){location.reload()},700);
    }).catch(function(){
      statusBackup.textContent="Não consegui restaurar: escolha um JSON baixado por este site.";
    }).finally(function(){arquivo.value=""});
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
  foot.innerHTML="Material original de estudo · questões estilo FCC · <a href=\""+base+"sessao.html\">sessão guiada</a> · <a href=\""+base+"painel.html\">painel</a> · progresso salvo neste aparelho, com backup JSON no botão 💾";
  document.body.appendChild(foot);
})();
