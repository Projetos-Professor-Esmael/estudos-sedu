# Dia 30 — Matemática: sistemas de equações, matrizes e gráficos

## Resolução
- **Adição/eliminação:** somar equações (ou múltiplos) para eliminar uma incógnita. **Substituição:** isolar uma incógnita e trocar na outra. **Escalonamento:** operações elementares que **não** alteram a solução — trocar equações de posição, multiplicar por número não nulo, somar a uma equação um múltiplo de outra.

## Representação matricial
- Sistema na forma **A·X = B**: A = coeficientes, X = incógnitas, B = termos independentes. **Matriz ampliada** = A com a coluna B ao lado, linha a linha.
- Dimensões: A 3×2 e X 2×1 → B 3×1 (3 equações, 2 incógnitas).
- Se det A ≠ 0, A é invertível e X = A⁻¹·B (solução única).

## Classificação (2×2 = duas retas)
- **SPD** (possível e determinado): retas **concorrentes**, 1 solução, det A ≠ 0.
- **SPI** (possível e indeterminado): retas **coincidentes**, infinitas soluções.
- **SI** (impossível): retas **paralelas distintas**, nenhuma solução.
- Gráfico: a solução é o **ponto comum** às retas — cruzamento em (2, 3) ⇒ x = 2, y = 3.

## Regra de Cramer e discussão
- x = Dx/D, y = Dy/D, onde Dx/Dy trocam a coluna da incógnita pelos termos independentes. Só vale se D ≠ 0.
- **Parâmetro:** impor det A ≠ 0 para SPD (ex.: a·x + y = 1, x + y = 2 → det = a − 1, SPD se a ≠ 1). Equações proporcionais: SPI se os termos independentes seguem a mesma proporção; senão, SI.
- **Homogêneo** (B = 0): sempre admite a solução trivial; se det A ≠ 0, ela é a única.
- **Rouché-Capelli:** possível se posto(A) = posto(ampliada); determinado se o posto = nº de incógnitas; indeterminado se menor.
