---
name: Belov_skill_specs-gestao-tarefas
description: Padroniza o Harness criado pela Belov Engenharia na raiz do projeto para desenvolvimento de aplicações, rotinas, planilhas, documentos ou qualquer tarefa com Gemini ou Claude — abrangendo verificação obrigatória dos três arquivos de agentes na raiz (AGENTS.md, CLAUDE.md, GEMINI.md) na instalação e atualização, isolamento autocontido de todo produto gerado pela IA na pasta App/ (independente do Harness, replicando itens em comum), gestão de especificações (specs/projeto/), fila ordenada de tarefas (specs/tarefas/), protocolo obrigatório Planejar -> Aprovar -> Executar, registro mensal de auditoria em HTML (specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html) com logo Belov (img/logobelov.png) e limpeza segura integrada ao Git. Deve ser ativada sempre que o usuário solicitar planejar, criar, listar, priorizar, aprovar, executar ou concluir tarefas em specs/, inicializar ou atualizar o Harness e a estrutura specs/ e App/ em um projeto, atualizar especificações em specs/projeto/, registrar atividades no HTML, sincronizar ou limpar specs/tarefas/concluidas/ no Git, ou auditar a consistência de specs/ e do Harness.
---

# Belov_skill_specs-gestao-tarefas (Ponteiro Claude Code)

Este arquivo é o ponteiro de descoberta automática para o Claude Code. **Não duplique regras aqui.**

## Instrução Obrigatória

Antes de executar qualquer ação relacionada a esta skill, **leia integralmente a fonte única de verdade** em:

- `.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md`

Utilize também os recursos e referências oficiais localizados na mesma pasta da fonte única:

- `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/_modelo.html`
- `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov.png` (logo principal: títulos de logs, relatórios, páginas principais, cabeçalhos e rodapés)
- `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov_reduz.png` (logo reduzida: usos compactos/reduzidos)
- `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/specs-template/projeto/`
- `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-tarefa.md`
- `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-agents.md`
- `.agent/skills/Belov_skill_specs-gestao-tarefas/references/integracao-git.md`

Siga rigorosamente todas as diretrizes descritas na fonte única, incluindo:
- Conceito de **Harness Belov Engenharia** na raiz com verificação obrigatória dos três arquivos de agentes (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`) na instalação e na atualização;
- Isolamento total e independente de todo produto gerado pela IA na pasta `App/` (replicando dentro de `App/` mesmo arquivos em comum com o Harness);
- Protocolo `Planejar -> Aprovar -> Executar` (aguardar aprovação explícita `"Posso executar?"`);
- Regras de segurança e privacidade (zero segredos/LGPD em `specs/`);
- Ciclo de execução de 6 passos (uma tarefa por vez), registro mensal em `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM.html` (agrupado por dia) com logo `img/logobelov.png` no cabeçalho, favicon padrão `img/logobelov_reduz.png` (substituído pelo ícone próprio da aplicação copiado de `App/` para `img/` quando existir) e exclusão obrigatória de `specs/tarefas/concluidas/*.md` a cada commit validado.
