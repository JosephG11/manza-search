'use server'

import { actionClient } from '@/lib/safe-action'
import { fetchFiloContent } from '@/utilities/fetchFiloContent'
import { fetchSavedContentSchema } from './schemas'

export const fetchSavedContent = actionClient
  .inputSchema(fetchSavedContentSchema)
  .action(async ({ parsedInput: { saveList } }) => {
    if (!saveList?.length) {
      console.warn('fetchSavedContent called with no saveList.')
      return []
    }

    try {
      return await fetchFiloContent(saveList)
    } catch (error) {
      console.error('[fetchSavedContent] Failed to query saved content:', error)
      throw new Error('Failed to fetch saved content.')
    }
  })
