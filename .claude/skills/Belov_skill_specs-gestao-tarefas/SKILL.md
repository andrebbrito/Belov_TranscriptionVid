---
name: Belov_skill_specs-gestao-tarefas
description: Padroniza a gestão de especificações (specs/projeto/) e fila ordenada de tarefas (specs/tarefas/) em projetos de qualquer linguagem ou framework, com protocolo obrigatório Planejar -> Aprovar -> Executar, registro de auditoria em HTML (specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html) com logo Belov (img/logobelov.png), limpeza segura integrada ao Git e continuidade entre múltiplos agentes (Gemini e Claude). Deve ser ativada sempre que o usuário solicitar planejar, criar, listar, priorizar, aprovar, executar ou concluir tarefas em specs/, inicializar a estrutura specs/ em um projeto, atualizar especificações em specs/projeto/, registrar atividades no HTML, sincronizar ou limpar specs/tarefas/concluidas/ no Git, ou auditar a consistência de specs/.
---

# Belov_skill_specs-gestao-tarefas (Ponteiro Claude Code)

Este arquivo é o ponteiro de descoberta automática para o Claude Code. **Não duplique regras aqui.**

## Instrução Obrigatória

Antes de executar qualquer ação relacionada a esta skill, **leia integralmente a fonte única de verdade** em:

- `.agent/skills/Belov_skill_specs-gestao-tarefas/SKILL.md`

Utilize também os recursos e referências oficiais localizados na mesma pasta da fonte única:

- `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/_modelo.html`
- `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/logobelov.png`
- `.agent/skills/Belov_skill_specs-gestao-tarefas/resources/specs-template/projeto/`
- `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-tarefa.md`
- `.agent/skills/Belov_skill_specs-gestao-tarefas/references/modelo-agents.md`
- `.agent/skills/Belov_skill_specs-gestao-tarefas/references/integracao-git.md`

Siga rigorosamente todas as diretrizes descritas na fonte única, incluindo:
- Protocolo `Planejar -> Aprovar -> Executar` (aguardar aprovação explícita `"Posso executar?"`);
- Regras de segurança e privacidade (zero segredos/LGPD em `specs/`);
- Ciclo de execução de 6 passos (uma tarefa por vez) e registro em `specs/tarefas/registros/<NomeDaPastaRaiz>_YYYY-MM-DD.html` com logo `img/logobelov.png`.
