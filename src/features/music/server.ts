import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'
import { fetchQuery } from 'convex/nextjs'
import { api } from '../../../convex/_generated/api'

async function getToken() {
  try {
    const { userId, getToken } = await auth()
    return userId ? ((await getToken({ template: 'convex' })) ?? undefined) : undefined
  } catch (error) {
    unstable_rethrow(error)
    return undefined
  }
}

export async function getAlbumForEdit(albumId: string) {
  try {
    const token = await getToken()
    if (!token) return null
    return await fetchQuery(api.albums.getForEdit, { albumId }, { token })
  } catch (error) {
    unstable_rethrow(error)
    console.error(`Error loading album ${albumId} for edit:`, error)
    return null
  }
}

export async function getPublishedAlbum(albumId: string) {
  try {
    const [album] = await fetchQuery(api.albums.getPublished, { ids: [albumId] })
    return album ?? null
  } catch (error) {
    unstable_rethrow(error)
    console.error(`Error loading album ${albumId}:`, error)
    return null
  }
}
