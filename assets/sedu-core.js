/* SEDU Core — dados compartilhados entre index, sessão guiada, plano, painel,
   banco, flashcards e Pomodoro. Tudo fica neste aparelho (localStorage).
   Chaves existentes são preservadas; novas: sedu-prefs e sedu-sessao. */
(function(){
  "use strict";
  var K={prefs:"sedu-prefs",sessao:"sedu-sessao",feitos:"sedu-dias-concluidos",
         banco:"sedu-banco-resp",flash:"sedu-flashcards-progresso",pomo:"sedu-pomodoro-sessoes"};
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

  window.SEDU={K:K,TEMAS:TEMAS,hoje:hoje,prefs:prefs,salvarPrefs:salvarPrefs,aplicarTema:aplicarTema,
    temaEfetivo:temaEfetivo,saudacao:saudacao,diasConcluidos:diasConcluidos,marcarDia:marcarDia,
    respostasBanco:respostasBanco,statsBanco:statsBanco,flashcardsVencidos:flashcardsVencidos,pomodoroHoje:pomodoroHoje,
    registrarPomodoro:registrarPomodoro,PASSOS:PASSOS,sessao:sessao,salvarSessao:salvarSessao,
    novaSessao:novaSessao,limparSessao:limparSessao,progressoSessao:progressoSessao};
})();
