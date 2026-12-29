# Modelo Oficial de `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` e Subagentes

Este guia define como padronizar as instruções de agentes na raiz de qualquer projeto que adote o **Harness da Belov Engenharia** (`Belov_skill_specs-gestao-tarefas`), garantindo interoperabilidade entre **Claude (Claude Code)** e **Gemini (Google Antigravity / Gemini CLI)** sem duplicação de regras e **sem apagar instruções pré-existentes**.

---

## 1. Arquitetura Recomendada na Raiz do Projeto

```text
<raiz-do-projeto>/      # HARNESS BELOV ENGENHARIA (padronização para Gemini e Claude)
├── AGENTS.md           # Fonte única de verdade para TODOS os agentes (obrigatório na raiz)
├── CLAUDE.md           # Ponteiro específico do Claude Code -> linkado ao AGENTS.md (obrigatório na raiz)
├── GEMINI.md           # Ponteiro específico do Gemini / Antigravity -> linkado ao AGENTS.md (obrigatório na raiz)
├── .gitignore          # Regras do Harness (incluindo specs/tarefas/concluidas/*)
├── img/
│   ├── logobelov_modoclaro.svg       # Logo principal SVG para tema claro (#0F62AC — relatórios, páginas principais, cabeçalhos e rodapés)
│   ├── logobelov_modoescuro.svg      # Logo principal SVG para tema escuro (#FFFFFF — cabeçalhos, relatórios e interfaces escuras)
│   ├── logobelovreduz_modoclaro.svg  # Logo reduzida SVG para tema claro (#0F62AC — usos compactos/reduzidos e favicon padrão dos registros)
│   └── logobelovreduz_modoescuro.svg # Logo reduzida SVG para tema escuro (#FFFFFF — usos compactos/reduzidos e favicon escuro)
├── .agent/
│   ├── skills/         # Skills do projeto (fonte única)
│   └── agents/         # Subagentes (se o projeto utilizar)
├── .claude/
│   ├── skills/         # Ponteiros de descoberta de skills para Claude Code
│   └── agents/         # Subagentes do Claude Code (se o projeto utilizar)
├── specs/              # Especificações, fila de tarefas e registros HTML
└── App/                # PRODUTO GERADO PELA IA (100% autocontido e independente do Harness)
```

### Regra de Ouro (Instalação, Atualização e Preservação Obrigatória)

- **Verificação obrigatória dos 3 arquivos na raiz (Instalação e Atualização):** tanto em uma **instalação inicial** quanto em uma **atualização**, é obrigatório verificar se existem na raiz do projeto os **três arquivos de agentes** necessários para o entendimento do Harness (`AGENTS.md`, `CLAUDE.md` e `GEMINI.md`). Se qualquer um deles faltar, criá-lo seguindo os templates abaixo; se já existir, garantir que contenha as diretrizes atualizadas do Harness Belov e do isolamento em `App/`.
- **NUNCA deletar ou sobrescrever** instruções existentes em `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` ou em subagentes já configurados no projeto do usuário.
- Quando o projeto já possuir regras em `CLAUDE.md` ou `GEMINI.md` (sem `AGENTS.md` unificado):
  1. Preservar **100% do conteúdo útil existente**;
  2. Consolidar no `AGENTS.md` da raiz as regras comuns do projeto (arquitetura, convenções, comandos, regras de negócio, Harness Belov, isolamento em `App/` e uso de `specs/`), evitando duplicação;
  3. Manter em `CLAUDE.md` e `GEMINI.md` o link obrigatório para `AGENTS.md` mais eventuais instruções que sejam exclusivas daquela ferramenta (sem perder nenhuma diretriz anterior).
- Quando o projeto já possuir `AGENTS.md`:
  1. **Manter todas as seções existentes intactas**;
  2. Apenas **acrescentar ou atualizar** (sem perder regras locais) a seção do **Harness Belov Engenharia + isolamento em `App/`**, a seção de referência à skill `Belov_skill_specs-gestao-tarefas` e à pasta `specs/`, e o índice de subagentes (se houver).

---

## 2. Template de `AGENTS.md` (Raiz do Projeto — Fonte Única)

```markdown
# AGENTS.md — Diretrizes Gerais do Projeto

> **Fonte única de verdade** para todos os agentes de IA (Claude, Gemini e demais assistentes) que atuam neste repositório.
> Os arquivos [`CLAUDE.md`](CLAUDE.md) e [`GEMINI.md`](GEMINI.md) na raiz apontam para este documento.

## 1. Harness Belov Engenharia e Isolamento do Produto em `App/` (Obrigatório)
- **Harness na raiz:** tudo o que está na pasta raiz deste projeto (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.agent/`, `.claude/`, `specs/`, `img/`, `.gitignore`) é um **Harness criado pela Belov Engenharia** para padronizar o desenvolvimento de **aplicações, rotinas, planilhas, documentos ou qualquer tarefa** usando **Gemini** ou **Claude**.
- **Três arquivos de agentes obrigatórios na raiz:** manter sempre presentes e alinhados `AGENTS.md`, `CLAUDE.md` e `GEMINI.md` na raiz do projeto.
- **Tudo gerado pela IA vai dentro de `App/`:** todo produto ou entregável gerado pela IA (aplicações, código-fonte, testes, rotinas, scripts do produto, planilhas, documentos, configurações e assets) **DEVE** ser criado exclusivamente dentro da pasta `App/` na raiz do projeto.
- **Independência total do produto e replicação de itens em comum:** todo o conteúdo de `App/` deve ser **100% autocontido e independente do Harness**, podendo ser copiado, compactado ou implantado isoladamente sem depender de nenhum arquivo externo em `../`. **Mesmo que algum arquivo ou recurso seja em comum com o Harness** (por exemplo, `logobelov_modoclaro.svg`, `logobelov_modoescuro.svg`, `logobelovreduz_modoclaro.svg`, `logobelovreduz_modoescuro.svg`, `.gitignore`, `README.md`, templates ou configurações), ele **DEVE ser replicado dentro de `App/`** — nunca referenciado por caminho relativo para fora de `App/`.
- **Uso das logos Belov no Harness (`img/`) e na pasta `img/` de `App/`:** ao levar/replicar as logos da Belov para a pasta `img/` da aplicação (dentro de `App/`), replicar as versões vetoriais mantendo a mesma distinção de uso do Harness: `logobelov_modoclaro.svg` / `logobelov_modoescuro.svg` para títulos de logs, relatórios, páginas principais, cabeçalhos e rodapés (conforme tema claro/escuro); e `logobelovreduz_modoclaro.svg` / `logobelovreduz_modoescuro.svg` sempre que quiser usar o logo da Belov de forma mais reduzida.
- **Logo e favicon dos registros HTML (`specs/tarefas/registros/`):** usar `<picture>` com `../../../img/logobelov_modoclaro.svg` (tema claro) e `../../../img/logobelov_modoescuro.svg` (tema escuro) no cabeçalho e `../../../img/logobelovreduz_modoclaro.svg` (com variante escura `../../../img/logobelovreduz_modoescuro.svg`) por padrão no `<link rel="icon">` de `_modelo.html` e dos registros `<NomeDaPastaRaiz>_YYYY-MM.html`; assim que a aplicação dentro de `App/` possuir um ícone próprio, copiar esse ícone também para `img/` na raiz do Harness e substituir o `<link rel="icon">` nesses arquivos HTML de `specs/tarefas/registros/`.

## 2. Gestão de Especificações e Tarefas (Obrigatório)
- Este projeto adota a skill **`Belov_skill_specs-gestao-tarefas`** (fonte única em [`.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md`](.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md)).
- A pasta `specs/` é a fonte única de verdade para especificações (`specs/projeto/`), fila de tarefas (`specs/tarefas/pendentes/`) e auditoria mensal em HTML (`specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html`, agrupada por dia).
- **Protocolo obrigatório:** `Planejar -> Aprovar -> Executar`. Nenhuma alteração no projeto ocorre sem tarefa planejada em `specs/tarefas/pendentes/` e aprovação explícita (`Posso executar?`).
- **Log único (mensal):** o único log de atividades do projeto é `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html` (um arquivo por mês agrupado por dia; não criar arquivos por dia nem logs paralelos como `ProjectLog/`).
- **Limpeza de `concluidas/` no commit:** sempre que fizer commit, validar `data-tarefa` no HTML mensal e deletar os arquivos `.md` de `specs/tarefas/concluidas/` (preservando `.gitkeep`).
- **Segurança (LGPD):** nunca registrar senhas, tokens, chaves de API, IPs/hosts internos ou dados sensíveis em `specs/` ou arquivos de instruções.

## 3. Contexto e Convenções do Projeto
- Consulte [`specs/projeto/projeto.md`](specs/projeto/projeto.md) para visão geral, arquitetura e comandos principais.
- Consulte [`specs/projeto/contratos.md`](specs/projeto/contratos.md), [`specs/projeto/ambientes.md`](specs/projeto/ambientes.md) e [`specs/projeto/decisoes.md`](specs/projeto/decisoes.md) antes de propor alterações estruturais.
- *(Preservar aqui todas as regras específicas de código, testes, estilo e domínio já existentes no projeto.)*

## 4. Subagentes do Projeto (quando aplicável)
- Liste aqui eventuais subagentes configurados em `.claude/agents/` ou `.agent/agents/`, indicando o papel de cada um.
- Todo subagente deve respeitar este `AGENTS.md`, o isolamento do produto em `App/` e a skill `Belov_skill_specs-gestao-tarefas`.
```

---

## 3. Template de `CLAUDE.md` (Raiz do Projeto — Ponteiro Claude Code)

```markdown
# CLAUDE.md

> **Instrução obrigatória:** Leia e siga integralmente [`AGENTS.md`](AGENTS.md) na raiz deste repositório como fonte única de verdade das diretrizes do projeto.

@AGENTS.md

## Notas Específicas para Claude Code
- Skills do projeto são descobertas via `.claude/skills/` (que apontam para a fonte única em `.agent/skills/`).
- *(Preservar aqui eventuais instruções específicas do Claude Code que já existiam no projeto.)*
```

---

## 4. Template de `GEMINI.md` (Raiz do Projeto — Ponteiro Gemini / Antigravity)

```markdown
# GEMINI.md

> **Instrução obrigatória:** Leia e siga integralmente [`AGENTS.md`](AGENTS.md) na raiz deste repositório como fonte única de verdade das diretrizes do projeto.

## Notas Específicas para Gemini / Google Antigravity / Gemini CLI
- Skills do projeto são descobertas automaticamente via `.agent/skills/`.
- *(Preservar aqui eventuais instruções específicas do Gemini que já existiam no projeto.)*
```

---

## 5. Checklist de Organização de Subagentes Existentes

Ao instalar a skill em um projeto que já possua subagentes (ex.: `.claude/agents/*.md`, `.agent/agents/*.md` ou pastas equivalentes):

1. **Não apagar** nem alterar a responsabilidade principal de nenhum subagente existente.
2. Verificar se cada subagente referencia `AGENTS.md` (raiz) e respeita o protocolo `Planejar -> Aprovar -> Executar` quando tiver permissão de escrita.
3. Registrar o inventário de subagentes na seção `## 4. Subagentes do Projeto` do `AGENTS.md` da raiz para que tanto Claude quanto Gemini conheçam a organização completa.
4. Garantir que exista coerência entre `.claude/agents/` e `.agent/agents/` (sem duplicar regras contraditórias; se necessário, apontar para o mesmo documento de referência).
