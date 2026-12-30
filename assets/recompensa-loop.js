/* Loop de recompensa SEDU: 5 questões novas -> 10 min de jogo ou vídeo
   motivacional -> voltar para mais 5. Estado em sedu-recompensa-loop
   (localStorage, entra no backup JSON). Sem autoplay: o vídeo só carrega
   depois do clique e só toca quando o Esmael apertar o play do YouTube. */
(function(){
  "use strict";
  if(window.SEDURecompensa)return;
  var META=5, RECOMPENSA_MIN=10;
  var JOGO="https://projetos-professor-esmael.github.io/Oficina_3D/exemplos/metal-slug-inicio-terra.html";
  var VIDEOS=[
    {id:"u2378EPzfxE",rotulo:"🧠 Vencer a procrastinação",
     titulo:"Como vencer a procrastinação mesmo sem motivação para estudar?",
     nota:"5 passos práticos para concurseiros, de um aprovado em concursos policiais."},
    {id:"rbH4n4dTpZw",rotulo:"🏛️ Filósofos e o tempo",
     titulo:"Pare de adiar a sua vida! — Cortella, Clóvis e Karnal",
     nota:"Sêneca, o vício de adiar e metas pequenas e realistas."},
    {id:"wLHD6dbazr8",rotulo:"🏆 Constância de aprovado",
     titulo:"Estude comigo — trajetória de um concursado",
     nota:"826 dias de estudo e várias aprovações: constância acima de intensidade."}
  ];
  var script=document.currentScript;
  var base="";
  if(script&&script.src){
    var caminho=new URL(script.src,location.href).pathname;
    base=caminho.replace(/assets\/recompensa-loop\.js$/,"");
  }
  function ler(k,p){try{var v=JSON.parse(localStorage.getItem(k));return v==null?p:v}catch(e){return p}}
  function gravarEstado(){try{localStorage.setItem("sedu-recompensa-loop",JSON.stringify(estado))}catch(e){}
    window.dispatchEvent(new CustomEvent("sedu:progresso-atualizado",{detail:{chave:"sedu-recompensa-loop"}}));
    if(window.BroadcastChannel){try{var bc=new BroadcastChannel("sedu-progresso");
      bc.postMessage({chave:"sedu-recompensa-loop",quando:Date.now()});bc.close()}catch(e){}}}
  function idsRespondidas(){
    var ids={},banco=ler("sedu-banco-resp",{}),flash=ler("sedu-flashcards-progresso",{});
    Object.keys(banco).forEach(function(id){if(banco[id]&&banco[id].letra)ids[id]=true});
    Object.keys(flash).forEach(function(id){if(flash[id]&&flash[id].last)ids[id]=true});
    return Object.keys(ids);
  }
  var estado=ler("sedu-recompensa-loop",null);
  if(!estado||!estado.inicializado){
    /* Respostas antigas não disparam recompensa retroativa: a contagem
       começa do zero a partir da instalação do loop. */
    estado={inicializado:true,ativo:true,vistos:idsRespondidas(),progresso:[],
      pendente:false,ciclos:0,escolha:"",recompensaAte:0,videoIndice:0,
      adiadoAte:0,criadoEm:new Date().toISOString()};
    gravarEstado();
  }
  estado.vistos=estado.vistos||[];estado.progresso=estado.progresso||[];
  if(estado.ativo==null)estado.ativo=true;

  /* ---------- Interface ---------- */
  var pill=document.createElement("button");
  pill.type="button";pill.className="sedu-recompensa-pill no-print";
  pill.setAttribute("aria-haspopup","dialog");
  document.body.appendChild(pill);

  var dlg=document.createElement("dialog");
  dlg.className="sedu-recompensa no-print";dlg.id="sedu-recompensa-dialog";
  dlg.setAttribute("aria-labelledby","sedu-recompensa-titulo");
  document.body.appendChild(dlg);

  function fmtRestante(ms){
    var s=Math.max(0,Math.ceil(ms/1000));
    return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
  }
  function voltarUrl(){
    return location.origin+base+"banco-questoes/index.html?recompensa=voltar";
  }
  function jogoUrl(){
    return JOGO+"?v=58-20261229&recompensa=sedu&inicio="+Date.now()+
      "&voltar="+encodeURIComponent(voltarUrl());
  }
  function renderPill(){
    var n=Math.min(META,estado.progresso.length);
    if(!estado.ativo){pill.textContent="🎁 Loop pausado";pill.title="Recompensa a cada 5 questões (pausado). Toque para reativar."}
    else if(estado.pendente&&estado.recompensaAte>Date.now()){
      pill.textContent="🎮 Recompensa "+fmtRestante(estado.recompensaAte-Date.now());
      pill.title="Tempo de recompensa correndo. Toque para ver as opções.";
    }else if(estado.pendente){pill.textContent="🎁 Recompensa pronta!";
      pill.title="Você completou 5 questões. Toque para escolher jogo ou vídeo."}
    else{pill.textContent="🎁 "+n+"/"+META+" questões";
      pill.title="A cada 5 questões novas, 10 minutos de jogo ou vídeo motivacional."}
  }
  function fechar(){if(dlg.open)dlg.close();renderPill()}
  function abrir(html){
    dlg.innerHTML=html;
    if(!dlg.open){if(dlg.showModal)dlg.showModal();else dlg.setAttribute("open","")}
    var foco=dlg.querySelector("[data-foco]")||dlg.querySelector("button,a");
    if(foco)foco.focus();
  }
  function cabecalho(titulo,sub){
    return '<div class="box"><div class="cab"><div><h2 id="sedu-recompensa-titulo">'+titulo+'</h2>'
      +'<p>'+sub+'</p></div><button type="button" class="alt fechar" data-acao="fechar" aria-label="Fechar">✕</button></div>';
  }
  function mostrarRecompensa(){
    var video=VIDEOS[estado.videoIndice%VIDEOS.length];
    abrir(cabecalho("🎁 5 questões feitas. Recompensa liberada!",
      "Escolha 10 minutos de jogo na sua Oficina 3D ou um vídeo para manter o foco. Depois, o loop chama de volta para mais 5 questões.")
      +'<div class="opcoes">'
      +'<a class="opcao jogo" data-foco href="'+jogoUrl()+'" target="_blank" rel="noopener">'
      +'<strong>🎮 Jogar 10 minutos</strong><span>San Andreas — mundo aberto, na sua Oficina 3D. '
      +'Ao completar 10 minutos lá dentro, aparece o chamado para voltar.</span></a>'
      +'<button type="button" class="opcao video" data-acao="video">'
      +'<strong>▶️ Vídeo motivacional</strong><span>'+video.rotulo+' — '+video.titulo+'</span></button>'
      +'</div>'
      +'<div class="acoes"><button type="button" data-acao="continuar">📝 Continuar estudando agora</button>'
      +'<button type="button" class="alt" data-acao="depois">Depois (lembrar em 2 min)</button>'
      +'<button type="button" class="alt" data-acao="pausar">Pausar o loop</button></div>'
      +'<p class="dica">Ciclos completos neste aparelho: '+estado.ciclos+'. O contador usa questões novas do banco e flashcards avaliados; trocar a alternativa da mesma questão não conta de novo.</p></div>');
    ligarAcoes();
  }
  function mostrarVideo(){
    var video=VIDEOS[estado.videoIndice%VIDEOS.length];
    estado.videoIndice=(estado.videoIndice+1)%VIDEOS.length;
    iniciarRecompensa("video");
    abrir(cabecalho("▶️ "+video.titulo,video.nota+" O vídeo não toca sozinho: aperte o play quando quiser. Seu tempo de recompensa é de 10 minutos.")
      +'<div class="video-wrap"><iframe title="'+video.titulo.replace(/"/g,"")+'" '
      +'src="https://www.youtube-nocookie.com/embed/'+video.id+'?rel=0" '
      +'allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>'
      +'<p class="status" data-restante role="status" aria-live="polite"></p>'
      +'<div class="acoes"><a class="botao" href="https://www.youtube.com/watch?v='+video.id+'" target="_blank" rel="noopener">Abrir no YouTube</a>'
      +'<button type="button" data-acao="voltar">📝 Voltar para mais 5 questões</button></div></div>');
    ligarAcoes();atualizarRestante();
  }
  function mostrarRetorno(){
    abrir(cabecalho("⏰ Recompensa cumprida. Hora de voltar!",
      "O loop é simples: mais 5 questões novas liberam outros 10 minutos. Comece pela primeira, sem negociar com o dia.")
      +'<div class="acoes"><a class="botao" data-foco href="'+base+'banco-questoes/index.html">📝 Fazer mais 5 questões</a>'
      +'<button type="button" class="alt" data-acao="fechar">Fechar</button></div></div>');
    ligarAcoes();
  }
  function mostrarStatus(){
    var n=Math.min(META,estado.progresso.length);
    abrir(cabecalho("🎁 Loop estudo ↔ recompensa",
      estado.ativo
        ? "Você está em "+n+" de "+META+" questões novas neste ciclo. Ao completar, aparece aqui no centro: 10 minutos de jogo na Oficina 3D ou vídeo motivacional, e depois o chamado para mais 5."
        : "O loop está pausado. Reative quando quiser voltar ao ciclo de 5 questões → 10 minutos de recompensa.")
      +'<div class="barra" aria-hidden="true"><i style="width:'+(n/META*100)+'%"></i></div>'
      +'<div class="acoes">'
      +(estado.ativo
        ? '<button type="button" data-acao="pausar">Pausar o loop</button>'
        : '<button type="button" data-foco data-acao="reativar">Reativar o loop</button>')
      +'<button type="button" class="alt" data-acao="fechar">Fechar</button></div></div>');
    ligarAcoes();
  }
  function iniciarRecompensa(escolha){
    estado.escolha=escolha;
    estado.recompensaAte=Date.now()+RECOMPENSA_MIN*60*1000;
    gravarEstado();renderPill();
  }
  function concluirCiclo(){
    /* Questões extras respondidas durante a recompensa já contam para
       o próximo ciclo, em vez de se perderem. */
    estado.progresso=estado.progresso.slice(META);
    estado.pendente=estado.progresso.length>=META;estado.escolha="";
    estado.recompensaAte=0;estado.adiadoAte=0;estado.ciclos=(estado.ciclos||0)+1;
    gravarEstado();renderPill();
  }
  function ligarAcoes(){
    dlg.querySelectorAll("[data-acao]").forEach(function(el){
      el.addEventListener("click",function(){
        var acao=el.dataset.acao;
        if(acao==="fechar")fechar();
        else if(acao==="video")mostrarVideo();
        else if(acao==="continuar"||acao==="voltar"){concluirCiclo();fechar();
          if(acao==="voltar"&&location.pathname.indexOf("banco-questoes")===-1)
            location.href=base+"banco-questoes/index.html";}
        else if(acao==="depois"){estado.adiadoAte=Date.now()+2*60*1000;gravarEstado();fechar()}
        else if(acao==="pausar"){estado.ativo=false;gravarEstado();fechar()}
        else if(acao==="reativar"){estado.ativo=true;estado.vistos=idsRespondidas();
          estado.progresso=[];estado.pendente=false;gravarEstado();fechar()}
      });
    });
    var linkJogo=dlg.querySelector("a.opcao.jogo");
    if(linkJogo)linkJogo.addEventListener("click",function(){
      iniciarRecompensa("jogo");
      /* Mantém o overlay aberto nesta aba com a contagem; o jogo também
         avisa por dentro ao completar os 10 minutos. */
      setTimeout(function(){
        abrir(cabecalho("🎮 Recompensa em andamento",
          "O jogo abriu em outra aba. Quando os 10 minutos acabarem, ele mesmo chama você de volta — e esta tela também.")
          +'<p class="status" data-restante role="status" aria-live="polite"></p>'
          +'<div class="acoes"><button type="button" data-acao="voltar">📝 Voltar para mais 5 questões</button>'
          +'<button type="button" class="alt" data-acao="fechar">Fechar e continuar jogando</button></div></div>');
        ligarAcoes();atualizarRestante();
      },300);
    });
  }
  function atualizarRestante(){
    var el=dlg.querySelector("[data-restante]");
    if(el&&estado.recompensaAte>Date.now())
      el.textContent="⏳ Restam "+fmtRestante(estado.recompensaAte-Date.now())+" de recompensa.";
  }

  /* ---------- Contagem ---------- */
  function verificar(motivo){
    estado=ler("sedu-recompensa-loop",estado);
    estado.vistos=estado.vistos||[];estado.progresso=estado.progresso||[];
    if(estado.ativo){
      var vistos={},mudou=false;
      estado.vistos.forEach(function(id){vistos[id]=true});
      idsRespondidas().forEach(function(id){
        if(!vistos[id]){vistos[id]=true;estado.vistos.push(id);
          if(estado.progresso.indexOf(id)===-1)estado.progresso.push(id);
          mudou=true}
      });
      if(estado.progresso.length>=META&&!estado.pendente){
        estado.pendente=true;mudou=true;
      }
      if(mudou)gravarEstado();
      if(estado.pendente&&!estado.recompensaAte&&Date.now()>=(estado.adiadoAte||0)&&!dlg.open)
        mostrarRecompensa();
    }
    if(estado.pendente&&estado.recompensaAte&&Date.now()>=estado.recompensaAte){
      estado.recompensaAte=0;concluirCiclo();mostrarRetorno();
    }
    atualizarRestante();renderPill();
  }
  pill.addEventListener("click",function(){
    if(estado.pendente&&!estado.recompensaAte)mostrarRecompensa();
    else mostrarStatus();
  });
  window.addEventListener("sedu:progresso-atualizado",function(e){
    if(!e.detail||e.detail.chave!=="sedu-recompensa-loop")verificar("evento");
  });
  window.addEventListener("storage",function(e){
    if(!e.key||e.key==="sedu-banco-resp"||e.key==="sedu-flashcards-progresso"||e.key==="sedu-recompensa-loop")
      verificar("storage");
  });
  if(window.BroadcastChannel){try{var canal=new BroadcastChannel("sedu-progresso");
    canal.onmessage=function(e){if(!e.data||e.data.chave!=="sedu-recompensa-loop")verificar("canal")}}catch(e){}}
  document.addEventListener("visibilitychange",function(){if(!document.hidden)verificar("visivel")});
  setInterval(function(){verificar("timer")},2000);

  /* Retorno vindo do jogo (?recompensa=voltar): fecha o ciclo e chama
     para as próximas 5, sem disparar a recompensa de novo. */
  var params=new URLSearchParams(location.search);
  if(params.get("recompensa")==="voltar"){
    if(estado.pendente||estado.recompensaAte)concluirCiclo();
    try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}
    setTimeout(mostrarRetorno,400);
  }
  renderPill();verificar("inicio");
  window.SEDURecompensa={estado:function(){return estado},verificar:verificar,
    mostrar:mostrarRecompensa,META:META,RECOMPENSA_MIN:RECOMPENSA_MIN,VIDEOS:VIDEOS};
})();
