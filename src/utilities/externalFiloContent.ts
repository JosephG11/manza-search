import type { FiloContent, LinkWithType, VideoWithType } from '@/features/filo/types'

type ContentRow = {
  contentId: string
  contentType: string
  external?: { url: string; title: string; thumbnail?: string; source?: string }
}

const EXTERNAL_TYPES = ['link', 'video']

export const isPayloadRow = ({ contentType }: ContentRow) => !EXTERNAL_TYPES.includes(contentType)

export function toExternalContent(row: ContentRow): LinkWithType | VideoWithType | null {
  if (!row.external || !EXTERNAL_TYPES.includes(row.contentType)) return null

  return {
    ...row.external,
    id: row.contentId,
    type: row.contentType as 'link' | 'video',
  }
}

type LibraryType = 'article' | 'image' | 'book'
type FiloLoaders = {
  loadPayload: (type: LibraryType, ids: string[]) => Promise<FiloContent[]>
  loadConvex: (type: 'article' | 'book', ids: string[]) => Promise<FiloContent[]>
}

// Legacy Filo rows do not record their database. Payload uses MongoDB ObjectIds;
// newer Manza content uses Convex IDs. Never mix those IDs in a MongoDB $in query.
export async function resolveFiloRows(
  rows: ContentRow[],
  loaders: FiloLoaders,
): Promise<FiloContent[]> {
  const isMongoId = (id: string) => /^[a-f\d]{24}$/i.test(id)
  const results = await Promise.all(
    (['article', 'image', 'book'] as const).map(async (type) => {
      const ids = [
        ...new Set(rows.filter((row) => row.contentType === type).map((row) => row.contentId)),
      ]
      const payloadIds = ids.filter(isMongoId)
      const convexIds = ids.filter((id) => !isMongoId(id))
      const payloadContent = payloadIds.length ? await loaders.loadPayload(type, payloadIds) : []
      const convexContent: FiloContent[] = []
      if (type !== 'image') {
        // Articles resolve at most 100 summaries; full books resolve at most 50.
        const batchSize = type === 'book' ? 50 : 100
        for (let offset = 0; offset < convexIds.length; offset += batchSize) {
          convexContent.push(
            ...(await loaders.loadConvex(type, convexIds.slice(offset, offset + batchSize))),
          )
        }
      }
      return [...payloadContent, ...convexContent]
    }),
  )
  const order = new Map(rows.map((row, index) => [row.contentId, index]))
  const externals = rows.map(toExternalContent).filter((item) => item !== null)
  return [...results.flat(), ...externals].sort(
    (a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity),
  )
}

// Folders use the same mixed-source lookup as pins and saves. Preserve empty
// folders and their metadata instead of letting a single legacy ID break them all.
export async function resolveFiloGroups<T extends { items: ContentRow[] }>(
  groups: T[],
  resolve: (rows: ContentRow[]) => Promise<FiloContent[]>,
) {
  return Promise.all(groups.map(async (group) => ({ ...group, items: await resolve(group.items) })))
}
