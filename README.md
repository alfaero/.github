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

| `deploy-lambda-zip.yml` | baixa o zip do Release da tag, confere o sha256, publica nas funcoes e confere o CodeSha256 |
| `deploy-s3.yml` | baixa o `dist.tar.gz` do Release, envia ao S3 com o mesmo cache de hoje (assets imutaveis, index sem cache), confere o index publicado e invalida o CloudFront |
| `fetch-build-data.yml` | baixa do S3 um pacote de dados gerado fora do git (versao e sha256 fixados num arquivo do repo), confere o hash e entrega como artefato; `ci-node` e `release` recebem com `download-artifact` |
| `ecs-image-codebuild.yml` | garante no ECR a imagem da tag; se nao existe (nova ou expirada), monta no CodeBuild a partir do fonte anexado ao Release |
| `deploy-ecs.yml` | registra revisao da definicao de tarefa igual a atual trocando so a imagem, atualiza o servico e move a tag de protecao (ex. em-uso-prd) |
| `ci-python.yml` | instala as dependencias e roda o pytest |
| `ecr-image-buildx.yml` | garante no ECR a imagem da tag; se nao existe, monta (QEMU + buildx) a partir do codigo daquela tag do git |
| `deploy-lambda-image.yml` | aponta Lambdas de imagem para a imagem da tag e confere o digest de cada uma |
| `deploy-ssh.yml` | publica na Hostinger pelo usuario `deploy` (chave presa ao `/usr/local/bin/alfaero-deploy`): guarda a versao em releases/<tag> e troca o link vivo |



## Integrar um repo

`.github/workflows/pipeline.yml` no repo:

```yaml
name: pipeline

on:
  pull_request:
    types: [opened, edited, synchronize, reopened, labeled, unlabeled]
  push:
    branches: [main]
  workflow_dispatch:
    inputs:
      tag:
        description: Tag a publicar (rollback ou reimplantar), ex. v1.4.2
        required: true

jobs:
  card-jira:
    if: github.event_name == 'pull_request'
    uses: alfaero/.github/.github/workflows/card-jira.yml@main

  ci:
    if: github.event_name != 'workflow_dispatch'
    uses: alfaero/.github/.github/workflows/ci-node.yml@main

  release:
    if: github.event_name == 'push'
    needs: ci
    permissions:
      contents: write
      pull-requests: read
    uses: alfaero/.github/.github/workflows/release.yml@main
    with:
      install-command: 'true'
      package-command: zip -qr function.zip package.json src
      artifact: function.zip

  deploy:
    needs: release
    if: ${{ !cancelled() && (github.event_name == 'workflow_dispatch' || needs.release.result == 'success') }}
    permissions:
      contents: read
      id-token: write
    uses: alfaero/.github/.github/workflows/deploy-lambda-zip.yml@main
    with:
      tag: ${{ github.event_name == 'workflow_dispatch' && inputs.tag || needs.release.outputs.tag }}
      functions: minha-funcao
```

Antes do primeiro deploy de um repo: ambiente `production` no repo (so a branch principal), o repo na
condicao `sub` do papel `alfaero-github-deploy` (formato imutavel: `gh api repos/alfaero/<repo>/actions/oidc/customization/sub`
da o prefixo; somar `:environment:production`) e as funcoes dele na politica `deploy-code`.

O token da org e so leitura: o job que chama `release.yml` precisa do bloco `permissions` acima.

Checagens obrigatorias no ruleset do repo: `card-jira / card-jira` e `ci / test`.

## Dados de build fora do git

Quando o pacote precisa de dados gerados (ex.: plantas e procedimentos do alfaero-atc), eles ficam num
`.tar.gz` no S3 e o repo fixa qual usar num arquivo de uma linha (`s3://... <sha256>`). O job
`fetch-build-data` le esse arquivo com o papel de leitura `AWS_BUILD_ROLE_ARN` (so GetObject na pasta do
repo; o repo precisa estar na confianca do papel para a branch principal e para pull_request). Trocar os
dados = gerar e enviar um pacote novo e abrir PR mudando essa linha.
