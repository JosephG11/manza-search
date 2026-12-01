import type { Doc } from '../../../convex/_generated/dataModel'

export type ContainerItem = NonNullable<Doc<'articleSections'>['items']>[number]

export type PocketKind = ContainerItem['kind']

// Kinds the pocket can list today. Music and Images come after launch (RFC 009 phase 4).
export const POCKET_KINDS = [
  { kind: 'article', label: 'Articles', enabled: true },
  { kind: 'book', label: 'Books', enabled: true },
  { kind: 'music', label: 'Music', enabled: false },
  { kind: 'image', label: 'Images', enabled: false },
] as const satisfies readonly { kind: PocketKind; label: string; enabled: boolean }[]

export type PocketItem = ContainerItem & {
  title: string
  thumbnail: string | null
  href: string | null
  subtitle: string | null
  updatedAt: number
}

export const pocketItemKey = (item: Pick<ContainerItem, 'kind' | 'source' | 'refId'>) =>
  `${item.kind}:${item.source}:${item.refId}`
