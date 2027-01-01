# Dia 34 — Matemática: contagem, permutação, arranjo e combinação

## Pergunta-chave
A ordem importa? **Sim → arranjo/permutação. Não → combinação.**

## Fórmulas
- **Princípio multiplicativo**: etapas independentes multiplicam — 3 × 4 × 5 = 60.
- **Permutação simples**: ordenar n elementos: P(n) = n!
- **Permutação com repetição**: n! dividido pelos fatoriais das repetições — BANANA: 6!/(3!·2!) = 60.
- **Permutação circular**: (n − 1)! — mesa redonda de 5: 24.
- **Arranjo**: A(n,p) = n!/(n−p)! — pódio, presidente/vice, senhas.
- **Combinação**: C(n,p) = n!/(p!(n−p)!) — comissão, jogos entre times.

## Técnicas que caem
- **Bloco**: elementos sempre juntos viram um objeto só; multiplique pelas ordens internas (2!).
- **Restrição nas extremidades**: fixe as pontas (2!) e permute o meio.
- **Grupos separados**: multiplique as combinações — C(5,2) × C(6,3).
- **Pelo menos um**: total − nenhum (complementar).
- **Algarismos**: atenção ao zero na primeira casa e à paridade na última; separe casos e some.
