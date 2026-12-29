# Diretrizes de UX — Belov Engenharia

> Pilar **User eXperience** da skill `Belov_Skill_UX_UI`. Toda tela deve ser projetada para **pessoas, não robôs**: fluxos simples, intuitivos e agradáveis, que reduzem o esforço cognitivo e geram confiança no uso diário.

## 1. Feedback imediato e claro

| Situação | Padrão obrigatório | Componente |
|----------|--------------------|------------|
| Carregando dados | Spinner + texto contextual: "Carregando dados...", "Validando...", "Salvando...", "Atualizando registros..." | `Button carregando textoCarregando`, bloco `role="status"` |
| Falha de carga | Banner de erro em pt-BR com botão **"Tentar Novamente"**, mantendo os filtros | `ErrorBanner` |
| Validação de formulário | Alerta-resumo no topo + mensagem por campo (o que corrigir e como) | `Alert` + `aria-invalid` + `aria-describedby` |
| Sucesso | Toast curto ("Fórmula cadastrada.") ou alerta inline de sucesso | `ToastProvider` / `Alert tipo="sucesso"` |
| Login | Alerta inline semântico acima dos campos + aviso de **Caps Lock ativado** | `LoginCard` |
| Botão em processamento | Desabilitado + spinner + texto contextual; nunca permitir duplo envio | `Button carregando` |

**Mensagens** sempre em português do Brasil, em linguagem humana, dizendo **o que aconteceu** e **o que fazer**:
- ✅ "Usuário ou senha inválidos. Confira os dados e tente novamente."
- ❌ "Erro 401", "Falha na requisição", "Invalid credentials".

## 2. Proteção contra perda de dados

- Exclusão sempre com **confirmação explícita** (`ConfirmDialog`) **ou** reversão não destrutiva com **"Desfazer"** (toast com `onDesfazer`). O ideal é usar os dois em exclusões relevantes.
- Botão de exclusão em vermelho (`variante="perigo"`), nunca como ação primária azul.
- Formulários longos: avisar antes de sair com alterações não salvas.
- Filtros e campos preenchidos sobrevivem a erros de carga.

## 3. Divulgação progressiva (Progressive Disclosure)

1. **Primeiro nível (decisão):** KPIs, gráfico principal e rankings, numa visão limpa.
2. **Segundo nível (detalhe sob demanda):** drill-down em modal grande, acordeões com **Expandir Todos / Recolher Todos**, filtros interativos.
3. **Terceiro nível (auditoria):** link "Ver histórico completo" e modais de auditoria com linha do tempo.

Nunca despejar todas as colunas e campos de uma vez. Mostre o essencial e deixe o resto a um clique.

## 4. Zero sobrecarga visual

- **Proibido gráfico de pizza multicolorido.** Use ranking em barras horizontais (nome, valor e percentual), conforme `charts-and-data-viz.md`.
- Cor apenas com **significado semântico** (ver `identidade-visual-belov.md` §2.2).
- Estados vazios claros (`EmptyState`): título + orientação + ação ("Limpar filtros", "Cadastrar a primeira fórmula").
- Espaçamento generoso: grid com gap de 16–24px, padding de card 20px.
- Um único botão primário por área de ação.

## 5. Acessibilidade e ergonomia (A11y)

| Requisito | Como cumprir |
|-----------|--------------|
| Navegação por teclado | Todo controle interativo é `button`, `a`, `input` ou `select` nativo (ou papel ARIA completo); ordem de Tab lógica; link "Pular para o conteúdo" |
| Modais | Fecham com **Esc** e **clique no backdrop**; foco preso dentro; foco devolvido ao gatilho; `role="dialog"` + `aria-modal` + `aria-labelledby` |
| Foco visível | `:focus-visible` com anel azul `--primary` de 2px |
| Contraste | WCAG AA nos modos Dark e Light: texto sobre cor usa as variantes `*-text`, `--primary-text` e `--action` |
| Botões de ícone | Sempre com `aria-label` em pt-BR ("Editar Volume de concreto", "Fechar") |
| Campos | `<label htmlFor>` associado; erro ligado por `aria-describedby`; `aria-invalid` |
| Combobox | Padrão ARIA combobox + listbox, setas ↑/↓, Enter e Esc (`SearchableSelect`) |
| Movimento | Respeitar `prefers-reduced-motion` (já no `globals.css`) |
| Status dinâmicos | `role="status"` / `aria-live="polite"` para contagens e carregamentos |

## 6. Responsividade

- Breakpoint único: **768px (`md`)**.
- Abaixo de 768px: sidebar vira barra superior com menu em linha e sublinhado azul de 4px; grids em 1 coluna; padding de 20px.
- Tabelas largas: contêiner com `overflow-x-auto` dentro do card, nunca rolagem horizontal da página.
- Alvos de toque com pelo menos 36–40px.

## 7. Textos de interface (microcopy)

- Verbos no infinitivo nos botões: "Entrar", "Cadastrar", "Salvar alterações", "Tentar Novamente", "Limpar filtros".
- Títulos curtos e substantivos: "Dashboard", "Fórmulas", "Histórico".
- Datas `dd/mm/aaaa hh:mm`, números e moeda via `Intl` pt-BR (`lib/formatar.ts`).
- Nunca exibir stack traces, códigos internos, hosts ou IPs ao usuário.
