# Gráficos e Visualização de Dados — Belov Engenharia

> Biblioteca padrão: **recharts** (React) para séries temporais. Rankings são **componentes Tailwind puros** (`HorizontalRanking`), sem biblioteca.

## 1. Escolha do gráfico

| Pergunta do usuário | Visualização | Componente |
|---------------------|--------------|------------|
| "Quanto em cada mês?" (evolução no tempo) | Barras verticais | `MonthlyBarChart` |
| "Quem/qual é o maior?" (ranking, composição) | Barras horizontais ordenadas | `HorizontalRanking` |
| "Qual o número agora?" | KPI Stat Card | `KpiCard` |
| "Qual a tendência contínua?" (muitos pontos) | Linha única, sem área preenchida | recharts `LineChart` com os mesmos eixos |
| Composição percentual ("fatia") | **Nunca pizza ou rosca.** Use `HorizontalRanking` com percentual | `HorizontalRanking` |

## 2. Barras verticais (série mensal)

- Cor única **verde `--success`** (`#2ecc71` dark / `#27ae60` light).
- Cantos superiores arredondados: `radius={[4, 4, 0, 0]}`, `maxBarSize` 44.
- **Apenas linhas de grade horizontais** em `--border` (`<CartesianGrid vertical={false} />`).
- Eixos sem linha e sem tick (`axisLine={false} tickLine={false}`), rótulos em `--text-muted`, 12px.
- Tooltip customizado em pt-BR: mês por extenso + valor formatado (`Intl.NumberFormat('pt-BR')`) + unidade.
- Interação: `onClick` na barra abre **drill-down** em `Modal tamanho="xl"` (até 1000px) e um badge azul pulsante de dica: "Clique em um mês para ver os detalhes".
- Cores via CSS Variables (`fill="var(--success)"`), para trocar de tema sem re-renderizar.

## 3. Ranking em barras horizontais

- Trilha `--bg`, preenchimento **único azul `--primary`**, altura 8px, raio full.
- Linha superior: rótulo truncado à esquerda (`title` com o texto completo) e, à direita, **valor em negrito** + **percentual muted**.
- Ordenar do maior para o menor; limitar a ~6 itens e agrupar o restante em "Outros".
- Largura da barra proporcional ao **maior** item (o 1º ocupa 100%).
- Dois rankings lado a lado em grid de 2 colunas iguais (1 coluna < 1024px).

## 4. Drill-down (modal de detalhes)

1. Cabeçalho: ícone azul + período ("Agosto de 2026") + subtítulo com o total.
2. Lotes agrupados (por tipo, status etc.), cada um com título H3 + badge de contagem.
3. Cards acordeão com borda esquerda de 4px na cor do status, resumo na linha fechada e `InfoGrid` chave/valor ao expandir.
4. Botão **Expandir Todos / Recolher Todos** por lote.
5. Rodapé com link "Ver histórico completo →".
6. Listas longas: mostrar os primeiros 12 e oferecer o histórico completo.

## 5. KPI Stat Cards

- Grid de 4 colunas no desktop (`xl:grid-cols-4`), 2 no tablet e 1 no mobile.
- Ícone semântico em quadrado translúcido (`tom-*`), rótulo uppercase 13px muted, valor 30px bold `tabular-nums`, legenda do período.
- Hover: `-translate-y-0.5` (−2px).
- Cor do ícone = significado (verde validado, âmbar pendente, azul informativo).

## 6. Regras gerais

- Números sempre formatados em pt-BR: `1.234`, `R$ 1.234,56`, `45,8%`.
- Sem legendas redundantes quando há uma única série.
- Sem 3D, sombras, gradientes ou animações longas (no máximo 500ms).
- Estado vazio explícito ("Sem dados no período") em vez de gráfico em branco.
- Estado de carregamento com texto ("Carregando dados...") no lugar do gráfico.
