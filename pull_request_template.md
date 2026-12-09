<!-- Coloque o card no TITULO do PR ou no nome da branch (ex.: "ALF-123 ajusta filtro de voos").
     Sem card, a checagem card-jira bloqueia o merge. Hotfix sem card: etiqueta sem-card. -->

## Card

ALF-

## O que muda

<!-- Em 2 a 5 linhas, o que este PR faz. Para quem nao abriu o codigo. -->

## Por que

<!-- O problema ou o pedido por tras da mudanca. -->

## Como testar

<!-- Passo a passo para o revisor conferir. Diga o que voce ja testou e onde. -->

1.

## Risco e rollback

- Impacto se der errado:
- [ ] Muda variavel de ambiente, configuracao da funcao ou infraestrutura (tabela, rota, fila, papel).
      Se marcado: rodei o deploy.sh local ANTES do merge, porque o CI so troca o codigo.
- [ ] Muda dado ou esquema de banco (migracao). Se marcado: o rollback do codigo nao desfaz o dado; explicar abaixo.
- Rollback: Actions > pipeline > Run workflow com a tag anterior.

## Versao

<!-- Sem etiqueta = correcao (v1.4.3 -> v1.4.4).
     Etiqueta versao:minor = funcionalidade nova (v1.5.0). Etiqueta versao:major = quebra compatibilidade (v2.0.0). -->

## Telas

<!-- Antes e depois, se mexeu em interface. -->
