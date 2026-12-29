# AGENTS.md — Diretrizes Gerais do Projeto

> **Fonte única de verdade** para todos os agentes de IA (Claude, Gemini e demais assistentes) que atuam neste repositório.
> Os arquivos [`CLAUDE.md`](CLAUDE.md) e [`GEMINI.md`](GEMINI.md) na raiz apontam para este documento.

## 1. Harness Belov Engenharia e Isolamento do Produto em `App/` (Obrigatório)
- **Harness na raiz:** tudo o que está na pasta raiz deste projeto (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.agent/`, `.claude/`, `specs/`, `img/`, `.gitignore`) é um **Harness criado pela Belov Engenharia** para padronizar o desenvolvimento de **aplicações, rotinas, planilhas, documentos ou qualquer tarefa** usando **Gemini** ou **Claude**.
- **Três arquivos de agentes obrigatórios na raiz:** manter sempre presentes e alinhados `AGENTS.md`, `CLAUDE.md` e `GEMINI.md` na raiz do projeto.
- **Tudo gerado pela IA vai dentro de `App/`:** todo produto ou entregável gerado pela IA (aplicações, código-fonte, testes, rotinas, scripts do produto, planilhas, documentos, configurações e assets) **DEVE** ser criado exclusivamente dentro da pasta `App/` na raiz do projeto.
- **Independência total do produto e replicação de itens em comum:** todo o conteúdo de `App/` deve ser **100% autocontido e independente do Harness**, podendo ser copiado, compactado ou implantado isoladamente sem depender de nenhum arquivo externo em `../`. **Mesmo que algum arquivo ou recurso seja em comum com o Harness** (por exemplo, `logobelov.png`, `logobelov_reduz.png`, `.gitignore`, `README.md`, templates ou configurações), ele **DEVE ser replicado dentro de `App/`** — nunca referenciado por caminho relativo para fora de `App/`.
- **Uso das logos Belov no Harness (`img/`) e na pasta `img/` de `App/`:** ao levar/replicar as logos da Belov para a pasta `img/` da aplicação (dentro de `App/`), replicar ambos os arquivos mantendo a mesma distinção de uso do Harness: `logobelov.png` para títulos de logs, relatórios, páginas principais, cabeçalhos e rodapés; e `logobelov_reduz.png` sempre que quiser usar o logo da Belov de forma mais reduzida.
- **Favicon dos registros HTML (`specs/tarefas/registros/`):** usar `../../../img/logobelov_reduz.png` por padrão no `<link rel="icon">` de `_modelo.html` e dos registros `<NomeDaPastaRaiz>_YYYY-MM.html`; assim que a aplicação dentro de `App/` possuir um ícone próprio, copiar esse ícone também para `img/` na raiz do Harness e substituir o `<link rel="icon">` nesses arquivos HTML de `specs/tarefas/registros/`.

## 2. Gestão de Especificações e Tarefas (Obrigatório)
- Este projeto adota a skill **`Belov_skill_specs-gestao-tarefas`** (fonte única em [`.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md`](.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md)).
- A pasta `specs/` é a fonte única de verdade para especificações (`specs/projeto/`), fila de tarefas (`specs/tarefas/pendentes/`) e auditoria mensal em HTML (`specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html`, agrupada por dia).
- **Protocolo obrigatório:** `Planejar -> Aprovar -> Executar`. Nenhuma alteração no projeto ocorre sem tarefa planejada em `specs/tarefas/pendentes/` e aprovação explícita (`Posso executar?`).
- **Log único (mensal):** o único log de atividades do projeto é `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html` (um arquivo por mês agrupado por dia; não criar arquivos por dia nem logs paralelos como `ProjectLog/`).
- **Limpeza de `concluidas/` no commit:** sempre que fizer commit, validar `data-tarefa` no HTML mensal e deletar os arquivos `.md` de `specs/tarefas/concluidas/` (preservando `.gitkeep`).
- **Segurança (LGPD):** nunca registrar senhas, tokens, chaves de API, IPs/hosts internos ou dados sensíveis em `specs/` ou arquivos de instruções.

## 3. UX/UI Belov (Obrigatório)
- Toda tela, componente, tema, navegação, ícone, lockup ou favicon segue a skill `Belov_Skill_UX_UI` (fonte única em [`.agent/skills/Belov_Skill_UX_UI/SKILL.md`](.agent/skills/Belov_Skill_UX_UI/SKILL.md)).
- A identidade visual vive somente em [`.agent/skills/Belov_Skill_UX_UI/references/identidade-visual-belov.md`](.agent/skills/Belov_Skill_UX_UI/references/identidade-visual-belov.md) (Harness). Mudanças de marca são feitas nesse arquivo e sincronizadas em `App/` (Seção 9 do documento).
- Logo da Belov na Tela de Login: DEVE ser o arquivo oficial `logobelov.png` replicado de `img/logobelov.png` (Harness) para dentro da pasta `img` de `App/` (`App/public/img/logobelov.png` em Next.js -> `/img/logobelov.png`; ou `App/img/logobelov.png` fora do Next.js), pois a página de Login é Aplicação e `App/` é 100% independente do Harness (nunca referenciar `../img/logobelov.png` nem usar `<BelovLogo />` SVG no Login).
- Next.js sem Dev Indicator flutuante: em projetos Next.js, configurar obrigatoriamente `devIndicators: false` em `App/next.config.ts` (ou `.mjs`/`.js`) para ocultar o botão "N" / painel "Preferences" do modo dev.
- App Shell e cabeçalho obrigatório nas telas internas: sidebar lateral retrátil (`260px` aberta <-> `72px` somente ícones) com botão de abrir/fechar no rodapé da própria sidebar; painel de tema + perfil encostado bem no canto superior direito da página (fora do `max-w-[1400px]`); e toda tela central iniciando com `<PageHeader>` contendo obrigatoriamente ícone azul, título H1 e descrição do que é a tela.
- Ícones, lockups e favicon são gerados apenas pelo script oficial da skill, dentro de `App/`.
- Escopo: somente UI (layout) e UX (comportamento e navegabilidade). Autenticação, sessão e permissões são do projeto (hoje via RM) e não devem ser alteradas por tarefas de UI/UX.

## 4. Contexto e Convenções do Projeto
- Consulte [`specs/projeto/projeto.md`](specs/projeto/projeto.md) para visão geral, arquitetura e comandos principais.
- Consulte [`specs/projeto/contratos.md`](specs/projeto/contratos.md), [`specs/projeto/ambientes.md`](specs/projeto/ambientes.md) e [`specs/projeto/decisoes.md`](specs/projeto/decisoes.md) antes de propor alterações estruturais.

## 5. Subagentes do Projeto (quando aplicável)
- Nenhum subagente específico configurado até o momento em `.claude/agents/` ou `.agent/agents/`.
- Todo subagente futuro deve respeitar este `AGENTS.md`, o isolamento do produto em `App/`, a skill `Belov_skill_specs-gestao-tarefas` e a skill `Belov_Skill_UX_UI`.
