# Blueprints Next.js + Tailwind — Belov Engenharia

> Stack padrão: **Next.js (App Router) + TypeScript + Tailwind CSS v4 + lucide-react + recharts**.
> Validado com Next.js 16.5 / React 19.3 / Tailwind 4.3.
> **Escopo:** somente UI/UX. Autenticação, sessão e permissões são do projeto destino (hoje via **RM**); os blueprints mostram apenas onde conectar.
> Componentes prontos em `resources/components/` (copiar para `App/src/components/belov/`), utilitários em `resources/lib/`.

## 1. Instalação em um projeto destino

```bash
# 1) Criar a aplicação DENTRO de App/ (regra do Harness)
npx create-next-app@latest app-tmp --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
#    (o npm não aceita "App" como nome de pacote: crie com nome minúsculo e renomeie a pasta para App/)
# 2) Dependências da skill
cd App
npm i lucide-react recharts
npm i -D @resvg/resvg-js
```

Copiar da skill para `App/`:

| Origem (skill) | Destino (`App/`) |
|----------------|------------------|
| `resources/globals.css` | `src/app/globals.css` |
| `resources/components/*.tsx` | `src/components/belov/` |
| `resources/lib/tema.ts`, `resources/lib/formatar.ts` | `src/lib/` |
| `resources/scripts/gerar-assets-sistema.mjs` | `scripts/` |
| `resources/assets-src/sistema.exemplo.json` + `glifo_exemplo.svg` | `assets-src/sistema.json` + `assets-src/glifo_<slug>.svg` (editar) |
| `img/logobelov.png` (Harness na raiz) | `public/img/logobelov.png` (**obrigatório** — logo oficial da Belov na Tela de Login, replicada dentro de `App/`) |

Remover `src/app/favicon.ico` e os SVGs de exemplo de `public/`. Em seguida, desabilitar o badge flutuante "N" do Next.js em `App/next.config.ts` (obrigatório, pois sobrepõe o botão "Sair" na sidebar durante `next dev`):

```ts
// App/next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
};

export default nextConfig;
```

Em seguida, seguir `geracao-icones-e-login.md`.

> **Tailwind v3?** Use `resources/tailwind.config.belov.ts` como `tailwind.config.ts` e mantenha **as mesmas CSS Variables** de `globals.css` (Seções 1 e 3), removendo apenas `@import "tailwindcss"`, `@theme` e `@utility` (troque por `@tailwind base; @tailwind components; @tailwind utilities;`). As classes (`bg-surface`, `text-muted`, `rounded-card`, `tom-info`…) são as mesmas nas duas versões.

## 2. Layout raiz (tema sem "piscada")

```tsx
// src/app/layout.tsx
import { Inter } from "next/font/google";
import { scriptTemaInicial } from "@/lib/tema";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });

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

- **Substituir o template padrão do `create-next-app`:** remover `Geist`/`Geist_Mono`, adotar `Inter`, inserir `scriptTemaInicial` e manter **`suppressHydrationWarning` em `<html>` e `<body>`**. Esse atributo é raso (afeta apenas a própria tag) e evita falsos erros de hidratação causados tanto pela troca prévia da classe `.dark`/`.light` quanto por extensões de navegador que injetam atributos `data-*` antes do React hidratar (ex.: `data-cococut-faq-pro="1"`).
- Login: Light-first (`useTema("login")`, chave `belov-tema-login`).
- Telas logadas: Dark-first (`useTema("app")`, chave `belov-tema`).
- `useTema` usa `useSyncExternalStore`: não há `setState` dentro de `useEffect` e a hidratação fica consistente.

## 3. Blueprint: Tela de Login

> **Tela inicial obrigatória (`/`):** todo sistema deve iniciar na rota raiz (`src/app/page.tsx`) pela Tela de Login padrão Belov, usando `BelovSystemBrand` em **composição responsiva HTML/CSS** (ícone esférico da aplicação `/img/icone_<slug>.svg` + título em texto real + linha divisória + arquivo oficial `/img/logobelov.png` replicado em `App/public/img/logobelov.png`, sem imagem PNG composta e sem `<BelovLogo />` SVG), escalando de celulares (320px/390px) a monitores (1366px, 1920px, 2560px+).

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
        {/* Composição viva responsiva: ícone (/img/icone_<slug>.svg) + título real + linha + /img/logobelov.png */}
        <BelovSystemBrand slug="<slug>" nome="<Nome>" className="min-w-0 flex-[0_1_760px] max-md:flex-none max-md:w-full max-md:max-w-[320px]" />
        <div className="flex w-full flex-[0_0_380px] justify-center max-md:flex-none max-md:max-w-[380px]">
          <LoginCard
            onEntrar={async (usuario, senha) => {
              // A autenticação NÃO é da skill: chame aqui a integração do projeto (hoje via RM).
              const r = await autenticarNoProjeto(usuario, senha); // implementada pelo projeto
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

## 4. Blueprint: App Shell autenticado

```tsx
// src/app/(app)/layout.tsx  ->  <ShellSistema>{children}</ShellSistema>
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
      <AppShell sistema="<Nome do Sistema>" navegacao={NAV} usuario={usuarioDaSessao /* vindo do RM */} onSair={sairDoProjeto /* logout do RM */}>
        {children}
      </AppShell>
    </ToastProvider>
  );
}
```

Inclui:
- **Sidebar retrátil (desktop):** `260px` aberta (logo de 30px + subtítulo + ícones e rótulos) ou `72px` recolhida (símbolo 2×2 `BelovMark` + somente ícones centralizados com `title`/`aria-label`), controlada pelo botão de abrir/fechar no rodapé da própria barra lateral (junto ao botão "Sair") com preferência salva em `localStorage` (`belov-sidebar-recolhida`). Item ativo sempre com borda esquerda azul de 4px + `--surface-active`.
- **Painel de Perfil e Tema bem no canto superior direito:** faixa full-width fora do container `max-w-[1400px]` do `<main>`, mantendo o alternador de tema e a Pill de Perfil (→ Modal de Perfil) sempre encostados no canto superior direito da página.
- **Cabeçalho obrigatório em toda tela central (`PageHeader`):** toda página interna (Dashboard, Cadastros/CRUD, Histórico ou qualquer outra rota) deve começar com `<PageHeader icone={...} titulo="..." subtitulo="..." />` exibindo obrigatoriamente **ícone azul, título H1 e descrição clara do que é aquela tela**.
- Link "Pular para o conteúdo", padding de 40px horizontal (desktop) / 20px (mobile) e barra superior com sublinhado azul abaixo de 768px.

## 5. Blueprint: Dashboard analítico

```tsx
<PageHeader icone={<LayoutDashboard />} titulo="Dashboard" subtitulo="..." acoes={<><FilterPill rotulo="Ano" .../><FilterPill rotulo="Mês" .../></>} />
{erro && <ErrorBanner mensagem="..." onTentarNovamente={recarregar} />}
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
  <AccordionGroup itens={...} />   {/* Expandir/Recolher Todos + borda de status + InfoGrid */}
</Modal>
```

## 6. Blueprint: Cadastro / CRUD

- Grid de 2 colunas `lg:grid-cols-[minmax(0,1fr)_420px]`: **lista** (busca + itens com editar/excluir) + **formulário**.
- Cada card com `SectionTitle` (ícone azul + divisor inferior).
- `SearchableSelect` para listas longas; inputs com raio de 6px, fundo `--bg` e foco azul.
- Validação no envio: alerta-resumo + mensagem por campo; `aria-invalid` e `aria-describedby`.
- Exclusão: `ConfirmDialog` + toast com **Desfazer**.
- Links contextuais de ajuda ("Como escrever expressões?").

## 7. Blueprint: Histórico / Auditoria

- Barra de ferramentas: busca com ícone à esquerda + select de filtro + botão "Atualizar" (outline, com "Atualizando...").
- `SegmentedControl` de status com contagens (Todos / Prontos / Pendentes).
- Tabela em contêiner `overflow-x-auto`, cabeçalho 11px uppercase em `--bg`, hover `--surface-hover`, `MiniAvatar`, `Badge` semântico, códigos em monoespaçada, ação "Detalhes" outline.
- "Carregar mais" em vez de paginação complexa; contagem "Exibindo X de Y" com `aria-live`.
- Modal de auditoria: `InfoGrid` + `AccordionGroup` com a linha do tempo de eventos.

## 8. Catálogo de componentes (`resources/components/`)

| Componente | Função |
|------------|--------|
| `AppShell` | Sidebar retrátil (`260px` ↔ `72px` só ícones, botão no rodapé) + barra de Tema/Perfil bem no canto superior direito + Modal de Perfil |
| `BelovLogo` / `BelovMark` | Assinatura BELOV vetorial e símbolo compacto 2×2 (`currentColor`) para a sidebar recolhida |
| `BelovSystemBrand` | Marca responsiva do Login em HTML/CSS (ícone 1:1 + título + linha + `/img/logobelov.png` replicado em `App/public/img/logobelov.png`, via `cqw`) |
| `EsferaBelov` | Esfera estilo Belov Hub em React (catálogos de sistemas) |
| `LoginCard` | Card de acesso completo |
| `ThemeToggle` | Botão de tema 40×40 |
| `PageHeader` / `SectionTitle` | Cabeçalho obrigatório da tela central (ícone azul + H1 + descrição) + filtros / H2 com divisor |
| `KpiCard` | KPI Stat Card |
| `ChartPanel` / `MonthlyBarChart` / `HorizontalRanking` | Painéis e gráficos |
| `AccordionGroup` / `InfoGrid` | Acordeões com Expandir/Recolher Todos / grade chave-valor |
| `Modal` / `ConfirmDialog` | Modal acessível / confirmação destrutiva |
| `Alert` / `ErrorBanner` / `EmptyState` / `ToastProvider` | Feedback |
| `Badge` / `Avatar` / `MiniAvatar` | Rótulos semânticos e avatares |
| `Button` | Primário, outline, fantasma e perigo, com estado de carregamento |
| `FilterPill` / `SegmentedControl` / `SearchableSelect` | Filtros e combobox |

## 9. Observações do Next.js 16

- `create-next-app` habilita `cacheComponents` e `partialPrefetching`. As telas usam Client Components com dados carregados no cliente e funcionam sem ajustes.
- Com `cacheComponents`, rotas inativas ficam ocultas por `<Activity>` (estado preservado). Por isso, efeitos de modal e de tema dependem do ciclo de efeitos, não de desmontagem.
- `next/image` com `.svg` usa `unoptimized` automaticamente; os componentes já passam `unoptimized`.
- `favicon.ico` oficial em `public/`; `icon.png` e `apple-icon.png` em `src/app/` (convenção de metadados do App Router).
- **Erro de hidratação (`A tree hydrated but some attributes of the server rendered HTML didn't match...`):** o `src/app/layout.tsx` gerado pelo `create-next-app` não inclui `suppressHydrationWarning`. Se o navegador tiver extensões que injetam atributos `data-*` em `<html>` ou `<body>` (como `data-cococut-faq-pro="1"`), o React 19 exibe erro de hidratação. Aplicar o blueprint da Seção 2 (`Inter`, `scriptTemaInicial` e `suppressHydrationWarning` em `<html>` e `<body>`) elimina o problema.
- **Badge flutuante "N" / painel "Preferences" (`devIndicators`):** o Next.js exibe esse indicador por padrão em `next dev` no canto inferior esquerdo, sobrepondo o botão "Sair" da sidebar. Configure sempre `devIndicators: false` em `App/next.config.ts` (ou `.mjs`/`.js`) para ocultá-lo mantendo os erros de compilação/runtime visíveis normalmente.
