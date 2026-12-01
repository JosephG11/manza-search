import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import configPromise from '@payload-config'
import { fetchQuery } from 'convex/nextjs'
import { getPayload } from 'payload'
import { api } from '../../../convex/_generated/api'
import type { WebResult } from './types'

// Published Monza (Convex) articles, matched by title.
async function searchMonzaArticles(query: string, hostname: string): Promise<WebResult[]> {
  try {
    const articles = await fetchQuery(api.articles.searchPublished, { query, limit: 5 })
    return articles.map((article) => ({
      title: article.title,
      url: `/articles/${article.slug}`,
      description: '',
      hostname,
    }))
  } catch (error) {
    unstable_rethrow(error)
    console.error('Manza article search failed:', error)
    return []
  }
}

export async function searchManzaArticles(query: string, hostname: string): Promise<WebResult[]> {
  const [monza, payloadResults] = await Promise.all([
    searchMonzaArticles(query, hostname),
    searchPayloadArticles(query, hostname),
  ])
  return [...monza, ...payloadResults]
}

async function searchPayloadArticles(query: string, hostname: string): Promise<WebResult[]> {
  const payload = await getPayload({ config: configPromise })

  const articles = await payload.find({
    collection: 'search',
    depth: 0,
    limit: 5,
    select: {
      title: true,
      slug: true,
      meta: true,
    },
    where: {
      or: [
        { title: { like: query } },
        { 'meta.description': { like: query } },
        { 'meta.title': { like: query } },
        { slug: { like: query } },
        { 'categories.title': { like: query } },
        { 'authors.name': { like: query } },
      ],
    },
  })

  return articles.docs
    .filter((article) => article.slug)
    .map((article) => ({
      title: article.meta?.title || article.title || '',
      url: `/articles/${article.slug}`,
      description: article.meta?.description || '',
      hostname,
    }))
}
