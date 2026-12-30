/* Pacote anti-procrastinação SEDU — compromisso do dia, começar em
   2 minutos, sequência gentil/calendário, distrações, plano se-então,
   recompensa, lembrete local e relatório semanal.
   Dados em sedu-foco (localStorage + backup JSON). Sem culpa/ranking. */
(function(){
  "use strict";
  if(window.SEDUFocoUI)return;
  window.SEDUFocoUI=true;

  var TIPOS={
    celular:"📱 Celular / redes",cansaco:"😴 Cansaço / sono",
    preocupacao:"🧠 Preocupação",interrupcao:"🚪 Interrupção",
    dificuldade:"🧩 Dificuldade / medo de errar",outro:"Outro"
  };
  var MOTIVOS={
    cansaco:"Cansaço",imprevisto:"Imprevisto",celular:"Celular",
    dificuldade:"Achei difícil",outro:"Outro"
  };

  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
    return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function base(){
    var s=document.querySelector('script[src*="educa.js"]');
    if(s&&s.dataset&&s.dataset.base!=null)return s.dataset.base;
    return /\/(dia-\d+|banco-questoes|simulados)\//.test(location.pathname)?"../":"";
  }
  function fmtData(iso){var p=String(iso).split("-");return p[2]+"/"+p[1]}
  function statusTexto(c){
    if(!c)return "Ainda sem compromisso para hoje. Uma promessa pequena e concreta já muda o dia.";
    if(c.status==="concluido")return "🏁 Compromisso de hoje concluído. Registre a recompensa e descanse sem culpa.";
    if(c.status==="iniciado")return "▶ Você já começou. Agora é só continuar o próximo passo pequeno.";
    if(c.status==="adiado")return "↪ Adiado sem culpa para "+esc(c.horario||"")+
      ". Recomeçar pequeno conta igual.";
    return "🎯 Compromisso marcado para "+esc(c.horario||"06:30")+
      ". Quando chegar a hora, não negocie com a vontade: comece pelos 2 minutos.";
  }
  function calendarioHTML(semanas){
    var dias=SEDU.foco.calendario(semanas||4);
    var cab=["S","T","Q","Q","S","S","D"].map(function(x){
      return '<span class="foco-cal-cab" aria-hidden="true">'+x+"</span>"}).join("");
    return '<div class="foco-cal" role="list" aria-label="Calendário das últimas '+(semanas||4)+' semanas">'+cab+
      dias.map(function(d){
        var classe=d.ativo?"ativo":d.descanso?"descanso":d.futuro?"futuro":"sem";
        var rotulo=fmtData(d.data)+(d.hoje?" (hoje)":"")+
          (d.ativo?": estudou"+(d.minutos?", "+d.minutos+" min de foco":"")+
            (d.questoes?", "+d.questoes+" questões":"")
          :d.descanso?": domingo, descanso":d.futuro?": futuro":": sem registro");
        return '<span role="listitem" tabindex="0" class="foco-dia '+classe+(d.hoje?" hoje":"")+
          '" title="'+esc(rotulo)+'" aria-label="'+esc(rotulo)+'">'+
          (d.ativo?"✓":d.descanso?"·":d.dia)+"</span>";
      }).join("")+"</div>"+
      '<p class="foco-legenda">✓ estudou · domingo é descanso · dia sem marca é só informação, não culpa.</p>';
  }
  function sequenciaHTML(){
    var seq=SEDU.foco.sequenciaGentil();
    return '<div class="foco-seq"><strong>'+seq+"</strong><span>"+
      (seq===1?"dia de sequência gentil":"dias de sequência gentil")+
      "<small>Domingo não quebra. Recomeçar hoje também conta.</small></span></div>";
  }
  function recompensaHTML(){
    var f=SEDU.foco.dados(),desbloqueada=SEDU.foco.recompensaDesbloqueada();
    var resgatada=!!f.recompensa.resgatadas[SEDU.hoje()];
    return '<div class="foco-sub"><h3>🎁 Recompensa de conclusão</h3>'+
      '<label>Depois de fechar o compromisso, eu vou…'+
      '<input data-foco-recompensa type="text" value="'+esc(f.recompensa.texto)+
      '" placeholder="Ex.: café tranquilo, música, caminhada curta"></label>'+
      '<p>'+(resgatada?"✅ Recompensa resgatada hoje. Aproveite sem culpa."
        :desbloqueada?"🔓 Desbloqueada: você cumpriu o combinado de hoje."
        :"🔒 Desbloqueia ao concluir o compromisso, a sessão ou os minutos combinados.")+"</p>"+
      '<button type="button" class="alt" data-foco-acao="resgatar" '+
      (desbloqueada&&!resgatada?"":"disabled")+">Resgatar recompensa</button></div>";
  }
  function planoHTML(){
    var p=SEDU.foco.dados().planoSeEntao;
    return '<div class="foco-sub"><h3>🧭 Plano se-então</h3>'+
      '<p class="foco-dica">Decida antes da distração aparecer. Frase curta funciona melhor.</p>'+
      '<div class="foco-form">'+
      '<label>Se…<input data-foco-se type="text" value="'+esc(p.se)+
      '" placeholder="der vontade de pegar o celular"></label>'+
      '<label>Então eu…<input data-foco-entao type="text" value="'+esc(p.entao)+
      '" placeholder="deixo longe e faço 2 minutos de questões"></label></div>'+
      '<div class="foco-acoes"><button type="button" class="alt" data-foco-acao="salvar-plano">Salvar plano</button>'+
      '<button type="button" class="alt" data-foco-template="celular">Celular</button>'+
      '<button type="button" class="alt" data-foco-template="cansaco">Cansaço</button>'+
      '<button type="button" class="alt" data-foco-template="dificuldade">Dificuldade</button></div></div>';
  }
  function distracaoHTML(){
    var f=SEDU.foco.dados(),hoje=f.distracoes.filter(function(x){return x.data===SEDU.hoje()});
    return '<div class="foco-sub"><h3>🪤 Registrar distração / adiamento</h3>'+
      '<p class="foco-dica">Nomear o desvio tira força dele. Hoje: <strong>'+hoje.length+
      '</strong> registro(s).</p><div class="foco-form">'+
      '<label>O que me tirou do foco?<select data-foco-distracao-tipo>'+
      Object.keys(TIPOS).map(function(k){return '<option value="'+k+'">'+TIPOS[k]+"</option>"}).join("")+
      '</select></label>'+
      '<label>Nota rápida (opcional)<input data-foco-distracao-nota type="text" '+
      'placeholder="Ex.: abri rede social sem perceber"></label>'+
      '<label>Meu retorno<select data-foco-distracao-retorno>'+
      '<option value="voltar-2min">Voltar por 2 minutos</option>'+
      '<option value="agua">Levantar, água e voltar</option>'+
      '<option value="anotar">Anotar a preocupação e voltar</option>'+
      '<option value="encerrar">Encerrar por hoje, sem culpa</option></select></label></div>'+
      '<div class="foco-acoes"><button type="button" class="alt" data-foco-acao="registrar-distracao">'+
      "Registrar e voltar</button></div>"+
      (hoje.length?'<ul class="foco-lista">'+hoje.slice(-3).reverse().map(function(x){
        return "<li>"+esc(TIPOS[x.tipo]||x.tipo)+(x.nota?" — "+esc(x.nota):"")+"</li>"}).join("")+"</ul>":"")+
      "</div>";
  }
  function lembreteHTML(){
    var l=SEDU.foco.dados().lembrete;
    var permissao=("Notification" in window)?Notification.permission:"unsupported";
    return '<div class="foco-sub"><h3>🔔 Lembrete local opcional</h3>'+
      '<label class="foco-check"><input type="checkbox" data-foco-lembrete-ativo '+
      (l.ativo?"checked":"")+"> Avisar neste aparelho no horário combinado</label>"+
      '<label>Horário do aviso<input type="time" data-foco-lembrete-horario value="'+
      esc(l.horario||"06:25")+'"></label>'+
      '<p class="foco-dica">Funciona com o site aberto em alguma aba'+
      (permissao==="granted"?" e usa notificação do navegador."
       :permissao==="denied"?". A notificação está bloqueada no navegador; mostro aviso na página."
       :". Ao ativar, o navegador pode pedir permissão de notificação.")+"</p></div>";
  }
  function compromissoHTML(compacto){
    var c=SEDU.foco.compromissoHoje()||{};
    var horario=c.horario||"06:30";
    var acao=c.acao||"Abrir a sessão guiada e responder as questões do dia";
    var minutos=c.minutos||25;
    return '<div class="foco-cab"><div><span class="foco-kicker">🎯 Hoje sem procrastinar</span>'+
      "<h2>Compromisso do dia</h2><p>"+statusTexto(SEDU.foco.compromissoHoje())+"</p></div>"+
      sequenciaHTML()+"</div>"+
      '<div class="foco-form foco-compromisso">'+
      '<label>Horário<input type="time" data-foco-horario value="'+esc(horario)+'"></label>'+
      '<label class="foco-largo">Ação concreta<input type="text" data-foco-acao-texto value="'+
      esc(acao)+'" placeholder="Ex.: sessão guiada do próximo dia"></label>'+
      '<label>Minutos<select data-foco-minutos>'+
      [2,15,25,50,60].map(function(m){return '<option value="'+m+'"'+
        (+minutos===m?" selected":"")+">"+m+" min</option>"}).join("")+"</select></label></div>"+
      '<div class="foco-acoes foco-principais">'+
      '<button type="button" data-foco-acao="comecar-2">▶ Começar só 2 minutos</button>'+
      '<button type="button" class="alt" data-foco-acao="salvar-compromisso">Assumir compromisso</button>'+
      '<button type="button" class="alt" data-foco-acao="concluir">🏁 Concluir hoje</button>'+
      '<a class="foco-link" href="'+base()+'sessao.html">Sessão guiada →</a></div>'+
      '<p class="foco-status" data-foco-status role="status" aria-live="polite"></p>'+
      '<details class="foco-adiar"><summary>Preciso adiar — sem culpa</summary>'+
      '<div class="foco-form"><label>Motivo<select data-foco-adiar-motivo>'+
      Object.keys(MOTIVOS).map(function(k){return '<option value="'+k+'">'+MOTIVOS[k]+"</option>"}).join("")+
      '</select></label><label>Novo horário<input type="time" data-foco-adiar-horario value="'+
      esc(horario)+'"></label></div>'+
      '<button type="button" class="alt" data-foco-acao="adiar">Adiar e reduzir o passo</button>'+
      "<p class=\"foco-dica\">Adiar com novo horário é diferente de abandonar. Se o dia estiver pesado, troque para 2 minutos.</p></details>"+
      (compacto?"":'<div class="foco-grade">'+planoHTML()+distracaoHTML()+recompensaHTML()+lembreteHTML()+"</div>"+
      '<div class="foco-sub"><h3>📅 Calendário da constância</h3>'+calendarioHTML(4)+"</div>");
  }
  function relatorioHTML(){
    var r=SEDU.foco.relatorioSemanal();
    var principal=r.principalDistracao?(TIPOS[r.principalDistracao]||r.principalDistracao):"—";
    return '<div class="foco-cab"><div><span class="foco-kicker">🧭 Anti-procrastinação</span>'+
      "<h2>Relatório semanal de constância</h2><p>Semana de "+fmtData(r.inicio)+" a "+fmtData(r.fim)+
      ". Sem ranking e sem culpa: só o que ajuda a ajustar a próxima semana.</p></div>"+sequenciaHTML()+"</div>"+
      '<div class="foco-metricas">'+
      metrica(r.diasAtivos+"/"+r.metaDias,"dias ativos (seg–sáb)")+
      metrica(r.minutos+" min","foco registrado")+
      metrica(r.questoes,"questões respondidas")+
      metrica(r.cumpridos+"/"+r.compromissos,"compromissos cumpridos")+
      metrica(r.inicios2,"inícios de 2 minutos")+
      metrica(r.distracoes,"distrações registradas")+
      metrica(r.adiamentos,"adiamentos com novo horário")+
      metrica(r.recompensas,"recompensas resgatadas")+"</div>"+
      '<div class="foco-grade"><div class="foco-sub"><h3>📅 Últimas 4 semanas</h3>'+calendarioHTML(4)+"</div>"+
      '<div class="foco-sub"><h3>🔎 Leitura da semana</h3>'+
      "<p><strong>Principal distração:</strong> "+esc(principal)+"</p>"+
      "<p><strong>Ajuste sugerido:</strong> "+esc(r.ajuste)+"</p>"+
      "<p class=\"foco-dica\">O objetivo não é nunca falhar. É voltar rápido, com um passo pequeno o bastante para caber num dia ruim.</p>"+
      '<div class="foco-acoes"><a class="foco-link" href="'+base()+'index.html#hoje-sem-procrastinar">Compromisso de hoje →</a>'+
      '<a class="foco-link" href="'+base()+'sessao.html">Sessão guiada →</a></div></div></div>';
  }
  function metrica(num,rot){return '<div class="foco-metrica"><strong>'+esc(num)+"</strong><span>"+esc(rot)+"</span></div>"}
  function sessaoHTML(){
    var c=SEDU.foco.compromissoHoje(),f=SEDU.foco.dados();
    return '<div class="foco-cab"><div><span class="foco-kicker">🎯 Antes de começar</span>'+
      "<h2>Compromisso e primeiro passo</h2><p>"+statusTexto(c)+"</p></div>"+sequenciaHTML()+"</div>"+
      (c?'<p class="foco-resumo"><strong>'+esc(c.horario||"")+"</strong> · "+esc(c.acao||"")+
        " · "+esc(c.minutos||25)+" min</p>":"")+
      '<p class="foco-resumo"><strong>Plano se-então:</strong> Se '+esc(f.planoSeEntao.se)+
      ", então eu "+esc(f.planoSeEntao.entao)+".</p>"+
      '<div class="foco-acoes"><button type="button" data-foco-acao="comecar-2">▶ Começar só 2 minutos</button>'+
      '<a class="foco-link" href="'+base()+'index.html#hoje-sem-procrastinar">Editar compromisso →</a></div>'+
      '<p class="foco-status" data-foco-status role="status" aria-live="polite"></p>'+
      recompensaHTML();
  }

  function renderTodos(){
    document.querySelectorAll("[data-foco]").forEach(function(el){
      var tipo=el.dataset.foco;
      /* Não apagar o que a pessoa está digitando num campo do card. */
      if(el.contains(document.activeElement)&&/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName||""))return;
      el.innerHTML=tipo==="relatorio"?relatorioHTML():
        tipo==="sessao"?sessaoHTML():compromissoHTML(tipo==="compacto");
    });
  }
  function status(el,msg){
    var raiz=el.closest("[data-foco]")||document;
    var s=raiz.querySelector("[data-foco-status]")||document.querySelector("[data-foco-status]");
    if(s)s.textContent=msg;
    toast(msg);
  }
  function valor(raiz,seletor){var e=raiz.querySelector(seletor);return e?e.value:""}
  function comecar2(botao){
    SEDU.foco.registrarInicio2();
    function ligar(){
      if(!window.PomoGlobal){status(botao,"Registrei o início. Abra o Pomodoro para contar os 2 minutos.");return}
      var e=PomoGlobal.estado();
      var msg;
      if(e&&e.rodando&&!e.concluido){
        msg="Você já está em um bloco de foco. Continue só até o próximo passo pequeno.";
      }else{
        PomoGlobal.iniciar({focoMin:2,pausaMin:1,ciclos:1,origem:"inicio-2min"});
        msg="▶ 2 minutos contando. Abra o material e responda a primeira questão. Depois, pode parar ou continuar.";
      }
      renderTodos();status(botao,msg);
    }
    if(window.PomoGlobal)ligar();
    else{
      var s=document.createElement("script");
      s.src=base()+"assets/pomodoro-global.js?v=20261230-recompensa58";
      s.onload=ligar;document.body.appendChild(s);
    }
  }
  var TEMPLATES={
    celular:{se:"der vontade de pegar o celular",entao:"deixo o celular longe e faço só 2 minutos de questões"},
    cansaco:{se:"o sono bater estudando",entao:"levanto, bebo água e respondo 3 questões em pé"},
    dificuldade:{se:"travar numa questão difícil",entao:"marco, pulo para a próxima e volto no gabarito"}
  };
  document.addEventListener("click",function(ev){
    var template=ev.target.closest("[data-foco-template]");
    if(template){
      var raizT=template.closest("[data-foco]"),t=TEMPLATES[template.dataset.focoTemplate];
      if(raizT&&t){
        raizT.querySelector("[data-foco-se]").value=t.se;
        raizT.querySelector("[data-foco-entao]").value=t.entao;
        SEDU.foco.salvarPlanoSeEntao(t.se,t.entao);status(template,"Plano se-então salvo.");
      }
      return;
    }
    var b=ev.target.closest("[data-foco-acao]");if(!b)return;
    var raiz=b.closest("[data-foco]")||document,acao=b.dataset.focoAcao;
    if(acao==="comecar-2")comecar2(b);
    else if(acao==="salvar-compromisso"){
      SEDU.foco.salvarCompromisso({
        horario:valor(raiz,"[data-foco-horario]")||"06:30",
        acao:valor(raiz,"[data-foco-acao-texto]").trim()||"Sessão guiada do dia",
        minutos:+valor(raiz,"[data-foco-minutos]")||25,status:"pendente"});
      renderTodos();status(b,"🎯 Compromisso assumido. Na hora marcada, comece pelos 2 minutos.");
    }else if(acao==="concluir"){
      if(!SEDU.foco.compromissoHoje())SEDU.foco.salvarCompromisso({
        horario:valor(raiz,"[data-foco-horario]")||"06:30",
        acao:valor(raiz,"[data-foco-acao-texto]").trim()||"Sessão guiada do dia",
        minutos:+valor(raiz,"[data-foco-minutos]")||25});
      SEDU.foco.concluirCompromisso();renderTodos();
      status(b,"🏁 Dia fechado. Recompensa desbloqueada — descanse sem culpa.");
    }else if(acao==="adiar"){
      var novo=valor(raiz,"[data-foco-adiar-horario]");
      SEDU.foco.adiarCompromisso(valor(raiz,"[data-foco-adiar-motivo]"),novo);
      renderTodos();status(b,"↪ Adiado para "+(novo||"novo horário")+". Sem culpa: passo menor, mesmo caminho.");
    }else if(acao==="salvar-plano"){
      SEDU.foco.salvarPlanoSeEntao(valor(raiz,"[data-foco-se]"),valor(raiz,"[data-foco-entao]"));
      renderTodos();status(b,"🧭 Plano se-então salvo.");
    }else if(acao==="registrar-distracao"){
      var retorno=valor(raiz,"[data-foco-distracao-retorno]");
      SEDU.foco.registrarDistracao(valor(raiz,"[data-foco-distracao-tipo]"),
        valor(raiz,"[data-foco-distracao-nota]"),retorno);
      renderTodos();
      if(retorno==="voltar-2min")comecar2(b);
      else status(b,retorno==="encerrar"
        ?"Registrado. Encerrar por hoje também é decisão — amanhã recomeça pequeno."
        :"Registrado. Respire, ajuste o ambiente e volte ao próximo passo.");
    }else if(acao==="resgatar"){
      var campo=raiz.querySelector("[data-foco-recompensa]");
      if(campo)SEDU.foco.salvarRecompensa(campo.value);
      SEDU.foco.resgatarRecompensa();renderTodos();
      status(b,"🎁 Recompensa resgatada. Aproveite — ela faz parte do método.");
    }
  });
  document.addEventListener("change",function(ev){
    var raiz=ev.target.closest("[data-foco]");if(!raiz)return;
    if(ev.target.matches("[data-foco-recompensa]")){
      SEDU.foco.salvarRecompensa(ev.target.value);toast("Recompensa salva.");return;
    }
    if(ev.target.matches("[data-foco-lembrete-ativo],[data-foco-lembrete-horario]")){
      var ativo=raiz.querySelector("[data-foco-lembrete-ativo]").checked;
      var horario=raiz.querySelector("[data-foco-lembrete-horario]").value||"06:25";
      function salvar(){SEDU.foco.salvarLembrete({ativo:ativo,horario:horario});
        toast(ativo?"🔔 Lembrete local ativado para "+horario+".":"Lembrete desativado.");verificarLembrete()}
      if(ativo&&"Notification" in window&&Notification.permission==="default"){
        Notification.requestPermission().then(salvar);
      }else salvar();
    }
  });

  /* ---------- Aviso na página + lembrete local ---------- */
  var toastEl=null,toastTimer=null;
  function toast(msg){
    if(!msg)return;
    if(!toastEl){
      toastEl=document.createElement("div");
      toastEl.className="foco-toast no-print";toastEl.setAttribute("role","status");
      toastEl.setAttribute("aria-live","polite");document.body.appendChild(toastEl);
    }
    toastEl.textContent=msg;toastEl.classList.add("visivel");
    clearTimeout(toastTimer);
    toastTimer=setTimeout(function(){toastEl.classList.remove("visivel")},6500);
  }
  function verificarLembrete(){
    if(!window.SEDU||!SEDU.foco)return;
    var f=SEDU.foco.dados(),l=f.lembrete,c=SEDU.foco.compromissoHoje();
    if(!l.ativo||!l.horario)return;
    if(c&&c.status==="concluido")return;
    var agora=new Date(),partes=l.horario.split(":");
    var alvo=new Date(agora);alvo.setHours(+partes[0]||6,+partes[1]||25,0,0);
    var chave=SEDU.hoje()+" "+l.horario;
    if(agora>=alvo&&agora-alvo<12*60*60*1000&&l.ultimoAviso!==chave){
      SEDU.foco.salvarLembrete({ultimoAviso:chave});
      var msg="🎯 Hora do compromisso SEDU"+(c&&c.acao?": "+c.acao:"")+
        ". Comece só pelos 2 minutos.";
      toast(msg);
      if("Notification" in window&&Notification.permission==="granted"){
        try{new Notification("SEDU — começar pequeno",{body:msg,tag:"sedu-foco"})}catch(e){}
      }
      if(navigator.vibrate)navigator.vibrate([180,80,180]);
    }
  }
  setInterval(verificarLembrete,30000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)verificarLembrete()});
  window.addEventListener("focus",verificarLembrete);

  function sincronizarSessao(){
    var ses=SEDU.sessao();
    if(ses&&ses.concluida&&String(ses.atualizadoEm||"").slice(0,10)===SEDU.hoje()){
      var c=SEDU.foco.compromissoHoje();
      if(c&&c.status!=="concluido")SEDU.foco.concluirCompromisso();
      SEDU.foco.registrarAtividade("sessao");
    }
  }
  var atualizando=false;
  function atualizar(){if(atualizando)return;atualizando=true;
    try{sincronizarSessao();renderTodos()}finally{atualizando=false}}
  window.addEventListener("sedu:progresso-atualizado",function(e){
    if(!e.detail||e.detail.chave==="sedu-foco"||e.detail.chave==="sedu-sessao"||
       e.detail.chave==="sedu-pomodoro-sessoes"||e.detail.chave==="sedu-banco-resp")atualizar();
  });
  window.addEventListener("storage",function(e){
    if(!e.key||/^(sedu-)/.test(e.key))atualizar();
  });
  if(window.BroadcastChannel){try{
    var canal=new BroadcastChannel("sedu-progresso");
    canal.onmessage=function(){atualizar()};
  }catch(e){}}

  function comecar(){
    if(!window.SEDU||!SEDU.foco){
      var s=document.createElement("script");
      s.src=base()+"assets/sedu-core.js?v=20261230-recompensa58";
      s.onload=function(){atualizar();verificarLembrete()};
      document.body.appendChild(s);return;
    }
    atualizar();verificarLembrete();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",comecar);
  else comecar();
})();
