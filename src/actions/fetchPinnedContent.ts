'use server'

import { actionClient } from '@/lib/safe-action'
import { fetchFiloContent } from '@/utilities/fetchFiloContent'
import { fetchPinnedContentSchema } from './schemas'

export const fetchPinnedContent = actionClient
  .inputSchema(fetchPinnedContentSchema)
  .action(async ({ parsedInput: { pinList } }) => {
    if (!pinList?.length) {
      console.warn('fetchPinnedContent called with no pinList.')
      return []
    }

    try {
      return await fetchFiloContent(pinList)
    } catch (error) {
      console.error('[fetchPinnedContent] Failed to query pinned content:', error)
      throw new Error('Failed to fetch pinned content.')
    }
  })
