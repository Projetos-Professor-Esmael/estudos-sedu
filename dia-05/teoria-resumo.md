# Dia 05 — Teoria-resumo
## Matemática — conjuntos, intervalos, pertinência e inclusão

Leia **depois** das questões, e só os tópicos em que você errou.

## 1. Pertinência × inclusão (a pegadinha nº 1)
- **∈ (pertence)**: elemento → conjunto. 2 ∈ {1, 2, 3}.
- **⊂ (está contido)**: conjunto → conjunto. {1, 2} ⊂ {1, 2, 3}.
- Se A = {{1}, 2}: os elementos são {1} e 2. Logo {1} ∈ A, mas 1 ∉ A; e {2} ⊂ A, mas {2} ∉ A.
- **∅ ⊂ A** para qualquer A. Mas **{∅} ≠ ∅**: {∅} tem um elemento; ∅ não tem nenhum.
- Ordem e repetição não importam: {1, 2, 2, 3} = {3, 1, 2}.

## 2. Subconjuntos
- Conjunto com n elementos → **2^n subconjuntos** (inclui ∅ e o próprio conjunto).
- Subconjuntos próprios (sem o próprio conjunto): **2^n − 1**.

## 3. Operações
- **União A ∪ B**: está em A ou em B (ou nos dois).
- **Interseção A ∩ B**: está em A **e** em B.
- **Diferença A − B**: está em A e **não** está em B. A − B ≠ B − A.
- **Complementar** (em U): está em U e fora de A.
- **De Morgan**: complementar de (A ∪ B) = complementar de A ∩ complementar de B; complementar de (A ∩ B) = complementar de A ∪ complementar de B.

## 4. Problemas de contagem (Venn)
- Pelo menos um de dois: **n(A ∪ B) = n(A) + n(B) − n(A ∩ B)**. Subtrai a interseção porque ela foi contada duas vezes.
- Nenhum = total − pelo menos um.
- Três conjuntos: soma os três − soma das interseções de dois + interseção dos três.
- Só A = n(A) − n(A ∩ B). Leia se a questão pede "só", "pelo menos um" ou "nenhum" — é aí que a FCC pega.

## 5. Intervalos na reta real
- **Parêntese ( )** exclui o extremo; **colchete [ ]** inclui. −2 < x ≤ 3 → (−2, 3].
- Intervalo contém **todos os reais** entre os extremos, não só inteiros: 2,5 ∈ (2, 3].
- Interseção de intervalos = parte comum; união = tudo junto. **Desenhe na reta** antes de responder.
- Intervalos que se encostam: (−2, 1) ∪ [1, 4) = (−2, 4), sem buraco, porque o 1 está incluído no segundo.
- Contar inteiros no intervalo: liste um a um, conferindo se os extremos entram.

## Resumo de bolso
- ∈ é elemento; ⊂ é conjunto. ∅ ⊂ qualquer conjunto; {∅} ≠ ∅
- Subconjuntos: 2^n (próprios: 2^n − 1)
- n(A ∪ B) = n(A) + n(B) − n(A ∩ B); nenhum = total − pelo menos um
- Intervalo: ( exclui, ] inclui — e vale para todos os reais; desenhe na reta
