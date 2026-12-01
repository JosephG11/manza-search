'use server'

import configPromise from '@payload-config'
import { fetchQuery } from 'convex/nextjs'
import { getPayload } from 'payload'
import { api } from '../../../../convex/_generated/api'
import { slugify } from '../slug'

const MAX_ATTEMPTS = 50

async function isTakenInPayload(slug: string) {
  const payload = await getPayload({ config: configPromise })
  const { totalDocs } = await payload.count({
    collection: 'articles',
    where: { slug: { equals: slug } },
  })
  return totalDocs > 0
}

// Slugs are unique across Convex and Payload, because /articles/[slug] serves both (RFC 009).
// The Convex mutation re-checks its own table, so a race only makes `create` fail and retry.
export async function resolveArticleSlug(title: string): Promise<string> {
  const base = slugify(title) || 'article'

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const candidate = attempt === 1 ? base : `${base}-${attempt}`
    const [inConvex, inPayload] = await Promise.all([
      fetchQuery(api.articles.isSlugTaken, { slug: candidate }),
      isTakenInPayload(candidate),
    ])
    if (!inConvex && !inPayload) return candidate
  }

  return `${base}-${Date.now().toString(36)}`
}
