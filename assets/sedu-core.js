/* SEDU Core — dados compartilhados entre index, sessão guiada, plano, painel,
   banco, flashcards, Pomodoro e pacote anti-procrastinação. Tudo fica neste
   aparelho (localStorage). Chaves existentes são preservadas; novas:
   sedu-prefs, sedu-sessao e sedu-foco. */
(function(){
  "use strict";
  if(window.SEDU&&window.SEDU.foco)return;
  var K={prefs:"sedu-prefs",sessao:"sedu-sessao",feitos:"sedu-dias-concluidos",
         banco:"sedu-banco-resp",flash:"sedu-flashcards-progresso",pomo:"sedu-pomodoro-sessoes",
         foco:"sedu-foco"};
  function ler(k,padrao){try{var v=JSON.parse(localStorage.getItem(k));return v==null?padrao:v}catch(e){return padrao}}
  function gravar(k,v){try{localStorage.setItem(k,JSON.stringify(v));
      window.dispatchEvent(new CustomEvent("sedu:progresso-atualizado",{detail:{chave:k}}));
      if(window.BroadcastChannel){var bc=new BroadcastChannel("sedu-progresso");
        bc.postMessage({chave:k,quando:Date.now()});bc.close()}
    }catch(e){}}
  function hoje(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}

  /* ---------- Personalização ---------- */
  var PADRAO={nome:"",metaDiariaMin:60,tema:"auto",temaFamilia:"educa",fonteEscala:100,focoMin:25};
  var TEMAS=[
    {id:"educa",nome:"Educa verde",desc:"Verde familiar, fundo suave"},
    {id:"sepia",nome:"Sépia papel",desc:"Quente, menos luz azul"},
    {id:"azul",nome:"Azul calmo",desc:"Frio e descansado"},
    {id:"lavanda",nome:"Lavanda",desc:"Roxo suave para a noite"},
    {id:"contraste",nome:"Alto contraste suave",desc:"Texto mais firme, sem brilho forte"}
  ];
  function prefs(){var p=ler(K.prefs,{}),r={};for(var k in p)r[k]=p[k];for(var d in PADRAO)if(r[d]==null)r[d]=PADRAO[d];return r}
  function salvarPrefs(patch){var p=prefs();for(var k in patch)p[k]=patch[k];gravar(K.prefs,p);aplicarTema();return p}
  function temaEfetivo(){var t=prefs().tema;
    if(t==="claro"||t==="escuro")return t;
    return (window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"escuro":"claro"}
  function aplicarTema(){
    if(window.SEDUTema){SEDUTema.aplicar();return}
    var p=prefs(),familias=TEMAS.map(function(x){return x.id});
    document.documentElement.setAttribute("data-familia",
      familias.indexOf(p.temaFamilia)>-1?p.temaFamilia:"educa");
    document.documentElement.setAttribute("data-tema",temaEfetivo());
    document.documentElement.setAttribute("data-tema-modo",p.tema||"auto");
    document.documentElement.setAttribute("data-fonte",
      [100,112,125].indexOf(+p.fonteEscala)>-1?String(+p.fonteEscala):"100");
  }
  if(window.matchMedia){var mq=matchMedia("(prefers-color-scheme: dark)");
    if(mq.addEventListener)mq.addEventListener("change",aplicarTema)}
  aplicarTema();

  function saudacao(){var h=new Date().getHours();
    var base=h<5?"Boa madrugada":h<12?"Bom dia":h<18?"Boa tarde":"Boa noite";
    var nome=prefs().nome.trim();return nome?base+", "+nome:base}

  /* ---------- Dados compartilhados ---------- */
  function diasConcluidos(){return ler(K.feitos,{})}
  function marcarDia(dia,feito){var f=diasConcluidos();f[dia]=!!feito;gravar(K.feitos,f);return f}
  function respostasBanco(){return ler(K.banco,{})}
  function statsBanco(){var r=respostasBanco(),respondidas=0,acertos=0,erros=[],anotacoes=0;
    Object.keys(r).forEach(function(id){var x=r[id]||{};
      if(x.nota&&String(x.nota).trim())anotacoes++;
      if(!x.letra)return;respondidas++;
      if(x.acertou)acertos++;else erros.push(id)});
    return{respondidas:respondidas,acertos:acertos,erros:erros,anotacoes:anotacoes,
           pct:respondidas?Math.round(acertos/respondidas*100):null}}
  function flashcardsVencidos(){var p=ler(K.flash,{}),h=hoje(),n=0,total=0;
    Object.keys(p).forEach(function(id){total++;if(!p[id].due||p[id].due<=h)n++});
    return{vencidos:n,registrados:total}}
  function pomodoroHoje(){var s=ler(K.pomo,[]),h=hoje(),min=0,blocos=0;
    s.forEach(function(x){if(x.date===h){min+=x.minutes||0;blocos++}});
    return{minutos:min,blocos:blocos,meta:prefs().metaDiariaMin,
           pct:prefs().metaDiariaMin?Math.min(100,Math.round(min/prefs().metaDiariaMin*100)):0}}
  function registrarPomodoro(minutos){var s=ler(K.pomo,[]);
    s.push({date:hoje(),minutes:minutos,at:new Date().toISOString()});gravar(K.pomo,s);return pomodoroHoje()}

  /* ---------- Sessão guiada ---------- */
  var PASSOS=[
    {id:"revisao",icone:"🔁",titulo:"Revisão rápida",min:5,
     desc:"Flashcards vencidos e erros do banco — só o que já venceu."},
    {id:"foco",icone:"🍅",titulo:"Bloco de foco",min:25,
     desc:"Pomodoro ligado, celular longe. Um bloco por vez."},
    {id:"questoes",icone:"📝",titulo:"Questões do dia",min:25,
     desc:"Responda sem olhar o gabarito. Travar faz parte."},
    {id:"gabarito",icone:"✅",titulo:"Gabarito comentado",min:10,
     desc:"Corrija, entenda cada erro e anote o tipo: conteúdo, interpretação, conta ou tempo."},
    {id:"concluir",icone:"🏁",titulo:"Fechar o dia",min:2,
     desc:"Marque o dia como concluído e veja seu resumo."}
  ];
  function sessao(){return ler(K.sessao,null)}
  function salvarSessao(s){s.atualizadoEm=new Date().toISOString();gravar(K.sessao,s);return s}
  function novaSessao(dia){return salvarSessao({dia:dia,passo:0,feitos:{},
    iniciadaEm:new Date().toISOString(),concluida:false})}
  function limparSessao(){try{localStorage.removeItem(K.sessao)}catch(e){}}
  function progressoSessao(s){if(!s)return 0;
    var n=PASSOS.filter(function(p){return s.feitos&&s.feitos[p.id]}).length;
    return Math.round(n/PASSOS.length*100)}

  /* ---------- Anti-procrastinação: compromisso, sequência e retorno ----------
     Sem culpa e sem ranking: domingo é descanso, dia sem registro é só
     informação para ajustar o próximo passo. */
  function dataISO(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
  function parseData(iso){var p=String(iso||"").split("-");return new Date(+p[0],(+p[1]||1)-1,+p[2]||1)}
  function addDias(iso,n){var d=parseData(iso);d.setDate(d.getDate()+n);return dataISO(d)}
  function focoPadrao(){return{
    compromissos:{},atividade:{},distracoes:[],adiamentos:[],inicios2:[],
    planoSeEntao:{se:"der vontade de pegar o celular",entao:"deixo o celular longe e faço só 2 minutos de questões"},
    recompensa:{texto:"Um café tranquilo, sem tela, depois de fechar o dia",resgatadas:{}},
    lembrete:{ativo:false,horario:"06:25",ultimoAviso:""}
  }}
  function foco(){var f=ler(K.foco,{}),d=focoPadrao(),r={};
    for(var k in d)r[k]=f[k]==null?d[k]:f[k];
    r.compromissos=r.compromissos||{};r.atividade=r.atividade||{};
    r.distracoes=Array.isArray(r.distracoes)?r.distracoes:[];
    r.adiamentos=Array.isArray(r.adiamentos)?r.adiamentos:[];
    r.inicios2=Array.isArray(r.inicios2)?r.inicios2:[];
    r.planoSeEntao=Object.assign({},d.planoSeEntao,r.planoSeEntao||{});
    r.recompensa=Object.assign({},d.recompensa,r.recompensa||{});
    r.recompensa.resgatadas=r.recompensa.resgatadas||{};
    r.lembrete=Object.assign({},d.lembrete,r.lembrete||{});
    return r}
  function salvarFoco(f){gravar(K.foco,f);return f}
  function registrarAtividade(tipo,detalhe,data){
    var f=foco(),dia=data||hoje();
    f.atividade[dia]=f.atividade[dia]||{eventos:[],minutos:0};
    var novo=f.atividade[dia].eventos.indexOf(tipo)===-1;
    if(novo)f.atividade[dia].eventos.push(tipo);
    if(detalhe&&detalhe.minutos)f.atividade[dia].minutos+=+detalhe.minutos||0;
    if(!novo&&!(detalhe&&detalhe.minutos))return f.atividade[dia];
    f.atividade[dia].ultimoEm=new Date().toISOString();
    salvarFoco(f);return f.atividade[dia]}
  function compromissoHoje(){return foco().compromissos[hoje()]||null}
  function salvarCompromisso(c){
    var f=foco(),dia=hoje(),atual=f.compromissos[dia]||{};
    f.compromissos[dia]=Object.assign({},atual,c||{},{data:dia,
      status:(c&&c.status)||atual.status||"pendente",
      atualizadoEm:new Date().toISOString()});
    if(!f.compromissos[dia].criadoEm)f.compromissos[dia].criadoEm=new Date().toISOString();
    salvarFoco(f);return f.compromissos[dia]}
  function iniciarCompromisso(){var c=salvarCompromisso({status:"iniciado",iniciadoEm:new Date().toISOString()});
    registrarAtividade("compromisso-iniciado");return c}
  function concluirCompromisso(){var c=salvarCompromisso({status:"concluido",concluidoEm:new Date().toISOString()});
    registrarAtividade("compromisso-concluido");return c}
  function adiarCompromisso(motivo,novoHorario){
    var f=foco(),dia=hoje(),c=f.compromissos[dia]||{data:dia};
    var registro={data:dia,at:new Date().toISOString(),motivo:motivo||"imprevisto",
      horarioAnterior:c.horario||"",novoHorario:novoHorario||""};
    f.adiamentos.push(registro);
    c.status="adiado";c.horario=novoHorario||c.horario;c.motivoAdiamento=registro.motivo;
    c.atualizadoEm=new Date().toISOString();f.compromissos[dia]=c;salvarFoco(f);
    return{compromisso:c,adiamento:registro}}
  function registrarInicio2(){
    var f=foco(),reg={data:hoje(),at:new Date().toISOString()};
    f.inicios2.push(reg);salvarFoco(f);registrarAtividade("inicio-2min");
    var c=compromissoHoje();if(c&&c.status!=="concluido")iniciarCompromisso();
    return reg}
  function registrarDistracao(tipo,nota,retorno){
    var f=foco(),reg={id:Date.now().toString(36),data:hoje(),at:new Date().toISOString(),
      tipo:tipo||"outro",nota:String(nota||"").trim(),retorno:retorno||"voltar-2min"};
    f.distracoes.push(reg);salvarFoco(f);return reg}
  function salvarPlanoSeEntao(se,entao){var f=foco();
    f.planoSeEntao={se:String(se||"").trim(),entao:String(entao||"").trim()};
    salvarFoco(f);return f.planoSeEntao}
  function salvarRecompensa(texto){var f=foco();f.recompensa.texto=String(texto||"").trim();
    salvarFoco(f);return f.recompensa}
  function resgatarRecompensa(){var f=foco();f.recompensa.resgatadas[hoje()]=new Date().toISOString();
    salvarFoco(f);registrarAtividade("recompensa");return f.recompensa}
  function salvarLembrete(patch){var f=foco();Object.assign(f.lembrete,patch||{});
    salvarFoco(f);return f.lembrete}

  function atividadePorDia(){
    var f=foco(),mapa={};
    function garante(dia){if(!mapa[dia])mapa[dia]={data:dia,minutos:0,questoes:0,eventos:[],ativo:false};return mapa[dia]}
    Object.keys(f.atividade).forEach(function(dia){var a=garante(dia),x=f.atividade[dia]||{};
      a.minutos+=+x.minutos||0;(x.eventos||[]).forEach(function(e){if(a.eventos.indexOf(e)===-1)a.eventos.push(e)})});
    ler(K.pomo,[]).forEach(function(x){if(!x.date)return;var a=garante(x.date);
      a.minutos+=+x.minutes||0;if(a.eventos.indexOf("pomodoro")===-1)a.eventos.push("pomodoro")});
    var resp=respostasBanco();
    Object.keys(resp).forEach(function(id){var x=resp[id]||{};if(!x.letra||!x.quando)return;
      var dia=String(x.quando).slice(0,10),a=garante(dia);a.questoes++;
      if(a.eventos.indexOf("questoes")===-1)a.eventos.push("questoes")});
    f.inicios2.forEach(function(x){var a=garante(x.data);
      if(a.eventos.indexOf("inicio-2min")===-1)a.eventos.push("inicio-2min")});
    Object.keys(f.compromissos).forEach(function(dia){var c=f.compromissos[dia];
      if(c&&(c.status==="iniciado"||c.status==="concluido")){var a=garante(dia);
        if(a.eventos.indexOf("compromisso")===-1)a.eventos.push("compromisso")}});
    var ses=sessao();
    if(ses&&ses.concluida&&ses.atualizadoEm){var a=garante(String(ses.atualizadoEm).slice(0,10));
      if(a.eventos.indexOf("sessao")===-1)a.eventos.push("sessao")}
    Object.keys(mapa).forEach(function(dia){var a=mapa[dia];
      a.ativo=a.minutos>0||a.questoes>0||a.eventos.length>0});
    return mapa}
  function diaProgramado(iso){return parseData(iso).getDay()!==0} /* domingo: descanso */
  function sequenciaGentil(){
    var mapa=atividadePorDia(),cursor=hoje(),seq=0;
    if(!diaProgramado(cursor))cursor=addDias(cursor,-1);
    if(!(mapa[cursor]&&mapa[cursor].ativo))cursor=addDias(cursor,-1);
    while(true){
      if(!diaProgramado(cursor)){cursor=addDias(cursor,-1);continue}
      if(mapa[cursor]&&mapa[cursor].ativo){seq++;cursor=addDias(cursor,-1)}
      else break;
      if(seq>365)break;
    }
    return seq}
  function calendarioFoco(semanas){
    semanas=semanas||4;var mapa=atividadePorDia(),hojeIso=hoje();
    var d=parseData(hojeIso),segunda=addDias(hojeIso,-((d.getDay()+6)%7));
    var inicio=addDias(segunda,-7*(semanas-1)),dias=[];
    for(var i=0;i<semanas*7;i++){var iso=addDias(inicio,i),a=mapa[iso];
      dias.push({data:iso,dia:parseData(iso).getDate(),semana:parseData(iso).getDay(),
        hoje:iso===hojeIso,futuro:iso>hojeIso,descanso:!diaProgramado(iso),
        ativo:!!(a&&a.ativo),minutos:a?a.minutos:0,questoes:a?a.questoes:0,
        eventos:a?a.eventos:[]})}
    return dias}
  function relatorioSemanal(){
    var f=foco(),mapa=atividadePorDia(),hojeIso=hoje();
    var d=parseData(hojeIso),inicio=addDias(hojeIso,-((d.getDay()+6)%7));
    var fim=addDias(inicio,6),diasAtivos=0,minutos=0,questoes=0;
    for(var i=0;i<7;i++){var iso=addDias(inicio,i),a=mapa[iso];
      if(a&&a.ativo&&diaProgramado(iso))diasAtivos++;
      if(a){minutos+=a.minutos||0;questoes+=a.questoes||0}}
    function naSemana(x){return x.data>=inicio&&x.data<=fim}
    var compromissos=Object.keys(f.compromissos).filter(function(dia){return dia>=inicio&&dia<=fim})
      .map(function(dia){return f.compromissos[dia]});
    var cumpridos=compromissos.filter(function(c){return c.status==="concluido"}).length;
    var distracoes=f.distracoes.filter(naSemana),adiamentos=f.adiamentos.filter(naSemana);
    var inicios=f.inicios2.filter(naSemana).length;
    var contagem={};distracoes.forEach(function(x){contagem[x.tipo]=(contagem[x.tipo]||0)+1});
    var principal=Object.keys(contagem).sort(function(a,b){return contagem[b]-contagem[a]})[0]||null;
    var recompensas=Object.keys(f.recompensa.resgatadas).filter(function(dia){return dia>=inicio&&dia<=fim}).length;
    var ajuste="Mantenha o mesmo horário e comece pelos 2 minutos.";
    if(principal==="celular")ajuste="Celular foi o maior desvio: deixe longe antes de sentar e use o plano se-então.";
    else if(principal==="cansaco")ajuste="Cansaço apareceu mais: reduza o compromisso para 15 min e priorize questões.";
    else if(principal==="dificuldade")ajuste="Dificuldade travou mais: comece pelo gabarito de 3 erros, sem teoria longa.";
    else if(adiamentos.length>=2)ajuste="Houve adiamentos: diminua a promessa do dia até ela caber num dia ruim.";
    else if(diasAtivos===0)ajuste="Sem culpa: hoje vale só abrir o material por 2 minutos.";
    else if(diasAtivos>=4)ajuste="Boa constância: mantenha o horário e proteja o domingo de descanso.";
    return{inicio:inicio,fim:fim,diasAtivos:diasAtivos,metaDias:6,minutos:minutos,
      questoes:questoes,compromissos:compromissos.length,cumpridos:cumpridos,
      inicios2:inicios,distracoes:distracoes.length,principalDistracao:principal,
      adiamentos:adiamentos.length,recompensas:recompensas,sequencia:sequenciaGentil(),ajuste:ajuste}}
  function recompensaDesbloqueada(){
    var c=compromissoHoje(),p=pomodoroHoje(),ses=sessao();
    return !!((c&&c.status==="concluido")||(ses&&ses.concluida&&String(ses.atualizadoEm||"").slice(0,10)===hoje())||
      (c&&c.minutos&&p.minutos>=+c.minutos))}


  window.SEDU={K:K,TEMAS:TEMAS,hoje:hoje,prefs:prefs,salvarPrefs:salvarPrefs,aplicarTema:aplicarTema,
    temaEfetivo:temaEfetivo,saudacao:saudacao,diasConcluidos:diasConcluidos,marcarDia:marcarDia,
    respostasBanco:respostasBanco,statsBanco:statsBanco,flashcardsVencidos:flashcardsVencidos,pomodoroHoje:pomodoroHoje,
    registrarPomodoro:registrarPomodoro,PASSOS:PASSOS,sessao:sessao,salvarSessao:salvarSessao,
    novaSessao:novaSessao,limparSessao:limparSessao,progressoSessao:progressoSessao,
    foco:{dados:foco,compromissoHoje:compromissoHoje,salvarCompromisso:salvarCompromisso,
      iniciarCompromisso:iniciarCompromisso,concluirCompromisso:concluirCompromisso,
      adiarCompromisso:adiarCompromisso,registrarInicio2:registrarInicio2,
      registrarDistracao:registrarDistracao,salvarPlanoSeEntao:salvarPlanoSeEntao,
      salvarRecompensa:salvarRecompensa,resgatarRecompensa:resgatarRecompensa,
      salvarLembrete:salvarLembrete,registrarAtividade:registrarAtividade,
      atividadePorDia:atividadePorDia,sequenciaGentil:sequenciaGentil,
      calendario:calendarioFoco,relatorioSemanal:relatorioSemanal,
      recompensaDesbloqueada:recompensaDesbloqueada}};
})();
