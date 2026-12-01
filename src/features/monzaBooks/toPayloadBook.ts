import type { Book, BookMedia, Chapter } from '@/payload-types'
import type { Doc } from '../../../convex/_generated/dataModel'
import type { CloudinaryImage } from '../monzaArticles/types'

export type MonzaBookWithPages = Doc<'books'> & { pages: Doc<'bookPages'>[] }

// Pages written before the first chapter title still need a chapter: the reader's page
// selector only lists pages that belong to a titled chapter.
const DEFAULT_CHAPTER_TITLE = 'Pages'

function toBookMedia(image: CloudinaryImage | undefined, alt: string): BookMedia | null {
  if (!image) return null
  const now = new Date(0).toISOString()

  return {
    id: image.publicId,
    alt: image.alt ?? alt,
    cloudinary: {
      public_id: image.publicId,
      secure_url: image.url,
      resource_type: 'image',
    },
    url: image.url,
    mimeType: 'image/jpeg',
    filename: image.alt ?? alt,
    width: image.width ?? null,
    height: image.height ?? null,
    updatedAt: now,
    createdAt: now,
  } as BookMedia
}

type ChapterPage = NonNullable<Chapter['content']>[number]

// Convex book → Payload `Book` shape, so the existing reader (BookReader, page select, PDF
// download) and BookCard render Monza Studios books unchanged (RFC 011).
export function toPayloadBook(book: MonzaBookWithPages): Book {
  const created = new Date(book._creationTime).toISOString()
  const updated = new Date(book.updatedAt).toISOString()
  const chapters: Chapter[] = []

  for (const page of book.pages) {
    if (page.chapterTitle || chapters.length === 0) {
      chapters.push({
        id: `${book._id}-chapter-${chapters.length}`,
        title: page.chapterTitle || DEFAULT_CHAPTER_TITLE,
        author: book.authorId,
        content: [],
        updatedAt: updated,
        createdAt: created,
      })
    }

    const blocks: ChapterPage[] = []
    const image = toBookMedia(page.image, page.caption ?? book.title)

    // A page with both image and text shows the image first, then the text (one reader page).
    if (image && !page.content) {
      blocks.push({ id: page.key, blockType: 'imagePage', image, caption: page.caption ?? null })
    } else {
      blocks.push({
        id: page.key,
        blockType: 'textPage',
        body: withLeadingImage(page.content, page.image, page.caption) as ChapterPageBody,
      })
    }

    chapters.at(-1)!.content!.push(...blocks)
  }

  return {
    id: book._id,
    title: book.title,
    content: {
      authorName: book.authorName,
      authorImage: toBookMedia(book.authorImage, book.authorName),
      summary: book.summary ?? null,
      information: book.information ?? null,
      cover: toBookMedia(book.cover, book.title),
      chapters,
    },
    meta: {
      shop: book.shop
        ? {
            name: book.shop.name || null,
            enableLink: !!book.shop.url,
            link: book.shop.url ? { type: 'custom', url: book.shop.url, newTab: true } : undefined,
          }
        : undefined,
      price: book.shop?.price ?? null,
    },
    publishedAt: book.publishedAt ? new Date(book.publishedAt).toISOString() : null,
    updatedAt: updated,
    createdAt: created,
    _status: book.status,
  }
}

type ChapterPageBody = Extract<ChapterPage, { blockType: 'textPage' }>['body']

// Payload's RichText renders an `upload` node with a populated media `value`.
function withLeadingImage(
  content: unknown,
  image: CloudinaryImage | undefined,
  caption: string | undefined,
): unknown {
  const state = (content as { root?: { children?: unknown[] } } | undefined) ?? {
    root: { type: 'root', direction: 'ltr', format: '', indent: 0, version: 1, children: [] },
  }
  if (!image) return state

  const figure = {
    type: 'paragraph',
    direction: 'ltr',
    format: 'center',
    indent: 0,
    version: 1,
    textFormat: 0,
    textStyle: '',
    children: caption
      ? [
          {
            type: 'text',
            text: caption,
            format: 2,
            detail: 0,
            mode: 'normal',
            style: '',
            version: 1,
          },
        ]
      : [],
  }
  const imageNode = {
    type: 'upload',
    version: 3,
    format: '',
    id: image.publicId,
    fields: null,
    relationTo: 'book-media',
    value: toBookMedia(image, caption ?? ''),
  }

  return {
    ...state,
    root: { ...state.root, children: [imageNode, figure, ...(state.root?.children ?? [])] },
  }
}
