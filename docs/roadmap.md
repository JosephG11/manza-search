# Roadmap Monza: lançamento em 2027-01-15

Atualizado em 2026-12-09. Ordem de implementação de todas as RFCs. As decisões de arquitetura ficam na seção "Decisões" de cada RFC.

Legenda de status: **Feito** · **A fazer** · **Aguardando** (depende de terceiro) · **Substituída** · **Pós-lançamento**

## Ordem de implementação (até 2027-01-15)

| # | RFC | O quê | Esforço | Status | Depende de |
|---|-----|-------|---------|--------|------------|
| 1 | [002](rfcs/002-wikipedia-article-robustness.md) | Página de artigo Wikipedia não pode quebrar (caso Batman). Investigar junto o "Polar Bears" que não carregou no vídeo | ~3h | Feito (2026-11-30) | — |
| 2 | [008](rfcs/008-create-button-and-libraries.md) + [009](rfcs/009-article-page-editor.md) fase 1 | Botão "+" no QG + página de artigo: 5 tipos de seção, TBL automática, draft/published, Convex + Lexical + Cloudinary, selo "Monza" no A–Z | ~5–7 dias | Implementado e testado logado (2026-11-30) | Lexical 0.35.0 instalado ✓ |
| 3 | [010](rfcs/010-article-ads-section.md) | Ads nos artigos novos (reaproveitar `ArticleAdsContainer`) | ~0,5 dia | Implementado e testado logado (2026-11-30) | 2 |
| 4 | [013](rfcs/013-ai-landing-page.md) fase 1 | Ícones da AI, bloco "D" da home abre a AI, AI e dicionário no Storage, fonte do Storage | ~1 dia | Implementado (2026-11-30) com ícone provisório; trocar em `AiIcon.tsx` quando os ícones chegarem | — |
| 5 | [009](rfcs/009-article-page-editor.md) fase 2 | Sidebar: Authors (lápis do editor), OVS (visual do Link Stack, lápis do admin), atalhos modulares | ~2–3 dias | Implementado e testado logado (2026-11-30) | 2 |
| 6 | [009](rfcs/009-article-page-editor.md) fase 3 | Container section + pocket (Articles e Books, incluindo os do Payload) | ~3–4 dias | Implementado e testado logado (2026-11-30) | 2 |
| 7 | [011](rfcs/011-book-creation.md) | Monza Studios: criação de livros (capa, S/I, páginas, capítulos, leitor) | ~4–5 dias | Implementado e testado logado (2026-11-30) | 2, 6 |
| 8 | [013](rfcs/013-ai-landing-page.md) fases 2–3 | Start page da AI com sugestões, azul claro, versão mobile | ~2 dias | Implementado (2026-11-30); mockups do Joseph ainda não comparados | 4 |
| 9 | [014](rfcs/014-fix-signin.md) | Corrigir sign-in em produção (Google e senha) + regra de editor/admin | ~0,5–1 dia | Aguardando (reunião com Joseph) | Acesso ao Clerk de produção |
| 10 | [015](rfcs/015-mistral-api-key-env.md) | `MISTRAL_API_KEY` em produção | ~1h | Aguardando (reunião com Joseph) | Joseph assinar o Mistral |
| 11 | [017](rfcs/017-badges-and-recently-added.md) | Articles no formato Scope com "Recently added" (30 dias); badges no lugar do A–Z em IMG, LIT, Sound, Art, Travel e H&W | ~1–2 dias | Implementado (2026-12-09); badges e edição ainda não testados logado | 2 |
| 12 | [016](rfcs/016-music-albums.md) | Álbuns de música no Manza Studios, pop-up DL/RI/SH, P/D/S, My music no Filo, player flutuante | ~3–4 dias | Implementado (2026-12-09); upload de MP3 e My music ainda não testados logado | 2, 6 |

Login (14) e Mistral (15) ficaram no fim porque dependem da reunião com o Joseph. Até lá, tudo é desenvolvido e testado localmente, com o seu e-mail em `ADMIN_EMAILS` fazendo papel de editor. **Nada que dependa de editor pode ir para produção antes do 14**, porque sem login ninguém vê o "+".

Soma estimada: ~20–27 dias de trabalho até 15/01. É apertado. Se faltar tempo, cortar na ordem: 13 fase 3 (mobile da AI) → atalhos modulares da sidebar → livros do Payload no pocket.

## Depois do lançamento

| RFC | O quê | Motivo |
|-----|-------|--------|
| [007](rfcs/007-scope-v2.md) | Scope v2: membros verificados, categorias por IA, cache da Wikipedia | Ideia, sem data. Parte dela (papel de editor, pocket) já foi absorvida pelas RFCs 008/009 |
| — | Migrar artigos e livros do Payload para o Convex | Decisão de 2026-11-30: convivem até o lançamento |
| — | Information do livro como contexto do Mistral, analytics do artigo, chats salvos | Fora da v1 (RFCs 011, 009, 013) |

## Já feitas ou substituídas

| RFC | O quê | Status |
|-----|-------|--------|
| [003](rfcs/003-ui-tweaks.md) | Seta em links externos, toolbox, settings, sino | Feito (2026-10-09) |
| [004](rfcs/004-scope-az-index.md) | Scope: índice A–Z com criação inline | Feito (2026-10-09) |
| [005](rfcs/005-scope-generalization.md) | Índice replicado nas demais páginas | Feito (2026-10-09) |
| [001](rfcs/001-mistral-api-key-quota.md) | Mistral: chave e cota | Substituída pela 015 (Joseph paga o plano e cria a env var) |
| [012](rfcs/012-music-albums.md) | Álbuns de música | Substituída pela 016 (vídeos de 2026-12-04, entrou antes do lançamento) |
| [006](rfcs/006-article-builder.md) | Construtor de artigos (textarea + markdown) | Substituída pela 009 (Lexical, pocket, decisões de 2026-11-30) |

## Decisões de arquitetura (2026-11-30)
- **Dados**: conteúdo novo no Convex. O Payload convive (leitura das duas fontes) e a migração fica para depois do lançamento.
- **Rota**: `/articles/[slug]` única. Busca primeiro no Convex, depois no Payload. Slug único entre as duas fontes.
- **Arquivos**: Cloudinary.
- **Editor**: Lexical `0.35.0` (mesma versão do `@payloadcms/richtext-lexical@3.56.0`; Payload fixado). Só o básico na v1 (negrito, itálico, links, h2/h3, listas).
- **Publicação**: draft/published. Edição concorrente ignorada na v1.
- **Permissões**: editor = `@monza.com` ou `ADMIN_EMAILS`. Admin = `ADMIN_EMAILS`. Só o autor e os admins editam ou apagam.
- **Pocket**: guarda referência por id, soft delete, um tipo por container, busca por título.
- **Scope**: artigos Monza com selo "Monza" no A–Z.
- **AI**: o campo Information dos livros só é guardado na v1.
