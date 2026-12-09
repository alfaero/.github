# alfaero/.github

Template de PR da org e workflows reutilizaveis de CI/CD.

## Fluxo

```
PR aberto ou atualizado -> ci (teste) + card-jira (ALF-123)      [obrigatorios para o merge]
merge na branch principal -> ci -> release (tag vX.Y.Z + pacote no Release) -> deploy
Run workflow com uma tag -> deploy daquela tag (rollback ou reimplantar)
```

- A versao mora so na tag. Nenhum commit de versao entra na branch.
- O card `ALF-123` vira link para https://alfaero.atlassian.net/browse/ALF-123 (autolink configurado em cada repo).
- Etiqueta do PR: sem etiqueta = patch, `versao:minor`, `versao:major`.
- O deploy publica o pacote anexado ao Release. Rollback = reimplantar o pacote de uma tag anterior, sem rebuild.
- O CI so troca codigo. Variavel de ambiente, configuracao de funcao e infraestrutura continuam no
  `deploy.sh` local, rodado antes do merge quando o PR precisar.

## Workflows

| Arquivo | Uso |
|---|---|
| `card-jira.yml` | falha sem `ALF-\d+` no titulo ou na branch; etiqueta `sem-card` libera |
| `ci-node.yml` | `npm ci`, teste e build opcional |
| `release.yml` | calcula a versao, empacota e cria tag + Release com o pacote e o sha256 |

Os de deploy (Lambda zip, Lambda imagem, S3, Hostinger) entram nas proximas fases.

## Integrar um repo

`.github/workflows/pipeline.yml` no repo:

```yaml
name: pipeline

on:
  pull_request:
    types: [opened, edited, synchronize, reopened, labeled, unlabeled]
  push:
    branches: [main]

jobs:
  card-jira:
    if: github.event_name == 'pull_request'
    uses: alfaero/.github/.github/workflows/card-jira.yml@main

  ci:
    uses: alfaero/.github/.github/workflows/ci-node.yml@main

  release:
    if: github.event_name == 'push'
    needs: ci
    permissions:
      contents: write
      pull-requests: read
    uses: alfaero/.github/.github/workflows/release.yml@main
    with:
      package-command: zip -r function.zip src package.json
      artifact: function.zip
```

O token da org e so leitura: o job que chama `release.yml` precisa do bloco `permissions` acima.

Checagens obrigatorias no ruleset do repo: `card-jira / card-jira` e `ci / test`.
