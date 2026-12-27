# Modelo Oficial de Arquivo de Tarefa (`specs/tarefas/pendentes/`)

## Convenção do Nome do Arquivo

```text
YYYYMMDD - HH-MM - nome-da-tarefa.md
```

- `YYYYMMDD - HH-MM`: data e hora exatas da criação obtidas do relógio do sistema (**nunca inventar**):
  - PowerShell: `Get-Date -Format "yyyyMMdd - HH-mm"`
  - Bash: `date "+%Y%m%d - %H-%M"`
- `nome-da-tarefa`: curto, em `kebab-case`, sem acentos e sem caracteres especiais (`a-z`, `0-9`, `-`).
- **Granularidade**: uma atividade independente = um arquivo `.md`.
- **Ordenação**: a ordem alfabética dos arquivos em `specs/tarefas/pendentes/` define a fila cronológica (mais antiga primeiro). Arquivos sem o prefixo `YYYYMMDD - HH-MM -` são ignorados na seleção automática.

---

## Template Obrigatório

Copie o bloco abaixo para criar cada nova tarefa em `specs/tarefas/pendentes/`:

```markdown
# YYYYMMDD - HH-MM — Título da tarefa

- **Prioridade:** Alta | Média | Baixa
- **Tipo:** Código | Infraestrutura | Processo
- **Dependências:** nenhuma | YYYYMMDD - HH-MM
- **Aprovação:** Pendente
- **Status:** A fazer

## Objetivo
Descreva de forma clara e objetiva o que deve ser entregue e por quê.

## Referência em specs/projeto/
- `specs/projeto/projeto.md` — seção X
- `specs/projeto/contratos.md` — seção Y (quando aplicável)

## Como será feita
- Passo concreto 1 (informando arquivos que serão criados ou alterados; lembre-se: todo produto/entregável gerado pela IA deve ficar dentro de `App/`, 100% independente do Harness, replicando dentro de `App/` qualquer recurso em comum)
- Passo concreto 2
- Passo concreto 3

## Critérios de Aceite
- [ ] Critério verificável 1
- [ ] Critério verificável 2
- [ ] Testes, cobertura e lint do projeto executados e verdes
```

---

## Valores Permitidos para os Campos de Controle

| Campo | Valores permitidos |
|-------|--------------------|
| **Prioridade** | `Alta`, `Média`, `Baixa` |
| **Tipo** | `Código`, `Infraestrutura`, `Processo` |
| **Dependências** | `nenhuma` ou prefixo(s) `YYYYMMDD - HH-MM` de tarefa(s) pré-requisito |
| **Aprovação** | `Pendente` ou `Aprovada em DD/MM/YYYY HH:mm` (gravar somente após `"sim"` explícito do usuário, usando hora real do sistema) |
| **Status** | `A fazer`, `Em andamento`, `Bloqueada — <motivo>`, `Concluída em DD/MM/YYYY HH:mm` |

---

## Seção Adicional em Caso de Bloqueio

Sempre que `Status` for alterado para `Bloqueada — <motivo>`, adicionar ao final do arquivo:

```markdown
## Bloqueios
- **Motivo:** Descrição objetiva do impedimento encontrado.
- **O que falta para destravar:** Ação externa, decisão ou pré-requisito necessário.
- **Entrega parcial realizada (se houver):** Resumo do que já foi concluído.
```

> **Lembrete de Segurança:** Nunca registrar senhas, tokens, chaves de API, strings de conexão, IPs/hosts internos ou dados sensíveis (LGPD) em arquivos de tarefa.
