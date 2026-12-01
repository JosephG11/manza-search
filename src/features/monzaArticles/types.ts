import type { Doc } from '../../../convex/_generated/dataModel'
import type { RichTextState } from '../../../convex/lib/richText'

export type CloudinaryImage = NonNullable<Doc<'articles'>['hero']>

export type ArticleSectionType = Doc<'articleSections'>['type']

// Section types the editor offers in phase 1 (`container` comes with the pocket, phase 3).
export type EditableSectionType = Exclude<ArticleSectionType, 'container'>

export type ArticleSectionData = {
  key: string
  label: string
  type: ArticleSectionType
  content?: RichTextState
  images?: CloudinaryImage[]
  containerKind?: Doc<'articleSections'>['containerKind']
  items?: Doc<'articleSections'>['items']
}

export type ArticleSource = Doc<'articles'>['sources'][number]
export type ArticleAuthor = Doc<'articles'>['authors'][number]

export const SECTION_TYPES: {
  type: EditableSectionType
  label: string
  description: string
  images: number
}[] = [
  { type: 'text', label: 'Text', description: 'Label and text with links', images: 0 },
  {
    type: 'imageLeft',
    label: 'Image left',
    description: 'Image on the left, text on the right',
    images: 1,
  },
  {
    type: 'imageRight',
    label: 'Image right',
    description: 'Text on the left, image on the right',
    images: 1,
  },
  {
    type: 'imageDouble',
    label: 'Two images',
    description: 'Two images with text in the middle',
    images: 2,
  },
  { type: 'imageCenter', label: 'Big image', description: 'One big centered image', images: 1 },
]

export function imagesForType(type: ArticleSectionType) {
  return SECTION_TYPES.find((option) => option.type === type)?.images ?? 0
}

export const sectionAnchorId = (key: string) => `section-${key}`
