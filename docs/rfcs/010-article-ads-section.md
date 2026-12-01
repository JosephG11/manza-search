# RFC 010 — Seção de ads nos artigos novos

Status: Implementado e testado logado (2026-11-30) · Prioridade: P1 (depois do artigo) · Origem: reunião com Joseph em 2026-11-20 · Depende de: RFC 009

## Contexto
Os artigos criados pelo editor novo também precisam de ads. Joseph pediu para olhar o código de ads que já existe e copiar.

## Código existente
- Global Payload: `src/Globals/ArticleAds/config.ts` (+ `hooks/revalidateArticleAds.ts`)
- Componentes: `src/features/articles/components/ArticleAds/` (`ArticleAdsContainer`, `ArticleAdsCarouselItem`, `ArticleAdsDialogTrigger`)
- Mídia: `src/collections/AdMedia.ts`
- Imagens de ad editáveis por admin já existem nas páginas (Img, Lit, Sound, Travel) via Convex.

## Proposta
- Reaproveitar `ArticleAdsContainer` na página de artigo nova.
- Decidir se ads são globais (mesmos para todos os artigos, como hoje) ou por artigo.

## Perguntas abertas
- [ ] Ads globais ou por artigo/categoria?
- [ ] Gestão via Payload (atual) ou via Convex como as imagens de ad das páginas?

## Critério de pronto
Artigo criado no editor novo mostra ads iguais aos artigos atuais.

## Decisões
- 2026-11-30: gerenciar ads é ação de **admin** (`ADMIN_EMAILS`), não de editor (ver RFC 008).
- 2026-11-30: implementado. Ads **globais** (o mesmo global `article-ads` do Payload), renderizados com `ArticleAdsContainer` logo depois da scope section, tanto na página quanto no editor.
