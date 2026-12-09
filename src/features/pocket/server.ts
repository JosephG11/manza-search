import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import configPromise from '@payload-config'
import { fetchQuery } from 'convex/nextjs'
import { getPayload, type Where } from 'payload'
import type { Book } from '@/payload-types'
import { api } from '../../../convex/_generated/api'
import { toPayloadBook } from '../monzaBooks/toPayloadBook'
import { type ContainerItem, type PocketItem, type PocketKind } from './types'

const MAX_RESULTS = 30

type ConvexArticleSummary = Awaited<ReturnType<typeof fetchConvexArticles>>[number]

async function fetchConvexArticles(query: string) {
  return query
    ? await fetchQuery(api.articles.searchPublished, { query, limit: MAX_RESULTS })
    : await fetchQuery(api.articles.listPublished, { limit: MAX_RESULTS })
}

function fromConvexArticle(article: ConvexArticleSummary): PocketItem {
  return {
    kind: 'article',
    source: 'convex',
    refId: article._id,
    title: article.title,
    thumbnail: article.hero?.url ?? null,
    href: `/articles/${article.slug}`,
    subtitle: 'Manza',
    updatedAt: article.updatedAt,
  }
}

function mediaUrl(media: unknown): string | null {
  if (!media || typeof media !== 'object') return null
  const doc = media as { url?: string | null; cloudinary?: { secure_url?: string | null } | null }
  return doc.cloudinary?.secure_url ?? doc.url ?? null
}

type ConvexBookSummary = {
  _id: string
  title: string
  authorName: string
  cover: { url: string } | null
  updatedAt: number
}

function fromConvexBook(book: ConvexBookSummary): PocketItem {
  return {
    kind: 'book',
    source: 'convex',
    refId: book._id,
    title: book.title,
    thumbnail: book.cover?.url ?? null,
    href: null,
    subtitle: book.authorName,
    updatedAt: book.updatedAt,
  }
}

type ConvexAlbumSummary = {
  _id: string
  title: string
  artistName: string
  cover: { url: string } | null
  updatedAt: number
}

function fromConvexAlbum(album: ConvexAlbumSummary): PocketItem {
  return {
    kind: 'music',
    source: 'convex',
    refId: album._id,
    title: album.title,
    thumbnail: album.cover?.url ?? null,
    href: `/music/${album._id}`,
    subtitle: album.artistName,
    updatedAt: album.updatedAt,
  }
}

async function searchPayload(kind: 'article' | 'book', query: string): Promise<PocketItem[]> {
  const payload = await getPayload({ config: configPromise })
  const where: Where | undefined = query ? { title: { like: query } } : undefined

  if (kind === 'article') {
    const { docs } = await payload.find({
      collection: 'articles',
      where,
      sort: '-updatedAt',
      limit: MAX_RESULTS,
      depth: 1,
      overrideAccess: false,
      select: { title: true, slug: true, meta: true, updatedAt: true },
    })
    return docs.map((doc) => ({
      kind: 'article',
      source: 'payload',
      refId: doc.id,
      title: doc.title,
      thumbnail: mediaUrl(doc.meta?.image),
      href: doc.slug ? `/articles/${doc.slug}` : null,
      subtitle: null,
      updatedAt: Date.parse(doc.updatedAt),
    }))
  }

  const { docs } = await payload.find({
    collection: 'books',
    where,
    sort: '-updatedAt',
    limit: MAX_RESULTS,
    depth: 1,
    overrideAccess: false,
  })
  return docs.map((doc) => fromPayloadBook(doc))
}

function fromPayloadBook(doc: Book): PocketItem {
  return {
    kind: 'book',
    source: 'payload',
    refId: doc.id,
    title: doc.title,
    thumbnail: mediaUrl(doc.content?.cover),
    href: null,
    subtitle: doc.content?.authorName ?? null,
    updatedAt: Date.parse(doc.updatedAt),
  }
}

async function safe<T>(label: string, run: () => Promise<T[]>): Promise<T[]> {
  try {
    return await run()
  } catch (error) {
    unstable_rethrow(error)
    console.error(`pocket: ${label} failed:`, error)
    return []
  }
}

// Library content for the pocket, newest first, optionally filtered by title. Reads both
// Convex (new content) and Payload (existing content) until the migration (RFC 008).
export async function searchPocket(kind: PocketKind, query: string): Promise<PocketItem[]> {
  const term = query.trim().slice(0, 100)

  const lists = await Promise.all(
    kind === 'article'
      ? [
          safe('convex articles', async () =>
            (await fetchConvexArticles(term)).map(fromConvexArticle),
          ),
          safe('payload articles', () => searchPayload('article', term)),
        ]
      : kind === 'book'
        ? [
            safe('convex books', async () =>
              (
                await fetchQuery(api.books.searchPublished, { query: term, limit: MAX_RESULTS })
              ).map(fromConvexBook),
            ),
            safe('payload books', () => searchPayload('book', term)),
          ]
        : kind === 'music'
          ? [
              safe('convex albums', async () =>
                (
                  await fetchQuery(api.albums.searchPublished, { query: term, limit: MAX_RESULTS })
                ).map(fromConvexAlbum),
              ),
            ]
          : [],
  )

  return lists
    .flat()
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_RESULTS)
}

// Resolves container references, keeping their order. Missing/unpublished items are dropped.
export async function resolvePocketItems(items: ContainerItem[]): Promise<PocketItem[]> {
  const ids = (kind: PocketKind, source: ContainerItem['source']) =>
    items.filter((item) => item.kind === kind && item.source === source).map((item) => item.refId)

  const convexArticleIds = ids('article', 'convex')
  const payloadArticleIds = ids('article', 'payload')
  const payloadBookIds = ids('book', 'payload')
  const convexBookIds = ids('book', 'convex')
  const convexAlbumIds = ids('music', 'convex')
  const payload =
    payloadArticleIds.length || payloadBookIds.length
      ? await getPayload({ config: configPromise })
      : null

  const [convexArticles, payloadArticles, payloadBooks, convexBooks, convexAlbums] =
    await Promise.all([
      convexArticleIds.length
        ? safe('resolve convex articles', async () =>
            (await fetchQuery(api.articles.getPublishedSummaries, { ids: convexArticleIds })).map(
              fromConvexArticle,
            ),
          )
        : [],
      payload && payloadArticleIds.length
        ? safe('resolve payload articles', async () => {
            const { docs } = await payload.find({
              collection: 'articles',
              where: { id: { in: payloadArticleIds } },
              limit: payloadArticleIds.length,
              depth: 1,
              overrideAccess: false,
              select: { title: true, slug: true, meta: true, updatedAt: true },
            })
            return docs.map<PocketItem>((doc) => ({
              kind: 'article',
              source: 'payload',
              refId: doc.id,
              title: doc.title,
              thumbnail: mediaUrl(doc.meta?.image),
              href: doc.slug ? `/articles/${doc.slug}` : null,
              subtitle: null,
              updatedAt: Date.parse(doc.updatedAt),
            }))
          })
        : [],
      payload && payloadBookIds.length
        ? safe('resolve payload books', async () => {
            const { docs } = await payload.find({
              collection: 'books',
              where: { id: { in: payloadBookIds } },
              limit: payloadBookIds.length,
              depth: 1,
              overrideAccess: false,
            })
            return docs.map(fromPayloadBook)
          })
        : [],
      convexBookIds.length
        ? safe('resolve convex books', async () =>
            (await fetchQuery(api.books.getPublishedSummaries, { ids: convexBookIds })).map(
              fromConvexBook,
            ),
          )
        : [],
      convexAlbumIds.length
        ? safe('resolve convex albums', async () =>
            (await fetchQuery(api.albums.getPublishedSummaries, { ids: convexAlbumIds })).map(
              fromConvexAlbum,
            ),
          )
        : [],
    ])

  const byKey = new Map(
    [...convexArticles, ...payloadArticles, ...payloadBooks, ...convexBooks, ...convexAlbums].map(
      (item) => [`${item.kind}:${item.source}:${item.refId}`, item],
    ),
  )

  return items.flatMap((item) => {
    const found = byKey.get(`${item.kind}:${item.source}:${item.refId}`)
    return found ? [found] : []
  })
}

// Full Payload book docs (cover, chapters, shop) for the BookCard / reader.
export async function getPayloadBooks(ids: string[]): Promise<Book[]> {
  if (ids.length === 0) return []
  return safe('payload books', async () => {
    const payload = await getPayload({ config: configPromise })
    const { docs } = await payload.find({
      collection: 'books',
      where: { id: { in: ids } },
      limit: ids.length,
      depth: 3,
      overrideAccess: false,
    })
    return docs
  })
}

// Published Monza Studios books, adapted to the Payload `Book` shape for BookCard / reader.
export async function getConvexBooks(ids: string[]): Promise<Book[]> {
  if (ids.length === 0) return []
  return safe('convex books', async () =>
    (await fetchQuery(api.books.getPublished, { ids })).map(toPayloadBook),
  )
}

// Published Monza albums with their songs for AlbumCard / the album pop-up. Keeps `ids` order.
export async function getConvexAlbums(ids: string[]) {
  if (ids.length === 0) return []
  return safe('convex albums', async () => await fetchQuery(api.albums.getPublished, { ids }))
}
