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
      notif:!!p.pomoNotif, bpm:(p.pomoBpm==null?60:+p.pomoBpm)||0}}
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

  /* ---------- Áudio: alarme + batida BPM ---------- */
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
    if(p.som){tom(880,.35,.18,0);tom(880,.35,.18,.45);tom(1174,.6,.18,.9)}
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
    if(p.som&&audioCtx&&audioCtx.state==="running")tom(520,.09,.035,0);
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
  var overlay=null,expandido=false;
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
    document.body.appendChild(overlay);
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
    });
    overlay.addEventListener("change",function(ev){
      var c=ev.target.closest("[data-pomo-pref]");if(!c)return;
      var campo=c.dataset.pomoPref;
      if(campo==="bpm")salvarPrefs({pomoBpm:+c.value});
      else if(campo==="som")salvarPrefs({pomoSom:c.checked});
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
    var e=estado(),p=prefs(),base=baseAtual();
    if(!e){
      document.title=tituloOriginal;
      overlay.innerHTML='<button type="button" class="pomo-mini" data-pomo="iniciar" '+
        'title="Começar bloco de foco de '+p.focoMin+' min — continua contando em qualquer página">'+
        '<span aria-hidden="true">🍅</span> Focar '+p.focoMin+' min</button>';
      atualizarBatida();return;
    }
    var rest=restante(e),pct=e.duracao?Math.min(100,Math.round((e.duracao-rest)/e.duracao*100)):100;
    var rotulo=e.concluido?"Concluído":(e.fase==="foco"?"Foco":"Pausa");
    document.title=(e.concluido?"🎉 ":fmt(rest)+" · ")+rotulo+" SEDU";
    var html='<div class="pomo-pill'+(e.rodando?" rodando":"")+(e.fase==="pausa"?" pausa":"")+'">'+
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
    atualizarBatida();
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
    fmt:fmt,prefs:prefs,salvarPrefs:salvarPrefs,onChange:onChange,sincronizar:sincronizar};

  function comecar(){sincronizar();render();emitir()}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",comecar);
  else comecar();
})();
