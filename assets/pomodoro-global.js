/* Pomodoro Global SEDU — um timer só para o site inteiro.
   Estado em localStorage (sedu-pomodoro-estado) com timestamp de fim:
   navegar, imprimir ou fechar e reabrir NÃO zera a contagem.
   Mini overlay no canto em todas as páginas (via educa.js), alarme no fim
   (som + vibração + notificação opcional), batida BPM suave configurável
   para perceber o tempo correndo e título da aba com o restante.
   Páginas novas: basta incluir assets/educa.js (ele carrega este arquivo).
   Nunca renomear as chaves sedu-*. */
(function(){
  "use strict";
  if(window.PomoGlobal)return;
  var K_ESTADO="sedu-pomodoro-estado",K_PREFS="sedu-prefs",K_SESSOES="sedu-pomodoro-sessoes";
  var tituloOriginal=document.title;
  var ouvintes=[];
  var audioCtx=null,bpmTimer=null,ultimaBatida=0;

  function ler(k,p){try{var v=JSON.parse(localStorage.getItem(k));return v==null?p:v}catch(e){return p}}
  function gravar(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function hoje(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}

  /* Preferências (mesma chave sedu-prefs da personalização) */
  function prefs(){var p=ler(K_PREFS,{});
    return{focoMin:p.focoMin||25,
      som:p.pomoSom!==false, vibrar:p.pomoVibrar!==false,
      notif:!!p.pomoNotif, bpm:(p.pomoBpm==null?60:+p.pomoBpm)||0,
      volume:(p.pomoVolume==null?80:Math.min(100,Math.max(0,+p.pomoVolume))),
      escala:Math.min(1.6,Math.max(.75,+p.pomoEscala||1)),
      pos:(p.pomoPos&&isFinite(p.pomoPos.x)&&isFinite(p.pomoPos.y))?p.pomoPos:null}}
  function salvarPrefs(patch){var p=ler(K_PREFS,{});for(var k in patch)p[k]=patch[k];
    gravar(K_PREFS,p);atualizarBatida();render();return prefs()}

  /* Estado do timer */
  function estado(){return ler(K_ESTADO,null)}
  function salvar(e){e.atualizadoEm=Date.now();gravar(K_ESTADO,e);emitir();render();return e}
  function restante(e){if(!e)return 0;
    if(e.rodando&&e.fimEm)return Math.max(0,Math.round((e.fimEm-Date.now())/1000));
    return Math.max(0,e.restantePausado||0)}
  function fmt(s){s=Math.max(0,Math.ceil(s));
    return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}

  function novoId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
  function iniciar(opcoes){
    opcoes=opcoes||{};var p=prefs();
    var foco=Math.max(1,opcoes.focoMin||p.focoMin),pausa=Math.max(1,opcoes.pausaMin||5);
    var ciclos=Math.max(1,opcoes.ciclos||1);
    destravarAudio();
    return salvar({fase:"foco",ciclo:1,totalCiclos:ciclos,focoMin:foco,pausaMin:pausa,
      duracao:foco*60,fimEm:Date.now()+foco*60000,restantePausado:null,rodando:true,
      faseId:novoId(),origem:opcoes.origem||"overlay",concluido:false,mensagem:""});
  }
  function pausar(){var e=estado();if(!e||!e.rodando)return e;
    e.restantePausado=restante(e);e.fimEm=null;e.rodando=false;return salvar(e)}
  function retomar(){var e=estado();if(!e||e.rodando||e.concluido)return e;
    destravarAudio();
    e.fimEm=Date.now()+(e.restantePausado||0)*1000;e.restantePausado=null;e.rodando=true;
    return salvar(e)}
  function alternar(){var e=estado();
    if(!e||e.concluido)return iniciar({});
    return e.rodando?pausar():retomar()}
  function zerar(){try{localStorage.removeItem(K_ESTADO)}catch(err){}
    emitir();render();return null}
  function pular(){var e=estado();if(!e||e.concluido)return e;
    return avancarFase(e,true)}

  function registrarBloco(minutos){
    var s=ler(K_SESSOES,[]);
    s.push({date:hoje(),minutes:minutos,at:new Date().toISOString()});
    gravar(K_SESSOES,s);
  }
  /* Avança foco->pausa->foco... registrando o bloco uma única vez por fase.
     silencioso=true quando a fase venceu com o site fechado (sem alarme). */
  function avancarFase(e,silencioso){
    var agora=Date.now();
    if(e.fase==="foco"){
      if(e.registradoFaseId!==e.faseId){registrarBloco(e.focoMin);e.registradoFaseId=e.faseId}
      if(e.ciclo>=e.totalCiclos){
        e.concluido=true;e.rodando=false;e.fimEm=null;e.restantePausado=0;
        e.mensagem="🎉 Ciclos concluídos. Registre o placar e descanse.";
        salvar(e);if(!silencioso)alarme("Foco concluído 🎉","Bloco de "+e.focoMin+" min registrado na meta de hoje.");
        return e;
      }
      e.fase="pausa";e.duracao=e.pausaMin*60;
      e.mensagem="Bloco feito ✅ Pausa de verdade: levante, água, longe da tela.";
    }else{
      e.ciclo++;e.fase="foco";e.duracao=e.focoMin*60;
      e.mensagem="Pausa acabou. Próximo bloco, sem negociar.";
    }
    e.faseId=novoId();
    /* Se venceu há muito tempo (site fechado), a próxima fase conta a partir
       do vencimento original — o relógio não espera ninguém. */
    var base=(e.fimEm&&e.fimEm<agora)?e.fimEm:agora;
    e.fimEm=base+e.duracao*1000;e.restantePausado=null;e.rodando=true;
    salvar(e);
    if(!silencioso)alarme(e.fase==="pausa"?"Hora da pausa ☕":"Volta ao foco 🎯",e.mensagem);
    return e;
  }
  /* Processa fases vencidas (inclusive com o site fechado) */
  function sincronizar(){
    var e=estado(),guard=0;
    while(e&&e.rodando&&e.fimEm&&e.fimEm<=Date.now()&&guard++<24){
      var atraso=Date.now()-e.fimEm;
      e=avancarFase(e,atraso>15000);
      if(e.concluido)break;
    }
    return e;
  }

  /* ---------- Áudio real (Pixabay) + batida BPM ----------
     Fonte: "coin", de chieuk, baixado pelo botão oficial do Pixabay em
     2026-12-23 (https://pixabay.com/sound-effects/film-special-effects-coin-257878/),
     licença Pixabay. Alarme = sino completo normalizado; batida = início
     curto do mesmo sino. Créditos em CREDITOS-SONS.md. Embutido em base64
     porque a ferramenta de publicação só aceita arquivos de texto. */
  var SONS={
    alarme:"data:audio/mpeg;base64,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qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+1LEoYPAAAGkAAAAIAAANIAAAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7UsShg8AAAaQAAAAgAAA0gAAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq",
    batida:"data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYzLjE2LjEwMAAAAAAAAAAAAAAA//tAxAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYzLjI0AAAAAAAAAAAAAAAAJAQUAAAAAAAABGLW1k+xAAAAAAD/+zDEAAIFBHSNIIBK4JWbFagAinQAIAqumD/6o26Nz6E0O/91Duwo7BABhjqOZQCKBDP4ndBDxPW9Yf8MAGHGGkBJP/IEeMADcYxvBYJL//9mPNgiBKBf6Axz6vw+frD/UZVAACthAAMAAM/wAgOHxo4bpoE0aXSd3fpEDkf///TRpISdyTkaMnf0bno0fTI0b396ZOgd0kiRASL/+zLEHIAM7SC6woEwCQ+k3RwxDsh/o0SIk6B3/50V8UfngEAAf//FYrP86fPAX+KxXwIPc6KwBgWf5w8Kzh7kgoJBHfyQSScOv6f2aWRKXwIR11NFDi+IbkIf/vQAHim4GLiIX/mm7uZoiI+5/4Qv/c0SIUV3vXd3OPFiF8c/9wN8v8GL1AzVoAqKgqMYWQRJoAwDA8KaGR0xgHAy//syxAqAB50i+yCEVcEmJBwAgxT5C2Qy/9DAMYDIxBhH+RmSYIpjAMHxL5iEdhEGRGSYDI0K0+L5DX9DD7XFzIKRtCQDOV57z+wCoBbxQCqt9CaCQN/6AEYJHCQBOUpUNM/zKYwSfwi8IgC3QrejoVlLQzmZDAE6KUoScoAt0K3mdrfDweFKCD4/gPBGfwYCA4EAgI0EBAXMYxjP/v/7MsQLAwkpJMAhHTsBHSPSBDGaeQIIC/zmFQufKhCWGpYoNi/GoqFym+b803hENuXlBrjYBw2G2UGw2GxfjX5Utxt8RQAQ1IBPsaiYxBqVICcvDOrbU1lQ1Z///8/pNSX/9vgpSjOusYy1DQyNfJofSjVQYkEKjUTyxwGWCo0nWi6IMUvOcWpI2yJS8sjguiAAAa7i+zmaQzJR6Dz/+zDEBoDGpBoOr/7BIPMEiFH+7QTeQZ9WMBnMhRABs++FeaYaUbGtY+AJ+GJgafWPtsmg6ouBkzg12DKd2SaEAAwpM2kNsKi0zJC3kYxhgVSNGZSdjWZTfgw7cCeNFPBhjk7NXs1FUxAMeZ/PcvUMlxzPQBhr4pMKXwgAAZwSvWGOZxhp6/U0SbSb6zH1av6RlW6dccBe4JGZ+l3/+zLEEQPINCIOr/uqIAKAQAAQAARByl+d4bwolEmkXOTJtMhX2cMM8BqYljGeGZ8STKV0EJVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV"
  };
  var audios={};
  function tocarSom(nome,fator,atrasoMs){
    var p=prefs();if(!p.som||p.volume<=0)return false;
    try{
      if(!audios[nome]){audios[nome]=new Audio(SONS[nome]);audios[nome].preload="auto"}
      var a=audios[nome].cloneNode();
      a.volume=Math.min(1,(p.volume/100)*(fator||1));
      var tocar=function(){var pr=a.play();if(pr&&pr.catch)pr.catch(function(){})};
      if(atrasoMs)setTimeout(tocar,atrasoMs);else tocar();
      return true;
    }catch(err){return false}
  }
  function testarSom(){destravarAudio();tocarSom("batida",.8,0);tocarSom("alarme",1,350)}
  function destravarAudio(){
    try{
      if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();
      if(audioCtx.state==="suspended")audioCtx.resume();
    }catch(err){}
  }
  /* Navegador só libera som após gesto: qualquer toque/clique destrava */
  ["pointerdown","keydown","touchstart"].forEach(function(ev){
    document.addEventListener(ev,function(){if(estado()&&estado().rodando)destravarAudio()},{passive:true});
  });
  function tom(freq,dur,gain,quando){
    if(!audioCtx)return;
    try{var o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime+(quando||0);
      o.type="sine";o.frequency.value=freq;
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(gain,t+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
      o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+dur+0.05);
    }catch(err){}
  }
  function alarme(titulo,corpo){
    var p=prefs();
    destravarAudio();
    if(p.som&&!tocarSom("alarme",1,0)){tom(880,.35,.18,0);tom(880,.35,.18,.45);tom(1174,.6,.18,.9)}
    else if(p.som)tocarSom("alarme",.9,1500);
    if(p.vibrar&&navigator.vibrate)navigator.vibrate([250,120,250,120,400]);
    if(p.notif&&"Notification"in window&&Notification.permission==="granted"){
      try{new Notification(titulo,{body:corpo,tag:"sedu-pomodoro"})}catch(err){}
    }
    if(overlay){overlay.classList.add("pomo-alarme");
      setTimeout(function(){overlay.classList.remove("pomo-alarme")},4000)}
  }
  /* Batida suave (percepção do tempo): som baixinho + pulso visual no overlay */
  function batida(){
    var p=prefs(),e=estado();
    if(!e||!e.rodando||!p.bpm)return;
    if(p.som&&!tocarSom("batida",.55,0)&&audioCtx&&audioCtx.state==="running")tom(520,.09,.035,0);
    var dot=document.getElementById("pomo-dot");
    if(dot){dot.classList.remove("pulsa");void dot.offsetWidth;dot.classList.add("pulsa")}
  }
  function atualizarBatida(){
    if(bpmTimer){clearInterval(bpmTimer);bpmTimer=null}
    var p=prefs(),e=estado();
    if(e&&e.rodando&&p.bpm>0){
      bpmTimer=setInterval(batida,Math.round(60000/p.bpm));
    }
  }

  /* ---------- Overlay no canto (todas as páginas) ---------- */
  var overlay=null,expandido=false,arrastando=null;
  function aplicarLayout(){
    if(!overlay)return;var p=prefs();
    overlay.style.setProperty("--pomo-escala",p.escala);
    if(p.pos){
      var w=overlay.offsetWidth||300,h=overlay.offsetHeight||60;
      var x=Math.min(Math.max(6,p.pos.x),Math.max(6,innerWidth-w-6));
      var y=Math.min(Math.max(6,p.pos.y),Math.max(6,innerHeight-h-6));
      overlay.style.left=x+"px";overlay.style.top=y+"px";
      overlay.style.right="auto";overlay.style.bottom="auto";
    }else{
      overlay.style.left="auto";overlay.style.top="auto";
      overlay.style.right="";overlay.style.bottom="";
    }
  }
  function salvarLayout(){if(!overlay)return;var r=overlay.getBoundingClientRect();
    salvarPrefs({pomoPos:{x:Math.round(r.left),y:Math.round(r.top)}})}
  function ligarArrasto(){
    overlay.addEventListener("pointerdown",function(ev){
      var alvo=ev.target.closest("[data-pomo-arrastar]");if(!alvo)return;
      if(ev.target.closest("button,select,input,a"))return;
      var r=overlay.getBoundingClientRect();
      arrastando={dx:ev.clientX-r.left,dy:ev.clientY-r.top,moved:false};
      overlay.classList.add("arrastando");
      try{alvo.setPointerCapture(ev.pointerId)}catch(e){}
      ev.preventDefault();
    });
    overlay.addEventListener("pointermove",function(ev){
      if(!arrastando)return;
      var w=overlay.offsetWidth,h=overlay.offsetHeight;
      var x=Math.min(Math.max(6,ev.clientX-arrastando.dx),Math.max(6,innerWidth-w-6));
      var y=Math.min(Math.max(6,ev.clientY-arrastando.dy),Math.max(6,innerHeight-h-6));
      overlay.style.left=x+"px";overlay.style.top=y+"px";
      overlay.style.right="auto";overlay.style.bottom="auto";arrastando.moved=true;
    });
    function fim(){if(!arrastando)return;var m=arrastando.moved;arrastando=null;
      overlay.classList.remove("arrastando");if(m)salvarLayout()}
    overlay.addEventListener("pointerup",fim);
    overlay.addEventListener("pointercancel",fim);
    overlay.addEventListener("keydown",function(ev){
      if(!ev.target.closest("[data-pomo-arrastar]"))return;
      var passo=ev.shiftKey?24:8,r=overlay.getBoundingClientRect(),x=r.left,y=r.top;
      if(ev.key==="ArrowLeft")x-=passo;else if(ev.key==="ArrowRight")x+=passo;
      else if(ev.key==="ArrowUp")y-=passo;else if(ev.key==="ArrowDown")y+=passo;
      else if(ev.key==="+"||ev.key==="="){salvarPrefs({pomoEscala:Math.min(1.6,prefs().escala+.1)});return}
      else if(ev.key==="-"){salvarPrefs({pomoEscala:Math.max(.75,prefs().escala-.1)});return}
      else return;
      ev.preventDefault();
      overlay.style.left=Math.min(Math.max(6,x),Math.max(6,innerWidth-r.width-6))+"px";
      overlay.style.top=Math.min(Math.max(6,y),Math.max(6,innerHeight-r.height-6))+"px";
      overlay.style.right="auto";overlay.style.bottom="auto";salvarLayout();
    });
    addEventListener("resize",aplicarLayout);
  }
  function baseAtual(){
    var s=document.querySelector('script[src*="educa.js"]');
    if(s&&s.dataset&&s.dataset.base!=null)return s.dataset.base;
    return /\/(dia-\d+|banco-questoes|simulados)\//.test(location.pathname)?"../":"";
  }
  function montarOverlay(){
    if(overlay||!document.body)return;
    overlay=document.createElement("div");
    overlay.className="pomo-overlay no-print";overlay.id="pomo-overlay";
    overlay.setAttribute("role","region");overlay.setAttribute("aria-label","Pomodoro global");
    document.body.appendChild(overlay);ligarArrasto();
    overlay.addEventListener("click",function(ev){
      var b=ev.target.closest("[data-pomo]");if(!b)return;
      var acao=b.dataset.pomo;
      if(acao==="alternar")alternar();
      else if(acao==="zerar")zerar();
      else if(acao==="pular")pular();
      else if(acao==="expandir"){expandido=!expandido;render()}
      else if(acao==="preset"){var v=b.dataset.valor.split("/");
        iniciar({focoMin:+v[0],pausaMin:+v[1],ciclos:2,origem:"overlay"})}
      else if(acao==="iniciar")iniciar({origem:"overlay"});
      else if(acao==="maior")salvarPrefs({pomoEscala:Math.min(1.6,Math.round((prefs().escala+.1)*10)/10)});
      else if(acao==="menor")salvarPrefs({pomoEscala:Math.max(.75,Math.round((prefs().escala-.1)*10)/10)});
      else if(acao==="posicao-padrao")salvarPrefs({pomoPos:null,pomoEscala:1});
      else if(acao==="testar-som")testarSom();
    });
    overlay.addEventListener("change",function(ev){
      var c=ev.target.closest("[data-pomo-pref]");if(!c)return;
      var campo=c.dataset.pomoPref;
      if(campo==="bpm")salvarPrefs({pomoBpm:+c.value});
      else if(campo==="som")salvarPrefs({pomoSom:c.checked});
      else if(campo==="volume")salvarPrefs({pomoVolume:+c.value});
      else if(campo==="vibrar")salvarPrefs({pomoVibrar:c.checked});
      else if(campo==="notif"){
        if(c.checked&&"Notification"in window&&Notification.permission==="default"){
          Notification.requestPermission().then(function(r){
            salvarPrefs({pomoNotif:r==="granted"})});
        }else salvarPrefs({pomoNotif:c.checked&&"Notification"in window&&Notification.permission==="granted"});
      }
    });
  }
  function render(){
    montarOverlay();if(!overlay)return;
    if(arrastando)return;
    var e=estado(),p=prefs(),base=baseAtual();
    if(!e){
      document.title=tituloOriginal;
      overlay.innerHTML='<span class="pomo-alca" data-pomo-arrastar tabindex="0" role="button" '+
        'aria-label="Arrastar Pomodoro. Setas movem, mais e menos mudam o tamanho" title="Arraste para mover">⠿</span>'+
        '<button type="button" class="pomo-mini" data-pomo="iniciar" '+
        'title="Começar bloco de foco de '+p.focoMin+' min — continua contando em qualquer página">'+
        '<span aria-hidden="true">🍅</span> Focar '+p.focoMin+' min</button>';
      aplicarLayout();atualizarBatida();return;
    }
    var rest=restante(e),pct=e.duracao?Math.min(100,Math.round((e.duracao-rest)/e.duracao*100)):100;
    var rotulo=e.concluido?"Concluído":(e.fase==="foco"?"Foco":"Pausa");
    document.title=(e.concluido?"🎉 ":fmt(rest)+" · ")+rotulo+" SEDU";
    var html='<div class="pomo-pill'+(e.rodando?" rodando":"")+(e.fase==="pausa"?" pausa":"")+'" data-pomo-arrastar title="Arraste para mover o Pomodoro">'+
      '<span class="pomo-alca" data-pomo-arrastar tabindex="0" role="button" '+
        'aria-label="Arrastar Pomodoro. Setas movem, mais e menos mudam o tamanho">⠿</span>'+
      '<span class="pomo-dot" id="pomo-dot" aria-hidden="true"></span>'+
      '<span class="pomo-tempo" aria-live="off">'+fmt(rest)+'</span>'+
      '<span class="pomo-rotulo">'+(e.concluido?"🎉 feito":rotulo+" "+e.ciclo+"/"+e.totalCiclos+(e.rodando?"":" · pausado"))+'</span>'+
      (e.concluido?"":'<button type="button" data-pomo="alternar" aria-label="'+(e.rodando?"Pausar":"Retomar")+'">'+(e.rodando?"⏸":"▶")+'</button>')+
      '<button type="button" data-pomo="expandir" aria-expanded="'+expandido+'" aria-label="Opções do Pomodoro">'+(expandido?"▾":"▴")+'</button>'+
      '</div>'+
      '<div class="pomo-barra" aria-hidden="true"><span style="width:'+pct+'%"></span></div>';
    if(expandido){
      html+='<div class="pomo-painel">'+
        (e.mensagem?'<p class="pomo-msg">'+e.mensagem+'</p>':"")+
        '<p class="pomo-acoes">'+
          (e.concluido
            ?'<button type="button" data-pomo="iniciar">▶ Novo bloco</button>'
            :'<button type="button" data-pomo="alternar">'+(e.rodando?"⏸ Pausar":"▶ Retomar")+'</button>'+
             '<button type="button" class="alt" data-pomo="pular">⏭ Pular fase</button>')+
          '<button type="button" class="alt" data-pomo="zerar">↺ Zerar</button></p>'+
        '<p class="pomo-presets">Novo: '+
          '<button type="button" class="alt" data-pomo="preset" data-valor="25/5">25/5</button>'+
          '<button type="button" class="alt" data-pomo="preset" data-valor="50/10">50/10</button>'+
          '<button type="button" class="alt" data-pomo="preset" data-valor="15/3">15/3</button></p>'+
        '<label class="pomo-campo">Batida (percepção do tempo) '+
          '<select data-pomo-pref="bpm" aria-label="Batidas por minuto">'+
          [0,40,60,80,100].map(function(b){
            return '<option value="'+b+'"'+(p.bpm===b?" selected":"")+'>'+(b===0?"mudo":b+" bpm")+'</option>'}).join("")+
          '</select></label>'+
        '<p class="pomo-acoes"><span>Tamanho:</span>'+
          '<button type="button" class="alt" data-pomo="menor" aria-label="Diminuir Pomodoro">−</button>'+
          '<strong>'+Math.round(p.escala*100)+'%</strong>'+
          '<button type="button" class="alt" data-pomo="maior" aria-label="Aumentar Pomodoro">+</button>'+
          '<button type="button" class="alt" data-pomo="posicao-padrao">Posição padrão</button></p>'+
        '<label class="pomo-campo">Volume <input type="range" min="0" max="100" step="5" value="'+p.volume+'" '+
          'data-pomo-pref="volume" aria-label="Volume do Pomodoro"> <strong>'+p.volume+'%</strong></label>'+
        '<p class="pomo-acoes"><button type="button" class="alt" data-pomo="testar-som">🔊 Testar som</button>'+
          '<span>arraste pelo ⠿ para mover</span></p>'+
        '<p class="pomo-toggles">'+
          '<label><input type="checkbox" data-pomo-pref="som"'+(p.som?" checked":"")+'> som</label>'+
          '<label><input type="checkbox" data-pomo-pref="vibrar"'+(p.vibrar?" checked":"")+'> vibração</label>'+
          '<label><input type="checkbox" data-pomo-pref="notif"'+(p.notif?" checked":"")+'> notificação</label></p>'+
        '<p class="pomo-link"><a href="'+base+'pomodoro.html">Pomodoro completo →</a> '+
        '<span>continua contando ao navegar e imprimir</span></p>'+
        '</div>';
    }
    /* Não recriar o painel a cada segundo se o usuário está mexendo nele */
    var focado=overlay.contains(document.activeElement)&&
      /SELECT|INPUT/.test(document.activeElement.tagName||"");
    if(!(expandido&&focado))overlay.innerHTML=html;
    else{
      var t=overlay.querySelector(".pomo-tempo");if(t)t.textContent=fmt(rest);
      var bar=overlay.querySelector(".pomo-barra span");if(bar)bar.style.width=pct+"%";
    }
    aplicarLayout();atualizarBatida();
  }

  function emitir(){var e=estado(),r=restante(e);
    ouvintes.forEach(function(fn){try{fn(e,r)}catch(err){}})}
  function onChange(fn){ouvintes.push(fn);fn(estado(),restante(estado()))}

  /* Relógio: 1x/s confere o timestamp (não depende de decremento) */
  setInterval(function(){
    var e=estado();if(!e)return;
    if(e.rodando)sincronizar();
    render();emitir();
  },1000);
  /* Outra aba mexeu no timer: sincroniza aqui também */
  window.addEventListener("storage",function(ev){
    if(ev.key===K_ESTADO||ev.key===K_PREFS){sincronizar();render();emitir()}
  });
  document.addEventListener("visibilitychange",function(){
    if(!document.hidden){sincronizar();render();emitir()}
  });

  window.PomoGlobal={iniciar:iniciar,pausar:pausar,retomar:retomar,alternar:alternar,
    zerar:zerar,pular:pular,estado:estado,restante:function(){return restante(estado())},
    fmt:fmt,prefs:prefs,salvarPrefs:salvarPrefs,onChange:onChange,sincronizar:sincronizar,
    testarSom:testarSom};

  function comecar(){sincronizar();render();emitir()}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",comecar);
  else comecar();
})();
