import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'
import { fetchQuery } from 'convex/nextjs'
import { cache } from 'react'
import { api } from '../../../../convex/_generated/api'

async function getConvexToken() {
  try {
    const { userId, getToken } = await auth()
    if (!userId) return undefined
    return (await getToken({ template: 'convex' })) ?? undefined
  } catch (error) {
    unstable_rethrow(error)
    return undefined
  }
}

// Monza article by slug. Signed-in authors/admins also get their drafts (`canEdit`).
// Returns null on any Convex failure so the route can fall back to Payload.
export const getMonzaArticleBySlug = cache(async (slug: string) => {
  try {
    const token = await getConvexToken()
    return await fetchQuery(api.articles.getBySlug, { slug }, { token })
  } catch (error) {
    unstable_rethrow(error)
    console.error(`Error querying Manza article "${slug}":`, error)
    return null
  }
})

export type MonzaArticleWithSections = NonNullable<
  Awaited<ReturnType<typeof getMonzaArticleBySlug>>
>

// Role + display name of the signed-in user, for editor-only pages.
export async function getViewerRole() {
  try {
    const token = await getConvexToken()
    if (!token) return null
    return await fetchQuery(api.articles.viewerRole, {}, { token })
  } catch (error) {
    unstable_rethrow(error)
    console.error('Error querying viewer role:', error)
    return null
  }
}
