# Dia 36 — Matemática: probabilidade

## Base
P(evento) = casos favoráveis / casos possíveis (espaço equiprovável). Valor entre 0 e 1.

## Regras
- **Complementar**: P(não A) = 1 − P(A). “Pelo menos um” = 1 − P(nenhum).
- **União**: P(A ∪ B) = P(A) + P(B) − P(A ∩ B). Se mutuamente exclusivos, a intersecção é zero.
- **Intersecção independente**: P(A ∩ B) = P(A) × P(B) — moeda e dado, com reposição.
- **Sem reposição**: os denominadores mudam — 4/10 × 3/9.
- **Condicional**: P(A|B) = P(A ∩ B)/P(B); na prática, restrinja o espaço ao que já se sabe (dado par → {2,4,6}).
- **Probabilidade total**: some os caminhos — 0,60×0,02 + 0,40×0,05.

## Armadilhas
- “Ou” pede união (cuidado com a dupla contagem); “e” pede intersecção.
- Com reposição = independente; sem reposição = dependente.
- Soma 7 em dois dados: 6 pares em 36 = 1/6.
