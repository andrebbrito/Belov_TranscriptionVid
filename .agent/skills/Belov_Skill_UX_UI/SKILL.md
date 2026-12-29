---
name: Belov_Skill_UX_UI
description: Skill oficial e fonte única de verdade de UX e UI da TI da Belov Engenharia para sistemas web em Next.js (App Router + TypeScript) com Tailwind CSS v4 (fallback v3), compatível com Gemini/Antigravity e Claude Code e estruturada sob o Harness Belov Engenharia. Define a identidade visual corporativa editável (references/identidade-visual-belov.md), princípios de UX (feedback, progressive disclosure, proteção contra perda de dados, acessibilidade WCAG AA), regras de UI (tokens Dark/Light, cor = significado, tipografia Inter, raios), a Tela de Login padrão Belov, App Shell, Dashboard com drill-down, CRUD e Histórico/Auditoria, além do procedimento determinístico de geração automática de ícone esférico (estilo Belov Hub), lockup 3:1 Light/Dark e favicon via script SVG -> PNG/ICO. Deve ser ativada sempre que o usuário pedir para criar, padronizar, revisar ou auditar telas, layout, tema, cores, login, dashboard, gráficos, formulários, tabelas ou componentes de um sistema web da Belov; iniciar um novo sistema (nome, ícone, logo, favicon, lockup); gerar ou trocar ícones e favicon; ou atualizar/sincronizar a identidade visual Belov em App/. A skill cobre somente UI (layout) e UX (comportamento e navegabilidade): autenticação, sessão e permissões são do projeto destino (hoje via RM).
---

# Belov_Skill_UX_UI

Skill que padroniza **todos os sistemas web da TI da Belov Engenharia** sob o mesmo layout, a mesma identidade visual, a mesma geração automática de ícones e favicon e a mesma experiência do usuário, unindo **UX** (experiência humana) e **UI** (ponte simples e clara) de forma inseparável.

> **Harness Belov Engenharia:** esta skill segue `Belov_skill_specs-gestao-tarefas`. Toda alteração passa por **Planejar -> Aprovar -> Executar** (tarefa em `specs/tarefas/pendentes/`, pergunta explícita **`Posso executar?`**, registro no HTML mensal). Todo produto gerado (código, assets, favicon) fica **100% dentro de `App/`**, sem referências `../` para o Harness.

## Recursos e Referências

| Arquivo | Conteúdo |
|---------|----------|
| [`references/identidade-visual-belov.md`](references/identidade-visual-belov.md) | **Fonte única editável da marca** (tokens, logo, catálogo de ícones, lockup, login, sincronização). Pertence ao Harness. |
| [`references/ux-guidelines.md`](references/ux-guidelines.md) | Feedback, proteção de dados, progressive disclosure, A11y, responsividade, microcopy |
| [`references/geracao-icones-e-login.md`](references/geracao-icones-e-login.md) | Fluxo obrigatório de ícone + lockup + favicon e especificação da Tela de Login |
| [`references/blueprints-nextjs.md`](references/blueprints-nextjs.md) | Instalação, layout raiz, Login, App Shell, Dashboard, CRUD, Histórico, catálogo de componentes |
| [`references/charts-and-data-viz.md`](references/charts-and-data-viz.md) | Barras mensais, rankings horizontais, KPIs, drill-down |
| `resources/globals.css` | Tokens Tailwind v4 (`@import "tailwindcss"` + `@theme inline` + CSS Variables Dark/Light + Login) |
| `resources/tailwind.config.belov.ts` | Fallback Tailwind v3 com as mesmas classes |
| `resources/scripts/gerar-assets-sistema.mjs` | Gerador SVG → PNG/ICO (`@resvg/resvg-js` + empacotador ICO próprio) |
| `resources/assets-src/` | Exemplo genérico de `sistema.json` e glifo para o gerador |
| `resources/components/*.tsx` · `resources/lib/*.ts` | Componentes React/TypeScript prontos e utilitários (tema, formatação pt-BR) |

> **Escopo da skill: somente UI (layout) e UX (comportamento e navegabilidade).** Autenticação, sessão, permissões e integrações de dados **não** fazem parte da skill. Hoje a autenticação dos sistemas da TI é feita pelo **RM**: os componentes `LoginCard` e `AppShell` apenas recebem callbacks e dados do projeto (`onEntrar`, `usuario`, `onSair`).

---

## 1. Gatilhos: quando usar esta skill

- Criar ou alterar **qualquer tela** de um sistema web da Belov (login, dashboard, cadastro, histórico, modais, formulários, tabelas, gráficos).
- **Iniciar um novo sistema:** definir nome, cor da esfera, glifo, gerar ícone, lockup e favicon.
- Trocar tema, cores, tipografia ou componentes; padronizar um sistema legado.
- **Auditar** uma tela quanto a UX/UI (Checklist, Seção 7).
- **Sincronizar a identidade** depois de editar `identidade-visual-belov.md`.

## 2. Fluxo de trabalho obrigatório

1. **Ler** `references/identidade-visual-belov.md` (sempre) e a referência específica da tarefa.
2. **Planejar** em `specs/tarefas/pendentes/` (padrão do Harness) indicando telas, componentes e assets afetados dentro de `App/`.
3. **Perguntar `Posso executar?`** e aguardar.
4. **Executar** usando os componentes de `resources/components/` (copiados para `App/src/components/belov/`). Não reinventar o que já existe.
5. **Validar:** `npm run lint`, `npm run build` e inspeção visual nos modos Dark e Light e em 390px e 1440px.
6. **Auditar** com o Checklist (Seção 7) e **registrar** no HTML mensal.

## 3. Princípios de UX (resumo, detalhes em `ux-guidelines.md`)

1. **Pessoas, não robôs:** fluxos curtos, linguagem humana em pt-BR, confiança.
2. **Feedback imediato:** texto contextual ("Validando...", "Carregando dados..."), alertas semânticos, banner de erro com **"Tentar Novamente"**, aviso de **Caps Lock**.
3. **Proteção contra perda de dados:** confirmação em exclusões e/ou **Desfazer**.
4. **Progressive disclosure:** KPIs + gráfico + rankings primeiro; detalhes em drill-down, acordeões (Expandir/Recolher Todos) e filtros.
5. **Zero sobrecarga visual:** nada de pizza multicolorida, cor só com significado, estados vazios claros.
6. **Acessibilidade:** teclado, Esc e backdrop em modais, `focus-visible` azul, contraste AA nos dois temas, `aria-label` em botões de ícone, labels associados.

## 4. Regras de UI (resumo, valores em `identidade-visual-belov.md`)

- **Consistência:** superfícies planas, bordas de 1px, sombras discretas, **Inter** como fonte única, **um único azul de ação por tela**.
- **Tema:** telas logadas **Dark-first** (alternância persistida em `localStorage`); Login **Light-first** (`#BEDFF4`).
- **Cor = significado:** azul = ação/informação; verde = sucesso; vermelho = erro/exclusão/sair; âmbar = atenção/pendente.
- **Gradientes** apenas no avatar do usuário e na esfera do ícone do sistema.
- **Raios:** 6 (botões) · 8 (inputs/alertas) · 10 (cards) · 12 (painéis/pills) · 14 (modais/login) · full.
- **Breakpoint único:** 768px (`md`).
- **Contraste:** texto azul usa `--primary-text`; botão primário usa `--action`; texto semântico usa `--*-text`.

## 5. Geração automática de ícone, lockup e favicon (obrigatório em todo sistema novo)

Resumo de `references/geracao-icones-e-login.md`:

1. **Propor** slug, nome curto, cor da esfera (sem repetir o catálogo §6.1) e glifo. Aguardar aprovação.
2. **Escrever** `App/assets-src/sistema.json` + `App/assets-src/glifo_<slug>.svg` (fragmento 512×512, centrado, 50–58% do diâmetro, `currentColor`).
3. **Executar** `npm run gerar-assets` em `App/` e garantir que `img/logobelov.png` do Harness esteja replicado em `App/public/img/logobelov.png` (ou `App/img/logobelov.png` fora do Next.js). São gerados `icone_<slug>.svg/.png`, `logo_belov.svg`, `logo_belov_azul.svg`, `favicon.ico` (16/32/48), `favicon.png`, `src/app/icon.png` e `src/app/apple-icon.png`. Na Tela de Login, `BelovSystemBrand` compõe o ícone + título real + linha + `/img/logobelov.png` em HTML/CSS responsivo (sem PNG composto e sem `<BelovLogo />` SVG).
4. **Conferir** visualmente e **atualizar o catálogo** em `identidade-visual-belov.md`.

## 6. Blueprints obrigatórios (detalhes em `blueprints-nextjs.md`)

1. **Tela de Login padrão Belov (tela inicial obrigatória em `/`):** todo sistema inicia pela Tela de Login padrão Belov, idêntica em todos os sistemas; `BelovSystemBrand` compõe o ícone da aplicação, o título real, a linha divisória e o arquivo oficial `logobelov.png` (replicado para a pasta `img` dentro de `App/`, isto é, `App/public/img/logobelov.png` em Next.js ou `App/img/logobelov.png` fora do Next.js) em HTML/CSS responsivo (sem PNG composto e sem `<BelovLogo />` SVG), escalando de celulares a monitores.
2. **App Shell autenticado:** sidebar retrátil de 260px (ou 72px somente ícones, com botão de abrir/fechar no rodapé da própria barra lateral e estado salvo em `localStorage`), item ativo com borda azul de 4px, barra de utilidades (tema + Pill de Perfil → Modal) encostada bem no canto superior direito da página (fora do `max-w-[1400px]`), e cabeçalho obrigatório `<PageHeader>` (ícone azul + título H1 + descrição da tela) em toda tela central.
3. **Dashboard analítico:** cabeçalho com filtros pill, 4 KPIs, gráfico mensal verde com drill-down (modal de até 1000px com acordeões) e 2 rankings horizontais.
4. **Cadastro/CRUD:** 2 colunas, `SearchableSelect`, validação clara, confirmação + Desfazer.
5. **Histórico/Auditoria:** busca, filtros, `SegmentedControl` de status, tabela com badges e modal de auditoria.

### Do / Don't

| ✅ Faça | ❌ Não faça |
|--------|------------|
| Usar os tokens (`bg-surface`, `text-muted`, `border-border`, `tom-sucesso`) | Hex soltos no JSX ou cores fora da paleta |
| Ranking em barras horizontais com valor e % | Gráfico de pizza/rosca multicolorido |
| "Validando..." com spinner e botão desabilitado | Botão clicável durante o envio |
| `ConfirmDialog` + toast "Desfazer" em exclusões | Excluir com um clique sem retorno |
| `aria-label` em todo botão de ícone | Ícone sem nome acessível |
| Mensagens em pt-BR orientadas à ação | "Erro 500", termos técnicos ou em inglês |
| Gerar ícones e favicon pelo script oficial | Desenhar logos "à mão" ou copiar PNGs antigos |
| Replicar `img/logobelov.png` em `App/public/img/logobelov.png` e usá-lo na Tela de Login | Usar `<BelovLogo />` SVG na Tela de Login ou referenciar `../img/` fora de `App/` |
| Editar a marca só em `identidade-visual-belov.md` | Mudar a cor da marca direto num componente |
| Um botão primário azul por área | Vários botões azuis competindo |
| Receber login/sessão do projeto via `onEntrar`, `usuario` e `onSair` (RM) | Implementar autenticação, guardar credenciais ou criar sessão dentro da skill |

## 7. Checklist de auditoria UX/UI

**Identidade e UI**
- [ ] Tokens de `globals.css`; nenhuma cor fora da paleta; gradiente só no avatar e na esfera.
- [ ] `App/src/app/layout.tsx` usa fonte `Inter` (sem `Geist`), `scriptTemaInicial` e `suppressHydrationWarning` em `<html>` e `<body>` (sem piscada de tema nem erro de hidratação por extensões de navegador).
- [ ] `App/next.config.ts` (ou `.mjs`/`.js`) define `devIndicators: false`, removendo o badge flutuante "N" / painel "Preferences" do Next.js em desenvolvimento.
- [ ] Inter como fonte única; toda tela central inicia com `<PageHeader>` contendo **ícone azul + título H1 (26px) + descrição (`subtitulo`) do que é a tela**; KPIs de 30px `tabular-nums`; códigos em monoespaçada.
- [ ] Sidebar retrátil no desktop (`260px` aberta ↔ `72px` somente ícones) com botão de abrir/fechar no rodapé da barra lateral; painel de perfil + alternador de tema encostado bem no canto superior direito da página (fora do `max-w-[1400px]`).
- [ ] Raios e bordas conforme a tabela; sombras discretas.
- [ ] Um único azul de ação por tela; cor = significado em badges, alertas e gráficos.
- [ ] Logo BELOV oficial na sidebar (30px); ícone, lockup e favicon gerados pelo script.

**Login**
- [ ] Rota inicial (`/`) abre na Tela de Login padrão Belov com `BelovSystemBrand` em composição responsiva HTML/CSS (ícone da aplicação + título real + linha + `/img/logobelov.png` replicado em `App/public/img/logobelov.png`, sem imagem PNG composta e sem `<BelovLogo />` SVG), mantendo as cores do ícone no modo escuro.
- [ ] Layout, medidas e cores oficiais (Light-first `#BEDFF4`, botão de tema 40×40 transparente, card 380px, conferido em 2560px, 1920px, 1366px, tablet e celular 390px/320px sem rolagem horizontal).
- [ ] Placeholders `"Digite seu usuário"` / `"Digite sua senha"`, olho da senha, aviso `"Aviso: Caps Lock está ativado!"`, `"Validando..."` com spinner e alerta inline acima dos campos.

**UX**
- [ ] Todo carregamento tem texto contextual; toda falha tem "Tentar Novamente".
- [ ] Exclusões com confirmação e/ou Desfazer.
- [ ] Visão decisória primeiro; detalhes em drill-down, acordeões e filtros.
- [ ] Estados vazios com orientação e ação.
- [ ] Mensagens em pt-BR, humanas e acionáveis.

**Acessibilidade e responsividade**
- [ ] Navegável por teclado; foco visível azul; modais fecham com Esc e backdrop e prendem o foco.
- [ ] Contraste AA em Dark e Light; `aria-label` em botões de ícone; labels associados; erros com `aria-describedby`.
- [ ] Em 768px a sidebar vira barra superior; grids em 1 coluna; sem rolagem horizontal da página em 390px.

**Harness**
- [ ] Nenhuma lógica de autenticação/sessão dentro dos componentes da skill (somente callbacks do projeto).
- [ ] Tudo em `App/`, sem `../` para fora; tarefa planejada, aprovada e registrada no HTML mensal; nenhum segredo em `specs/`.
