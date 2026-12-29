# Geração Automática de Ícone, Lockup, Favicon e Tela de Login

> Procedimento **obrigatório e determinístico**: funciona igual no Gemini/Antigravity e no Claude Code, porque a IA escreve **apenas** um arquivo de configuração e um glifo SVG, e o script oficial gera todo o resto.
> Parâmetros visuais: `identidade-visual-belov.md` §6, §7 e §8.

## 1. Quando executar

- Ao **iniciar um novo sistema** da TI Belov (o usuário informa o nome e o domínio do sistema).
- Ao **trocar a cor ou o glifo** de um sistema existente.
- Após **mudanças na identidade** (sincronização, ver `identidade-visual-belov.md` §9).

## 2. Passo a passo

### Passo 1: Propor a identidade do sistema (aguardar aprovação)

1. Ler o catálogo (`identidade-visual-belov.md` §6.1) e as cores disponíveis (§6.2).
2. Propor ao usuário:
   - **slug** (`a-z`, `0-9`, `-`), por exemplo `frotas`;
   - **nome curto** exibido no lockup (minúsculo), por exemplo `frotas`;
   - **cor da esfera** (clara → escura) **sem repetir** um sistema existente, salvo orientação;
   - **glifo** minimalista que represente o domínio (descrever em uma frase, por exemplo "caminhão de perfil, chapado");
   - **cor do glifo**: `#FFFFFF`, ou `#0F62AC` só se a esfera for pérola/prata.
3. Perguntar **`Posso executar?`** e aguardar.

### Passo 2: Escrever a configuração e o glifo (dentro de `App/`)

`App/assets-src/sistema.json`:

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

`App/assets-src/glifo_frotas.svg` é um **fragmento SVG** (sem a tag `<svg>`) no sistema de coordenadas **512×512**:

- Centro em **(256, 256)**.
- Ocupa **50% a 58% do diâmetro**: caixa de ~256 a ~297px, entre x≈108 e x≈404.
- Use `currentColor` (o script aplica `corGlifo`).
- Chapado: `fill="currentColor"` **ou** `stroke="currentColor"` com traço grosso (30–40) e `stroke-linecap="round"`.
- Sem texto, sem gradiente, sem sombra. Formas simples que permaneçam legíveis em **16px**.

Exemplo (`resources/assets-src/glifo_exemplo.svg`, operadores em grade 2×2):

```svg
<g stroke="currentColor" stroke-width="36" stroke-linecap="round" fill="none">
  <path d="M176 128 V224 M128 176 H224"/>
  <path d="M288 176 H384"/>
  <path d="M142 302 L210 370 M210 302 L142 370"/>
  <path d="M288 312 H384 M288 360 H384"/>
</g>
```

### Passo 3: Gerar ícone SVG/PNG e favicons

```bash
cd App
npm i -D @resvg/resvg-js            # apenas na primeira vez
npm run gerar-assets                # = node scripts/gerar-assets-sistema.mjs
# somente rasterizar SVGs já editados à mão:
node scripts/gerar-assets-sistema.mjs --somente-raster
# opcional (apenas para legados que exijam PNG composto):
node scripts/gerar-assets-sistema.mjs --com-lockup-png
```

O script está em `resources/scripts/gerar-assets-sistema.mjs`. Copie-o para `App/scripts/` e adicione ao `package.json`:

```json
"scripts": { "gerar-assets": "node scripts/gerar-assets-sistema.mjs" }
```

**Saídas padrão:** ver `identidade-visual-belov.md` §8 (esfera `icone_<slug>.svg/.png`, logos BELOV, `favicon.ico` 16/32/48, `favicon.png`, `src/app/icon.png`, `src/app/apple-icon.png`). Na Tela de Login, `BelovSystemBrand` compõe o ícone + título real + linha + o arquivo oficial **`/img/logobelov.png`** (replicado de `img/logobelov.png` do Harness para `App/public/img/logobelov.png`) dinamicamente em HTML/CSS — **não** use `<BelovLogo />` SVG na Tela de Login e **não** transforme a marca do Login em imagem PNG única.

### Passo 4: Verificar

1. Abrir `public/img/icone_<slug>.png` e a Tela de Login nos modos Light e Dark (em 1920px, 1366px, tablet e celular 390px/320px): conferir brilho no quadrante superior esquerdo, glifo centralizado, título nítido sem corte, linha alinhada e logo BELOV à direita.
2. Conferir o favicon na aba do navegador (16/32px). Se o glifo ficar ilegível, simplifique-o (menos elementos, traço mais grosso).
3. Remover `src/app/favicon.ico` se existir (o oficial fica em `public/favicon.ico`).
4. Atualizar o catálogo em `identidade-visual-belov.md` §6.1 e §6.2.

## 3. Por que o resultado é determinístico

- O logo BELOV e a esfera são **desenhados por código** (paths e `radialGradient` fixos), sem depender da criatividade do modelo.
- A única parte autoral é o glifo, restrito por regras geométricas objetivas.
- `@resvg/resvg-js` é um binário pré-compilado (sem `node-gyp`) com renderização idêntica em Windows, Linux e macOS.
- O `.ico` é montado por um empacotador próprio (cabeçalho ICONDIR + entradas PNG), sem dependências extras.
- Única variação possível: a fonte do nome itálico. O script usa fontes do sistema (Georgia); passe `--font` com um `.ttf` versionado para eliminar a variação.

## 4. Template opcional de prompt para modelo de imagem (Gemini/Antigravity)

Use somente se o usuário pedir uma versão gerada por modelo de imagem. O padrão oficial continua sendo o SVG do script.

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

Depois de gerar, salve como `App/public/img/icone_<slug>.png` e produza o lockup e o favicon com o script (`--somente-raster` exige os SVGs; nesse caso, recrie a esfera em SVG ou monte o lockup manualmente seguindo §7 da identidade).

---

## 5. Tela de Login padrão Belov (obrigatória)

Modelo único de login para todos os sistemas internos (ASO, Chamados, EPI, CDA, EDF, OWL, Aprovação...). O layout, as cores e os textos são **sempre os mesmos** — de um sistema para outro, mudam apenas o **ícone da aplicação** e o **título** no componente `BelovSystemBrand`.

### 5.1 Composição viva da marca (sem imagem PNG composta)

**Não transforme a marca inteira em um PNG único.** Monte a marca em HTML/CSS/SVG via `BelovSystemBrand` usando os três elementos independentes no mesmo posicionamento e dimensão do padrão Belov, escalando proporcionalmente via `container-type: inline-size` (`cqw`) de celulares (320px–390px) a monitores (1366px, 1920px, 2560px+):

| Parte | Regra |
|-------|-------|
| Container da marca | `.belov-brand-lockup` (`container-type: inline-size`), largura fluida `flex: 0 1 760px` no desktop (até `760px`) e até `320px` no celular (≤ 768px) |
| Ícone da aplicação (esquerda) | `w-[31cqw]` (1:1), `/img/icone_<slug>.svg` (ou `<EsferaBelov />`), fundo transparente; mantém 100% das cores originais em Light e Dark |
| Espaço ícone ↔ texto | `gap-[5.5cqw]` |
| Título da aplicação (direita, topo) | Texto HTML real em serifada itálica (`font-serif-italic`), minúsculo por padrão, `--login-brand-text` (`#2D333A` Light / `#E2E8F0` Dark), escala fluida em `cqw` ajustada ao comprimento do nome (sem cortar nem gerar rolagem horizontal em 320px) |
| Linha divisória (direita, meio) | `w-full`, espessura `clamp(1.5px, 0.28cqw, 2.5px)`, mesma cor `--login-brand-text` |
| Logo BELOV (direita, base) | Arquivo oficial **`logobelov.png`** replicado dentro da pasta `img` de `App/` (`App/public/img/logobelov.png` → `/img/logobelov.png` em Next.js; `App/img/logobelov.png` fora do Next.js), alinhado à direita (`self-end`), altura `clamp(16px, 5.6cqw, 43px)`, `w-auto`, `object-contain`; cor original `#0F62AC` no Light e filtro CSS para tom `#4AA3E8` no Dark. **Nunca** usar `<BelovLogo />` SVG na Tela de Login nem referenciar `../img/logobelov.png` do Harness |

### 5.2 Layout, cores e tipografia

| Elemento | Especificação |
|----------|---------------|
| Fundo | `min-h-dvh`, liso, sem gradiente nem imagem: `#BEDFF4` (Light, padrão) / `#0D1B2A` (Dark) |
| Layout | Conjunto centralizado horizontal e verticalmente; padding `80px clamp(24px, 7vw, 9vw)` (em ≥ 1280px equivale a `80px 9vw`; em tablets 769–1024px evita espremer a marca); distância marca ↔ card `clamp(48px, calc(26vw - 225px), 260px)` |
| ≤ 768px (celular) | Coluna única, padding `80px 20px 40px`; marca (`w-full max-w-[320px]`) acima do card (`w-full max-w-[380px]`), gap `40px` |
| Topo direito | Botão circular `40×40` de tema (`top: 20px; right: 20px`): fundo **transparente**, lua no claro (`#334155`, borda `#7FA9C6`), sol no escuro (`#8B9BB4`, borda `#2F4560`); escolha salva no navegador |
| Esquerda | `BelovSystemBrand` (`flex: 0 1 760px`, composição viva: ícone 1:1 + título real + linha + `/img/logobelov.png` replicado em `App/public/img/logobelov.png`) |
| Card | `380px`, altura conforme conteúdo, raio `14px`, padding `36px` topo / `30px` laterais / `32px` base; `#FFFFFF` + sombra `0 10px 30px rgba(15,98,172,.12)` (Light) / `#16263A` + sombra `0 10px 30px rgba(0,0,0,.35)` (Dark) |
| Título | `"Acesso"`, centralizado, `28px` bold (`700`), `margin-bottom: 28px`, `#0F62AC` / `#4AA3E8` |
| Alerta | Inline semântico (`erro`, `atencao`, `sucesso`), centralizado, acima dos campos (`padding: 14px 18px`, `14px`, raio `8px`, `margin-bottom: 20px`) |
| Rótulos | `"Usuário"` e `"Senha"`, `14px` semibold (`600`), `margin-bottom: 8px`, `#1E293B` / `#E2E8F0` |
| Campos | Fonte Inter `15px`, `padding: 13px 14px`, raio `8px`, borda `1px` (`#CBD5E1` / `#2F4560`), fundo `#FFFFFF` / `#0F1D2E`, placeholders `"Digite seu usuário"` e `"Digite sua senha"` (`#64748B` / `#8B9BB4`), `margin-bottom: 20px`, foco com borda + anel `1px` (`#0F62AC` / `#4AA3E8`) |
| Senha | Mesmo padrão com `padding-right: 48px` + botão de olho `40×40` (`right: 4px`, `EyeOff` oculta / `Eye` visível, `aria-label` e `aria-pressed`) |
| Caps Lock | Aviso automático âmbar abaixo da senha (`onKeyUp` e `onMouseDown` no formulário): `"Aviso: Caps Lock está ativado!"` |
| Botão | Largura total, `"Entrar"`, `15px` semibold, texto branco, raio `8px`, `margin-top: 5px`, `padding: 14px`; `#0F62AC` → hover `#0C5190` (Light) / `#1769B5` → hover `#1F7ACC` (Dark); disabled (`opacity: 0.7`) com spinner e `"Validando..."` |

Implementação React/Next.js pronta: `resources/components/LoginCard.tsx` + `BelovSystemBrand.tsx` + `ThemeToggle.tsx` + `App/public/img/logobelov.png` (página completa em `blueprints-nextjs.md` §3).

### 5.3 Sistemas que já têm tela própria (ex.: GLPI)

Não substitua a página: mantenha o formulário original com todos os campos ocultos e tokens de segurança (CSRF/sessão), e aplique apenas o visual pelo CSS do sistema seguindo as tabelas da Seção 5.2 nesta ordem:

1. Fundo da página (`#BEDFF4` / `#0D1B2A`) e marca do sistema (composição HTML/CSS com ícone + título + logo BELOV, ou PNG `sis_<sistema>.png` com `--com-lockup-png` apenas se o legado aceitar somente uma imagem única)
2. Título `"Acesso"`, com a cor do título (`#0F62AC` / `#4AA3E8`), e cor do botão (`#0F62AC` / `#1769B5`)
3. Largura (`380px`), cantos (`14px`) e espaço interno do card (`36px 30px 32px`)
4. Distância entre a marca e o card (`clamp(48px, calc(26vw - 225px), 260px)`)
5. Rótulos (`14px` semibold) e campos (`15px`, `13px 14px`, raio `8px`)
6. Botão de olho da senha e alternância de modo escuro (opcionais se o sistema legado não permitir script customizado)

### 5.4 Referência HTML/CSS standalone (projetos fora do Next.js)

Para sistemas que não usam Next.js/React, monte a mesma estrutura flex com `container-type: inline-size` no bloco `.brand` (contendo `<img src="img/icone_<slug>.svg">` em `width: 31cqw`, título em `Georgia, serif; font-style: italic`, linha `<hr>`/div e `<img src="img/logobelov.png" alt="Belov Engenharia">` alinhado à direita, com `logobelov.png` replicado dentro de `App/img/logobelov.png`) e use as variáveis CSS oficiais (Seção 5.2) com integração única em `autenticar(usuario, senha)`.

### 5.5 Conferência obrigatória da Tela de Login

- [ ] A marca é composta em HTML/CSS (ícone da aplicação + título em texto real + linha + arquivo oficial `logobelov.png` replicado dentro de `App/public/img/logobelov.png`), sem imagem PNG composta, sem `<BelovLogo />` SVG no Login e sem referência `../img/` para fora de `App/`
- [ ] No modo escuro, o título e a linha ficam `#E2E8F0`, o `logobelov.png` recebe contraste claro (`#4AA3E8`) via filtro CSS e o ícone da aplicação mantém 100% das cores originais
- [ ] A tela mantém proporção, legibilidade e zero rolagem horizontal em **2560px**, **1920px**, **1366px**, **tablet (769–1024px)** e **celular (390px e 320px)**
- [ ] Placeholders `"Digite seu usuário"` e `"Digite sua senha"`, olho da senha e aviso `"Aviso: Caps Lock está ativado!"` funcionando
- [ ] Senha errada mostra o aviso semântico acima dos campos e o botão exibe `"Validando..."` durante o envio
- [ ] O login funciona com um usuário real conectado à autenticação do projeto (RM)
