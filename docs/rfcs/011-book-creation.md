# RFC 011 — Criação de livros (Monza Studios)

Status: Implementado e testado logado (2026-11-30) · Prioridade: P2 (depois de ads) · Depende de: RFC 008 (botão "+"), RFC 009 (editor + pocket)
Origem: reunião com Joseph em 2026-11-20 + vídeo `manza_studios_v1` de 2026-11-22 ([transcrição](../transcripts/2026-11-22-manza-studios-video.md))

## Contexto
O editor cria livros digitando o conteúdo, sem upload de PDF. A página de criação se chama **Monza Studios**. O resultado final é igual ao leitor que o Brian já fez (exemplo usado no vídeo: "Stars For Sale", de Brian Alexander, na seção Books do artigo Tree Frogs). Joseph chama isso de "step two": vem depois dos artigos.

## Código existente
- Collection: `src/collections/Books/index.ts` (authorName, authorImage, summary, information, cover, chapters, shop/price)
- Chapters: `src/collections/Chapters`
- Leitor: `src/features/bookReader/` (`BookReader`, `ReaderMenu*`, `BookPDF`, `ReaderDownloadButton`, `getBookPages.ts`)
  - `ReaderMenuAuthorBadge` (autor), `ReaderMenuSummaryPopover` (**S**), `ReaderMenuInformationPopover` (**I**), `ReaderMenuPageSelect` (seletor de páginas), `ReaderMenuBookmarkDropdown`, `ReaderMenuTextEnlargeButton` (4 setas), `ReaderDownloadButton` (PDF), `ReaderNextPageButton`
- Card do livro no artigo: `src/features/articles/components/BooksSection` e `src/blocks/article-blocks/ResourceSection/Books` (capa, Name, Shop, Price, botões B / A / ● / QS)

## Fluxo (3 passos, igual ao artigo)
1. **QG → "+" → Create book**. O pop-up com *Create article / Create book / Create music album* pode ficar mais bonito, mas Joseph não quer gastar muito tempo nisso.
2. **Monza Studios**: página com o formulário do livro (detalhes abaixo).
3. **Salvar → pocket**: o livro vai para a pasta **books** do pocket (articles / books / music) e pode ser referenciado em qualquer artigo ou página Monza (RFC 009).

## Monza Studios: o formulário
A página de criação deve ser **o próprio leitor em modo edição**, com os mesmos campos que o leitor exibe:

| Campo | No leitor | Edição |
|---|---|---|
| **Título** | header ("Stars For Sale") | input |
| **Autor** | badge com foto e nome | nome + upload de imagem |
| **S: Summary** | popover | botão editar → texto |
| **I: Information** | popover | botão editar → texto. Ex.: autor, data de publicação, idioma, nº de páginas/capítulos, nível de leitura, gênero, formato, keywords, copyright, editora, público, notas |
| **Cover** | primeira página | **primeiro passo**: pedir a capa |
| **Páginas** | index cards navegáveis | editor (abaixo) |

- **Information alimenta a AI**: Joseph disse que "é daqui que a AI vai puxar informação" na busca. Guardar como texto, e de preferência também em campos estruturados (páginas, ano, editora, autor, público), para dar contexto ao Mistral.

## Páginas e capítulos
- Ordem pedida: **(1) capa → (2) escrever os capítulos**.
- Cada **página nova** é um index card com o **mesmo editor de texto do artigo** (RFC 009).
- **Numeração automática** no canto superior direito (Page 1, 2, 3...), atualizada sozinha.
- A página aceita **imagem + texto** (no vídeo: página só com imagem e legenda "A view above the market").
- **Capítulos**: título do capítulo (ex.: "Chapter 1 / The Night Market", "Chapter 2 / The Collector") vira **anchor**.
- **Seletor de páginas** (anchors): lista Cover, título do capítulo, Page 1, Page 2... Dá para pular direto para a página 10 ou para a página 7, onde começa o Chapter 2. Tudo que é criado entra automaticamente nessa lista.

## Ferramentas do leitor (já existem, revisar)
- **Bookmark**: marca a página. Hoje não funciona direito, corrigir.
- **4 setas**: aumentar a fonte (12 a 18).
- **Download**: gerar PDF do livro.

## Modelo (Convex, rascunho)
```ts
books: defineTable({
  title: v.string(),
  authorName: v.string(),
  authorImageId: v.optional(v.id('_storage')),
  summary: v.optional(v.string()),
  information: v.optional(v.string()),       // texto livre mostrado no "I"
  meta: v.optional(v.object({                // estruturado, para busca/AI
    pages: v.optional(v.number()), publishedAt: v.optional(v.string()),
    publisher: v.optional(v.string()), language: v.optional(v.string()),
    genre: v.optional(v.array(v.string())), audience: v.optional(v.string()),
  })),
  coverId: v.optional(v.id('_storage')),
  shop: v.optional(v.object({ name: v.string(), url: v.optional(v.string()), price: v.optional(v.number()) })),
  createdBy: v.id('users'),
  updatedAt: v.number(),
}).searchIndex('search_title', { searchField: 'title' }),

bookPages: defineTable({
  bookId: v.id('books'),
  order: v.number(),                 // número da página = posição
  chapterTitle: v.optional(v.string()), // quando preenchido, abre capítulo e vira anchor
  content: v.optional(v.any()),      // JSON do editor
  imageId: v.optional(v.id('_storage')),
  caption: v.optional(v.string()),
}).index('by_book_order', ['bookId', 'order']),
```

## Riscos
- Livro longo = muito conteúdo. Carregar as páginas sob demanda.
- Gerar PDF no client pesa para livros grandes (`BookPDF` hoje).
- Books atuais (ex.: "Stars For Sale") vivem no Payload. O pocket precisa listar os dois ou migrar.

## Perguntas abertas
- [ ] Mantém o modelo Chapters do Payload ou passa para "páginas com título de capítulo"?
- [ ] Livro novo fica no Convex (como o artigo) e os do Payload são migrados?
- [ ] Os campos de loja (Shop / Price no card) entram no formulário do Monza Studios?
- [ ] Information: texto livre, campos estruturados ou os dois?
- [ ] Rascunho antes de publicar no pocket?

## Critério de pronto
Editor clica "+" → Create book → Monza Studios → adiciona título, autor, S, I e capa → cria páginas com texto e imagem, numeradas sozinhas, e capítulos que aparecem no seletor → salva → o livro aparece na aba Books do pocket e pode ser adicionado em vários artigos. Leitor com bookmark funcionando, ajuste de fonte e download em PDF.

## Decisões
- 2026-11-30: livros novos no **Convex** (`books`, `bookPages`). Books do Payload (ex.: Stars For Sale) **convivem**; pocket lista os dois; migração depois do lançamento.
- 2026-11-30: capa, foto do autor e imagens das páginas no **Cloudinary**.
- 2026-11-30: páginas usam o mesmo editor **Lexical** (básico) do artigo.
- 2026-11-30: **draft/published**; só publicado aparece no pocket.
- 2026-11-30: **Information** na v1 só é guardado (texto livre + campos estruturados). Integração com o Mistral depois do lançamento.
- 2026-11-30: permissões, referência, soft delete e busca por título: ver Decisões da RFC 008.
- 2026-11-30: implementado. Convex `convex/books.ts` (`books`, `bookPages`). Monza Studios em `/books/new` e `/books/[id]/edit`: capa primeiro, depois páginas com o editor do artigo, imagem + legenda opcionais, título de capítulo vira anchor no seletor, S / I (texto + campos estruturados) e Shop (nome, link, preço). `toPayloadBook` adapta o livro Convex ao tipo `Book` do Payload, então o leitor, o download em PDF e o `BookCard` funcionam sem mudanças. Preview no leitor real. Livros publicados entram na aba Books do pocket junto com os do Payload. Bookmark agora persiste por livro (localStorage). `/books` lista os livros e `/books/[id]` mostra o card.
