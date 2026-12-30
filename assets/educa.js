/* Navegação global do site SEDU. Uso: <script src="assets/educa.js" data-base="" defer></script>
   Em subpastas: data-base="../" (dia-XX, banco-questoes, simulados).
   Também aplica o tema salvo (sedu-prefs) em todas as páginas. */
(function(){
  var s=document.currentScript, base=(s&&s.dataset.base)||"";
  var path=location.pathname;

  /* Temas pares claro/escuro para visão cansada. Preferências em sedu-prefs:
     temaFamilia + tema (claro|escuro|auto) + fonteEscala. assets/tema.js
     aplica no <head>; aqui fica o seletor global de todas as páginas. */
  var TEMAS=[
    {id:"educa",nome:"Educa verde",desc:"Verde familiar, fundo suave",claro:["#f3f7f1","#0b7a43","#17301f"],escuro:["#0d1f14","#2fa866","#e8f3ec"]},
    {id:"sepia",nome:"Sépia papel",desc:"Quente, menos luz azul",claro:["#f6ecd9","#8a5a2b","#3b2d1e"],escuro:["#21180f","#c68b45","#f3e6cf"]},
    {id:"azul",nome:"Azul calmo",desc:"Frio e descansado",claro:["#eef4f8","#256d8f","#18303f"],escuro:["#0d1b26","#4da3c7","#e2f0f7"]},
    {id:"lavanda",nome:"Lavanda",desc:"Roxo suave para a noite",claro:["#f3f0fa","#6d5aa8","#2f2947"],escuro:["#191525","#9a86d6","#eee9fb"]},
    {id:"contraste",nome:"Alto contraste suave",desc:"Texto firme, sem brilho forte",claro:["#f7f7f2","#005c36","#111111"],escuro:["#101210","#55d68b","#f7f7f2"]}
  ];
  function prefs(){try{return JSON.parse(localStorage.getItem("sedu-prefs")||"{}")}catch(e){return{}}}
  function temaPrefs(){
    if(window.SEDUTema)return SEDUTema.normalizar(prefs());
    var p=prefs();return {familia:"educa",modo:p.tema||"auto",fonte:100};
  }
  function temaEfetivo(){var modo=temaPrefs().modo;
    if(modo==="claro"||modo==="escuro")return modo;
    return (window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"escuro":"claro"}
  function aplicarTema(){
    if(window.SEDUTema)SEDUTema.aplicar();
    else document.documentElement.setAttribute("data-tema",temaEfetivo());
    if(window.SEDU&&SEDU.aplicarTema&&!window.SEDUTema)SEDU.aplicarTema();
  }
  function salvarTema(patch){
    var p=prefs();for(var k in patch)p[k]=patch[k];
    try{localStorage.setItem("sedu-prefs",JSON.stringify(p))}catch(e){}
    aplicarTema();rotuloTema();renderTemaUI();
    window.dispatchEvent(new CustomEvent("sedu:progresso-atualizado",{detail:{chave:"sedu-prefs"}}));
    if(window.BroadcastChannel){try{var bc=new BroadcastChannel("sedu-progresso");
      bc.postMessage({chave:"sedu-prefs",quando:Date.now()});bc.close()}catch(e){}}
  }
  aplicarTema();
  if(window.matchMedia){var mq=matchMedia("(prefers-color-scheme: dark)");
    if(mq.addEventListener)mq.addEventListener("change",function(){aplicarTema();rotuloTema();renderTemaUI()})}

  var links=[
    ["🎯 Hoje","index.html#hoje-sem-procrastinar"],["▶ Sessão","sessao.html"],["Início","index.html"],["Planejador","plano.html"],["Painel","painel.html"],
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
    +'<button type="button" class="educa-tema" id="educa-temas" aria-haspopup="dialog" aria-label="Escolher tema e tamanho da fonte" title="Temas para descansar a vista">🎨</button>'
    +'<button type="button" class="educa-tema" id="educa-tema" aria-label="Alternar tema claro e escuro"></button>'
    +'<button type="button" class="educa-backup-btn" id="educa-backup" aria-haspopup="dialog" title="Backup do progresso">💾</button>'
    +'</div></div>';
  document.body.prepend(nav);
  var btn=document.getElementById("educa-tema");
  function rotuloTema(){if(!btn)return;btn.textContent=temaEfetivo()==="escuro"?"☀️":"🌙";
    btn.title=temaEfetivo()==="escuro"?"Usar versão clara deste tema":"Usar versão escura deste tema";
    btn.setAttribute("aria-label",btn.title)}
  rotuloTema();
  btn.addEventListener("click",function(){
    salvarTema({tema:temaEfetivo()==="escuro"?"claro":"escuro"});
  });

  /* Seletor de temas: cada família tem versão clara e escura própria. */
  var temaDlg=document.createElement("dialog");
  temaDlg.className="sedu-temas";temaDlg.id="sedu-temas-dialog";
  temaDlg.setAttribute("aria-labelledby","sedu-temas-titulo");
  temaDlg.innerHTML='<div class="box"><div class="cab"><div><h2 id="sedu-temas-titulo">🎨 Temas para descansar a vista</h2>'
    +'<p>Cada tema tem versão clara e escura. Fundos sem branco puro, contraste legível e escolha salva neste aparelho para o site inteiro.</p></div>'
    +'<button type="button" class="alt fechar" id="sedu-temas-fechar" aria-label="Fechar seletor de temas">✕</button></div>'
    +'<div class="familias" role="group" aria-label="Família de cores">'
    +TEMAS.map(function(tema){
      return '<button type="button" class="familia" data-familia="'+tema.id+'" aria-pressed="false">'
        +'<span class="previa" aria-hidden="true">'
        +'<span style="background:'+tema.claro[0]+';color:'+tema.claro[2]+'"><i style="background:'+tema.claro[1]+'"></i>Aa</span>'
        +'<span style="background:'+tema.escuro[0]+';color:'+tema.escuro[2]+'"><i style="background:'+tema.escuro[1]+'"></i>Aa</span></span>'
        +'<strong>'+tema.nome+'</strong><small>'+tema.desc+'</small></button>';
    }).join("")
    +'</div><h3>Versão</h3><div class="segmentado" role="group" aria-label="Versão clara, escura ou automática">'
    +'<button type="button" data-modo="claro">☀️ Clara</button>'
    +'<button type="button" data-modo="escuro">🌙 Escura</button>'
    +'<button type="button" data-modo="auto">📱 Auto do aparelho</button></div>'
    +'<h3>Tamanho da fonte</h3><div class="segmentado" role="group" aria-label="Tamanho da fonte">'
    +'<button type="button" data-fonte="100">Normal</button>'
    +'<button type="button" data-fonte="112">Grande · 112%</button>'
    +'<button type="button" data-fonte="125">Extra · 125%</button></div>'
    +'<p class="dica">Para leitura longa, experimente <strong>Sépia papel escuro</strong> à noite e <strong>Alto contraste suave</strong> quando a vista estiver cansada. A impressão continua clara em A4.</p>'
    +'<p class="status" id="sedu-temas-status" role="status" aria-live="polite"></p></div>';
  document.body.appendChild(temaDlg);
  function renderTemaUI(){
    if(!temaDlg)return;
    var p=temaPrefs(),nome=(TEMAS.filter(function(x){return x.id===p.familia})[0]||TEMAS[0]).nome;
    temaDlg.querySelectorAll("[data-familia]").forEach(function(b){
      b.setAttribute("aria-pressed",String(b.dataset.familia===p.familia))});
    temaDlg.querySelectorAll("[data-modo]").forEach(function(b){
      b.setAttribute("aria-pressed",String(b.dataset.modo===p.modo))});
    temaDlg.querySelectorAll("[data-fonte]").forEach(function(b){
      b.setAttribute("aria-pressed",String(+b.dataset.fonte===p.fonte))});
    var st=temaDlg.querySelector("#sedu-temas-status");
    if(st)st.textContent="Agora: "+nome+" · "+(p.modo==="auto"?"auto ("+temaEfetivo()+")":p.modo)+" · fonte "+p.fonte+"%.";
  }
  renderTemaUI();
  document.getElementById("educa-temas").addEventListener("click",function(){
    renderTemaUI();
    if(temaDlg.showModal)temaDlg.showModal();else temaDlg.setAttribute("open","");
  });
  temaDlg.querySelector("#sedu-temas-fechar").addEventListener("click",function(){temaDlg.close()});
  temaDlg.querySelectorAll("[data-familia]").forEach(function(b){
    b.addEventListener("click",function(){salvarTema({temaFamilia:b.dataset.familia})})});
  temaDlg.querySelectorAll("[data-modo]").forEach(function(b){
    b.addEventListener("click",function(){salvarTema({tema:b.dataset.modo})})});
  temaDlg.querySelectorAll("[data-fonte]").forEach(function(b){
    b.addEventListener("click",function(){salvarTema({fonteEscala:+b.dataset.fonte})})});

  /* ---------- Backup / restauração do progresso ----------
     GitHub Pages é estático: a página não grava no repositório sem uma
     credencial. Por segurança, nunca pedimos token aqui. O progresso salva
     neste aparelho e pode ser baixado/restaurado como JSON. */
  var CHAVES_BACKUP=["sedu-banco-resp","sedu-dias-concluidos","sedu-flashcards-progresso",
    "sedu-pomodoro-sessoes","sedu-pomodoro-estado","sedu-prefs","sedu-sessao",
    "plano-sedu-horas","plano-sedu-prototipo","painel-sedu-trava","sedu-foco","sedu-recompensa-loop"];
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
    if(e.key==="sedu-prefs"){aplicarTema();rotuloTema();renderTemaUI()}
    if(!e.key||/^(sedu-|plano-sedu-|painel-sedu-)/.test(e.key))
      window.dispatchEvent(new CustomEvent("sedu:progresso-atualizado",{detail:{chave:e.key||""}}));
  });
  if(window.BroadcastChannel){try{var canal=new BroadcastChannel("sedu-progresso");
    canal.onmessage=function(e){
      if(e.data&&e.data.chave==="sedu-prefs"){aplicarTema();rotuloTema();renderTemaUI()}
      window.dispatchEvent(new CustomEvent("sedu:progresso-atualizado",{detail:e.data||{}}))}}catch(e){}}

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
      aplicarTema();rotuloTema();renderTemaUI();avisarProgresso("");
      statusBackup.textContent="Backup restaurado. Atualizando a página…";
      setTimeout(function(){location.reload()},700);
    }).catch(function(){
      statusBackup.textContent="Não consegui restaurar: escolha um JSON baixado por este site.";
    }).finally(function(){arquivo.value=""});
  });
  var main=document.querySelector("main")||document.body;
  if(!main.id) main.id="conteudo";
  /* Pomodoro global + anti-procrastinação em todas as páginas.
     Ordem: core (se a página ainda não carregou) -> Pomodoro -> foco. */
  function carregar(src,pronto){
    var el=document.createElement("script");el.src=base+src;
    el.onload=pronto||function(){};document.body.appendChild(el);
  }
  function carregarFoco(){
    if(!window.SEDUFocoUI)carregar("assets/anti-procrastinacao.js?v=20261230-recompensa58");
    if(!window.SEDURecompensa)carregar("assets/recompensa-loop.js?v=20261230-recompensa58");
  }
  function carregarPomo(){
    if(window.PomoGlobal)carregarFoco();
    else carregar("assets/pomodoro-global.js?v=20261230-recompensa58",carregarFoco);
  }
  if(window.SEDU&&window.SEDU.foco)carregarPomo();
  else carregar("assets/sedu-core.js?v=20261230-recompensa58",carregarPomo);
  var foot=document.createElement("footer");
  foot.className="educa-footer";
  foot.innerHTML="Material original de estudo · questões estilo FCC · <a href=\""+base+"sessao.html\">sessão guiada</a> · <a href=\""+base+"painel.html\">painel</a> · progresso salvo neste aparelho, com backup JSON no botão 💾";
  document.body.appendChild(foot);
})();
