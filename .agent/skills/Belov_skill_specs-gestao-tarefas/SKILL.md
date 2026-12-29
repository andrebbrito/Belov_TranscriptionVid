---
name: Belov_skill_specs-gestao-tarefas
description: Padroniza o Harness criado pela Belov Engenharia na raiz do projeto para desenvolvimento de aplicações, rotinas, planilhas, documentos ou qualquer tarefa com Gemini ou Claude — abrangendo verificação obrigatória dos três arquivos de agentes na raiz (AGENTS.md, CLAUDE.md, GEMINI.md) na instalação e atualização, isolamento autocontido de todo produto gerado pela IA na pasta App/ (independente do Harness, replicando itens em comum), gestão de especificações (specs/projeto/), fila ordenada de tarefas (specs/tarefas/), protocolo obrigatório Planejar -> Aprovar -> Executar, registro mensal de auditoria em HTML (specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html) com logos vetoriais Belov (img/logobelov_modoclaro.svg e img/logobelov_modoescuro.svg) e limpeza segura integrada ao Git. Deve ser ativada sempre que o usuário solicitar planejar, criar, listar, priorizar, aprovar, executar ou concluir tarefas em specs/, inicializar ou atualizar o Harness e a estrutura specs/ e App/ em um projeto, atualizar especificações em specs/projeto/, registrar atividades no HTML, sincronizar ou limpar specs/tarefas/concluidas/ no Git, ou auditar a consistência de specs/ e do Harness.
---

# Belov_skill_specs-gestao-tarefas

Skill reutilizável e agnóstica de linguagem/framework que define o **Harness criado pela Belov Engenharia** na raiz de qualquer projeto para padronizar o desenvolvimento de **aplicações, rotinas, planilhas, documentos ou qualquer tarefa** usando **Gemini** ou **Claude** — unindo governança de agentes (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`), isolamento total do produto gerado pela IA em `App/`, Spec-Driven Development (`specs/projeto/`), fila ordenada de tarefas (`specs/tarefas/`), portão obrigatório de aprovação (`Planejar -> Aprovar -> Executar`), auditoria em HTML e limpeza segura integrada ao Git.

Permite que múltiplos agentes (Gemini / Google Antigravity / Gemini CLI e Claude Code) e pessoas trabalhem de forma alternada no mesmo repositório mantendo **100% do estado em arquivos**.

## Recursos e Referências desta Skill

- Template HTML de registro autocontido: `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/_modelo.html`
- Logos vetoriais oficiais da Belov (formato `.svg`):
  - `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov_modoclaro.svg` (instalada em `img/logobelov_modoclaro.svg` na raiz do projeto — logo principal azul `#0F62AC` para fundos claros: cabeçalho dos registros HTML em modo claro, relatórios, páginas principais e rodapés)
  - `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov_modoescuro.svg` (instalada em `img/logobelov_modoescuro.svg` na raiz do projeto — logo principal branca `#FFFFFF` para fundos escuros: cabeçalho dos registros HTML em modo escuro e interfaces escuras)
  - `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelovreduz_modoclaro.svg` (instalada em `img/logobelovreduz_modoclaro.svg` na raiz do projeto — logo reduzida azul `#0F62AC` para usos compactos/reduzidos em tema claro e favicon padrão dos registros HTML)
  - `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelovreduz_modoescuro.svg` (instalada em `img/logobelovreduz_modoescuro.svg` na raiz do projeto — logo reduzida branca `#FFFFFF` para usos compactos/reduzidos em tema escuro e favicon escuro)
- Templates limpos de `specs/projeto/`: `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/specs-template/projeto/`
- Modelo oficial de arquivo de tarefa: `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-tarefa.md`
- Modelo de `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` e subagentes: `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-agents.md`
- Regras de `.gitignore` e scripts de integração Git: `.agent/skills/Belov_skill_specs-gestao-tarefas/references/integracao-git.md`

---

## 1. Arquitetura: Harness Belov Engenharia (Raiz), Produto (`App/`) e `specs/`

Tudo o que está na **pasta raiz** do projeto compõe o **Harness criado pela Belov Engenharia** para padronizar o desenvolvimento de aplicações, rotinas, planilhas, documentos ou qualquer tarefa usando **Gemini** ou **Claude**. Tudo o que for gerado pela IA como **produto/entregável** fica isolado e autocontido dentro da pasta **`App/`** na raiz, enquanto `specs/` é a **fonte única de verdade** para especificações, fila de tarefas e auditoria:

```text
<raiz-do-projeto>/                              # HARNESS BELOV ENGENHARIA (governança e padronização)
├── AGENTS.md                                   # Fonte única de instruções para agentes (obrigatório)
├── CLAUDE.md                                   # Ponteiro Claude Code -> AGENTS.md (obrigatório)
├── GEMINI.md                                   # Ponteiro Gemini / Antigravity -> AGENTS.md (obrigatório)
├── .gitignore                                  # Ignora specs/tarefas/concluidas/* (exceto .gitkeep)
├── .agent/                                     # Skills (fonte única) e subagentes Gemini
├── .claude/                                    # Ponteiros de skills e subagentes Claude Code
├── img/
│   ├── logobelov_modoclaro.svg                 # Logo principal SVG para tema claro (#0F62AC — relatórios, páginas principais, cabeçalhos e rodapés)
│   ├── logobelov_modoescuro.svg                # Logo principal SVG para tema escuro (#FFFFFF — cabeçalhos, relatórios e interfaces escuras)
│   ├── logobelovreduz_modoclaro.svg            # Logo reduzida SVG para tema claro (#0F62AC — usos compactos/reduzidos e favicon padrão dos registros)
│   └── logobelovreduz_modoescuro.svg           # Logo reduzida SVG para tema escuro (#FFFFFF — usos compactos/reduzidos e favicon escuro)
├── specs/
│   ├── projeto/                                # O QUE É o produto (especificação viva)
│   │   ├── projeto.md                          # Identidade, visão geral, estrutura de pastas e índice
│   │   ├── contratos.md                        # Contratos/interfaces públicas (rotas, schemas, integrações)
│   │   ├── ambientes.md                        # Ambientes e dependências (sempre sem segredos)
│   │   └── decisoes.md                         # Registro histórico de decisões técnicas e de negócio
│   └── tarefas/                                # O QUE FAZER e O QUE FOI FEITO (execução e auditoria)
│       ├── pendentes/                          # Fila ativa: A fazer, Em andamento ou Bloqueada
│       │   └── .gitkeep
│       ├── concluidas/                         # Área temporária pós-conclusão (ignorada no Git, exceto .gitkeep)
│       │   └── .gitkeep
│       └── registros/                          # Histórico definitivo e imutável de auditoria em HTML
│           ├── _modelo.html                    # Template base (usa ../../../img/logobelov_modoclaro.svg e logobelov_modoescuro.svg via <picture>, 1380px, duração por atividade e rodapé mensal)
│           └── <NomeDaPastaRaiz>_YYYY-MM.html    # Um arquivo HTML por mês, agrupado por dia (ex.: MeuProjeto_2026-12.html)
└── App/                                        # PRODUTO GERADO PELA IA (100% independente do Harness)
    └── ...                                     # Aplicações, rotinas, planilhas, documentos, assets e configs próprios
```

### Regras estruturais obrigatórias

1. **Harness Belov Engenharia na raiz e 3 arquivos de agentes obrigatórios**: tudo o que está na raiz fora de `App/` pertence ao Harness criado pela Belov Engenharia. É obrigatório verificar (tanto em **instalações** quanto em **atualizações**) que os **três arquivos de agentes** existam na raiz (`AGENTS.md`, `CLAUDE.md` e `GEMINI.md`) com o entendimento do Harness e do isolamento em `App/`, garantindo operação consistente tanto no Gemini quanto no Claude.
2. **Isolamento total e independente do produto em `App/`**:
   - **Tudo o que for gerado pela IA** como produto ou entregável (código-fonte, testes, rotinas, scripts do produto, planilhas, documentos, relatórios do produto, arquivos de configuração e assets) **DEVE** ser criado dentro da pasta `App/` na raiz do projeto.
   - O conteúdo de `App/` deve ser **100% autocontido e independente do Harness**, de modo que a pasta `App/` possa ser copiada, compactada, publicada ou implantada isoladamente sem depender de nenhum arquivo da raiz do Harness.
   - **Replicação obrigatória de recursos em comum (incluindo as logos Belov):** mesmo que algum arquivo ou recurso já exista no Harness na raiz (por exemplo, `img/logobelov_modoclaro.svg`, `img/logobelov_modoescuro.svg`, `img/logobelovreduz_modoclaro.svg`, `img/logobelovreduz_modoescuro.svg`, `.gitignore`, `README.md`, templates ou configurações), caso o produto precise dele, esse arquivo **DEVE ser replicado dentro de `App/`**. É **proibido** que arquivos dentro de `App/` referenciem caminhos relativos para fora de `App/` (como `../img/logobelov_modoclaro.svg`, `../img/logobelovreduz_modoclaro.svg` ou `../specs/`).
   - **Regra de uso das logos Belov no Harness (`img/`) e na aplicação (`App/img/`):** ao levar/replicar as logos da Belov para a pasta `img/` da aplicação (dentro de `App/`), replicar as versões vetoriais mantendo exatamente a mesma distinção de uso:
     - `logobelov_modoclaro.svg` / `logobelov_modoescuro.svg`: para títulos de logs, relatórios, páginas principais, cabeçalhos e rodapés (conforme tema claro ou escuro);
     - `logobelovreduz_modoclaro.svg` / `logobelovreduz_modoescuro.svg`: sempre que quiser usar o logo da Belov de forma mais reduzida (conforme tema claro ou escuro).
3. **Separação estrita**: código-fonte, testes, rotinas, planilhas, documentos do produto, dados ou arquivos temporários **NUNCA** ficam em `specs/` nem soltos na raiz do Harness (ficam em `App/`). Planejamento, tarefas ou logs do Harness **NUNCA** ficam dentro de `App/`.
4. **Specs vs. Skills**: `specs/projeto/` descreve **O QUE É** este sistema/produto específico; manuais operacionais e processos reutilizáveis ficam em skills, não em `specs/projeto/`.
5. **Log único**: o **único** log de atividades do projeto é `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html` (**um arquivo por mês**, agrupado por dia). É **proibido** criar logs paralelos (como `ProjectLog/`, `logs/*.md` ou arquivos de sessão) ou criar um arquivo HTML separado por dia.
6. **Continuidade entre agentes (Gemini <-> Claude)**: todo o estado do trabalho vive nos arquivos de `specs/`, nunca apenas na conversa. Ao iniciar qualquer sessão no projeto, o agente deve:
   - Listar `specs/tarefas/pendentes/` verificando o campo `Status` de cada tarefa;
   - Consultar os registros mais recentes em `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html` (se existirem) para recuperar contexto recente;
   - Ler `specs/projeto/projeto.md` quando precisar entender a arquitetura ou os contratos vigentes.

### Modo de inicialização ou atualização em projeto destino (via Prompt ou manual)

Sempre que esta skill for **instalada** em um projeto novo ou **atualizada** em um projeto existente (conforme Seção 3, mediante aprovação do usuário antes de alterar arquivos já preenchidos do projeto), o agente deve:

1. Criar ou completar a árvore de `specs/` (sem sobrescrever arquivos já preenchidos):
   - `specs/projeto/` com `projeto.md`, `contratos.md`, `ambientes.md` e `decisoes.md` (copiados de `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/specs-template/projeto/` e adaptados ao projeto, sem segredos);
   - `specs/tarefas/pendentes/.gitkeep`;
   - `specs/tarefas/concluidas/.gitkeep`;
   - `specs/tarefas/registros/`.
2. Garantir a pasta **`App/`** na raiz do projeto e realizar **análise obrigatória de separação Harness × Aplicação** (tanto na instalação quanto na atualização, seja no Claude ou no Gemini):
   - Se `App/` não existir, criá-la (com `App/.gitkeep` apenas se continuar vazia);
   - Se `App/` já existir com arquivos do produto, **nunca sobrescrever ou apagar** seu conteúdo;
   - **Inventário e separação obrigatória da raiz:** analisar todos os arquivos e pastas existentes na raiz do projeto, separando o que pertence ao **Harness Belov Engenharia** (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.agent/`, `.claude/`, `specs/`, `img/logobelov_modoclaro.svg`, `img/logobelov_modoescuro.svg`, `img/logobelovreduz_modoclaro.svg`, `img/logobelovreduz_modoescuro.svg`, `.gitignore` da raiz e metadados Git) do que pertence à **aplicação/produto em si** (código-fonte, testes, rotinas, scripts, planilhas, documentos, configurações/dependências e assets soltos na raiz);
   - Apresentar ao usuário o mapeamento completo (`Manter na raiz [Harness]` × `Mover para App/` × `Replicar em App/` para itens em comum) para aprovação explícita antes de mover arquivos existentes; após aprovação, mover os arquivos da aplicação para `App/`, replicar itens em comum dentro de `App/` (incluindo os 4 SVGs `logobelov_modoclaro.svg`, `logobelov_modoescuro.svg`, `logobelovreduz_modoclaro.svg` e `logobelovreduz_modoescuro.svg` para a pasta `img/` de `App/` quando a aplicação usar logos Belov, preservando a mesma regra de uso entre logo principal/reduzida e tema claro/escuro), revisar caminhos relativos internos e remover `App/.gitkeep` se `App/` receber arquivos reais.
3. Atualizar `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/_modelo.html` em `specs/tarefas/registros/_modelo.html` e as 4 logos vetoriais oficiais em `img/` na raiz do projeto:
   - `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov_modoclaro.svg` → `img/logobelov_modoclaro.svg` (logo principal azul `#0F62AC` para fundos claros: cabeçalho dos registros HTML em modo claro, relatórios, páginas principais e rodapés);
   - `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov_modoescuro.svg` → `img/logobelov_modoescuro.svg` (logo principal branca `#FFFFFF` para fundos escuros: cabeçalho dos registros HTML em modo escuro e interfaces escuras);
   - `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelovreduz_modoclaro.svg` → `img/logobelovreduz_modoclaro.svg` (logo reduzida azul `#0F62AC` para usos compactos/reduzidos em tema claro e favicon padrão dos registros HTML);
   - `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelovreduz_modoescuro.svg` → `img/logobelovreduz_modoescuro.svg` (logo reduzida branca `#FFFFFF` para usos compactos/reduzidos em tema escuro e favicon escuro).
   - **Padronização obrigatória de logos Belov legadas (Harness `img/` e dentro de `App/`):** inspecionar `img/` na raiz do Harness **e** qualquer pasta própria de imagens/assets dentro de `App/` (ex.: `App/img/`, `App/assets/`, `App/public/`, `App/static/img/`) procurando versões antigas ou fora do padrão da logo Belov (`logo_belov_azul.svg`, `logo_belov.svg`, `logo_belov_reduz.svg`, `logobelov.png`, `logobelov_reduz.png` ou variações). Mediante aprovação prévia do usuário, substituir pelos 4 SVGs oficiais (replicando-os na pasta própria de imagens de `App/` quando a aplicação usar a logo Belov, preservando o isolamento de `App/`), remover os arquivos de logo antigos e **atualizar todas as referências** em código, HTML, CSS, templates, relatórios, configurações e documentação tanto no Harness quanto dentro de `App/`.
   - **Favicon (ícone do título da página) nos arquivos HTML de `specs/tarefas/registros/`:**
     - Por padrão, `specs/tarefas/registros/_modelo.html` e `<NomeDaPastaRaiz>_YYYY-MM.html` usam `<link rel="icon" type="image/svg+xml" href="../../../img/logobelovreduz_modoclaro.svg">` (com variante escura `../../../img/logobelovreduz_modoescuro.svg` para `prefers-color-scheme: dark`) no `<head>`, mantendo `<picture>` com `../../../img/logobelov_modoclaro.svg` e `../../../img/logobelov_modoescuro.svg` no cabeçalho `<header>`.
     - **Substituição obrigatória quando houver ícone da aplicação em `App/`:** tanto na instalação/atualização (caso `App/` já exista) quanto durante o desenvolvimento contínuo (assim que a aplicação em `App/` ganhar um ícone próprio — ex.: `favicon.ico`, `favicon.png`, `icon.png`, `icon.svg`), copiar esse ícone também para a pasta `img/` na raiz do Harness (preservando a independência entre Harness e `App/`) e substituir o `<link rel="icon" ...>` em `specs/tarefas/registros/_modelo.html` e nos registros `<NomeDaPastaRaiz>_YYYY-MM.html` para apontar para `../../../img/<icone-da-aplicacao>`.
   - **Migração/consolidação obrigatória em atualizações:** inspecionar **todos** os `.html` existentes em `specs/tarefas/registros/` (exceto `_modelo.html`). Caso existam arquivos diários antigos (`*_YYYY-MM-DD.html` ou `YYYY-MM-DD.html`), arquivos mensais legados sem prefixo (`YYYY-MM.html`) ou arquivos `<NomeDaPastaRaiz>_YYYY-MM.html` com cabeçalho/logo/rodapé antigos (sem `../../../img/logobelov_modoclaro.svg` / `logobelov_modoescuro.svg` ou sem o rodapé mensal `#rodape-mensal`), migrar/consolidar todos os blocos `<section class="dia" id="dia-DD">` para `<NomeDaPastaRaiz>_YYYY-MM.html` baseado no `_modelo.html` atualizado (dia mais recente primeiro, atividade mais recente primeiro, sem duplicar dias e preservando 100% dos `data-tarefa`), removendo os arquivos antigos somente após confirmar que todos os `data-tarefa` foram preservados.
   - **Isolamento da pasta temporária:** ao clonar o repositório da skill em `.tmp-belov-skill`, remover imediatamente `.tmp-belov-skill/specs` antes de qualquer cópia, garantindo que `specs/tarefas/pendentes/` (ou registros internos da skill) nunca sejam levados como sujeira para o projeto destino.
4. Verificar `.gitignore` na raiz do projeto e adicionar (ou orientar a inclusão de):
   ```gitignore
   specs/tarefas/concluidas/*
   !specs/tarefas/concluidas/.gitkeep
   ```
5. **Verificar obrigatoriamente os três arquivos de agentes na raiz (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`)** e eventuais subagentes (`.claude/agents/`, `.agent/agents/`) — tanto na **instalação** quanto na **atualização** — seguindo `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-agents.md`:
   - **Nunca deletar** instruções pré-existentes em arquivos de agentes ou subagentes;
   - Garantir que os **três arquivos** existam na raiz (`AGENTS.md` como fonte única de verdade + `CLAUDE.md` e `GEMINI.md` devidamente linkados ao `AGENTS.md`), contendo explicitamente:
     - O entendimento de que a estrutura na raiz é o **Harness criado pela Belov Engenharia** para padronizar aplicações, rotinas, planilhas, documentos ou qualquer tarefa usando Gemini ou Claude;
     - A regra obrigatória de que **tudo o que for gerado pela IA deve ficar dentro de `App/`**, de forma 100% independente do Harness (replicando dentro de `App/` qualquer arquivo em comum com o Harness);
     - A referência à skill `Belov_skill_specs-gestao-tarefas` e à pasta `specs/`.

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

### PASSO 5 — Registro de auditoria mensal (`specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html`)

1. **Obter dados reais do sistema operacional (nunca inventar)**:
   - **Dia e dia da semana em português** (ex.: `23 - quarta-feira`):
     - PowerShell: `(Get-Date).ToString('dd - dddd', [cultureinfo]'pt-BR')`
     - Bash: obter `date "+%d"` e mapear `date "+%u"` (`1`=segunda-feira, `2`=terça-feira, `3`=quarta-feira, `4`=quinta-feira, `5`=sexta-feira, `6`=sábado, `7`=domingo).
   - **Hora atual (`HH:mm`), mês (`YYYY-MM`) e mês por extenso** (ex.: `Dezembro de 2026`):
     - PowerShell: `Get-Date -Format "HH:mm"`, `Get-Date -Format "yyyy-MM"`, `(Get-Culture).TextInfo.ToTitleCase((Get-Date).ToString("MMMM 'de' yyyy", [cultureinfo]'pt-BR'))` (ou capitalizar a primeira letra do mês, ex.: `Dezembro de 2026`).
     - Bash: `date "+%H:%M"`, `date "+%Y-%m"` e mapear o número do mês (`01`=Janeiro ... `12`=Dezembro) para `<Mês> de <YYYY>`.
   - **Usuário Git**: executar `git config user.name`. Se estiver vazio, **perguntar ao usuário** qual nome usar e orientar `git config --global user.name "Nome Sobrenome"` (**nunca alterar `git config` por conta própria**).
   - **Nome da pasta raiz do projeto**:
     - PowerShell: `Split-Path -Leaf (Get-Location)`
     - Bash: `basename "$PWD"`

2. **Criar ou alinhar `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html` (um arquivo por mês, agrupado por dia)**:
   - Garantir que `img/logobelov_modoclaro.svg`, `img/logobelov_modoescuro.svg`, `img/logobelovreduz_modoclaro.svg` e `img/logobelovreduz_modoescuro.svg` existam na raiz do projeto (caso não existam, copiar de `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/`).
   - **Favicon do título da página:** usar `../../../img/logobelovreduz_modoclaro.svg` (e `../../../img/logobelovreduz_modoescuro.svg` para `prefers-color-scheme: dark`) como `<link rel="icon" type="image/svg+xml">` padrão em `_modelo.html` e em `<NomeDaPastaRaiz>_YYYY-MM.html`; caso a aplicação em `App/` possua um ícone próprio, copiar esse ícone também para `img/` na raiz do Harness e substituir o `<link rel="icon" ...>` em `_modelo.html` e nos registros `<NomeDaPastaRaiz>_YYYY-MM.html` para `../../../img/<icone-da-aplicacao>`.
   - **Regra mensal obrigatória:** nunca criar um arquivo por dia (`YYYY-MM-DD`). Todas as atividades do mesmo mês ficam agrupadas no único arquivo `<NomeDaPastaRaiz>_YYYY-MM.html`.
   - Se o arquivo do mês (`<NomeDaPastaRaiz>_YYYY-MM.html`) **não existir**:
     - Copiar `specs/tarefas/registros/_modelo.html` (ou `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/_modelo.html` se `_modelo.html` ainda não estiver em `specs/tarefas/registros/`) para `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html`.
     - Substituir `AAAA-MM` pelo mês (`YYYY-MM`), `MÊS de AAAA` pelo mês por extenso (ex.: `Dezembro de 2026`, tanto no cabeçalho quanto no título do rodapé `Resumo Mensal — MÊS de AAAA`) e `NOME_DA_PASTA_RAIZ` pelo nome real da pasta raiz do projeto, mantendo exatamente `<picture>` com `../../../img/logobelov_modoclaro.svg` e `../../../img/logobelov_modoescuro.svg` no cabeçalho e:
       ```html
       <title>Registros de Atividades - <NomeDaPastaRaiz> — AAAA-MM</title>
       <h1>Registros de Atividades - <NomeDaPastaRaiz></h1>
       ```
     - Apagar o bloco de `EXEMPLO` comentado do template.
   - Se o arquivo do mês **já existir**:
     - Reaproveitar o mesmo arquivo do mês, conferir `<title>`, `<h1>`, as logos `../../../img/logobelov_modoclaro.svg` / `../../../img/logobelov_modoescuro.svg` no cabeçalho e o rodapé mensal (`#rodape-mensal`), e **agrupar** a nova entrada no `<section class="dia" id="dia-DD">` correspondente (criando o bloco do dia se ainda não existir, ou inserindo no topo do bloco do dia existente).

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
- **Commit / Push seguro (SEMPRE limpar `specs/tarefas/concluidas/` no commit)**:
  - Bloquear se houver qualquer `.md` em `specs/tarefas/pendentes/` com `Status: Concluída`;
  - Bloquear se houver qualquer `.md` em `specs/tarefas/concluidas/` sem correspondência exata de `data-tarefa="<nome-sem-md>"` em `specs/tarefas/registros/*.html`;
  - **Obrigatório em todo commit:** após confirmar o registro em HTML, **deletar sempre** todos os `.md` registrados de `specs/tarefas/concluidas/` (preservando `specs/tarefas/concluidas/.gitkeep`) e informar ao usuário exatamente quais arquivos foram apagados;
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
   - Todo arquivo `.md` em `specs/tarefas/concluidas/` possui entrada correspondente com `data-tarefa="<nome-sem-md>"` exato em `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html` (ou `specs/tarefas/registros/*.html`).
   - Confirmar que os registros seguem o padrão **mensal** `<NomeDaPastaRaiz>_YYYY-MM.html` (sem fragmentação em arquivos diários `*_YYYY-MM-DD.html`).
   - Conferir se `.gitignore` contém `specs/tarefas/concluidas/*` e `!specs/tarefas/concluidas/.gitkeep`, se `img/logobelov_modoclaro.svg`, `img/logobelov_modoescuro.svg`, `img/logobelovreduz_modoclaro.svg` e `img/logobelovreduz_modoescuro.svg` existem na raiz do projeto, se o cabeçalho dos registros HTML usa `../../../img/logobelov_modoclaro.svg` / `../../../img/logobelov_modoescuro.svg` e se o `<link rel="icon">` dos registros HTML usa `../../../img/logobelovreduz_modoclaro.svg` (ou o ícone da aplicação copiado de `App/` para `img/` quando existir).
3. **Segurança e privacidade (LGPD)**:
   - Varredura em todo `specs/` por segredos, tokens, API Keys, strings de conexão, IPs/hosts internos ou dados sensíveis reais. Se encontrado, remover imediatamente e avisar o usuário.
4. **Ausência de logs paralelos**:
   - Confirmar que não existem logs paralelos fora de `specs/tarefas/registros/` (ex.: `ProjectLog/`, `logs/*.md` ou arquivos avulsos de sessão).
5. **Coerência Spec-Driven (`specs/projeto/`)**:
   - Verificar se `projeto.md`, `contratos.md`, `ambientes.md` e `decisoes.md` refletem a estrutura real atual do projeto e não possuem lacunas ou contradições evidentes.
6. **Harness Belov Engenharia, 3 arquivos de agentes na raiz e isolamento em `App/`**:
   - Confirmar a existência e o alinhamento dos **três arquivos de agentes na raiz** (`AGENTS.md`, `CLAUDE.md` e `GEMINI.md`), garantindo que documentem o Harness Belov Engenharia e o isolamento em `App/`;
   - Confirmar a existência da pasta `App/` na raiz (em projetos consumidores);
   - Verificar se não há arquivos de produto gerados pela IA soltos na raiz do Harness nem arquivos dentro de `App/` referenciando recursos externos de fora de `App/` (recursos em comum com o Harness devem estar replicados dentro de `App/`).
