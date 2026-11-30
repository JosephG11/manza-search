# Roadmap Monza: lançamento em 2027-01-15

Atualizado em 2026-11-30. Ordem de implementação acordada. As decisões de arquitetura ficam na seção "Decisões" de cada RFC.

| # | RFC | O quê | Status | Depende de |
|---|-----|-------|--------|------------|
| 1 | [014](rfcs/014-fix-signin.md) | Corrigir sign-in (Google e senha) + regra de editor/admin | A fazer | — |
| 2 | [015](rfcs/015-mistral-api-key-env.md) | `MISTRAL_API_KEY` em produção | Aguardando Joseph | — |
| 3 | [008](rfcs/008-create-button-and-libraries.md) + [009](rfcs/009-article-page-editor.md) fase 1 | Botão "+" no QG + página de artigo (5 tipos de seção, TBL automática, draft/published) | A fazer | 014 |
| 4 | [010](rfcs/010-article-ads-section.md) | Ads nos artigos novos | A fazer | 3 |
| 5 | [013](rfcs/013-ai-landing-page.md) fase 1 | Ícones da AI, bloco da home abre a AI, AI e dicionário no Storage, fonte do Storage | Aguardando ícones | — (encaixar quando chegarem) |
| 6 | [009](rfcs/009-article-page-editor.md) fase 2 | Sidebar: Authors (lápis editor), OVS (visual Link Stack, lápis admin), atalhos modulares | A fazer | 3 |
| 7 | [009](rfcs/009-article-page-editor.md) fase 3 | Container section + pocket (Articles e Books, incluindo os do Payload) | A fazer | 3 |
| 8 | [011](rfcs/011-book-creation.md) | Monza Studios: criação de livros | A fazer | 3, 7 |
| 9 | [013](rfcs/013-ai-landing-page.md) fases 2–3 | Start page da AI com sugestões, azul claro, mobile | A fazer | 5 |
| — | [012](rfcs/012-music-albums.md) | Álbuns de música | **Pós-lançamento** | 7 |

## Decisões de arquitetura (2026-11-30)
- **Dados**: conteúdo novo no Convex. O Payload convive (leitura das duas fontes) e a migração fica para depois do lançamento.
- **Rota**: `/articles/[slug]` única. Busca primeiro no Convex, depois no Payload. Slug único entre as duas fontes.
- **Arquivos**: Cloudinary.
- **Editor**: Lexical, só o básico na v1 (negrito, itálico, links, h2/h3, listas).
- **Publicação**: draft/published. Edição concorrente ignorada na v1.
- **Permissões**: editor = `@monza.com` ou `ADMIN_EMAILS`. Admin = `ADMIN_EMAILS`. Só o autor e os admins editam ou apagam.
- **Pocket**: guarda referência por id, soft delete, um tipo por container, busca por título.
- **Scope**: artigos Monza com selo "Monza" no A–Z.
- **AI**: o campo Information dos livros só é guardado na v1.
