# Projeto — `<Nome do Projeto>`

> **Modelo base (`specs/projeto/projeto.md`):** substitua os marcadores `<...>` pelas informações reais do projeto. Nunca registre segredos, credenciais ou dados sensíveis neste arquivo.

## 1. Visão Geral
- **Nome:** `<Nome do Projeto>`
- **Objetivo:** `<Descreva em 2–4 linhas o propósito do sistema e o problema que ele resolve>`
- **Stack principal:** `<Linguagem, framework, banco de dados, mensageria, etc.>`

## 2. Estrutura de Pastas
```text
<raiz-do-projeto>/      # Harness criado pela Belov Engenharia (padronização para Gemini e Claude)
├── AGENTS.md           # Instruções gerais do projeto para agentes (fonte única — obrigatório)
├── CLAUDE.md           # Ponteiro Claude Code -> AGENTS.md (obrigatório)
├── GEMINI.md           # Ponteiro Gemini / Antigravity -> AGENTS.md (obrigatório)
├── .agent/skills/      # Skills do projeto (fonte única)
├── .claude/skills/     # Ponteiros de descoberta de skills para Claude Code
├── img/
│   ├── logobelov_modoclaro.svg       # Logo principal SVG para tema claro (#0F62AC — relatórios, páginas principais, cabeçalhos e rodapés)
│   ├── logobelov_modoescuro.svg      # Logo principal SVG para tema escuro (#FFFFFF — cabeçalhos, relatórios e interfaces escuras)
│   ├── logobelovreduz_modoclaro.svg  # Logo reduzida SVG para tema claro (#0F62AC — usos compactos/reduzidos e favicon padrão)
│   └── logobelovreduz_modoescuro.svg # Logo reduzida SVG para tema escuro (#FFFFFF — usos compactos/reduzidos e favicon escuro)
├── specs/
│   ├── projeto/        # Especificação viva do sistema
│   └── tarefas/        # Fila de tarefas e registros mensais em HTML (YYYY-MM)
└── App/                # Todo produto/entregável gerado pela IA (100% independente do Harness)
```

> **Regra de isolamento:** tudo o que for gerado pela IA (aplicações, rotinas, planilhas, documentos, configurações e assets do produto) deve ficar dentro de `App/`, de forma autocontida e independente do Harness — replicando dentro de `App/` mesmo arquivos em comum com o Harness (ex.: `logobelov_modoclaro.svg`, `logobelov_modoescuro.svg`, `logobelovreduz_modoclaro.svg`, `logobelovreduz_modoescuro.svg`, `.gitignore`, `README.md`). Ao replicar as logos Belov para a pasta `img/` dentro de `App/`, manter a mesma regra de uso: `logobelov_modoclaro.svg` / `logobelov_modoescuro.svg` para títulos de logs, relatórios, páginas principais, cabeçalhos e rodapés (conforme tema claro ou escuro), e `logobelovreduz_modoclaro.svg` / `logobelovreduz_modoescuro.svg` para uso mais reduzido.

## 3. Índice de Documentos em `specs/projeto/`
- [`projeto.md`](projeto.md) — Identidade, visão geral, arquitetura e estrutura de pastas.
- [`contratos.md`](contratos.md) — Contratos públicos (APIs, schemas, eventos, integrações).
- [`ambientes.md`](ambientes.md) — Ambientes, variáveis esperadas e dependências (sem segredos).
- [`decisoes.md`](decisoes.md) — Registro histórico de decisões técnicas e de negócio (ADRs).

## 4. Comandos Principais
- **Executar localmente:** `<comando>`
- **Testes:** `<comando>`
- **Lint / Formatação:** `<comando>`
- **Build:** `<comando>`
