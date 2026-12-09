# RFC 017 — Badges nas páginas de seção e "Recently added" em Articles

Status: Implementado (2026-12-09) · Origem: vídeos do Joseph de 2026-12-04 ([articles parte 3](../transcripts/2026-12-04-articles-recently-added-video.md), [badges parte 1](../transcripts/2026-12-04-badges-part1-video.md), [badges parte 2](../transcripts/2026-12-04-badges-part2-video.md))

## Articles (`/articles`)
- Artigos Manza no formato do Scope: table of contents A–Z à esquerda, grid de 4 colunas (imagem quadrada + título).
- "Recently added" no topo: publicados nos últimos 30 dias, mais novo primeiro, com data e "Edit" para autor/admin. Depois de 30 dias o artigo fica só na letra dele.
- Rascunhos do editor aparecem acima. Artigos do Payload continuam abaixo.

## Badges (IMG, LIT, Sound, Art, Travel, H&W)
- Sai o table of contents e as categorias A–Z (`IndexBrowser`); o carrossel de anúncios fica. Os dados antigos de `indexNodes` continuam no banco e o Scope segue usando o índice.
- Badge = caixa azul-escuro com título em etiqueta preta de borda branca. Três badges por linha; dentro, ícones tipo app (capa + label) quatro por linha, quantas linhas precisar.
- Editor: "Add badge", renomear, mover, apagar; "+" dentro do badge abre o pocket (Articles, Books, Music) ou um link qualquer com capa. Ícones podem ser movidos e removidos.
- Convex: `badges`, `badgeItems` (`convex/badges.ts`). O ícone guarda cópia de título, capa e link.

## Decisões
- 2026-12-09: qualquer editor gerencia os badges (é curadoria da página, não conteúdo de um autor).
- 2026-12-09: ícone é cópia, não referência: se o artigo mudar de título, o ícone não muda sozinho.
- 2026-12-09: não existe página VIDS no app; quando existir, basta colocar `<BadgeBoard section=… />` (precisa de novo valor em `indexSectionValidator`).
