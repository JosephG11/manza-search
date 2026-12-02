import 'server-only'
import { fetchQuery } from 'convex/nextjs'
import { getPayload } from 'payload'
import configPromise from '@/payload.config'
import { api } from '../../convex/_generated/api'
import { toPayloadBook } from '@/features/monzaBooks/toPayloadBook'
import { resolveFiloRows } from './externalFiloContent'

// Keep the original contentId on resolved documents: remove/unpin still targets
// the existing Filo row, without a destructive data migration.
export async function fetchFiloContent(rows: Parameters<typeof resolveFiloRows>[0]) {
  return resolveFiloRows(rows, {
    async loadPayload(type, ids) {
      const payload = await getPayload({ config: configPromise })
      const options = { pagination: false as const, where: { id: { in: ids } }, depth: 1 }
      if (type === 'article') {
        const { docs } = await payload.find({ collection: 'articles', ...options })
        return docs.map((doc) => ({ ...doc, type: 'article' as const }))
      }
      if (type === 'image') {
        const { docs } = await payload.find({ collection: 'article-media', ...options })
        return docs.map((doc) => ({ ...doc, type: 'image' as const }))
      }
      const { docs } = await payload.find({ collection: 'books', ...options })
      return docs.map((doc) => ({ ...doc, type: 'book' as const }))
    },
    async loadConvex(type, ids) {
      if (type === 'article') {
        const articles = await fetchQuery(api.articles.getPublishedSummaries, { ids })
        return articles.map((article) => ({
          id: article._id,
          type: 'link' as const,
          url: `/articles/${article.slug}`,
          title: article.title,
          thumbnail: article.hero?.url,
          source: 'Manza',
        }))
      }
      const books = await fetchQuery(api.books.getPublished, { ids })
      return books.map((book) => ({ ...toPayloadBook(book), type: 'book' as const }))
    },
  })
}
