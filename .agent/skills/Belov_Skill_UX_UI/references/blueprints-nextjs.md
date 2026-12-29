# Blueprints Next.js + Tailwind — Belov Engenharia

> Fonte única de verdade para **setup técnico em `App/`**, **layout raiz**, **blueprints de telas** e **catálogo de componentes React/TypeScript**.
> Stack validada: **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 (fallback v3) + lucide-react + recharts**.
> Escopo: somente UI/UX. Autenticação, sessão e permissões pertencem ao projeto destino (hoje via **RM**).
> Regras de marca/tokens: [`identidade-visual-belov.md`](identidade-visual-belov.md) · Assets e medidas do Login: [`geracao-icones-e-login.md`](geracao-icones-e-login.md) · UX: [`ux-guidelines.md`](ux-guidelines.md) · Gráficos: [`charts-and-data-viz.md`](charts-and-data-viz.md).

---

## 1. Setup em `App/`

```bash
# 1) Criar a aplicação dentro de App/ (o npm exige nome minúsculo na criação; renomear para App/)
npx create-next-app@latest app-tmp --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
# 2) Instalar dependências da skill dentro de App/
cd App
npm i lucide-react recharts
npm i -D @resvg/resvg-js
```

### 1.1 Arquivos obrigatórios a copiar para `App/`

| Origem (Harness / Skill) | Destino (`App/`) | Observação |
|--------------------------|------------------|------------|
| `img/logobelov_*.svg` e `img/logobelovreduz_*.svg` (raiz do Harness) | `public/img/` | **Obrigatório:** os 4 SVGs oficiais da Logo Belov (completo/reduzido × claro/escuro) vinculados exclusivamente de dentro de `App/` |
| `resources/globals.css` | `src/app/globals.css` | Tokens Tailwind v4 Dark/Light + Login |
| `resources/components/*.tsx` | `src/components/belov/` | Componentes prontos (não reinventar) |
| `resources/lib/tema.ts`, `resources/lib/formatar.ts` | `src/lib/` | Controle de tema sem piscada + formatação pt-BR |
| `resources/scripts/gerar-assets-sistema.mjs` | `scripts/` | Gerador de ícone esférico e favicons |
| `resources/assets-src/sistema.exemplo.json` + `glifo_exemplo.svg` | `assets-src/sistema.json` + `assets-src/glifo_<slug>.svg` | Personalizar conforme [`geracao-icones-e-login.md`](geracao-icones-e-login.md) §2 |

Remover `App/src/app/favicon.ico` e os SVGs padrão do `create-next-app` em `App/public/`.

### 1.2 Desabilitar Dev Indicators (`App/next.config.ts`) — Obrigatório
O badge flutuante circular "N" / painel "Preferences" do `next dev` sobrepõe o botão "Sair" da sidebar e deve ser desabilitado em todo projeto Next.js (erros de compilação e runtime continuam visíveis):

```ts
// App/next.config.ts (ou .mjs / .js)
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
};

export default nextConfig;
```

> **Fallback Tailwind v3:** copie `resources/tailwind.config.belov.ts` como `App/tailwind.config.ts` e mantenha as CSS Variables de `globals.css` (Seções 1 e 3), trocando `@import "tailwindcss"`, `@theme` e `@utility` pelas diretivas `@tailwind base; @tailwind components; @tailwind utilities;`.

---

## 2. Layout Raiz (`App/src/app/layout.tsx`)

Substituir o layout padrão do `create-next-app` (remover `Geist`/`Geist_Mono`, adotar `Inter`, injetar `scriptTemaInicial` e manter `suppressHydrationWarning` em `<html>` e `<body>`):

```tsx
import { Inter } from "next/font/google";
import { scriptTemaInicial } from "@/lib/tema";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} dark`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTemaInicial }} />
      </head>
      <body className="min-h-dvh" suppressHydrationWarning>{children}</body>
    </html>
  );
}
```

- **Política de tema:** Login é Light-first (`useTema("login")`, chave `belov-tema-login`); telas logadas são Dark-first (`useTema("app")`, chave `belov-tema`).
- `suppressHydrationWarning` em `<html>` e `<body>` evita erros de hidratação causados tanto pelo `scriptTemaInicial` quanto por extensões de navegador que injetam atributos `data-*`.

---

## 3. Blueprint: Tela de Login (Rota Inicial Obrigatória `/`)

Especificação visual completa em [`geracao-icones-e-login.md`](geracao-icones-e-login.md) §4.

```tsx
"use client";
import { useRouter } from "next/navigation";
import { BelovSystemBrand } from "@/components/belov/BelovSystemBrand";
import { LoginCard } from "@/components/belov/LoginCard";
import { ThemeToggle } from "@/components/belov/ThemeToggle";
import { useTema } from "@/lib/tema";

export function TelaLogin() {
  const router = useRouter();
  const { tema, alternar } = useTema("login");

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-login-bg px-[clamp(24px,7vw,9vw)] py-20 max-md:px-5 max-md:pt-20 max-md:pb-10">
      <div className="absolute top-5 right-5">
        <ThemeToggle tema={tema} onAlternar={alternar} variante="login" />
      </div>
      <div className="flex w-full items-center justify-center gap-[clamp(48px,calc(26vw-225px),260px)] max-md:flex-col max-md:gap-10">
        <BelovSystemBrand
          slug="<slug>"
          nome="<Nome>"
          className="min-w-0 flex-[0_1_760px] max-md:flex-none max-md:w-full max-md:max-w-[320px]"
        />
        <div className="flex w-full flex-[0_0_380px] justify-center max-md:flex-none max-md:max-w-[380px]">
          <LoginCard
            onEntrar={async (usuario, senha) => {
              // Autenticação pertence ao projeto (hoje via RM)
              const r = await autenticarNoProjeto(usuario, senha);
              if (r === "invalido") return { tipo: "erro", mensagem: "Usuário ou senha inválidos. Confira os dados e tente novamente." };
              if (r === "bloqueado") return { tipo: "atencao", mensagem: "Seu acesso está pendente de liberação. Procure o administrador do sistema." };
              if (r !== "ok") return { tipo: "erro", mensagem: "Não foi possível conectar. Tente novamente em instantes." };
              router.push("/dashboard");
              return { tipo: "sucesso", mensagem: "Acesso liberado. Redirecionando..." };
            }}
          />
        </div>
      </div>
    </div>
  );
}
```

---

## 4. Blueprint: App Shell Autenticado

```tsx
// App/src/app/(app)/layout.tsx -> <ShellSistema>{children}</ShellSistema>
"use client";
import { LayoutDashboard, ClipboardList, History } from "lucide-react";
import { AppShell } from "@/components/belov/AppShell";
import { ToastProvider } from "@/components/belov/Toast";

const NAV = [
  { href: "/dashboard", rotulo: "Dashboard", Icone: LayoutDashboard },
  { href: "/cadastro", rotulo: "Cadastro", Icone: ClipboardList },
  { href: "/historico", rotulo: "Histórico", Icone: History },
];

export function ShellSistema({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <AppShell
        sistema="<Nome do Sistema>"
        navegacao={NAV}
        usuario={usuarioDaSessao /* sessão RM do projeto */}
        onSair={sairDoProjeto /* logout RM do projeto */}
      >
        {children}
      </AppShell>
    </ToastProvider>
  );
}
```

### Requisitos estruturais do App Shell e das telas internas
1. **Sidebar retrátil (desktop):** `260px` aberta (exibindo `<BelovLogo altura={30} />` → `logobelov_modoclaro.svg` / `logobelov_modoescuro.svg` + subtítulo + ícones e rótulos) ↔ `72px` recolhida (exibindo `<BelovMark tamanho={30} />` → `logobelovreduz_modoclaro.svg` / `logobelovreduz_modoescuro.svg` + somente ícones com `title`/`aria-label`), controlada pelo botão de abrir/fechar no rodapé da própria barra lateral (`localStorage`: `belov-sidebar-recolhida`). Item ativo com borda esquerda azul de 4px e `--surface-active`.
2. **Painel de Tema + Perfil no canto superior direito:** posicionado fora do container `max-w-[1400px]` do `<main>`, encostado no canto superior direito da página, abrindo o Modal de Perfil.
3. **Cabeçalho obrigatório em toda tela central (`<PageHeader>`):** toda rota interna deve iniciar com `<PageHeader icone={...} titulo="..." subtitulo="..." />` exibindo **ícone azul + título H1 + descrição clara (`subtitulo`)** do propósito da tela.
4. **Responsividade (`768px`):** abaixo de `md`, a sidebar vira barra superior horizontal com sublinhado azul de 4px; padding horizontal de 40px no desktop e 20px no mobile; inclui link "Pular para o conteúdo".

---

## 5. Blueprint: Dashboard Analítico

Detalhes de visualização em [`charts-and-data-viz.md`](charts-and-data-viz.md).

```tsx
<PageHeader icone={<LayoutDashboard />} titulo="Dashboard" subtitulo="Visão geral dos indicadores do período" acoes={<><FilterPill rotulo="Ano" .../><FilterPill rotulo="Mês" .../></>} />
{erro && <ErrorBanner mensagem="Não foi possível carregar os indicadores." onTentarNovamente={recarregar} />}
<section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
  <KpiCard icone={<Sigma />} rotulo="Total" valor={formatarNumero(total)} legenda="Ano de 2026" tom="info" />
  {/* ...4 KPIs */}
</section>
<ChartPanel titulo="Registros por mês" icone={<BarChart3 />} dica="Clique em um mês para ver os detalhes">
  <MonthlyBarChart dados={serie} onSelecionar={setMes} unidade="registros" />
</ChartPanel>
<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
  <ChartPanel titulo="Por unidade" icone={<Building2 />}><HorizontalRanking itens={porUnidade} /></ChartPanel>
  <ChartPanel titulo="Por tipo" icone={<Layers />}><HorizontalRanking itens={porTipo} /></ChartPanel>
</div>
<Modal aberto={mes !== null} tamanho="xl" ...>
  <AccordionGroup itens={...} />
</Modal>
```

---

## 6. Blueprint: Cadastro / CRUD

- Grid de 2 colunas `lg:grid-cols-[minmax(0,1fr)_420px]`: **lista** (busca + ações editar/excluir) + **formulário**.
- Cada card usa `SectionTitle` (ícone azul + divisor inferior).
- `SearchableSelect` para listas longas; inputs com raio `6px`, fundo `--bg` e foco azul.
- Validação no envio: alerta-resumo no topo + mensagem por campo (`aria-invalid` e `aria-describedby`).
- Exclusão sempre protegida por `ConfirmDialog` e/ou toast com **Desfazer**.

---

## 7. Blueprint: Histórico / Auditoria

- Barra de ferramentas: campo de busca + filtro + botão "Atualizar" (outline, estado `"Atualizando..."`).
- `SegmentedControl` de status com contagens (Todos / Prontos / Pendentes).
- Tabela dentro de `overflow-x-auto` (nunca rolagem horizontal da página), cabeçalho 11px uppercase em `--bg`, hover `--surface-hover`, `MiniAvatar`, `Badge` semântico, códigos em `font-mono` e botão "Detalhes" outline.
- Paginação progressiva ("Carregar mais") com contagem `"Exibindo X de Y"` em `aria-live="polite"`.
- Modal de auditoria: `InfoGrid` + `AccordionGroup` com a linha do tempo.

---

## 8. Catálogo de Componentes (`resources/components/`)

| Componente | Função |
|------------|--------|
| `AppShell` | Sidebar retrátil (`260px` ↔ `72px` com `BelovLogo` / `BelovMark`, botão no rodapé) + Tema/Perfil no canto superior direito + Modal de Perfil |
| `BelovLogo` / `BelovMark` | Logos oficiais da Belov vinculados aos 4 SVGs em `/img/` (`logobelov_modoclaro/escuro.svg` e `logobelovreduz_modoclaro/escuro.svg`) com troca automática claro/escuro |
| `BelovSystemBrand` | Composição responsiva da marca no Login (`icone_<slug>.svg` + título real + linha + `<BelovLogo responsivo />`, via `cqw`) |
| `EsferaBelov` | Esfera estilo Belov Hub em React (catálogos internos) |
| `LoginCard` | Card de acesso com validação, olho de senha, Caps Lock e estado `"Validando..."` |
| `ThemeToggle` | Alternador circular `40×40` (variantes `app` e `login`) |
| `PageHeader` / `SectionTitle` | Cabeçalho obrigatório da tela central (ícone azul + H1 + descrição) / H2 com divisor |
| `KpiCard` | Card de indicador com ícone semântico e valor `tabular-nums` |
| `ChartPanel` / `MonthlyBarChart` / `HorizontalRanking` | Painéis, série mensal verde com drill-down e rankings horizontais |
| `AccordionGroup` / `InfoGrid` | Acordeões (Expandir/Recolher Todos) e grade chave-valor |
| `Modal` / `ConfirmDialog` | Modal acessível (Esc, backdrop, focus trap) e confirmação destrutiva |
| `Alert` / `ErrorBanner` / `EmptyState` / `ToastProvider` | Feedback semântico e recuperação de falhas |
| `Badge` / `Avatar` / `MiniAvatar` | Rótulos semânticos e avatares |
| `Button` | Variantes primário, outline, fantasma e perigo com estado de carregamento |
| `FilterPill` / `SegmentedControl` / `SearchableSelect` | Filtros e combobox acessível |

---

## 9. Notas Técnicas do Next.js 16

- `cacheComponents` e `<Activity>` mantêm rotas inativas preservadas na árvore; efeitos de modal e tema nos componentes já dependem do ciclo de efeitos, não de desmontagem.
- `next/image` com `.svg` usa `unoptimized` (já configurado em `BelovLogo`, `BelovMark` e `BelovSystemBrand`).
- `favicon.ico` fica em `App/public/`; `icon.png` e `apple-icon.png` ficam em `App/src/app/` (convenção do App Router).
