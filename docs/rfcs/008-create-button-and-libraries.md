# RFC 008 — Botão "+" e bibliotecas de conteúdo

Status: Implementado e testado logado (2026-11-30) · Prioridade: P1 (primeiro passo) · Origem: reunião com Joseph em 2026-11-20 · Prazo do lançamento: 2027-01-15

## Contexto
Hoje cada artigo novo é "impresso" direto na página onde foi criado (jeito do Brian). Joseph quer um fluxo central: o editor cria o conteúdo uma vez, ele vai para uma biblioteca e pode ser vinculado em quantas páginas quiser sem refazer.

## Proposta
- No QG, botão **"+"** (Create) visível **só para editores**: e-mail `@monza.com` (vídeo de 2026-11-22), mais `ADMIN_EMAILS` (`convex/_utils.ts`).
- Picker da biblioteca = **pocket**, com visual do Link Stack (detalhes na RFC 009).
- Clicar abre menu com as opções:
  - **Article** → RFC 009
  - **Book** → RFC 011
  - **Music** → RFC 012
  - (Images citado como possível 4ª opção — confirmar)
- Cada opção abre uma página nova de criação.
- Tudo que é criado vai para uma **biblioteca por tipo**: `articles`, `books`, `music`.
- Em qualquer página/categoria, o editor clica em "adicionar item" → abre picker da biblioteca → escolhe e vincula. Um item pode aparecer em N páginas.
- Seções específicas por tipo: seção de imagens só aceita imagens, seção de books só aceita books, etc.

## Modelo (rascunho)
```ts
// Biblioteca = tabelas próprias por tipo (articles, books, musicAlbums)
// Vínculo genérico item ↔ página
contentLinks: defineTable({
  kind: v.union(v.literal('article'), v.literal('book'), v.literal('music')),
  itemId: v.string(),
  targetType: v.string(),   // ex.: 'scopeCategory', 'imgPage'
  targetId: v.string(),
  order: v.number(),
}).index('by_target', ['targetType', 'targetId', 'order'])
```

## Riscos
- Conteúdo já existe no Payload (`collections/Articles`, `collections/Books`). Definir se a biblioteca nova convive ou migra (ver decisão em RFC 006: convive por enquanto).
- Busca no picker precisa escalar ("milhares de artigos").

## Perguntas abertas
- [ ] Images entra no "+" agora ou depois?
- [x] Quem é "editor"? → e-mail `@monza.com` ou `ADMIN_EMAILS` (decidido em 2026-11-30, ver Decisões).
- [ ] Onde exatamente fica o "+": só no QG ou também nas páginas de categoria?

## Critério de pronto
Editor vê "+", escolhe Article, cria e o artigo aparece na biblioteca e pode ser vinculado a uma categoria do Scope.

## Decisões
- 2026-11-30: biblioteca nova (articles, books, futuramente music) fica no **Convex**. Conteúdo existente no Payload **convive**: pocket e Scope leem das duas fontes; migração depois do lançamento.
- 2026-11-30: **editor** = e-mail `@monza.com` **ou** `ADMIN_EMAILS`. **Admin** = `ADMIN_EMAILS`. Dois níveis: editor cria e edita o próprio conteúdo; admin faz tudo do editor + OVS, ads e apagar conteúdo de outros.
- 2026-11-30: editar/apagar conteúdo: **só o autor + admins**.
- 2026-11-30: vínculo item ↔ página por **referência** (id), não cópia. Editar o original propaga.
- 2026-11-30: apagar = **soft delete** (`deletedAt`): some do pocket e dos containers, restaurável.
- 2026-11-30: **um tipo por container** (Books, Images, Articles...).
- 2026-11-30: busca do pocket **só por título** (`searchIndex` do Convex).
- 2026-11-30: conteúdo tem **draft/published**; só publicado aparece no pocket.
- 2026-11-30: **Music** fica pós-lançamento; reservar só a opção no "+" (desabilitada) e o tipo no modelo.
- 2026-11-30: implementado. "+" (Create) é o último item do QuiG (`src/features/moreOptions/components/CreateContentButton.tsx`), visível só para editor (`api.articles.viewerRole`). Create article → `/articles/new`; Create book → `/books/new`; Create music album desabilitado. Images fica fora do "+" por enquanto. Helpers `isEditor`, `requireEditor`, `canManageContent` em `convex/_utils.ts`. O vínculo item ↔ página ficou dentro de `articleSections.items` (container), sem tabela `contentLinks` separada.
