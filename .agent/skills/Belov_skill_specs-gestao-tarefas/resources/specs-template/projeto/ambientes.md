# Ambientes e Dependências — `<Nome do Projeto>`

> **Modelo base (`specs/projeto/ambientes.md`):** liste ambientes, pré-requisitos e variáveis de ambiente esperadas usando apenas marcadores genéricos (`<valor>`). **Nunca** grave senhas, tokens, API keys, strings de conexão reais ou IPs/hosts internos.

## 1. Pré-requisitos
- `<Runtime / SDK e versão>`
- `<Gerenciador de pacotes>`
- `<Banco de dados ou serviços locais>`

## 2. Ambientes
| Ambiente | Finalidade | Observações |
|---|---|---|
| Local | Desenvolvimento e testes | Variáveis configuradas via `.env` (ignorado no Git) |
| Homologação | Validação pré-produção | `<Observações sem dados sensíveis>` |
| Produção | Ambiente produtivo | `<Observações sem dados sensíveis>` |

## 3. Variáveis de Ambiente (Referência `.env.example`)
| Variável | Obrigatória | Exemplo / Marcador | Descrição |
|---|:---:|---|---|
| `<APP_ENV>` | Sim | `development` | Ambiente de execução |
| `<DATABASE_URL>` | Sim | `<connection-string>` | Endereço do banco de dados |
| `<API_KEY>` | Sim | `<sua-chave>` | Chave de integração externa |
