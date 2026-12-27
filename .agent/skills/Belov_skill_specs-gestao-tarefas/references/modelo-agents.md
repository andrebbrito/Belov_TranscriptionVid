# Modelo Oficial de `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` e Subagentes

Este guia define como padronizar as instruções de agentes na raiz de qualquer projeto que adote `Belov_skill_specs-gestao-tarefas`, garantindo interoperabilidade entre **Claude (Claude Code)** e **Gemini (Google Antigravity / Gemini CLI)** sem duplicação de regras e **sem apagar instruções pré-existentes**.

---

## 1. Arquitetura Recomendada na Raiz do Projeto

```text
<raiz-do-projeto>/
├── AGENTS.md           # Fonte única de verdade para TODOS os agentes (Claude, Gemini e outros)
├── CLAUDE.md           # Ponteiro específico do Claude Code -> linkado ao AGENTS.md
├── GEMINI.md           # Ponteiro específico do Gemini / Antigravity -> linkado ao AGENTS.md
├── .agent/
│   ├── skills/         # Skills do projeto (fonte única)
│   └── agents/         # Subagentes (se o projeto utilizar)
└── .claude/
    ├── skills/         # Ponteiros de descoberta de skills para Claude Code
    └── agents/         # Subagentes do Claude Code (se o projeto utilizar)
```

### Regra de Ouro (Preservação Obrigatória)

- **NUNCA deletar ou sobrescrever** instruções existentes em `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` ou em subagentes já configurados no projeto do usuário.
- Quando o projeto já possuir regras em `CLAUDE.md` ou `GEMINI.md` (sem `AGENTS.md` unificado):
  1. Preservar **100% do conteúdo útil existente**;
  2. Consolidar no `AGENTS.md` da raiz as regras comuns do projeto (arquitetura, convenções, comandos, regras de negócio, uso de `specs/`), evitando duplicação;
  3. Manter em `CLAUDE.md` e `GEMINI.md` o link obrigatório para `AGENTS.md` mais eventuais instruções que sejam exclusivas daquela ferramenta (sem perder nenhuma diretriz anterior).
- Quando o projeto já possuir `AGENTS.md`:
  1. **Manter todas as seções existentes intactas**;
  2. Apenas **acrescentar** (se ainda não existir) a seção de referência à skill `Belov_skill_specs-gestao-tarefas`, à pasta `specs/` e ao índice de subagentes (se houver).

---

## 2. Template de `AGENTS.md` (Raiz do Projeto — Fonte Única)

```markdown
# AGENTS.md — Diretrizes Gerais do Projeto

> **Fonte única de verdade** para todos os agentes de IA (Claude, Gemini e demais assistentes) que atuam neste repositório.
> Os arquivos [`CLAUDE.md`](CLAUDE.md) e [`GEMINI.md`](GEMINI.md) na raiz apontam para este documento.

## 1. Gestão de Especificações e Tarefas (Obrigatório)
- Este projeto adota a skill **`Belov_skill_specs-gestao-tarefas`** (fonte única em [`.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md`](.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md)).
- A pasta `specs/` é a fonte única de verdade para especificações (`specs/projeto/`), fila de tarefas (`specs/tarefas/pendentes/`) e auditoria em HTML (`specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html`).
- **Protocolo obrigatório:** `Planejar -> Aprovar -> Executar`. Nenhuma alteração no projeto ocorre sem tarefa planejada em `specs/tarefas/pendentes/` e aprovação explícita (`Posso executar?`).
- **Log único:** o único log de atividades do projeto é `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html` (não criar logs paralelos como `ProjectLog/`).
- **Segurança (LGPD):** nunca registrar senhas, tokens, chaves de API, IPs/hosts internos ou dados sensíveis em `specs/` ou arquivos de instruções.

## 2. Contexto e Convenções do Projeto
- Consulte [`specs/projeto/projeto.md`](specs/projeto/projeto.md) para visão geral, arquitetura e comandos principais.
- Consulte [`specs/projeto/contratos.md`](specs/projeto/contratos.md), [`specs/projeto/ambientes.md`](specs/projeto/ambientes.md) e [`specs/projeto/decisoes.md`](specs/projeto/decisoes.md) antes de propor alterações estruturais.
- *(Preservar aqui todas as regras específicas de código, testes, estilo e domínio já existentes no projeto.)*

## 3. Subagentes do Projeto (quando aplicável)
- Liste aqui eventuais subagentes configurados em `.claude/agents/` ou `.agent/agents/`, indicando o papel de cada um.
- Todo subagente deve respeitar este `AGENTS.md` e a skill `Belov_skill_specs-gestao-tarefas`.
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
3. Registrar o inventário de subagentes na seção `## 3. Subagentes do Projeto` do `AGENTS.md` da raiz para que tanto Claude quanto Gemini conheçam a organização completa.
4. Garantir que exista coerência entre `.claude/agents/` e `.agent/agents/` (sem duplicar regras contraditórias; se necessário, apontar para o mesmo documento de referência).
