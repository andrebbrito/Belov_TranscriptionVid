---
name: Belov_skill_specs-gestao-tarefas
description: Padroniza a gestão de especificações (specs/projeto/) e fila ordenada de tarefas (specs/tarefas/) em projetos de qualquer linguagem ou framework, com protocolo obrigatório Planejar -> Aprovar -> Executar, registro de auditoria em HTML (specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html) com logo Belov (img/logobelov.png), limpeza segura integrada ao Git e continuidade entre múltiplos agentes (Gemini e Claude). Deve ser ativada sempre que o usuário solicitar planejar, criar, listar, priorizar, aprovar, executar ou concluir tarefas em specs/, inicializar a estrutura specs/ em um projeto, atualizar especificações em specs/projeto/, registrar atividades no HTML, sincronizar ou limpar specs/tarefas/concluidas/ no Git, ou auditar a consistência de specs/.
---

# Belov_skill_specs-gestao-tarefas

Skill reutilizável e agnóstica de linguagem/framework para padronizar o funcionamento completo de `specs/` e sua relação com `specs/tarefas/` (Spec-Driven Development + fila ordenada de tarefas + portão obrigatório de aprovação + auditoria mensal em HTML + limpeza segura integrada ao Git).

Permite que múltiplos agentes (Gemini / Google Antigravity / Gemini CLI e Claude Code) e pessoas trabalhem de forma alternada no mesmo repositório mantendo **100% do estado em arquivos**.

## Recursos e Referências desta Skill

- Template HTML de registro autocontido: `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/_modelo.html`
- Logo do cabeçalho dos registros: `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov.png` (instalada em `img/logobelov.png` na raiz do projeto)
- Templates limpos de `specs/projeto/`: `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/specs-template/projeto/`
- Modelo oficial de arquivo de tarefa: `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-tarefa.md`
- Modelo de `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` e subagentes: `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-agents.md`
- Regras de `.gitignore` e scripts de integração Git: `.agent/skills/Belov_skill_specs-gestao-tarefas/references/integracao-git.md`

---

## 1. Arquitetura e Relação entre `specs/projeto/` e `specs/tarefas/`

A pasta `specs/` na raiz do projeto é a **fonte única de verdade** para especificações, fila de tarefas e auditoria:

```text
specs/
├── projeto/                    # O QUE É o sistema (especificação viva)
│   ├── projeto.md              # Identidade, visão geral, estrutura de pastas e índice de documentos
│   ├── contratos.md            # Contratos/interfaces públicas (rotas, schemas, eventos, integrações)
│   ├── ambientes.md            # Ambientes e dependências (sempre sem segredos)
│   └── decisoes.md             # Registro histórico de decisões técnicas e de negócio
└── tarefas/                    # O QUE FAZER e O QUE FOI FEITO (execução e auditoria)
    ├── pendentes/              # Fila ativa: A fazer, Em andamento ou Bloqueada
    │   └── .gitkeep
    ├── concluidas/             # Área temporária pós-conclusão (ignorada no Git, exceto .gitkeep)
    │   └── .gitkeep
    └── registros/              # Histórico definitivo e imutável de auditoria em HTML
        ├── _modelo.html        # Template base (usa ../../../img/logobelov.png no cabeçalho)
        └── <NomeDaPastaRaiz>_YYYY-MM-DD.html  # Um arquivo HTML por dia (ex.: MeuProjeto_2026-12-23.html)
```

### Regras estruturais obrigatórias

1. **Separação estrita**: código-fonte, testes, dados ou arquivos temporários **NUNCA** ficam em `specs/`. Planejamento, tarefas ou logs **NUNCA** ficam na pasta de código-fonte do projeto.
2. **Specs vs. Skills**: `specs/projeto/` descreve **O QUE É** este sistema específico; manuais operacionais e processos reutilizáveis ficam em skills, não em `specs/projeto/`.
3. **Log único**: o **único** log de atividades do projeto é `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html`. É **proibido** criar logs paralelos (como `ProjectLog/`, `logs/*.md` ou arquivos de sessão).
4. **Continuidade entre agentes (Gemini <-> Claude)**: todo o estado do trabalho vive nos arquivos de `specs/`, nunca apenas na conversa. Ao iniciar qualquer sessão no projeto, o agente deve:
   - Listar `specs/tarefas/pendentes/` verificando o campo `Status` de cada tarefa;
   - Consultar os registros mais recentes em `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html` (se existirem) para recuperar contexto recente;
   - Ler `specs/projeto/projeto.md` quando precisar entender a arquitetura ou os contratos vigentes.

### Modo de inicialização em projeto novo (ou instalação via prompt)

Se `specs/` ou qualquer uma de suas subpastas não existir no projeto destino (ou durante a instalação guiada via prompt no Claude/Gemini), o agente deve (mediante aprovação do usuário, conforme Seção 3):

1. Criar ou completar a árvore de `specs/` (sem sobrescrever arquivos já preenchidos):
   - `specs/projeto/` com `projeto.md`, `contratos.md`, `ambientes.md` e `decisoes.md` (copiados de `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/specs-template/projeto/` e adaptados ao projeto, sem segredos);
   - `specs/tarefas/pendentes/.gitkeep`;
   - `specs/tarefas/concluidas/.gitkeep`;
   - `specs/tarefas/registros/`.
2. Copiar `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/_modelo.html` para `specs/tarefas/registros/_modelo.html` (se ainda não existir) e copiar `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov.png` para `img/logobelov.png` na raiz do projeto (se ainda não existir).
3. Verificar `.gitignore` na raiz do projeto e adicionar (ou orientar a inclusão de):
   ```gitignore
   specs/tarefas/concluidas/*
   !specs/tarefas/concluidas/.gitkeep
   ```
4. Verificar e organizar `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` e eventuais subagentes (`.claude/agents/`, `.agent/agents/`) seguindo `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-agents.md`:
   - **Nunca deletar** instruções pré-existentes em arquivos de agentes ou subagentes;
   - Garantir `AGENTS.md` na raiz como fonte única de verdade, com `CLAUDE.md` e `GEMINI.md` na raiz devidamente linkados ao `AGENTS.md` e referenciando esta skill.

---

## 2. Segurança e Privacidade (Inegociável)

- **Nunca** gravar em `specs/` (nem em tarefas, registros HTML, exemplos ou documentação):
  - Senhas, tokens, API Keys, credenciais, strings de conexão;
  - Hosts/IPs internos ou nomes de instâncias privadas;
  - Dados reais ou sensíveis de pessoas físicas ou registros de produção (LGPD).
- Usar sempre marcadores genéricos (`<servidor>`, `<usuario>`, `<sua-chave>`, `<banco>`) e remeter a `.env` / `.env.example`.
- **Ação corretiva imediata**: ao revisar qualquer arquivo em `specs/` e encontrar um segredo ou dado sensível, o agente deve **removê-lo imediatamente** (substituindo por marcador genérico) e **avisar o usuário** para rotação de credenciais quando aplicável.

---

## 3. Protocolo Obrigatório: Planejar -> Aprovar -> Executar

Nenhuma modificação no projeto (código, testes, configuração, documentação, `specs/projeto/`) ou ação com efeito colateral (instalar pacotes, deploy, commit, push, scripts que gravam dados) pode ocorrer sem plano aprovado.

### Permitido SEM aprovação prévia

- Ler e pesquisar arquivos do repositório;
- Executar testes, linters e verificações somente leitura;
- Consultar status/histórico Git e bases em modo somente leitura;
- Criar os próprios arquivos de tarefa em `specs/tarefas/pendentes/` (etapa de planejamento).

### Etapas obrigatórias

1. **Planejar**: criar em `specs/tarefas/pendentes/` um arquivo `.md` por atividade independente, com `Aprovação: Pendente` e `Status: A fazer`, seguindo `references/modelo-tarefa.md`.
2. **Perguntar**: apresentar ao usuário um relatório claro contendo:
   - Lista das tarefas criadas (nome do arquivo e título);
   - Objetivo de cada tarefa;
   - Como será feita (passos e arquivos afetados);
   - Critérios de aceite;
   - Perguntar explicitamente: **`Posso executar?`**.
   - **Parar e aguardar** a resposta do usuário.
3. **Executar**: somente após aprovação explícita do usuário, gravar no arquivo da tarefa `Aprovação: Aprovada em DD/MM/YYYY HH:mm` (usando a hora real do relógio do sistema) e iniciar a execução pelo Ciclo de Execução (Seção 5).
4. **Escopo restrito**: a aprovação vale **apenas** para as tarefas apresentadas. Qualquer escopo novo descoberto durante a execução exige criar uma nova tarefa em `specs/tarefas/pendentes/` (`Aprovação: Pendente`, `Status: A fazer`) e fazer nova pergunta **`Posso executar?`**.

---

## 4. Convenção de Nomenclatura e Ordenação da Fila (`specs/tarefas/pendentes/`)

- **Sem backlog separado**: não existe arquivo `BACKLOG.md` ou similar. A fila é formada pelos próprios arquivos `.md` em `specs/tarefas/pendentes/`, e a situação de cada item fica no campo `Status` do próprio arquivo.
- **Padrão obrigatório de nome de arquivo**:
  ```text
  YYYYMMDD - HH-MM - nome-da-tarefa.md
  ```
  - `YYYYMMDD - HH-MM`: data e hora **exatas da criação** obtidas do relógio do sistema. **Nunca inventar datas ou horas.**
    - PowerShell: `Get-Date -Format "yyyyMMdd - HH-mm"`
    - Bash: `date "+%Y%m%d - %H-%M"`
  - `nome-da-tarefa`: curto, em `kebab-case`, sem acentos e sem caracteres especiais (apenas `a-z`, `0-9` e `-`).
- **Ordenação**: a ordem alfabética dos nomes dos arquivos define automaticamente a ordem cronológica da fila (**mais antiga primeiro**). Arquivos sem o prefixo `YYYYMMDD - HH-MM -` são ignorados na seleção automática.
- **Granularidade**: uma atividade independente = um arquivo `.md`.
- **Formato do arquivo**: seguir rigorosamente o template em `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-tarefa.md`:
  - Cabeçalho `# YYYYMMDD - HH-MM — Título da tarefa`;
  - Metadados obrigatórios: `Prioridade`, `Tipo`, `Dependências`, `Aprovação`, `Status`;
  - Seções obrigatórias: `## Objetivo`, `## Referência em specs/projeto/`, `## Como será feita`, `## Critérios de Aceite`;
  - Seção condicional: `## Bloqueios` (obrigatória sempre que `Status` estiver `Bloqueada — motivo`).

---

## 5. Ciclo de Execução (Passos 1 a 6 — Uma Tarefa por Vez)

Executar **SEMPRE uma tarefa por vez**, do Passo 1 ao Passo 6. Só avançar para a próxima se o usuário pedir explicitamente para rodar a fila inteira — e, mesmo nesse caso, **parar imediatamente** na primeira tarefa que falhar, tiver dependência aberta ou exigir decisão/aprovação.

### PASSO 1 — Seleção ordenada e portão de aprovação

1. Listar os arquivos `.md` em `specs/tarefas/pendentes/` (ignorando arquivos que não comecem com o prefixo `YYYYMMDD - HH-MM -`).
2. Selecionar o arquivo **mais antigo em ordem alfabética** com `Status: A fazer` (pular tarefas `Bloqueada — ...`, citando-as ao usuário). Se o usuário indicar uma tarefa específica (por exemplo, pelo prefixo `YYYYMMDD - HH-MM`), usar a indicada.
3. Se a fila estiver vazia (ou sem tarefas `A fazer`), informar o usuário e encerrar.
4. Ler a tarefa inteira. Se o campo `Dependências` citar tarefa ainda não concluída, informar o usuário e parar.
5. Verificar o campo `Aprovação`:
   - Se **não** estiver no formato `Aprovada em DD/MM/YYYY HH:mm`: apresentar o resumo da tarefa (objetivo, como será feita, arquivos afetados, critérios de aceite) e perguntar **`Posso executar?`**. Parar e aguardar.
   - Após o "sim" explícito do usuário, gravar `Aprovação: Aprovada em DD/MM/YYYY HH:mm` usando a data/hora real do sistema.
6. Atualizar o arquivo da tarefa para `Status: Em andamento`.

### PASSO 2 — Alinhamento Spec-Driven (relação `tarefas` <-> `projeto`)

1. Ler `specs/projeto/projeto.md` e todos os documentos citados em `## Referência em specs/projeto/`.
2. Confrontar o objetivo da tarefa com a especificação atual.
3. **Código que contradiz a especificação não é entregue**: havendo conflito, lacuna ou mudança estrutural/contratual, parar e alinhar com o usuário; atualizar **primeiro** o documento em `specs/projeto/` (e registrar decisões relevantes em `specs/projeto/decisoes.md`) e só depois implementar o código.

### PASSO 3 — Execução e validação

1. Implementar as alterações no código-fonte, configurações e testes do projeto conforme o plano aprovado.
2. Executar os comandos reais de teste, cobertura e lint do projeto e conferir cada item de `## Critérios de Aceite`. Relatar sempre o resultado real (**nunca declarar sucesso sem executar**).
3. Em caso de falha sem correção imediata:
   - Marcar `Status: Bloqueada — <motivo>` na tarefa;
   - Adicionar/atualizar a seção `## Bloqueios` detalhando o motivo e o que falta para destravar;
   - Reportar ao usuário e **não executar** os Passos 5 e 6.
4. Se a tarefa tiver partes manuais fora do repositório (ex.: DBA, infraestrutura, aprovação externa):
   - Entregar tudo o que for possível no repositório;
   - Listar claramente as ações pendentes;
   - Manter como `Status: Bloqueada — <motivo>` (com `## Bloqueios`) até confirmação dos critérios.

### PASSO 4 — Atualização do status da tarefa

1. **Critérios de aceite atendidos**: marcar `Status: Concluída em DD/MM/YYYY HH:mm` (hora real do sistema) e marcar todos os itens como `- [x]` em `## Critérios de Aceite`.
2. **Entrega parcial bloqueada por terceiros**: marcar `Status: Bloqueada — <motivo>`, registrar a entrega parcial no Passo 5 e **NÃO mover** a tarefa no Passo 6.
3. **Novos próximos passos descobertos**: criar novos arquivos `.md` em `specs/tarefas/pendentes/` com timestamp atual do sistema, `Status: A fazer` e `Aprovação: Pendente`.

### PASSO 5 — Registro de auditoria (`specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html`)

1. **Obter dados reais do sistema operacional (nunca inventar)**:
   - **Dia e dia da semana em português** (ex.: `23 - quarta-feira`):
     - PowerShell: `(Get-Date).ToString('dd - dddd', [cultureinfo]'pt-BR')`
     - Bash: obter `date "+%d"` e mapear `date "+%u"` (`1`=segunda-feira, `2`=terça-feira, `3`=quarta-feira, `4`=quinta-feira, `5`=sexta-feira, `6`=sábado, `7`=domingo).
   - **Hora atual (`HH:mm`), data (`YYYY-MM-DD`) e data por extenso** (ex.: `23 de dezembro de 2026`):
     - PowerShell: `Get-Date -Format "HH:mm"`, `Get-Date -Format "yyyy-MM-dd"`, `(Get-Date).ToString("dd 'de' MMMM 'de' yyyy", [cultureinfo]'pt-BR')`
     - Bash: `date "+%H:%M"`, `date "+%Y-%m-%d"` e mapear o número do mês (`01`=janeiro ... `12`=dezembro) para `<DD> de <mês> de <YYYY>`.
   - **Usuário Git**: executar `git config user.name`. Se estiver vazio, **perguntar ao usuário** qual nome usar e orientar `git config --global user.name "Nome Sobrenome"` (**nunca alterar `git config` por conta própria**).
   - **Nome da pasta raiz do projeto**:
     - PowerShell: `Split-Path -Leaf (Get-Location)`
     - Bash: `basename "$PWD"`

2. **Criar ou alinhar `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html`**:
   - Garantir que `img/logobelov.png` exista na raiz do projeto (caso não exista, copiar de `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov.png`).
   - Se o arquivo do dia (`<NomeDaPastaRaiz>_YYYY-MM-DD.html`) **não existir**:
     - Copiar `specs/tarefas/registros/_modelo.html` (ou `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/_modelo.html` se `_modelo.html` ainda não estiver em `specs/tarefas/registros/`) para `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html`.
     - Substituir `AAAA-MM-DD` pela data (`YYYY-MM-DD`), `DD de MÊS de AAAA` pela data por extenso e `NOME_DA_PASTA_RAIZ` pelo nome real da pasta raiz do projeto, mantendo exatamente a logo `../../../img/logobelov.png` no cabeçalho e:
       ```html
       <title>Registros de Atividades - <NomeDaPastaRaiz> — AAAA-MM-DD</title>
       <h1>Registros de Atividades - <NomeDaPastaRaiz></h1>
       ```
     - Apagar o bloco de `EXEMPLO` comentado do template.
   - Se o arquivo do dia **já existir**:
     - Conferir e alinhar `<title>`, `<h1>` e a logo `../../../img/logobelov.png` no cabeçalho.

3. **Inserir a atividade respeitando a estrutura HTML obrigatória**:
   - Separado por dia, **dia mais recente PRIMEIRO**, em bloco colapsável `<section class="dia" id="dia-DD">` contendo `<details class="dia-cartao">`. **Nunca duplicar** a `<section>` de um dia já existente.
   - Dia novo é inserido logo abaixo do marcador:
     ```html
     <!-- DIAS: inserir novo dia logo abaixo desta linha (mais recente primeiro) -->
     ```
   - Estrutura de um bloco de dia:
     ```html
     <section class="dia" id="dia-DD">
       <details class="dia-cartao">
         <summary>
           <span class="dia-titulo">DD - dia-da-semana</span>
           <span class="dia-meta"></span>
         </summary>
         <div class="dia-conteudo">
           <!-- ATIVIDADES DD: inserir nova atividade logo abaixo desta linha -->
         </div>
       </details>
     </section>
     ```
   - Atividade nova é inserida logo abaixo do marcador do dia (**mais recente primeiro**):
     ```html
     <!-- ATIVIDADES DD: inserir nova atividade logo abaixo desta linha -->
     ```
   - Estrutura obrigatória de cada atividade:
     ```html
     <details class="atividade" data-tarefa="YYYYMMDD - HH-MM - nome-da-tarefa">
       <summary><span class="hora">HH:mm</span><span class="titulo">YYYYMMDD - HH-MM — Título da tarefa</span><span class="selos"><span class="llm">Nome do Modelo</span><span class="usuario">Nome do Usuário</span></span></summary>
       <ul>
         <li>Resumo técnico objetivo</li>
         <li>Arquivos criados/alterados: <code>caminho/arquivo</code></li>
         <li>Resultado: resultado real dos testes e validações</li>
       </ul>
     </details>
     ```
   - Regras dos campos e atributos:
     - `data-tarefa` (**OBRIGATÓRIO**): nome exato do arquivo da tarefa **sem `.md`**. É o vínculo conferido pelos scripts de Git antes de apagar a tarefa de `concluidas/`.
     - `data-duracao` (**OPCIONAL**, inteiro em minutos): informar quando o tempo real diferir do intervalo entre `HH-MM` do prefixo da tarefa e `.hora` do registro.
     - `.hora`: formato `HH:mm` (se desconhecida, usar `--:--`, que o script do template exibe como `sem hora`).
     - `.llm` (**OBRIGATÓRIO**): nome legível do modelo que executou (ex.: `Claude Opus 4.5`, `Gemini 3 Pro`). Se mais de um modelo atuou na tarefa, separar por ` + ` (ex.: `Claude Opus 4.5 + Gemini 3 Pro`).
     - `.usuario` (**OBRIGATÓRIO**): valor de `git config user.name` em `<span class="usuario">...</span>`.
     - **Higiene HTML**: escapar `&` (`&amp;`), `<` (`&lt;`) e `>` (`&gt;`) no texto; usar `<code>` para caminhos/comandos; **nunca** colocar comentários HTML dentro de `<details class="atividade">`.
     - **Imutabilidade**: registros mensais são histórico definitivo de auditoria — **nunca** reescrever ou apagar entradas antigas.

### PASSO 6 — Encerramento e transição para `concluidas/`

1. **Somente APÓS** gravar a atividade no HTML mensal (Passo 5), mover o arquivo da tarefa concluída de `specs/tarefas/pendentes/<arquivo>` para `specs/tarefas/concluidas/<arquivo>`, preservando o nome exato:
   - Usar aspas por causa dos espaços no nome do arquivo;
   - Como `specs/tarefas/concluidas/` está no `.gitignore`, mover no sistema de arquivos (`Move-Item` no PowerShell / `mv` no Bash), **sem usar `git mv`**.
2. **Tarefa Bloqueada NUNCA sai de `pendentes/`**.
3. **Nunca apagar arquivos de `concluidas/` manualmente** durante a execução de tarefas. Eles permanecem visíveis localmente até a próxima sincronização Git segura (Seção 6).
4. **Relatório final ao usuário**: informar de forma objetiva:
   - Tarefa executada e registrada;
   - Arquivos criados/alterados;
   - Resultado real das validações/testes;
   - Qual é a próxima tarefa da fila em `specs/tarefas/pendentes/` (ou informar que a fila está vazia).

---

## 6. Integração com o Git (`.gitignore` e Limpeza Segura de `concluidas/`)

Regras obrigatórias (detalhes completos e scripts de referência em `.agent/skills/Belov_skill_specs-gestao-tarefas/references/integracao-git.md`):

- **`.gitignore` obrigatório**:
  ```gitignore
  specs/tarefas/concluidas/*
  !specs/tarefas/concluidas/.gitkeep
  ```
- **Commit / Push seguro**:
  - Bloquear se houver qualquer `.md` em `specs/tarefas/pendentes/` com `Status: Concluída`;
  - Bloquear se houver qualquer `.md` em `specs/tarefas/concluidas/` sem correspondência exata de `data-tarefa="<nome-sem-md>"` em `specs/tarefas/registros/*.html`;
  - Somente após confirmar o registro em HTML, apagar os `.md` registrados de `specs/tarefas/concluidas/` (preservando `.gitkeep`) e informar ao usuário exatamente quais foram apagados;
  - Bloquear arquivos sensíveis ou proibidos no staging/commit (`.env`, `.pem`, `.key`, `.pfx`, `.p12`, `venv/`, `ProjectLog/`) e **nunca** usar `git push --force`.
- **Pull seguro**:
  - **Nunca** usar `git reset --hard`; usar `git fetch --prune` e `git pull --ff-only`;
  - Após o pull concluir com sucesso, apagar de `specs/tarefas/concluidas/` apenas os `.md` que possuam `data-tarefa` correspondente em `specs/tarefas/registros/*.html`; manter e emitir aviso explícito para qualquer arquivo concluído sem registro.

---

## 7. Modo de Auditoria / Revisão de Consistência de `specs/`

Sempre que o usuário solicitar auditar, revisar ou validar a saúde de `specs/`, executar o checklist abaixo e apresentar um relatório objetivo com o status de cada item (OK / Divergência) e plano de correção (aguardando aprovação antes de alterar arquivos, exceto remoção imediata de segredos conforme Seção 2):

1. **Fila em `specs/tarefas/pendentes/`**:
   - Todo arquivo `.md` segue o padrão `YYYYMMDD - HH-MM - nome-da-tarefa.md` (ou listar exceções);
   - Todo arquivo possui campos `Aprovação` e `Status` válidos;
   - Nenhuma tarefa com `Status: Concluída` foi esquecida em `pendentes/`.
2. **Vínculo `concluidas/` <-> `registros/`**:
   - Todo arquivo `.md` em `specs/tarefas/concluidas/` possui entrada correspondente com `data-tarefa="<nome-sem-md>"` exato em `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html` (ou `specs/tarefas/registros/*.html`).
   - Conferir se `.gitignore` contém `specs/tarefas/concluidas/*` e `!specs/tarefas/concluidas/.gitkeep` e se `img/logobelov.png` existe na raiz do projeto.
3. **Segurança e privacidade (LGPD)**:
   - Varredura em todo `specs/` por segredos, tokens, API Keys, strings de conexão, IPs/hosts internos ou dados sensíveis reais. Se encontrado, remover imediatamente e avisar o usuário.
4. **Ausência de logs paralelos**:
   - Confirmar que não existem logs paralelos fora de `specs/tarefas/registros/` (ex.: `ProjectLog/`, `logs/*.md` ou arquivos avulsos de sessão).
5. **Coerência Spec-Driven (`specs/projeto/`)**:
   - Verificar se `projeto.md`, `contratos.md`, `ambientes.md` e `decisoes.md` refletem a estrutura real atual do projeto e não possuem lacunas ou contradições evidentes.
