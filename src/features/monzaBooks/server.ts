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

export async function getBookForEdit(bookId: string) {
  try {
    const token = await getToken()
    if (!token) return null
    return await fetchQuery(api.books.getForEdit, { bookId }, { token })
  } catch (error) {
    unstable_rethrow(error)
    console.error(`Error loading book ${bookId} for edit:`, error)
    return null
  }
}

export async function getPublishedBook(bookId: string) {
  try {
    const [book] = await fetchQuery(api.books.getPublished, { ids: [bookId] })
    return book ?? null
  } catch (error) {
    unstable_rethrow(error)
    console.error(`Error loading book ${bookId}:`, error)
    return null
  }
}
