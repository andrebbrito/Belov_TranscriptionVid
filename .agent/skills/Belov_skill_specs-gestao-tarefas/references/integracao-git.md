# Integração com o Git — `.gitignore`, Validações e Limpeza Segura

Este documento define as regras obrigatórias de `.gitignore` e a lógica de validação/limpeza para scripts ou fluxos de **commit/push** e **pull** em qualquer projeto que adote `Belov_skill_specs-gestao-tarefas`.

---

## 1. Regra Obrigatória no `.gitignore`

Adicione as linhas abaixo ao `.gitignore` na raiz do projeto:

```gitignore
# Tarefas concluídas aguardando sincronização Git (histórico oficial fica em specs/tarefas/registros/)
specs/tarefas/concluidas/*
!specs/tarefas/concluidas/.gitkeep
```

Garanta que os arquivos `.gitkeep` existam e estejam versionados:
- `specs/tarefas/pendentes/.gitkeep`
- `specs/tarefas/concluidas/.gitkeep`

---

## 2. Regras de Commit / Push Seguro

Antes de efetuar `git commit` e `git push`, validar **obrigatoriamente** nesta ordem:

1. **Nenhuma concluída esquecida em `pendentes/`**:
   - Bloquear o commit/push se existir qualquer `.md` em `specs/tarefas/pendentes/` contendo `Status: Concluída` (ou `**Status:** Concluída`).
2. **Vínculo obrigatório `concluidas/` <-> `registros/*.html`**:
   - Para cada `.md` em `specs/tarefas/concluidas/`, extrair o nome do arquivo **sem `.md`** (`<nome-sem-md>`).
   - Verificar se existe correspondência exata `data-tarefa="<nome-sem-md>"` em algum arquivo `specs/tarefas/registros/*.html`.
   - **Bloquear** o commit/push se qualquer tarefa concluída não tiver registro correspondente no HTML.
3. **Limpeza segura de `concluidas/`**:
   - Somente após **todas** as tarefas em `specs/tarefas/concluidas/` terem registro confirmado em `specs/tarefas/registros/*.html`, apagar esses `.md` (preservando `specs/tarefas/concluidas/.gitkeep`) e informar ao usuário a lista exata de arquivos removidos.
4. **Bloqueio de arquivos sensíveis ou proibidos**:
   - Bloquear se houver no staging ou nos arquivos rastreados a commitar:
     - `.env` (permitir `.env.example` / `.env.template`);
     - `*.pem`, `*.key`, `*.pfx`, `*.p12`;
     - `venv/` ou `.venv/`;
     - `ProjectLog/` (logs paralelos são proibidos).
5. **Proibição de force push**:
   - **Nunca** executar `git push --force` ou `git push -f`.

---

## 3. Regras de Pull Seguro

1. **Sem destruição de histórico local**:
   - **Nunca** usar `git reset --hard`.
   - Executar `git fetch --prune` seguido de `git pull --ff-only`.
2. **Limpeza seletiva pós-pull**:
   - Somente após o `pull --ff-only` concluir com sucesso:
     - Para cada `.md` em `specs/tarefas/concluidas/`:
       - Se existir `data-tarefa="<nome-sem-md>"` em `specs/tarefas/registros/*.html`: apagar o arquivo `.md` (preservando `.gitkeep`) e listar ao usuário.
       - Se **não** existir registro em HTML: **manter** o arquivo em `specs/tarefas/concluidas/` e emitir aviso explícito ao usuário para regularizar o registro mensal antes da próxima sincronização.

---

## 4. Lógica de Referência — PowerShell (Windows)

### 4.1 Validação e Limpeza para Commit/Push

```powershell
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Test-TarefaRegistradaHtml {
    param([string]$NomeSemMd)
    $registros = Get-ChildItem -Path 'specs/tarefas/registros' -Filter '*.html' -File -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -ne '_modelo.html' }
    if (-not $registros) { return $false }
    $alvo = 'data-tarefa="' + $NomeSemMd + '"'
    foreach ($arquivo in $registros) {
        $conteudo = Get-Content -Path $arquivo.FullName -Raw -Encoding UTF8
        if ($conteudo.Contains($alvo)) { return $true }
    }
    return $false
}

# 1. Bloquear concluídas esquecidas em pendentes/
$pendentesConcluidas = Get-ChildItem -Path 'specs/tarefas/pendentes' -Filter '*.md' -File -ErrorAction SilentlyContinue |
    Where-Object { (Get-Content -Path $_.FullName -Raw -Encoding UTF8) -match '\*\*Status:\*\*\s*Conclu[ií]da|Status:\s*Conclu[ií]da' }
if ($pendentesConcluidas) {
    Write-Error ("BLOQUEADO: Tarefa(s) concluída(s) ainda em specs/tarefas/pendentes/: " + ($pendentesConcluidas.Name -join ', '))
    exit 1
}

# 2. Validar vínculo de concluidas/ com registros/*.html
$concluidas = @(Get-ChildItem -Path 'specs/tarefas/concluidas' -Filter '*.md' -File -ErrorAction SilentlyContinue)
$semRegistro = @()
foreach ($arq in $concluidas) {
    $nomeBase = [System.IO.Path]::GetFileNameWithoutExtension($arq.Name)
    if (-not (Test-TarefaRegistradaHtml -NomeSemMd $nomeBase)) {
        $semRegistro += $arq.Name
    }
}
if ($semRegistro.Count -gt 0) {
    Write-Error ("BLOQUEADO: Tarefa(s) em specs/tarefas/concluidas/ sem data-tarefa em specs/tarefas/registros/*.html: " + ($semRegistro -join ', '))
    exit 1
}

# 3. Bloquear arquivos sensíveis ou proibidos no staging
$staged = @(git diff --cached --name-only)
$proibidos = $staged | Where-Object {
    $_ -match '(^|/)\.env(\.[^e]|$)' -or
    $_ -match '\.(pem|key|pfx|p12)$' -or
    $_ -match '(^|/)\.?venv/' -or
    $_ -match '(^|/)ProjectLog/'
}
if ($proibidos) {
    Write-Error ("BLOQUEADO: Arquivo(s) sensível(is) ou proibido(s) no staging: " + ($proibidos -join ', '))
    exit 1
}

# 4. Limpar concluidas/ já registradas (preservando .gitkeep)
if ($concluidas.Count -gt 0) {
    Write-Host 'Removendo tarefas concluídas já registradas em HTML:'
    foreach ($arq in $concluidas) {
        Remove-Item -LiteralPath $arq.FullName -Force
        Write-Host ("  - Removido: " + $arq.Name)
    }
}

# 5. Seguir com commit e push (nunca usar --force)
```

### 4.2 Pull Seguro e Limpeza Seletiva

```powershell
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

git fetch --prune
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

git pull --ff-only
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$registros = @(Get-ChildItem -Path 'specs/tarefas/registros' -Filter '*.html' -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -ne '_modelo.html' })
$concluidas = @(Get-ChildItem -Path 'specs/tarefas/concluidas' -Filter '*.md' -File -ErrorAction SilentlyContinue)

foreach ($arq in $concluidas) {
    $nomeBase = [System.IO.Path]::GetFileNameWithoutExtension($arq.Name)
    $alvo = 'data-tarefa="' + $nomeBase + '"'
    $registrada = $false
    foreach ($reg in $registros) {
        if ((Get-Content -Path $reg.FullName -Raw -Encoding UTF8).Contains($alvo)) {
            $registrada = $true
            break
        }
    }
    if ($registrada) {
        Remove-Item -LiteralPath $arq.FullName -Force
        Write-Host ("Removida (registrada em HTML): " + $arq.Name)
    } else {
        Write-Warning ("Mantida em concluidas/ (SEM registro em HTML): " + $arq.Name)
    }
}
```

---

## 5. Lógica de Referência — Bash (Linux / macOS)

### 5.1 Validação e Limpeza para Commit/Push

```bash
#!/usr/bin/env bash
set -euo pipefail

tarefa_registrada_html() {
  local nome_sem_md="$1"
  local alvo="data-tarefa=\"${nome_sem_md}\""
  local reg
  shopt -s nullglob
  for reg in specs/tarefas/registros/*.html; do
    [[ "$(basename "$reg")" == "_modelo.html" ]] && continue
    if grep -Fq "$alvo" "$reg"; then
      return 0
    fi
  done
  return 1
}

# 1. Bloquear concluídas esquecidas em pendentes/
shopt -s nullglob
for arq in specs/tarefas/pendentes/*.md; do
  if grep -Eq '(\*\*Status:\*\*|Status:)[[:space:]]*Conclu[ií]da' "$arq"; then
    echo "BLOQUEADO: Tarefa concluída ainda em pendentes/: $(basename "$arq")" >&2
    exit 1
  fi
done

# 2. Validar vínculo de concluidas/ com registros/*.html
concluidas=(specs/tarefas/concluidas/*.md)
sem_registro=()
for arq in "${concluidas[@]}"; do
  nome_base="$(basename "$arq" .md)"
  if ! tarefa_registrada_html "$nome_base"; then
    sem_registro+=("$(basename "$arq")")
  fi
done
if (( ${#sem_registro[@]} > 0 )); then
  echo "BLOQUEADO: Tarefa(s) em concluidas/ sem data-tarefa em registros/*.html: ${sem_registro[*]}" >&2
  exit 1
fi

# 3. Bloquear arquivos sensíveis ou proibidos no staging
proibidos="$(git diff --cached --name-only | grep -E '(^|/)\.env(\.[^e]|$)|\.(pem|key|pfx|p12)$|(^|/)\.?venv/|(^|/)ProjectLog/' || true)"
if [[ -n "$proibidos" ]]; then
  echo "BLOQUEADO: Arquivo(s) sensível(is) ou proibido(s) no staging:" >&2
  echo "$proibidos" >&2
  exit 1
fi

# 4. Limpar concluidas/ já registradas (preservando .gitkeep)
if (( ${#concluidas[@]} > 0 )); then
  echo "Removendo tarefas concluídas já registradas em HTML:"
  for arq in "${concluidas[@]}"; do
    rm -f -- "$arq"
    echo "  - Removido: $(basename "$arq")"
  done
fi

# 5. Seguir com commit e push (nunca usar --force)
```

### 5.2 Pull Seguro e Limpeza Seletiva

```bash
#!/usr/bin/env bash
set -euo pipefail

git fetch --prune
git pull --ff-only

shopt -s nullglob
for arq in specs/tarefas/concluidas/*.md; do
  nome_base="$(basename "$arq" .md)"
  alvo="data-tarefa=\"${nome_base}\""
  registrada=0
  for reg in specs/tarefas/registros/*.html; do
    [[ "$(basename "$reg")" == "_modelo.html" ]] && continue
    if grep -Fq "$alvo" "$reg"; then
      registrada=1
      break
    fi
  done
  if (( registrada == 1 )); then
    rm -f -- "$arq"
    echo "Removida (registrada em HTML): $(basename "$arq")"
  else
    echo "AVISO: Mantida em concluidas/ (SEM registro em HTML): $(basename "$arq")" >&2
  fi
done
```
