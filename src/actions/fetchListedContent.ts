'use server'

import { actionClient } from '@/lib/safe-action'
import { fetchFiloContent } from '@/utilities/fetchFiloContent'
import { resolveFiloGroups } from '@/utilities/externalFiloContent'
import { fetchListedContentSchema } from './schemas'

export const fetchListsContent = actionClient
  .inputSchema(fetchListedContentSchema)
  .action(async ({ parsedInput: { listItems } }) => {
    return resolveFiloGroups(listItems, fetchFiloContent)
  })
