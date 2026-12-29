# Identidade Visual Belov Engenharia — Fonte Única Editável

> **Este arquivo pertence ao Harness** (raiz do projeto, dentro da skill `Belov_Skill_UX_UI`) e é a **única fonte de verdade** da identidade corporativa Belov para todos os sistemas web da TI.
> Nunca copie este arquivo para dentro de `App/`. Quando a marca mudar, **edite apenas este documento** e execute o procedimento da Seção 7.

- **Versão da identidade:** 1.5
- **Última revisão:** 29/12/2026
- **Responsável:** TI Belov Engenharia

---

## 1. Logos Oficiais da Belov (Regra Global Obrigatória)

Toda e qualquer referência à **Logo da Belov** em qualquer layout, tela, componente, cabeçalho, rodapé, sidebar ou relatório **DEVE** utilizar exclusivamente os **4 arquivos SVG oficiais** abaixo, definidos conforme o **formato** (completo ou reduzido) e o **modo do ambiente** (claro ou escuro):

| Arquivo oficial | Formato | Dimensão natural | Quando usar |
|-----------------|---------|------------------|-------------|
| `logobelov_modoclaro.svg` | **Completo** (ícone + nome BELOV, azul `#0F62AC`) | `776×183` | Layouts em **Modo Claro**: Tela de Login clara, sidebar expandida clara, cabeçalhos, rodapés e relatórios claros |
| `logobelov_modoescuro.svg` | **Completo** (ícone + nome BELOV, branco `#FFFFFF`) | `776×183` | Layouts em **Modo Escuro**: Tela de Login escura, sidebar expandida escura, cabeçalhos, rodapés e relatórios escuros |
| `logobelovreduz_modoclaro.svg` | **Reduzido** (apenas ícone 2×2 da marca, azul `#0F62AC`) | `111×111` | Layouts em **Modo Claro** com espaço compacto: sidebar recolhida (`72px`), usos reduzidos e favicon claro padrão do Harness |
| `logobelovreduz_modoescuro.svg` | **Reduzido** (apenas ícone 2×2 da marca, branco `#FFFFFF`) | `111×111` | Layouts em **Modo Escuro** com espaço compacto: sidebar recolhida (`72px`), usos reduzidos e favicon escuro padrão do Harness |

### 1.1 Transferência obrigatória do Harness (`img/`) para `App/`
- A origem dos 4 SVGs no repositório é a pasta `img/` na raiz do Harness (instalada/mantida pelo `Belov_skill_specs-gestao-tarefas`).
- **Ao criar ou atualizar qualquer aplicação em `App/`, transfira/replique obrigatoriamente os 4 arquivos SVG** de `img/` para a pasta `img` interna do projeto:
  - Projetos Next.js: `App/public/img/` (referenciados como `/img/logobelov_*.svg` e `/img/logobelovreduz_*.svg`).
  - Projetos fora do Next.js: `App/img/` (referenciados como `img/logobelov_*.svg` e `img/logobelovreduz_*.svg`).
- **Vinculação exclusiva interna:** todo componente (`BelovLogo`, `BelovMark`, `BelovSystemBrand`, `AppShell`) ou página do App vincula exclusivamente os arquivos dentro de `App/`. É **proibido**:
  - referenciar `../img/` fora de `App/`;
  - desenhar a logo da Belov manualmente via `<svg>` inline ou código gerador (`logo_belov.svg` / `logo_belov_azul.svg`);
  - usar arquivos PNG legados (`logobelov.png` / `logobelov_reduz.png`) ou filtros CSS para inverter cor no modo escuro.

### 1.2 Dados institucionais da marca

| Item | Valor |
|------|-------|
| Nome institucional | **Belov Engenharia** |
| Assinatura curta | **BELOV** (sempre em caixa alta) |
| Azul institucional (modo claro) | `#0F62AC` |
| Branco institucional (modo escuro) | `#FFFFFF` |
| Azul destaque no Login escuro (título "Acesso" e foco) | `#4AA3E8` |

---

## 2. Tokens de Cor — Sistema Interno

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
| `--primary-text` | `#5dade2` | `#1f618d` | Azul para **texto/links** (contraste WCAG AA) |
| `--action` | `#2471a3` | `#2471a3` | Fundo do botão primário com texto branco (AA 5,3:1) |
| `--action-hover` | `#1f618d` | `#1f618d` | Hover do botão primário |
| `--success` | `#2ecc71` | `#27ae60` | Sucesso / apto / ativo (preenchimentos, gráfico mensal) |
| `--danger` | `#e74c3c` | `#c0392b` | Erro / exclusão / sair |
| `--warning` | `#f1c40f` | `#f39c12` | Atenção / pendente / média |
| `--alert` | `#f39c12` | `#f39c12` | Avisos (ex.: Caps Lock) |
| `--success-text` | `#2ecc71` | `#1e8449` | Texto verde com contraste AA |
| `--danger-text` | `#ef7a6e` | `#a93226` | Texto vermelho com contraste AA |
| `--warning-text` | `#f4d03f` | `#9a5b00` | Texto âmbar com contraste AA |

> **Contraste WCAG AA:** `#3498db` sobre branco tem contraste 3,1:1 (abaixo de 4,5:1). Por isso, `--primary` permanece como acento visual (ícones, bordas, foco, barras), enquanto textos, links e botões com texto branco usam `--primary-text`, `--action` e `*-text`.

### 2.1 Superfícies translúcidas (badges e alertas)
Fundo **10% a 18%** da cor semântica + borda **30%** + texto **100%** (`*-text`). Utilitários prontos em `globals.css`: `tom-info`, `tom-sucesso`, `tom-perigo`, `tom-atencao`, `tom-neutro`.

### 2.2 Cor = significado (regra inegociável)

| Cor | Significado |
|-----|-------------|
| Azul | Ação, informação, ícones de título, item ativo |
| Verde | Sucesso, apto, ativo, validado |
| Vermelho | Erro, exclusão, sair, reprovado |
| Amarelo/âmbar | Atenção, pendente, média, avisos |

- Nunca usar cores fora da paleta nem gradientes arbitrários.
- **Gradientes permitidos apenas em:** (1) avatar circular do usuário (`linear-gradient(135deg, #2980b9, #3498db)`) e (2) esfera do ícone oficial do sistema.
- Um único azul de ação por área/tela.

---

## 3. Tokens de Cor — Tela de Login

Tema **Light padrão** (`#BEDFF4`), com alternância independente para Dark (`#0D1B2A`).

| Token | Light (padrão) | Dark |
|-------|----------------|------|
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
| `--login-brand-belov` (destaque institucional) | `#0F62AC` | `#4AA3E8` |
| `--caps-lock` | `#B9770E` | `#F39C12` |

---

## 4. Tipografia

| Elemento | Especificação |
|----------|---------------|
| Família principal | **Inter** via `next/font/google` (pesos 300, 400, 500, 600, 700) |
| Base | 14px |
| H1 de página (`PageHeader`) | 26px, peso 500–600, com ícone azul à esquerda e descrição abaixo |
| KPI valor | 30px, peso 700, `tabular-nums` |
| KPI rótulo | 13px, peso 500, uppercase, muted |
| H2 de card (`SectionTitle`) | 18px, peso 500–600, com divisor inferior |
| H3 de painel | 16px, peso 600 |
| Rótulos `InfoGrid` | 11px, peso 600, uppercase |
| Códigos, IDs, CPF | Fonte monoespaçada (`font-mono`) |
| Nome do sistema na marca do Login | Serifada itálica minúscula (`Georgia` / `Playfair Display Italic`) |

---

## 5. Raios, Bordas e Sombras

| Raio | Classe Tailwind | Uso |
|------|-----------------|-----|
| `6px` | `rounded-btn` | Botões, selects, badges de código |
| `8px` | `rounded-input` | Inputs do login, alertas, sub-blocos |
| `10px` | `rounded-card` | Cards e KPIs |
| `12px` | `rounded-panel` | Painéis de gráfico, badges pill |
| `14px` | `rounded-modal` | Modais e card de login |
| `9999px` | `rounded-full` | Avatar, botão de tema, pill de perfil, filtros pill |

Superfícies planas, bordas de **1px** (`--border`) e sombras discretas (`--shadow-card`); sombra elevada (`--shadow-elevated`) apenas em modais, toasts e card de login.

---

## 6. Padrão e Catálogo de Ícones de Sistemas (estilo Belov Hub)

- **Geometria:** círculo perfeito 1:1, fundo 100% transparente, sem bordas externas, sem texto na esfera e sem sombra projetada pesada.
- **Acabamento esférico:** gradiente radial suave com brilho especular no quadrante superior esquerdo (`cx=32%`, `cy=28%`, `r=78%` para o corpo + brilho branco `0.38 → 0` em `r=34%`), sem textura ou aspecto plástico.
- **Glifo:** símbolo vetorial único, minimalista, geométrico, chapado e de alto contraste, centralizado em `(256, 256)` ocupando **50% a 58% do diâmetro** (legível em 16px no favicon até 250px+ no Login).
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

### 6.2 Paleta sugerida para novos sistemas

| Nome | Esfera | Situação |
|------|--------|----------|
| Turquesa/petróleo | `#26C6DA → #006064` | Em uso (TranscriptionVid) |
| Coral/terracota | `#FF7043 → #BF360C` | Disponível |
| Vinho/borgonha | `#D81B60 → #6A0028` | Disponível |
| Âmbar-laranja | `#FFA726 → #C65102` | Disponível |
| Azul-ardósia | `#5C85A6 → #1E3A52` | Disponível |
| Verde-musgo/oliva | `#8BC34A → #33691E` | Disponível |

> Ao criar um sistema novo, **adicione-o à tabela 6.1** e marque a cor como "Em uso" na 6.2. O procedimento de geração do ícone e do favicon está em [`geracao-icones-e-login.md`](geracao-icones-e-login.md).

---

## 7. Procedimento de Sincronização (Marca → `App/`)

Sempre que este documento mudar, execute após aprovação (`Planejar -> Aprovar -> Executar`):

1. Ler este documento integralmente e listar as diferenças em relação aos destinos abaixo.
2. Atualizar os tokens CSS em `App/src/app/globals.css` (e `App/tailwind.config.ts`, se o projeto usar Tailwind v3), mantendo os mesmos nomes de variáveis.
3. Garantir que os 4 SVGs oficiais da Seção 1 estejam sincronizados entre `img/` (Harness) e `App/public/img/` (ou `App/img/` fora do Next.js).
4. Atualizar o bloco `MARCA` em `App/scripts/gerar-assets-sistema.mjs` se cores/fontes da esfera/lockup tiverem mudado, e executar `npm run gerar-assets` em `App/`.
5. Validar `npm run lint`, `npm run build` e conferência visual do Login (Light/Dark) e telas logadas (Dark/Light).
6. Quando a mudança for feita no repositório distribuidor, refletir as atualizações em `resources/globals.css`, `resources/tailwind.config.belov.ts`, `resources/scripts/gerar-assets-sistema.mjs` e `resources/components/`.
7. Registrar a atividade no HTML mensal do Harness.
