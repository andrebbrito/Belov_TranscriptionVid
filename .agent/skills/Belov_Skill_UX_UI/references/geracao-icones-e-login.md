# Assets do Sistema, Gerador Determinístico e Tela de Login

> Fonte única de verdade para: **(1)** inventário de imagens/ícones dentro de `App/`, **(2)** geração determinística do ícone esférico e favicons do sistema e **(3)** especificação visual e responsiva da Tela de Login padrão Belov.
> Tokens, paleta, catálogo de esferas e regra dos 4 SVGs oficiais da Logo Belov: [`identidade-visual-belov.md`](identidade-visual-belov.md).

---

## 1. Inventário Oficial de Assets em `App/`

Todo projeto em `App/` combina **dois grupos** de arquivos visuais (100% autocontidos dentro de `App/`, sem nunca referenciar `../img/`):

### 1.1 Logos oficiais da Belov (transferidos da pasta `img/` do Harness)

Copiados obrigatoriamente de `img/` (raiz do Harness) para `App/public/img/` (Next.js) ou `App/img/` (fora do Next.js) — **nunca gerados por script nem desenhados manualmente**:

| Arquivo em `App/public/img/` (ou `App/img/`) | Uso obrigatório |
|----------------------------------------------|-----------------|
| `logobelov_modoclaro.svg` (`776×183`) | Logo completa (ícone + BELOV) em **Modo Claro** (`BelovLogo`, `BelovSystemBrand`, cabeçalhos claros) |
| `logobelov_modoescuro.svg` (`776×183`) | Logo completa (ícone + BELOV) em **Modo Escuro** (`BelovLogo`, `BelovSystemBrand`, cabeçalhos escuros) |
| `logobelovreduz_modoclaro.svg` (`111×111`) | Logo reduzida (somente ícone 2×2) em **Modo Claro** (`BelovMark` na sidebar recolhida `72px` e espaços compactos) |
| `logobelovreduz_modoescuro.svg` (`111×111`) | Logo reduzida (somente ícone 2×2) em **Modo Escuro** (`BelovMark` na sidebar recolhida `72px` e espaços compactos) |

### 1.2 Assets exclusivos do sistema (gerados por `gerar-assets-sistema.mjs`)

| Arquivo em `App/` | Dimensão | Descrição |
|-------------------|----------|-----------|
| `public/img/icone_<slug>.svg` · `.png` | `512×512` | Esfera 1:1 do sistema (usada em `BelovSystemBrand` e catálogos) |
| `public/favicon.ico` | `16, 32, 48` | Favicon multi-tamanho (entradas PNG) |
| `public/favicon.png` | `64×64` | Favicon PNG |
| `src/app/icon.png` | `192×192` | Ícone nativo do Next.js App Router |
| `src/app/apple-icon.png` | `180×180` | Apple touch icon (fundo branco exigido pelo iOS) |

> **Favicon dos registros HTML do Harness (`specs/tarefas/registros/`):** assim que a aplicação em `App/` tiver seu ícone próprio gerado (`icone_<slug>.svg` ou `favicon.png`), copie esse ícone também para `img/` na raiz do Harness e atualize `<link rel="icon">` em `specs/tarefas/registros/_modelo.html` e no registro mensal (regra do Harness).
> **Sistemas legados fora do Next.js (opcional):** se um sistema externo exigir PNG único estático (`sis_<slug>.svg/.png` e `sis_<slug>_dark.svg/.png`), passe `--com-lockup-png` ao script gerador (que embute os SVGs oficiais `logobelov_modoclaro.svg` e `logobelov_modoescuro.svg` já replicados em `public/img/`).

---

## 2. Fluxo Determinístico de Geração (Ícone e Favicon)

Execute sempre ao **iniciar um novo sistema**, ao **trocar cor/glifo** ou na **sincronização de marca**. O resultado é idêntico no Claude e no Gemini porque a IA escreve apenas `sistema.json` + o glifo SVG, e o script oficial produz todas as saídas.

### Passo 1 — Propor identidade do sistema (aguardar aprovação)
1. Consultar o catálogo em [`identidade-visual-belov.md`](identidade-visual-belov.md) §6.1 e §6.2.
2. Propor ao usuário:
   - **slug** (`^[a-z0-9-]+$`, ex.: `frotas`);
   - **nome curto** para o lockup (minúsculo, ex.: `frotas`);
   - **cor da esfera** (`corClara → corEscura`) sem repetir sistemas existentes;
   - **glifo** minimalista representativo do domínio (descrito em uma frase) e **cor do glifo** (`#FFFFFF`, ou `#0F62AC` apenas em esfera pérola/prata).
3. Perguntar **`Posso executar?`** e aguardar aprovação.

### Passo 2 — Criar `sistema.json` e o glifo (dentro de `App/`)
Criar `App/assets-src/sistema.json`:

```json
{
  "slug": "frotas",
  "nome": "frotas",
  "corClara": "#26C6DA",
  "corEscura": "#006064",
  "corGlifo": "#FFFFFF",
  "glifo": "glifo_frotas.svg"
}
```

Criar `App/assets-src/glifo_<slug>.svg` como **fragmento SVG** (sem a tag `<svg>`) em coordenadas **512×512**:
- Centrado em **(256, 256)**, ocupando **50% a 58% do diâmetro** (~256 a ~297px, entre `x≈108` e `x≈404`).
- Usar `currentColor` (o script aplica `corGlifo`), formas chapadas (`fill="currentColor"`) ou traço grosso (`stroke-width` 30–40, `stroke-linecap="round"`), sem texto, gradiente ou sombra, legível em **16px**.

### Passo 3 — Garantir os 4 SVGs em `App/` e rodar o gerador
1. Confirmar que os 4 SVGs oficiais da Seção 1.1 já foram copiados de `img/` (Harness) para `App/public/img/`.
2. Copiar `resources/scripts/gerar-assets-sistema.mjs` para `App/scripts/`, adicionar `"gerar-assets": "node scripts/gerar-assets-sistema.mjs"` ao `App/package.json` e executar:

```bash
cd App
npm i -D @resvg/resvg-js            # apenas na primeira vez
npm run gerar-assets
# apenas rasterizar SVGs editados à mão:
node scripts/gerar-assets-sistema.mjs --somente-raster
# opcional (legados que exijam PNG único composto):
node scripts/gerar-assets-sistema.mjs --com-lockup-png
```

### Passo 4 — Conferir e registrar no catálogo
1. Remover `App/src/app/favicon.ico` se existir (o oficial é `App/public/favicon.ico`).
2. Conferir `public/img/icone_<slug>.png`, o favicon na aba do navegador (16/32px) e a Tela de Login nos modos Light e Dark.
3. Atualizar a tabela §6.1 e §6.2 de [`identidade-visual-belov.md`](identidade-visual-belov.md).

---

## 3. Determinismo e Template Opcional para Modelo de Imagem

- A esfera é gerada por código (`radialGradient` fixo); `@resvg/resvg-js` é binário pré-compilado (sem `node-gyp`) com renderização idêntica entre sistemas operacionais; o `.ico` usa empacotador próprio (ICONDIR + entradas PNG). Em Linux/CI, passe `--font <arquivo.ttf>` se usar `--com-lockup-png`.
- **Somente se o usuário pedir explicitamente** um ícone via modelo de imagem, use o template abaixo, salve em `App/public/img/icone_<slug>.png` e mantenha os favicons coerentes:

```text
Ícone de aplicativo corporativo, círculo perfeito 1:1 com fundo totalmente transparente,
sem bordas externas, sem texto e sem sombra projetada.
Esfera com acabamento sutil: gradiente radial suave com ponto de brilho especular no quadrante
superior esquerdo (32% horizontal, 28% vertical) na cor <COR_CLARA>, escurecendo progressivamente
até <COR_ESCURA> no quadrante inferior direito. Sem textura, sem ruído, sem aspecto plástico.
No centro, um único glifo vetorial minimalista, geométrico, chapado e de alto contraste
representando <DESCRIÇÃO_DO_GLIFO>, na cor <#FFFFFF ou #0F62AC>, ocupando entre 50% e 58%
do diâmetro, com folga generosa e legível em 16px.
Estilo: família de ícones "Belov Hub", moderno, limpo, plano com volume sutil.
Resolução 1024x1024, PNG com transparência.
```

---

## 4. Especificação da Tela de Login Padrão Belov (Obrigatória em `/`)

Modelo único para todos os sistemas internos da Belov. Layout, cores e textos são sempre idênticos — mudam apenas o **ícone esférico** e o **título** no componente `BelovSystemBrand`. O código TSX do blueprint está em [`blueprints-nextjs.md`](blueprints-nextjs.md) §3.

### 4.1 Composição viva da marca (`BelovSystemBrand`)
**Não transforme a marca em PNG composto.** O componente `BelovSystemBrand` monta os três elementos vivos em HTML/CSS via `container-type: inline-size` (`cqw`), escalando proporcionalmente de celulares (`320px–390px`) a monitores (`1366px`, `1920px`, `2560px+`):

| Parte | Especificação |
|-------|---------------|
| Container da marca | `.belov-brand-lockup` (`container-type: inline-size`), `flex: 0 1 760px` no desktop e `max-w-[320px]` no mobile (`≤ 768px`) |
| Ícone da aplicação (esquerda) | `w-[31cqw]` (1:1), `/img/icone_<slug>.svg`, fundo transparente, 100% das cores originais em Light e Dark |
| Espaço ícone ↔ texto | `gap-[5.5cqw]` |
| Título da aplicação (direita, topo) | Texto HTML real em `font-serif-italic` minúsculo (`--login-brand-text`), escala fluida em `cqw` ajustada ao tamanho do nome |
| Linha divisória (direita, meio) | `w-full`, espessura `clamp(1.5px, 0.28cqw, 2.5px)`, cor `--login-brand-text` |
| Logo BELOV (direita, base) | `<BelovLogo responsivo priority />` (`self-end`, altura `clamp(16px, 5.6cqw, 43px)`), carregando `/img/logobelov_modoclaro.svg` no Light e `/img/logobelov_modoescuro.svg` no Dark |

### 4.2 Medidas, cores e estados do Login

| Elemento | Especificação |
|----------|---------------|
| Fundo | `min-h-dvh`, liso: `--login-bg` (`#BEDFF4` Light padrão / `#0D1B2A` Dark) |
| Espaçamento geral | Centralizado horizontal e verticalmente; padding `80px clamp(24px, 7vw, 9vw)`; gap marca ↔ card `clamp(48px, calc(26vw - 225px), 260px)` |
| Mobile (`≤ 768px`) | Coluna única, padding `80px 20px 40px`; marca (`max-w-[320px]`) acima do card (`max-w-[380px]`), gap `40px` |
| Botão de tema | `top: 20px; right: 20px`, circular `40×40`, fundo transparente (`--login-toggle-fg` / `--login-toggle-border`), lua no Light / sol no Dark, persistido em `belov-tema-login` |
| Card | Largura `380px`, raio `14px`, padding `36px 30px 32px`, `--login-card` + `--login-shadow` |
| Título | `"Acesso"`, centralizado, `28px` bold, `margin-bottom: 28px`, `--login-title` |
| Alerta | Inline semântico (`erro`, `atencao`, `sucesso`), centralizado acima dos campos (`padding: 14px 18px`, `14px`, raio `8px`, `margin-bottom: 20px`) |
| Rótulos | `"Usuário"` e `"Senha"`, `14px` semibold, `margin-bottom: 8px`, `--login-label` |
| Campos | Inter `15px`, `padding: 13px 14px`, raio `8px`, borda `1px` `--login-input-border`, fundo `--login-input-bg`, placeholders `"Digite seu usuário"` e `"Digite sua senha"` (`--login-muted`), `margin-bottom: 20px`, foco `--login-focus` |
| Senha | `padding-right: 48px` + botão de olho `40×40` (`right: 4px`, `EyeOff`/`Eye`, `aria-label` e `aria-pressed`) |
| Caps Lock | Aviso âmbar (`--caps-lock`) abaixo da senha em `onKeyUp` e `onMouseDown`: `"Aviso: Caps Lock está ativado!"` |
| Botão | Largura total, `"Entrar"`, `15px` semibold, texto branco, raio `8px`, `margin-top: 5px`, `padding: 14px`, `--login-btn` / `--login-btn-hover`; desabilitado (`opacity: 0.7`) com spinner + `"Validando..."` durante o envio |

### 4.3 Sistemas com tela própria (ex.: GLPI) e HTML/CSS standalone
- **Sistemas legados com tela própria (ex.: GLPI):** nunca substituir o formulário nem remover campos ocultos/CSRF; estilizar apenas por CSS seguindo a ordem da Seção 4.2 (fundo/marca → título e botão → dimensões do card → espaçamentos → rótulos/campos → olho da senha e tema escuro se suportados). Só usar PNG único (`--com-lockup-png`) se o sistema legado não aceitar marca em HTML/CSS.
- **Projetos fora do Next.js (HTML/CSS standalone):** replicar a mesma estrutura `.belov-brand-lockup` (`container-type: inline-size`) usando `img/icone_<slug>.svg` e os SVGs `img/logobelov_modoclaro.svg` / `img/logobelov_modoescuro.svg` (replicados em `App/img/`), aplicando os tokens de `identidade-visual-belov.md` §3.

### 4.4 Conferência obrigatória da Tela de Login
- [ ] Marca composta em HTML/CSS via `BelovSystemBrand` usando `/img/logobelov_modoclaro.svg` (Light) e `/img/logobelov_modoescuro.svg` (Dark), replicados em `App/public/img/` (ou `App/img/`), sem PNG composto, sem SVG desenhado à mão e sem `../img/`.
- [ ] Modo escuro exibe `logobelov_modoescuro.svg` nativamente (branco `#FFFFFF`, sem filtro CSS) e preserva 100% das cores originais do ícone esférico.
- [ ] Proporção e zero rolagem horizontal conferidas em **2560px**, **1920px**, **1366px**, **tablet (769–1024px)** e **celular (390px e 320px)**.
- [ ] Placeholders oficiais, olho da senha, aviso de Caps Lock, estado `"Validando..."` e alerta inline validados com a autenticação real do projeto (RM).
