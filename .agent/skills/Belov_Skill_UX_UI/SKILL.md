---
name: Belov_Skill_UX_UI
description: Skill oficial e fonte única de verdade de UX e UI da TI da Belov Engenharia para sistemas web em Next.js (App Router + TypeScript) com Tailwind CSS v4 (fallback v3), compatível com Gemini/Antigravity e Claude Code e estruturada sob o Harness Belov Engenharia. Define a regra universal dos 4 SVGs oficiais da Logo Belov (completo/reduzido em modo claro/escuro replicados em App/), a identidade visual corporativa editável (references/identidade-visual-belov.md), princípios de UX (feedback, progressive disclosure, proteção contra perda de dados, acessibilidade WCAG AA), blueprints (Tela de Login em /, App Shell retrátil, Dashboard com drill-down, CRUD e Histórico/Auditoria) e geração determinística de ícone esférico (estilo Belov Hub) e favicon via script SVG -> PNG/ICO. Deve ser ativada sempre que o usuário pedir para criar, padronizar, revisar ou auditar telas, layout, tema, cores, logos Belov, login, dashboard, gráficos, formulários, tabelas ou componentes de um sistema web da Belov; iniciar um novo sistema (nome, ícone, favicon); ou sincronizar a identidade visual Belov em App/. Cobre somente UI (layout) e UX (comportamento e navegabilidade): autenticação, sessão e permissões são do projeto destino (hoje via RM).
---

# Belov_Skill_UX_UI

Skill oficial que padroniza **todos os sistemas web da TI da Belov Engenharia** sob uma única identidade visual, um único conjunto de componentes e a mesma experiência do usuário (UX + UI).

---

## 1. Escopo, Governança e Pré-requisitos

- **Escopo estrito:** cobre **somente UI (layout)** e **UX (comportamento e navegabilidade)**. Autenticação, sessão, permissões e integrações de dados **não** fazem parte da skill (hoje feitas pelo **RM** nos projetos consumidores). Os componentes `LoginCard` e `AppShell` apenas recebem callbacks e dados do projeto (`onEntrar`, `usuario`, `onSair`).
- **Pré-requisito obrigatório (Harness Belov):** requer o Harness [`Belov_skill_specs-gestao-tarefas`](https://github.com/erpbelov/Belov_skill_specs-gestao-tarefas) instalado e atualizado na raiz do projeto (garantindo `AGENTS.md`/`CLAUDE.md`/`GEMINI.md`, `specs/`, `App/` e os 4 SVGs oficiais da Logo Belov em `img/`).
- **Isolamento em `App/`:** todo código, componente, script, favicon e imagem do produto fica **100% dentro de `App/`**, replicando os 4 SVGs de `img/` para `App/public/img/` (Next.js) ou `App/img/` (fora do Next.js) — nunca referenciar caminhos `../` para fora de `App/`.

---

## 2. Mapa de Leitura por Contexto (Fonte Única de Verdade)

Cada regra existe detalhada em **um único documento**. Consulte apenas o arquivo correspondente à tarefa em execução:

| Contexto / O que você precisa fazer | Arquivo fonte única |
|-------------------------------------|---------------------|
| **Logos Belov (4 SVGs), paleta Dark/Light, tokens Login, tipografia, raios, catálogo de esferas ou sincronizar marca** | [`references/identidade-visual-belov.md`](references/identidade-visual-belov.md) *(ler sempre)* |
| **Iniciar sistema novo, gerar ícone esférico/favicon, inventário de imagens em `App/` ou especificar a Tela de Login** | [`references/geracao-icones-e-login.md`](references/geracao-icones-e-login.md) |
| **Configurar `App/` (`next.config.ts`, `layout.tsx`, Tailwind v4/v3), montar telas (Login, App Shell, Dashboard, CRUD, Histórico) ou consultar componentes** | [`references/blueprints-nextjs.md`](references/blueprints-nextjs.md) |
| **Comportamento humano, feedback, proteção contra perda de dados, acessibilidade WCAG AA, responsividade e microcopy pt-BR** | [`references/ux-guidelines.md`](references/ux-guidelines.md) |
| **Gráficos mensais, rankings horizontais, KPIs e modal de drill-down** | [`references/charts-and-data-viz.md`](references/charts-and-data-viz.md) |

### Recursos prontos (`resources/`)
- **Estilos:** `resources/globals.css` (Tailwind v4) · `resources/tailwind.config.belov.ts` (fallback v3).
- **Componentes e utilitários:** `resources/components/*.tsx` (copiar para `App/src/components/belov/`) · `resources/lib/tema.ts` e `formatar.ts` (copiar para `App/src/lib/`).
- **Gerador de ícone e favicon:** `resources/scripts/gerar-assets-sistema.mjs` · `resources/assets-src/` (exemplo de `sistema.json` e glifo).

---

## 3. Gatilhos e Fluxo de Trabalho Obrigatório

**Ativar quando o usuário pedir para:** criar/alterar/auditar qualquer tela ou componente; iniciar um novo sistema (ícone, favicon e Login); padronizar um sistema legado; ou sincronizar mudanças em `identidade-visual-belov.md`.

**Fluxo (protocolo do Harness `Planejar -> Aprovar -> Executar`):**
1. **Ler** `references/identidade-visual-belov.md` e a referência específica da tabela da Seção 2.
2. **Planejar** uma tarefa em `specs/tarefas/pendentes/` listando telas, componentes e assets afetados em `App/`.
3. **Perguntar `Posso executar?`** e aguardar aprovação explícita.
4. **Executar** reutilizando os componentes oficiais em `App/src/components/belov/` e garantindo os 4 SVGs oficiais replicados em `App/public/img/` (ou `App/img/`).
5. **Validar** (`npm run lint`, `npm run build` e conferência visual Dark/Light em desktop e 390px), **auditar** com a Seção 5 e **registrar** no HTML mensal do Harness.

---

## 4. Regras Inegociáveis (Do / Don't por Contexto)

| Contexto | ✅ Faça | ❌ Não faça |
|----------|--------|------------|
| **Logo da Belov (4 SVGs)** | Usar exclusivamente os 4 SVGs oficiais replicados em `App/public/img/` (ou `App/img/`): `logobelov_modoclaro.svg` / `logobelov_modoescuro.svg` (completo) e `logobelovreduz_modoclaro.svg` / `logobelovreduz_modoescuro.svg` (reduzido), via `BelovLogo`, `BelovMark` e `BelovSystemBrand` | Desenhar a logo da Belov manualmente em `<svg>`, gerar `logo_belov*.svg` por código, usar PNGs legados (`logobelov*.png`), inverter cor com filtro CSS ou referenciar `../img/` fora de `App/` |
| **Identidade e UI** | Usar tokens CSS de `globals.css`, fonte `Inter`, um único azul de ação por área, cor = significado e editar a marca só em `identidade-visual-belov.md` | Hardcodar hex fora da paleta, usar gradientes fora do avatar/esfera ou alterar cor de marca direto em componente |
| **Next.js e Shell** | Configurar `devIndicators: false` em `next.config.ts`, `suppressHydrationWarning` em `<html>` e `<body>`, sidebar retrátil (`260px` ↔ `72px`) com botão no rodapé, perfil no canto superior direito fora do `max-w-[1400px]` e `<PageHeader>` com ícone + título + descrição em toda tela central | Deixar badge "N" do `next dev` sobrepondo "Sair", manter `Geist` do template inicial ou abrir tela interna sem `<PageHeader>` completo |
| **Login e Ícones** | Iniciar o sistema em `/` com a Tela de Login padrão Belov (Light-first, `BelovSystemBrand` responsivo) e gerar ícone esférico + favicons via `gerar-assets-sistema.mjs` | Transformar a marca do Login em PNG composto ou copiar ícones de bancos legados |
| **UX e Dados** | Rankings em `HorizontalRanking`, estados `"Validando..."`/`"Carregando dados..."`, `ErrorBanner` com `"Tentar Novamente"`, `ConfirmDialog` + Desfazer em exclusões, mensagens em pt-BR orientadas à ação e WCAG AA | Gráfico de pizza/rosca multicolorido, excluir sem confirmação/reversão, exibir `"Erro 500"`/stack traces ou botões de ícone sem `aria-label` |
| **Escopo e Harness** | Conectar Login e App Shell ao RM do projeto via callbacks (`onEntrar`, `usuario`, `onSair`) mantendo tudo isolado em `App/` | Criar/alterar autenticação, sessão ou permissões dentro da skill, ou gravar segredos em `specs/` |

---

## 5. Checklist de Auditoria UX/UI

### Identidade, Logos e Setup
- [ ] Os 4 SVGs oficiais da Logo Belov estão replicados em `App/public/img/` (ou `App/img/`) e todas as referências de logo (Login, sidebar aberta, sidebar recolhida, cabeçalhos/rodapés) usam exclusivamente esses arquivos conforme tema claro/escuro.
- [ ] `App/src/app/layout.tsx` usa `Inter`, `scriptTemaInicial` e `suppressHydrationWarning` em `<html>` e `<body>`.
- [ ] `App/next.config.ts` (ou `.mjs`/`.js`) define `devIndicators: false`.
- [ ] Tokens de `globals.css` aplicados sem cores fora da paleta; gradiente apenas no avatar e na esfera; um único azul de ação por área; cor = significado.

### Login, Shell e Telas Internas
- [ ] Rota raiz (`/`) abre na Tela de Login padrão Belov conforme [`geracao-icones-e-login.md`](references/geracao-icones-e-login.md) §4.4 (conferida em 2560px, 1920px, 1366px, tablet e 390px/320px).
- [ ] Sidebar retrátil (`260px` ↔ `72px` com `BelovLogo` / `BelovMark`) com botão de recolher/expandir no rodapé; Tema + Perfil encostados no canto superior direito fora do `max-w-[1400px]`.
- [ ] Toda tela central inicia com `<PageHeader>` contendo ícone azul, título H1 (26px) e descrição (`subtitulo`).
- [ ] Ícone esférico e favicons gerados pelo script oficial (sem `src/app/favicon.ico` legado).

### UX, Acessibilidade e Harness
- [ ] Feedback contextual em carregamentos, `ErrorBanner` com `"Tentar Novamente"`, `ConfirmDialog`/Desfazer em exclusões, `EmptyState` acionável e pt-BR humano.
- [ ] Teclado, foco visível azul, modais com Esc/backdrop/focus trap, contraste WCAG AA em Dark e Light, `aria-label` em botões de ícone, labels associados e zero rolagem horizontal em 390px.
- [ ] Autenticação/sessão (RM) preservada intacta; 100% do produto em `App/` sem `../`; tarefa planejada, aprovada e registrada no HTML mensal.
