# Identidade Visual Belov Engenharia — Fonte Única Editável

> **Este arquivo pertence ao Harness** (raiz do projeto, dentro da skill `Belov_Skill_UX_UI`) e é a **única fonte de verdade** da identidade corporativa Belov para todos os sistemas web da TI.
> Nunca copie este arquivo para dentro de `App/`. Quando a marca mudar, **edite apenas este documento** e peça ao agente (Gemini ou Claude):
>
> *"Sincronize a identidade visual Belov: leia `identidade-visual-belov.md` e propague as mudanças para `App/`."*
>
> O procedimento de sincronização está na Seção 9.

- **Versão da identidade:** 1.4
- **Última revisão:** 28/12/2026
- **Responsável:** TI Belov Engenharia

---

## 1. Marca institucional

| Item | Valor |
|------|-------|
| Nome institucional | **Belov Engenharia** |
| Assinatura curta | **BELOV** (sempre em caixa alta) |
| Símbolo gráfico | Grade **2×2** de 4 quadrados vazados, bordas espessas e cantos levemente arredondados (mosaico/janela), imediatamente à esquerda da palavra BELOV |
| Tipografia da assinatura | Geométrica sans-serif, bold/extrabold (desenhada em vetor: não depende de fonte instalada) |
| Assinatura do ecossistema Hub | `[4 quadrados] BELOV │ hub`: barra vertical fina + "hub" em serifada itálica minúscula |

### 1.1 Cores da assinatura

| Contexto | Cor |
|----------|-----|
| Modo claro (Login claro, Hub, documentos claros, sidebar clara) | Azul institucional **`#0F62AC`** |
| Modo escuro (sidebar escura) | Branco **`#FFFFFF`** |
| Destaque no Login escuro (título "Acesso", BELOV do lockup dark) | Azul claro **`#4AA3E8`** |

### 1.2 Geometria vetorial oficial do logo (viewBox `0 0 569 100`)

- Quadrados: 4 retângulos de 34×34 (raio 5) com traço 12, origens em (0,0), (54,0), (0,54), (54,54) + deslocamento 6.
- Palavra BELOV: começa em x=126, traço 20, cantos em esquadria; "V" é polígono sólido.
- Implementações oficiais: `resources/components/BelovLogo.tsx` (React, `currentColor`) e `logoBelovGrupo()` em `resources/scripts/gerar-assets-sistema.mjs` (SVG/PNG).

---

## 2. Tokens de cor (sistema interno)

Tema **Dark padrão** nas telas logadas; **Light** aplicado pela classe `.light` no `<html>`.

| Token | Dark (padrão) | Light | Uso |
|-------|---------------|-------|-----|
| `--bg` | `#0d1219` | `#f1f5f9` | Fundo da aplicação |
| `--surface` | `#16202c` | `#ffffff` | Cards, painéis, sidebar |
| `--surface-hover` | `#1c2938` | `#f8fafc` | Hover de linhas e itens |
| `--surface-active` | `#1e2b3c` | `#e2e8f0` | Item de menu ativo |
| `--border` | `#2b3a4a` | `#cbd5e1` | Bordas 1px e grade de gráficos |
| `--text-main` | `#e2e8f0` | `#0f172a` | Texto principal |
| `--text-muted` | `#8b9bb4` | `#475569` | Texto secundário, rótulos |
| `--primary` | `#3498db` | `#3498db` | Ação/informação: ícones de título, bordas ativas, foco, rankings |
| `--primary-hover` | `#2980b9` | `#2980b9` | Hover de elementos azuis |
| `--primary-deep` | `#1f618d` | `#1f618d` | Azul profundo |
| `--primary-text` | `#5dade2` | `#1f618d` | Azul para **texto/links** (contraste AA) |
| `--action` | `#2471a3` | `#2471a3` | Fundo do botão primário com texto branco (AA 5,3:1) |
| `--action-hover` | `#1f618d` | `#1f618d` | Hover do botão primário |
| `--success` | `#2ecc71` | `#27ae60` | Sucesso / apto / ativo (preenchimentos, gráfico mensal) |
| `--danger` | `#e74c3c` | `#c0392b` | Erro / exclusão / sair |
| `--warning` | `#f1c40f` | `#f39c12` | Atenção / pendente / média |
| `--alert` | `#f39c12` | `#f39c12` | Avisos (ex.: Caps Lock) |
| `--success-text` | `#2ecc71` | `#1e8449` | Texto verde com contraste AA |
| `--danger-text` | `#ef7a6e` | `#a93226` | Texto vermelho com contraste AA |
| `--warning-text` | `#f4d03f` | `#9a5b00` | Texto âmbar com contraste AA |

> **Por que existem `--primary-text`, `--action` e `*-text`?** `#3498db` com texto branco tem contraste de 3,1:1, abaixo do WCAG AA (4,5:1). Nos dois temas, o azul vivo `--primary` continua sendo o azul de **acento** (ícones, bordas, foco, barras). O texto e os botões com texto branco usam as variantes AA. Ver `specs/projeto/decisoes.md`.

### 2.1 Superfícies translúcidas (badges e alertas)

Fundo **10% a 18%** da cor semântica + borda **30%** + texto **100%** (variante `*-text`).
Utilitários prontos: `tom-info`, `tom-sucesso`, `tom-perigo`, `tom-atencao`, `tom-neutro`.

### 2.2 Cor = significado (regra inegociável)

| Cor | Significado |
|-----|-------------|
| Azul | Ação, informação, ícones de título, item ativo |
| Verde | Sucesso, apto, ativo, validado |
| Vermelho | Erro, exclusão, sair, reprovado |
| Amarelo/âmbar | Atenção, pendente, média, avisos |

- Nunca usar cores fora da paleta nem gradientes arbitrários.
- Gradientes são permitidos **apenas** em: (1) avatar circular do usuário (`linear-gradient(135deg, #2980b9, #3498db)`) e (2) esfera do ícone oficial do sistema.
- Um único azul de ação por tela.

---

## 3. Tokens da Tela de Login

| Token | Light (padrão do Login) | Dark |
|-------|-------------------------|------|
| `--login-bg` | `#BEDFF4` | `#0D1B2A` |
| `--login-card` | `#FFFFFF` | `#16263A` |
| `--login-shadow` | `0 10px 30px rgba(15,98,172,0.12)` | `0 10px 30px rgba(0,0,0,0.35)` |
| `--login-title` | `#0F62AC` | `#4AA3E8` |
| `--login-text` / `--login-label` | `#1E293B` | `#E2E8F0` |
| `--login-muted` (apoio / placeholder) | `#64748B` | `#8B9BB4` |
| `--login-input-bg` | `#FFFFFF` | `#0F1D2E` |
| `--login-input-border` | `#CBD5E1` | `#2F4560` |
| `--login-focus` | `#0F62AC` | `#4AA3E8` |
| `--login-btn` / hover | `#0F62AC` / `#0C5190` | `#1769B5` / `#1F7ACC` |
| `--login-toggle` / borda (fundo transparente) | `#334155` / `#7FA9C6` | `#8B9BB4` / `#2F4560` |
| `--login-brand-text` (título e linha da marca) | `#2D333A` | `#E2E8F0` |
| `--login-brand-belov` (logo BELOV na marca) | `#0F62AC` | `#4AA3E8` |
| `--caps-lock` | `#B9770E` (âmbar AA sobre branco) | `#F39C12` |

---

## 4. Tipografia

| Elemento | Especificação |
|----------|---------------|
| Família | **Inter** via `next/font/google` (pesos 300, 400, 500, 600, 700) |
| Base | 14px |
| H1 de página | 26px, peso 500–600, com ícone azul à esquerda |
| KPI valor | 30px, peso 700, `tabular-nums` |
| KPI rótulo | 13px, peso 500, uppercase, muted |
| H2 de card | 18px, peso 500–600, com divisor inferior |
| H3 de painel | 16px, peso 600 |
| Rótulos info-grid | 11px, peso 600, uppercase |
| Códigos, IDs, CPF | Fonte monoespaçada |
| Nome do sistema no lockup | Serifada itálica minúscula: Georgia / Playfair Display Italic |

---

## 5. Raios, bordas e sombras

| Raio | Uso |
|------|-----|
| 6px (`rounded-btn`) | Botões, selects, badges de código |
| 8px (`rounded-input`) | Inputs do login, alertas, sub-blocos |
| 10px (`rounded-card`) | Cards e KPIs |
| 12px (`rounded-panel`) | Painéis de gráfico, badges pill |
| 14px (`rounded-modal`) | Modais e card de login |
| full | Avatar, botão de tema, pill de perfil, filtros pill |

Superfícies planas, bordas de **1px**, sombras discretas (`--shadow-card`); sombra elevada apenas em modais, toasts e card de login.

---

## 6. Padrão oficial de ícones de sistemas (estilo Belov Hub)

- **Geometria:** círculo perfeito 1:1, fundo 100% transparente, sem bordas externas, sem texto na esfera, sem sombra projetada pesada.
- **Acabamento esférico:** gradiente radial suave com brilho especular no quadrante superior esquerdo (**cx=32%, cy=28%**), escurecendo para um tom profundo da mesma cor no quadrante inferior direito. Sem texturas, ruído ou aspecto plástico.
  - Implementação: `radialGradient` (corClara 0% → corClara 45% → corEscura 100%, r=78%) + camada de brilho branco (opacidade 0,38 → 0, r=34%).
- **Glifo:** símbolo vetorial único, minimalista, geométrico, chapado e de alto contraste, centralizado, ocupando **50% a 58% do diâmetro** (nítido em 16/32px no favicon, 44px no Hub e 250px+ no Login).
  - Branco `#FFFFFF` sobre esferas saturadas/escuras.
  - Azul Belov `#0F62AC` **apenas** sobre esfera pérola/prata-claro.

### 6.1 Catálogo de sistemas existentes (não repetir cores)

| Sistema | Esfera (clara → escura) | Glifo |
|---------|-------------------------|-------|
| ASO | Verde-esmeralda `#66B838 → #1F6B1A` | Cruz médica branca |
| Chamados | Azul-royal/marinho `#1E88E5 → #001F5B` | Headset/chat branco |
| EPI | Dourado-ocre metálico `#E2C96E → #9E7F2C` | Capacete de segurança branco |
| CDA | Roxo-índigo `#5C54A4 → #1F166E` | Galpão/caixas branco |
| EDF | Grafite/índigo-escuro `#2B304A → #0A0B14` | Chave inglesa branca |
| Aprovação | Pérola/prata-claro `#FFFFFF → #D8DCE8` | Check azul Belov `#0F62AC` |
| Educa Belov | Azul-cobalto `#1565C0 → #002266` | Capelo acadêmico branco |
| TranscriptionVid | Turquesa/petróleo `#26C6DA → #006064` | Microfone com ondas sonoras branco |

### 6.2 Cores sugeridas para novos sistemas

| Nome | Esfera | Situação |
|------|--------|----------|
| Turquesa/petróleo | `#26C6DA → #006064` | Em uso (TranscriptionVid) |
| Coral/terracota | `#FF7043 → #BF360C` | Disponível |
| Vinho/borgonha | `#D81B60 → #6A0028` | Disponível |
| Âmbar-laranja | `#FFA726 → #C65102` | Disponível |
| Azul-ardósia | `#5C85A6 → #1E3A52` | Disponível |
| Verde-musgo/oliva | `#8BC34A → #33691E` | Disponível |

> Ao criar um sistema novo, **adicione-o à tabela 6.1** e marque a cor como "Em uso" na 6.2.

---

## 7. Marca da Tela de Login (composição responsiva em HTML/CSS, sem PNG composto)

Na Tela de Login, a marca **não** é renderizada como um único PNG achatado: ela é composta dinamicamente em HTML/CSS pelo componente `BelovSystemBrand` com os **três elementos separados**, preservando a proporção ~3:1 e escalando proporcionalmente de celulares (320px) a monitores grandes (1920px/2560px+) via `container-type: inline-size` (`cqw`):

- **Bloco esquerdo (`31cqw`, 1:1):** ícone esférico da aplicação (`/img/icone_<slug>.svg` ou `<EsferaBelov />`), mantendo 100% das cores originais em Light e Dark.
- **Espaço horizontal:** `5.5cqw` entre o ícone e o bloco de texto.
- **Bloco direito (`flex-1 min-w-0`):**
  - Em cima, alinhado à esquerda: título real do sistema em HTML (`font-serif-italic` minúsculo, `--login-brand-text`: `#2D333A` no Light / `#E2E8F0` no Dark), com escala fluida em `cqw` ajustada ao comprimento do nome.
  - Ao meio: linha horizontal contínua (`1.5px` a `2.5px`, mesma cor `--login-brand-text`).
  - Embaixo, alinhado à direita: arquivo oficial **`logobelov.png`** replicado para dentro da pasta `img` da aplicação em `App/` (`App/public/img/logobelov.png` em Next.js → `/img/logobelov.png`; ou `App/img/logobelov.png` em projetos fora do Next.js), nunca usando `<BelovLogo />` SVG na Tela de Login nem referenciando `../img/logobelov.png` do Harness. No modo claro (`#BEDFF4`) exibe a imagem original (`#0F62AC`); no modo escuro (`#0D1B2A`) aplica filtro CSS para tom azul claro equivalente a `#4AA3E8`.

---

## 8. Arquivos gerados por sistema (dentro de `App/`)

| Arquivo | Tamanho | Descrição |
|---------|---------|-----------|
| `public/img/logobelov.png` | 776×183 | Logo oficial Belov (replicada de `img/logobelov.png` do Harness para dentro de `App/`; **obrigatória na Tela de Login**) |
| `public/img/icone_<slug>.svg` / `.png` | 512×512 | Esfera 1:1 da aplicação (usada no `BelovSystemBrand` e catálogos) |
| `public/img/logo_belov.svg` | 569×100 | BELOV branco (sidebar escura) |
| `public/img/logo_belov_azul.svg` | 569×100 | BELOV `#0F62AC` |
| `public/favicon.ico` | 16, 32, 48 | Favicon multi-tamanho |
| `public/favicon.png` | 64×64 | Favicon PNG |
| `src/app/icon.png` | 192×192 | Ícone nativo do App Router |
| `src/app/apple-icon.png` | 180×180 | Apple touch icon (fundo branco, exigência do iOS) |

> **Sistemas legados fora do Next.js (opcional):** se um sistema externo exigir PNG único estático (`sis_<slug>.png` / `_dark.png`), passe `--com-lockup-png` ao script gerador. Nos sistemas web da skill, use sempre a composição viva em `BelovSystemBrand`.

---

## 9. Procedimento de sincronização (marca → `App/`)

Sempre que este documento mudar, o agente deve, **após aprovação** (`Planejar -> Aprovar -> Executar`):

1. Ler este arquivo inteiro e listar as diferenças em relação aos destinos abaixo.
2. Atualizar os tokens CSS em `App/src/app/globals.css` (Seções 2, 3, 4 e 5), mantendo o mesmo nome de variável.
3. Se o projeto usa Tailwind v3, atualizar `App/tailwind.config.ts` com base em `resources/tailwind.config.belov.ts`.
4. Atualizar o bloco `MARCA` em `App/scripts/gerar-assets-sistema.mjs` (Seções 1.1, 6 e 7) e, se a geometria do logo mudou, `logoBelovGrupo()` e `BelovLogo.tsx`.
5. Executar `npm run gerar-assets` em `App/` para regerar SVG, PNG e favicon.
6. Executar `npm run lint` e `npm run build` e conferir visualmente Login (Light/Dark) e uma tela logada (Dark/Light).
7. Refletir as mesmas mudanças nos arquivos da própria skill (`resources/globals.css`, `resources/tailwind.config.belov.ts`, `resources/scripts/gerar-assets-sistema.mjs`, `resources/components/`).
8. Registrar a atividade no HTML mensal do Harness.
