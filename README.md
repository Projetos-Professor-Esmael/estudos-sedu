# Concurso SEDU-ES — Professor B Matemática

Repositório pessoal de estudos de Esmael para o concurso da Secretaria de Estado da Educação do Espírito Santo (SEDU-ES), cargo Professor B — Matemática.

## A fórmula: meta + prazo + plano + ações

- **Meta:** aprovação como professor efetivo de Matemática na SEDU-ES, saindo da designação temporária (DT). No edital de 2024 foram 240 vagas para Matemática, a maior disciplina.
- **Prazo:** não há edital efetivo aberto em dezembro de 2026 nem previsão oficial confirmada. O prazo é interno: estar pronto **antes** do edital. Se ele sair em 2027, os cerca de 3 meses até a prova são de revisão, não de aprendizado.
- **Plano:** conteúdo do último edital (SEGER/SEDU nº 01/2024, banca FCC), que repetiu o desenho do edital de 2022. Cronograma em [`cronograma.md`](cronograma.md).
- **Ações:** 1 hora de qualidade por dia, 6 dias por semana — cerca de 300 horas até o fim de 2027. Constância vence intensidade.

## Mapa da prova (edital 2024, FCC)

60 questões objetivas + prova discursiva (estudo de caso) + avaliação de títulos, em 4 horas.

| Bloco | Questões |
|---|---:|
| Língua Portuguesa | 12 |
| Psicologia da Aprendizagem | 3 |
| Conhecimentos Pedagógicos | 6 |
| Uso de Tecnologia na Educação e Informática Básica | 4 |
| Diretrizes, Parâmetros e Legislação para a Educação | 15 |
| Componente curricular — Matemática | 20 |
| **Total objetivo** | **60** |

Mínimos de habilitação no edital de 2024: 50% nos conhecimentos básicos, 60% nos específicos e 36/60 no total. Matemática sozinha não aprova: legislação + pedagógicos somam 24 questões.

A discursiva de professor é **estudo de caso**: 1 questão prática, até 15 linhas, apresentando soluções para uma situação da prática docente. Não é uma questão de Matemática para decompor.

## A regra da 1 hora (formato anti-sono)

Horário nas férias: **6h30–7h30**. Mesmo horário todo dia, celular longe.

1. **5 min** — revisar os erros do dia anterior
2. **25 min** — questões primeiro, cronometrado, **sem ler teoria antes**
3. **20 min** — teoria só dos pontos errados
4. **10 min** — preencher o caderno de erros

Questão é ativa e dá retorno imediato; leitura longa de teoria, com o cérebro cansado de quem já deu aula, dá sono. Se o sono vier: levanta, água no rosto e volta para as questões — não para a leitura. Explicar em voz alta, como se estivesse dando aula, ajuda a fixar.

## Índice dos dias

| Dia | Data | Tema | Pasta |
|---|---|---|---|
| 01 | 17/12/2026 | Matemática — múltiplos, divisores, fatores primos, MMC e MDC | [`dia-01/`](dia-01/) |

Os próximos dias seguem o [`cronograma.md`](cronograma.md) e serão adicionados um a um, cada um na sua pasta, com questões, gabarito comentado, teoria-resumo, caderno de erros e PDFs para imprimir.

## Fontes oficiais

- FCC — concurso SEDU-ES 2024: https://www.concursosfcc.com.br/concursos/sedes124/index.html
- SEGER-ES — Concurso SEDU 01/2024: https://seger.es.gov.br/Sedu_1_2024
- FCC — convocação do concurso de 2022: https://www.concursosfcc.com.br/concursos/sedes221/edital_seger-sedu_n0_08-convocacao_provas_e_entrega_de_titulos.pdf

## Site (UI/UX) e atualização automática do índice

- `index.html` é a página principal moderna (verde Educa, cards, busca/filtros, progresso salvo no aparelho).
- **`dados.json` é a fonte única do índice**: ferramentas e dias de estudo. Para um dia novo aparecer no site principal, basta acrescentar um item em `dias` (`dia`, `data`, `disciplina`, `tema`, `questoes`, `pasta`) e subir junto com a pasta do dia — o `index.html` NÃO precisa ser editado.
- `assets/tema.js` + `assets/educa.css` + `assets/educa.js`: temas, design system e navegação global compartilhados por todas as páginas. Página nova deve incluir `tema.js` no `<head>` antes de `educa.css`, e `educa.js` no fim (em subpasta, `../assets/...` e `data-base="../"`).
- **Temas para visão cansada:** botão 🎨 no topo abre o seletor em qualquer página. Cinco famílias, cada uma com versão clara e escura própria — Educa verde, Sépia papel, Azul calmo, Lavanda e Alto contraste suave — além de modo claro/escuro/auto do aparelho e fonte Normal/112%/125%. Escolha salva em `sedu-prefs` (`temaFamilia`, `tema`, `fonteEscala`) e aplicada a índice, sessão, plano, painel, banco, flashcards, Pomodoro/overlay, dias e simulado. Fundos sem branco/preto puros para reduzir brilho; impressão continua sempre clara em A4.
- Impressão A4 preservada: navegação/botões somem no papel.
- **Sessão guiada** (`sessao.html` + `assets/sedu-core.js`): revisão de flashcards vencidos/erros → bloco de foco Pomodoro embutido → questões do dia → gabarito comentado → concluir (marca `sedu-dias-concluidos`). Progresso salvo em `sedu-sessao` (continuar de onde parou); personalização em `sedu-prefs` (nome, meta diária, bloco de foco, família de tema, claro/escuro/auto e tamanho da fonte) vale para o site inteiro via `assets/educa.js`. A sessão escolhe sozinha o primeiro dia não concluído de `dados.json` — dia novo da rotina entra no fluxo sem editar a sessão. Links de entrada: `flashcards.html?revisao=1` (só vencidos) e `banco-questoes/index.html?erros=1` (caderno de erros). Nunca renomear as chaves `sedu-*` do localStorage.
- **Pomodoro global** (`assets/pomodoro-global.js`, carregado por `assets/educa.js` em todas as páginas): um timer só para o site inteiro, estado em `sedu-pomodoro-estado` com timestamp de fim — navegar, imprimir ou fechar e reabrir não zera. Mini overlay no canto inferior (pausar/retomar/zerar/pular, presets), alarme no fim (som + vibração + notificação opcional), batida BPM suave configurável/mudo (padrão 60 bpm, em `sedu-prefs`: `pomoSom`, `pomoVibrar`, `pomoNotif`, `pomoBpm`) e título da aba com o restante. `pomodoro.html` e o passo de foco da `sessao.html` usam o mesmo motor (`window.PomoGlobal`); bloco concluído entra uma única vez em `sedu-pomodoro-sessoes`. Overlay não sai na impressão A4. Página nova com `educa.js` ganha o overlay automaticamente.
- **Progresso, anotações e backup:** respostas/anotações do banco salvam imediatamente em `sedu-banco-resp` (anotação a cada tecla) e painel/índice reagem em tempo real na mesma aba e em outras abas (`storage` + `BroadcastChannel`). GitHub Pages é estático e **não grava de volta no repositório sem credencial**; o site nunca pede token/senha. O botão global **💾 Backup** baixa/restaura um JSON com as chaves de progresso (`sedu-*`, `plano-sedu-*`, `painel-sedu-*`). Para guardar no Git manualmente, enviar o JSON a um repositório **privado** — nunca ao `estudos-sedu` público, pois anotações/progresso ficariam expostos. Gabaritos/comentários têm contraste explícito nos temas claro/escuro e na impressão via `assets/educa.css`.

- **Anti-procrastinação** (`assets/anti-procrastinacao.js` + API `SEDU.foco` em `assets/sedu-core.js`, dados em `sedu-foco`): compromisso do dia com horário/ação/minutos na página principal e no planejador; botão **Começar só 2 minutos** ligado ao Pomodoro global; sequência gentil e calendário de 4 semanas (domingo é descanso e não quebra a sequência; dia sem registro não é culpa); registro de distração/motivo de adiamento com ação de retorno; plano se-então editável com modelos; recompensa de conclusão configurável/resgatável; lembrete local opcional com aviso na página e notificação do navegador se autorizada (só com o site aberto); relatório semanal de constância no painel (dias ativos, foco, questões, compromissos, inícios de 2 min, distrações, adiamentos, recompensas e ajuste sugerido). A sessão guiada mostra compromisso/plano/recompensa e concluir a sessão fecha o compromisso do dia. Tudo salva neste aparelho e entra no backup JSON (`sedu-foco`); nunca subir backup no repositório público.
- **Loop de recompensa estudo ↔ jogo/vídeo** (`assets/recompensa-loop.js`, carregado por `assets/educa.js` em todas as páginas; estado em `sedu-recompensa-loop`, incluído no backup): a cada **5 questões novas** respondidas no banco ou avaliadas nos flashcards (trocar alternativa da mesma questão não conta de novo; respostas anteriores à instalação não disparam retroativamente), um overlay no centro oferece **10 minutos de jogo** na Oficina 3D (`metal-slug-inicio-terra.html?v=58-20261229&recompensa=sedu`, Versão 58 ao lado da reserva v52 — nasce na praça, Terra fundida no James Webb, Reiniciar/Sair no pause — que avisa por dentro ao fim dos 10 min e linka de volta ao banco) ou **vídeo motivacional** do YouTube embutido sem autoplay (procrastinação/concurseiros, Cortella/Clóvis/Karnal e constância de aprovado, em rotação). Ao fim da recompensa, o site chama de volta para mais 5 questões, fechando o loop. Contador 🎁 x/5 fica sobreposto; dá para adiar 2 min, continuar estudando ou pausar o loop. Dia novo da rotina entra automaticamente, pois a contagem lê `sedu-banco-resp`/`sedu-flashcards-progresso`.
- **Melhorias MELHORIAS.md (29/12):** celular — filtros do banco em largura total sem estourar a tela, contador de recompensa acima do Pomodoro, botão Imprimir oculto em telas estreitas (use o menu do navegador); tabelas/listas/negritos Markdown que vazavam crus nas páginas dos dias agora são HTML formatado e referências `.md` viraram links para as páginas HTML; subtítulos com contraste nos temas claro/escuro; home enxuta no celular (sessão de hoje no topo, restante recolhido em "Progresso, compromisso, ferramentas e dias"); `alert()` do banco trocado por aviso na própria página. **Fonte única das questões:** `ferramentas/questoes.json` — edite só ele e rode `python3 ferramentas/gerar.py` (regenera banco, flashcards e alternativas/gabaritos HTML+MD dos dias) e `python3 ferramentas/verificar.py` (consistência das quatro cópias, distribuição de letras e sinal "correta mais longa"). Alternativas dos Dias 10, 7, 4 e 8 reescritas para a correta não ser a mais longa (Dia 10: 19→4/20; Dia 4: 15→4/20; Dia 8: 14→3/20 e letras redistribuídas 4× cada; Dia 7: 1→0/20), sem mudar conteúdo nem gabarito (exceto a permutação do Dia 8). Pendências que o verificador aponta: Dia 2 correta mais longa em 13/20 e letras desbalanceadas nos Dias 1, 7 e 9.

## Percurso completo no site (01/01/2027)

O site já contém **72 dias** mapeados pelo Anexo II do edital SEGER/SEDU nº 01/2024 (Português, Psicologia, Pedagógicos, Tecnologia, Legislação e Matemática), com simulados mistos e revisões. Cada dia **libera sozinho na sua data** (segunda a sábado, até 10/03/2027) — não depende de upload diário nem de aprovação de cartão de madrugada. Banco de questões e flashcards (1.420 questões na fonte única `ferramentas/questoes.json`) são treino livre. A rotina das 6h30 virou só lembrete da sessão do dia. Manter `.nojekyll` na raiz.
