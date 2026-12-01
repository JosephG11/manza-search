# RFC 009 — Criação de artigo no app (editor + pocket)

Status: Implementado e testado logado (2026-11-30) · Prioridade: P1 (primeira entrega) · Prazo do lançamento: 2027-01-15
Origem: reunião com Joseph em 2026-11-20 + vídeos de 2026-11-22: `create_article_v1` ([transcrição](../transcripts/2026-11-22-create-article-video.md)) e `sidebar_pt_2_v1` ([transcrição](../transcripts/2026-11-22-sidebar-pt2-video.md))
Atualiza: RFC 006 · Depende de: RFC 008 (botão "+")

## Contexto
Hoje artigos são criados só no admin do Payload (`src/collections/Articles`), com blocos `ContentSection`, `PostingsSection` e `ResourceSection` (`src/blocks/article-blocks/`), e renderizados em `src/app/(frontend)/articles/[slug]/page.tsx` (ex.: "Tree Frogs"). Joseph quer criar artigos **dentro do app**, na mesma página/layout do artigo, e reaproveitar conteúdo (books, música, imagens, artigos) entre artigos através de um seletor chamado **pocket**.

## Fluxo (3 passos, como Joseph descreveu)
1. **Create**: editor clica no **"+" do QG** → pop-up com 3 opções: *Create article*, *Create book*, *Create music album* (RFC 008).
2. **Preencher**: *Create article* abre uma **página de artigo em branco** com tudo que é fixo já montado; o editor vai adicionando seções.
3. **Salvar na biblioteca**: ao salvar, o artigo vai para o banco (**Convex**, segundo o Joseph) numa "pasta" com 3 subpastas: **articles**, **books**, **music**. Dali o conteúdo é reaproveitado em qualquer página pelo pocket.

## Quem pode criar (editores)
- Editor = usuário com e-mail **`@monza.com`**. Tem CRUD completo na plataforma.
- Hoje a permissão de admin vem de `ADMIN_EMAILS` (`convex/_utils.ts`, ver `docs/admins.md`). Proposta: `isEditor(email) = email.endsWith('@monza.com') || ADMIN_EMAILS.includes(email)`, aplicado nas mutations e no botão "+".
- Bloqueado hoje pelo sign-in quebrado em produção (RFC 014).

## Página em branco: o que já vem pronto
Igual ao layout atual de artigo, mas vazio:
- Menu bar e opções de seção do topo (SCOPE, IMG, VIDS, SHOP, LIT, SOUND, ART, TRAVEL, H&W, ARTICLES).
- **Sidebar** esquerda (TOP, IMG, VIDS, TBL, Articles, SHOP, Authors, OVS) e **actions bar** (TOP, HIGHLIGHT, LOVE, PIN, SAVE, History, EXP, RM, LIST, SHARE) — `ArticleLeftMenuContainer`, `ArticleTopMenuContainer`.
- **Scope section** (container fixo do topo) com: imagem (hero), **anchors** (table of contents gerada das seções), **aba Shop** (link para página de shop, criada depois).
- **Filo**: hoje o bloco tem a lista "Menus: Pin / Save / History / Lists". Joseph pediu para **trocar tudo pelo ícone do Filo com o label "Filo" embaixo**.
- Botão **"Add section"** na actions bar (ou onde ficar melhor). Cada clique cria uma seção nova: **label (título) + área de conteúdo** com o editor.

## Sidebar esquerda (vídeo `sidebar_pt_2`)
Joseph chamou de "a parte mais importante", porque é aqui que muita coisa nova vai entrar. Hoje: `src/features/articles/components/ArticleLeftMenu.tsx` (props `authors`, `otherVerifiedSources`, `sectionTitles`, `url`, `imagesHref`).

| Item | Comportamento pedido | Hoje |
|---|---|---|
| **TOP** | Anchor para o topo | `scrollToTop`, ok |
| **IMG** | Link para as imagens relacionadas ao tema (ex.: imagens de tree frogs) | link para `${url}/images` |
| **VIDS** | Vai direto para a seção de vídeos do tema | botão sem ação |
| **TBL** | Table of contents. **Sincronizada automaticamente** com as seções: cada seção criada e com label entra na TBL **e** na table of contents da scope section, na mesma ordem, sem trabalho manual | popover com `sectionTitles` |
| **Articles** | Link para outra página do Monza | botão sem ação |
| **SHOP** | Link para a seção de shop do Monza | botão sem ação |
| **Authors** | Lista de autores. **Lápis de edição para editores**: quem contribuiu com o artigo adiciona o próprio nome para dar crédito | popover (ex.: "Brian \| Web Dev, Jill Silver, John Parker, Alex Mercer"), vindo de `authors` / `externalAuthors` do Payload |
| **OVS** | Other verified sources: links de referência, para sites externos ou para artigos/seções do Monza. **Visual igual ao Link Stack**: favicon, nome do site e link embaixo. **Lápis só para admins** para adicionar fonte | popover de texto simples (ex.: "Sam Search, Peter Parker") |

**Sidebar modular (atalhos para seções)**
- O editor pode **adicionar itens novos na sidebar** que funcionam como IMG/VIDS: um atalho que leva direto para uma seção do artigo. Ex.: "Books" no meio da sidebar, para pular para a seção de livros sem rolar a página.
- As seções de recurso (Images, Books...) têm "View more", que vai levar para uma página/categoria maior do tema. Hoje o "View more" de Books não leva a lugar nenhum: fica para depois, quando existir a categoria.
- **Actions bar** (TOP, HIGHLIGHT, LOVE, PIN, SAVE, History, EXP, RM, LIST, SHARE): "funciona igual, só copiar o código". Reaproveitar `ArticleTopMenuContainer` como está.

**Futuro: analytics do artigo** (não entra agora)
- Leituras, likes (o botão LOVE conta likes) e visitas ao longo do tempo.

## Tipos de seção
Mostrados no vídeo usando o artigo Tree Frogs como exemplo:

| # | Tipo | Descrição | Equivalente hoje (Payload) |
|---|------|-----------|-----------|
| 1 | `text` | Label + texto corrido **com links** | `ContentSection` sem imagem |
| 2 | `imageLeft` | Imagem à esquerda, texto à direita | `ContentSection` alignment `left` |
| 3 | `imageRight` | Imagem à direita, texto à esquerda | `ContentSection` alignment `right` |
| 4 | `imageDouble` | Duas imagens no container, texto no meio | `ContentSection` alignment `left & right` |
| 5 | `imageCenter` | Uma imagem grande centralizada | (não existe — novo) |
| 6 | `container` | **Container section**: recebe conteúdo da biblioteca (images, books, music, articles...) via pocket | `ResourceSection` (images/books/audio/videos/shop) |

- "Header" da RFC anterior = o **label** de cada seção, não um tipo separado.
- Cada seção de texto mantém os botões que já existem no canto (B / A / LM — `ContentSection/ContentButtons`).
- "Extra content" (containers) deve ser **modular** — Joseph vai mandar outro vídeo só sobre isso.

## Container section + pocket
- Editor cria uma seção do tipo **container** e clica em **"+"** dentro dela → abre o **pocket**.
- **Visual do pocket = mesmo do Link Stack** (`src/features/linkStack/`): tabs no topo, lista com item + ação, botão `add`. No vídeo ele abriu o Link Stack e disse "copy this exact same look".
- Tabs do pocket: **Articles**, **Books**, **Music** (e Images). Cada tab lista o conteúdo da biblioteca, **mais recentes primeiro**.
- **Campo de busca** por nome (ex.: achar um livro publicado há meses — "Harry Potter and the Prisoner of Azkaban") sem rolar a lista.
- Clicar em **add** num item → o conteúdo inteiro é renderizado dentro do container (no vídeo: livro "Stars for Sale" aparece como card com capa, nome, shop, preço e botões B / A / ● / QS).
- **Mesmo item em N artigos**: "Stars for Sale" adicionado em "Tree Frogs", "test limit" e "Polar Bears". Guardar **referência** (id), não cópia.
- Articles são referenciados direto; books, images e music são "bibliotecas grandes" com mais dados — o container renderiza o card do tipo.

## Modelo (Convex, rascunho)
```ts
articles: defineTable({
  title: v.string(),
  slug: v.string(),
  authorId: v.id('users'),
  status: v.union(v.literal('draft'), v.literal('published')),
  heroStorageId: v.optional(v.id('_storage')),
  updatedAt: v.number(),
})
  .index('by_slug', ['slug'])
  .index('by_updated', ['updatedAt'])
  .searchIndex('search_title', { searchField: 'title' }),

articleSections: defineTable({
  articleId: v.id('articles'),
  order: v.number(),
  label: v.string(),
  type: v.union(
    v.literal('text'), v.literal('imageLeft'), v.literal('imageRight'),
    v.literal('imageDouble'), v.literal('imageCenter'), v.literal('container'),
  ),
  content: v.optional(v.any()),            // JSON do editor (não HTML cru)
  images: v.optional(v.array(v.id('_storage'))),
  items: v.optional(v.array(v.object({     // só para type 'container'
    kind: v.union(v.literal('article'), v.literal('book'), v.literal('music'), v.literal('image')),
    refId: v.string(),
  }))),
}).index('by_article_order', ['articleId', 'order']),
```
- Busca do pocket: `searchIndex` por título em cada biblioteca.
- Anchors da scope section e TBL da sidebar = lista de `label` das seções, em ordem, derivada da mesma query (uma fonte só, nunca editada à mão).
- Campos extras no `articles`:
```ts
  authors: v.array(v.object({ name: v.string(), role: v.optional(v.string()), userId: v.optional(v.id('users')) })),
  sources: v.array(v.object({ name: v.string(), url: v.string() })),   // OVS, favicon derivado da URL
  sidebarLinks: v.array(v.object({ label: v.string(), sectionId: v.id('articleSections') })), // atalhos modulares
```

## Editor de texto
- WYSIWYG por seção. Payload já usa **Lexical** (`@payloadcms/richtext-lexical`) — avaliar `lexical` direto no client para manter o mesmo formato JSON e reaproveitar o renderer; alternativa Tiptap.
- Precisa de **links** (tipo 1 é "text with links").
- Guardar JSON, sanitizar no render.
- Revisa a decisão da RFC 006 (textarea + markdown): Joseph pediu WYSIWYG explicitamente.

## Integração com Scope
- Artigos Monza viram cards novos na **lista A–Z** do Scope, misturados com os da Wikipedia e ordenados, como já é feito na página de search.
- A rota do artigo novo não pode colidir com slugs do Payload (decisão da RFC 006).

## Entrega em fases
1. **Fase 1**: editor `@monza.com` + "+" no QG → página em branco com layout fixo (sidebar, actions bar, scope section, Filo com ícone) → seções `text`, `imageLeft`, `imageRight`, `imageDouble`, `imageCenter` → TBL e table of contents sincronizadas sozinhas → salvar no Convex → renderizar e listar em `/articles` e no A–Z.
2. **Fase 2**: sidebar: Authors com lápis (editores), OVS no visual do Link Stack com lápis (admins), atalhos modulares para seções.
3. **Fase 3**: seção `container` + pocket (visual do Link Stack, tabs, busca, add por referência), começando por **Articles** e **Books**.
4. **Fase 4**: Music e Images no pocket; ads (RFC 010); links reais de VIDS / Articles / SHOP / "View more"; analytics.

## Riscos
- **Dois sistemas de artigo**: Payload/Mongo (atual, incluindo books "Stars for Sale") e Convex (novo). O pocket de books precisa ler os books que hoje estão no Payload, ou migrá-los.
- Joseph disse que "vai para o Convex", mas a lista de artigos que ele mostrou (`/articles`: traveling, Tree Frogs, Crash test, test limit, Polar Bears) vem do Payload. Confirmar.
- O artigo "Polar Bears" não carregou no vídeo — checar se é bug.
- Upload de imagens: Cloudinary (como no Payload) ou Convex storage.
- Sanitização do conteúdo renderizado (XSS).

## Perguntas abertas
- [ ] Biblioteca nova no Convex convive com os artigos/books do Payload ou migra tudo?
- [ ] Os editores `@monza.com` substituem `ADMIN_EMAILS` ou somam?
- [ ] Shop tab da scope section: link para onde? (Joseph: "page we will create later on".)
- [ ] O que é a seção "Postings" (`PostingsSection`) no fluxo novo?
- [ ] Container section aceita mais de um tipo misturado ou um tipo por container?
- [ ] Rascunho (draft) antes de publicar?
- [ ] Authors: o editor só adiciona o próprio nome ou pode editar a lista inteira? Precisa do papel (ex.: "Web Dev")?
- [ ] VIDS / Articles / SHOP: para onde levam exatamente enquanto essas páginas não existem? Esconder ou deixar desabilitado?
- [ ] Atalhos modulares: o editor escolhe quais seções viram atalho ou toda seção de recurso (Books, Images) entra sozinha?

## Critério de pronto (fase 1)
Usuário `@monza.com` clica "+" no QG → Create article → página em branco com layout fixo → adiciona seções dos 5 tipos com texto e links → salva → artigo aparece em `/articles`, no A–Z do Scope e renderiza igual ao Tree Frogs.

## Decisões
- 2026-11-30: artigos novos no **Convex** (`articles`, `articleSections`). Artigos do Payload **convivem**; migração depois do lançamento.
- 2026-11-30: **mesma rota** `/articles/[slug]`: busca primeiro no Convex, depois no Payload. Slug único entre as duas fontes (validar na criação).
- 2026-11-30: imagens no **Cloudinary** (reaproveitar `src/cloudinaryAdapter`); Convex guarda URL/public_id.
- 2026-11-30: editor **Lexical**, mesmo JSON do Payload, para reaproveitar o renderer. Substitui a decisão da RFC 006 (textarea + markdown).
- 2026-11-30: editor v1 **só básico**: negrito, itálico, links, h2/h3, listas.
- 2026-11-30: **draft/published**; só publicado aparece no Scope, na busca e no pocket.
- 2026-11-30: edição concorrente **ignorada na v1** (último a salvar ganha).
- 2026-11-30: permissões, referência vs. cópia, soft delete, um tipo por container e busca por título: ver Decisões da RFC 008.
- 2026-11-30: artigos Monza no A–Z do Scope com **selo "Monza"** no card.
- 2026-11-30: fases 1–3 implementadas. Convex: `convex/articles.ts` (+ `convex/lib/richText.ts`, que sanitiza o JSON do Lexical e converte links para o formato do Payload). Rotas: `/articles/new`, `/articles/[slug]/edit` e `/articles/[slug]` (Convex primeiro, depois Payload). Imagens: upload assinado direto no Cloudinary (`/api/monza-articles/upload-signature`, só editor). Filo da scope section virou o ícone com o label "Filo", também nos artigos do Payload. PIN/SAVE/LIST de artigo Monza são guardados como `link` no Filo. Fase 2: Authors com lápis (qualquer editor se credita, admin remove), OVS no visual do Link Stack com lápis de admin, atalhos de seção na sidebar (botão de marcador em cada seção no editor). Fase 3: seção `container` (Articles ou Books, um tipo por container) + pocket (`src/features/pocket`, `/api/pocket`), lendo Convex e Payload. Seções Monza aparecem em `/articles`, no A–Z do Scope (com selo "Monza") e na busca do site. VIDS / Articles / SHOP continuam desabilitados (fase 4).
