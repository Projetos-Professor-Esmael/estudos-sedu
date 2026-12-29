# Dia 01 — Teoria-resumo
## Múltiplos, divisores, fatores primos, MMC e MDC

Leia **depois** das questões, e só os tópicos em que você errou.

## 1. Múltiplos e divisores
- **Múltiplo** de um número: resultado de multiplicá-lo por um natural. Múltiplos de 7: 0, 7, 14, 21, 28, 35, 42, 49, 56, 63…
- **Divisor** de um número: divide ele sem deixar resto. Divisores de 12: 1, 2, 3, 4, 6, 12.
- Se *a* é múltiplo de *b*, então *b* é divisor de *a*. É a mesma relação vista dos dois lados.
- Todo número é múltiplo de si mesmo e de 1. O zero é múltiplo de qualquer número.

## 2. Números primos
Primo é o natural maior que 1 com exatamente dois divisores: 1 e ele mesmo.
Primos até 100: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97.
Pegadinhas que parecem primas: 51 = 3·17, 57 = 3·19, 87 = 3·29, 91 = 7·13.
O 1 **não** é primo. O 2 é o único primo par.

## 3. Critérios de divisibilidade
- **Por 2:** termina em algarismo par.
- **Por 3:** soma dos algarismos é múltipla de 3.
- **Por 4:** os dois últimos algarismos formam número divisível por 4.
- **Por 5:** termina em 0 ou 5.
- **Por 6:** divisível por 2 **e** por 3.
- **Por 8:** os três últimos algarismos formam número divisível por 8.
- **Por 9:** soma dos algarismos é múltipla de 9.
- **Por 10:** termina em 0.

## 4. Decomposição em fatores primos
Todo natural maior que 1 se escreve de um único jeito como produto de primos.
Exemplo: 180 = 2² · 3² · 5. Método: dividir sucessivamente pelo menor primo possível (2, depois 3, depois 5…) até chegar em 1.

## 5. Quantidade de divisores
Se a decomposição é pᵃ · qᵇ · rᶜ, o número de divisores é **(a+1)(b+1)(c+1)**.
Exemplo: 72 = 2³ · 3² → (3+1)(2+1) = 12 divisores.
Para divisores **ímpares**, ignore o fator 2 na conta: 90 = 2 · 3² · 5 → (2+1)(1+1) = 6 divisores ímpares.

## 6. MMC — mínimo múltiplo comum
Com as decomposições, entram **todos** os fatores primos, cada um com o **maior** expoente.
Exemplo: 12 = 2²·3 e 18 = 2·3² → MMC = 2²·3² = 36.
**Quando o problema pede MMC:** ciclos que se encontram (ônibus, sinos, plantões), menor número divisível por vários, soma de frações com denominadores diferentes.

## 7. MDC — máximo divisor comum
Entram só os fatores **comuns**, cada um com o **menor** expoente.
Exemplo: 48 = 2⁴·3 e 60 = 2²·3·5 → MDC = 2²·3 = 12.
**Quando o problema pede MDC:** cortar/dividir em partes iguais e maiores possíveis sem sobra, maior quadrado que reveste um retângulo, simplificar fração de uma vez (dividir pelo MDC).

## 8. Propriedade que a FCC adora
**Produto dos números = MMC · MDC.**
Exemplo: se MMC = 120 e MDC = 10, o produto dos dois números é 1 200 — sem precisar descobrir quais são.

## Resumo de bolso
- Encontro de ciclos, "menor número divisível por…" → **MMC** (maiores expoentes)
- Cortar sem sobra, "maior pedaço igual…" → **MDC** (menores expoentes, só comuns)
- Contar divisores → **(expoente+1)** multiplicados
- 91 não é primo; 1 não é primo; 2 é o único primo par
