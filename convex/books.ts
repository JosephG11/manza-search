import { ConvexError, v, type Infer } from 'convex/values'
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server'
import type { Doc, Id } from './_generated/dataModel'
import {
  canManageContent,
  getAuthenticatedUser,
  getOptionalUser,
  isAdmin,
  isEditor,
  requireEditor,
} from './_utils'
import { sanitizeRichText } from './lib/richText'
import {
  bookMetaValidator,
  bookPageInputValidator,
  bookShopValidator,
  cloudinaryImageValidator,
  contentStatusValidator,
} from './validators'

// Monza books (RFC 011). Same rules as articles (RFC 008): editors create, only the author
// and admins edit/delete, soft delete, draft/published (only published reach the pocket).

const MAX_TITLE_LENGTH = 160
const MAX_TEXT_LENGTH = 5000
const MAX_PAGES = 300

type PageInput = Infer<typeof bookPageInputValidator>

const bookFields = {
  title: v.string(),
  authorName: v.string(),
  authorImage: v.optional(cloudinaryImageValidator),
  summary: v.optional(v.string()),
  information: v.optional(v.string()),
  meta: v.optional(bookMetaValidator),
  cover: v.optional(cloudinaryImageValidator),
  shop: v.optional(bookShopValidator),
  status: contentStatusValidator,
  pages: v.array(bookPageInputValidator),
}

type BookInput = {
  title: string
  authorName: string
  summary?: string
  information?: string
  meta?: Doc<'books'>['meta']
  shop?: Doc<'books'>['shop']
}

const trimTo = (value: string | undefined, max: number) => {
  const text = value?.trim()
  return text ? text.slice(0, max) : undefined
}

function cleanBook(input: BookInput) {
  const title = input.title.trim().replace(/\s+/g, ' ')
  if (!title) throw new ConvexError('Title is required')
  if (title.length > MAX_TITLE_LENGTH) throw new ConvexError('Title is too long')

  const authorName = input.authorName.trim().slice(0, 80)
  if (!authorName) throw new ConvexError('Author is required')

  const shopName = trimTo(input.shop?.name, 80)
  const shopUrl = trimTo(input.shop?.url, 2048)
  if (shopUrl && !/^https?:\/\//i.test(shopUrl))
    throw new ConvexError('Shop link must start with https://')
  const price = input.shop?.price
  if (price !== undefined && (!Number.isFinite(price) || price < 0)) {
    throw new ConvexError('Invalid price')
  }

  const meta = input.meta && {
    pages: input.meta.pages && input.meta.pages > 0 ? Math.floor(input.meta.pages) : undefined,
    publishedAt: trimTo(input.meta.publishedAt, 40),
    publisher: trimTo(input.meta.publisher, 120),
    language: trimTo(input.meta.language, 60),
    genre: input.meta.genre
      ?.map((genre) => genre.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 10),
    audience: trimTo(input.meta.audience, 80),
  }

  return {
    title,
    titleLower: title.toLowerCase(),
    authorName,
    summary: trimTo(input.summary, MAX_TEXT_LENGTH),
    information: trimTo(input.information, MAX_TEXT_LENGTH),
    meta,
    shop:
      shopName || shopUrl || price !== undefined
        ? { name: shopName ?? '', url: shopUrl, price }
        : undefined,
  }
}

function cleanPages(pages: PageInput[]) {
  if (pages.length > MAX_PAGES) throw new ConvexError(`A book can have up to ${MAX_PAGES} pages`)
  const keys = new Set<string>()

  return pages.map((page, order) => {
    if (!page.key || page.key.length > 64 || keys.has(page.key))
      throw new ConvexError('Invalid page key')
    keys.add(page.key)

    return {
      key: page.key,
      order,
      chapterTitle: trimTo(page.chapterTitle, 120),
      content: page.content === undefined ? undefined : sanitizeRichText(page.content),
      image: page.image,
      caption: trimTo(page.caption, 200),
    }
  })
}

async function getPages(ctx: QueryCtx, bookId: Id<'books'>) {
  return await ctx.db
    .query('bookPages')
    .withIndex('by_book_order', (q) => q.eq('bookId', bookId))
    .collect()
}

async function replacePages(
  ctx: MutationCtx,
  bookId: Id<'books'>,
  pages: ReturnType<typeof cleanPages>,
) {
  const existing = await getPages(ctx, bookId)
  await Promise.all(existing.map((page) => ctx.db.delete(page._id)))
  await Promise.all(pages.map((page) => ctx.db.insert('bookPages', { bookId, ...page })))
}

function toSummary(book: Doc<'books'>) {
  return {
    _id: book._id,
    title: book.title,
    authorName: book.authorName,
    cover: book.cover ?? null,
    status: book.status,
    updatedAt: book.updatedAt,
  }
}

const isPublic = (book: Doc<'books'>) => book.status === 'published' && book.deletedAt === undefined

// --- Queries ------------------------------------------------------------------------------

// Full book for Monza Studios (author/admin only). Null when not allowed.
export const getForEdit = query({
  args: { bookId: v.string() },
  handler: async (ctx, { bookId }) => {
    const id = ctx.db.normalizeId('books', bookId)
    const user = await getOptionalUser(ctx)
    if (!id || !user) return null

    const book = await ctx.db.get(id)
    if (!book || book.deletedAt !== undefined || !canManageContent(user, book.authorId)) return null

    return { ...book, pages: await getPages(ctx, book._id) }
  },
})

// Published books with their pages, for containers (BookCard + reader). Keeps `ids` order.
export const getPublished = query({
  args: { ids: v.array(v.string()) },
  handler: async (ctx, { ids }) => {
    const books = await Promise.all(
      ids.slice(0, 50).map(async (raw) => {
        const id = ctx.db.normalizeId('books', raw)
        const book = id ? await ctx.db.get(id) : null
        return book && isPublic(book) ? { ...book, pages: await getPages(ctx, book._id) } : null
      }),
    )
    return books.filter((book) => book !== null)
  },
})

export const getPublishedSummaries = query({
  args: { ids: v.array(v.string()) },
  handler: async (ctx, { ids }) => {
    const books = await Promise.all(
      ids.slice(0, 100).map(async (raw) => {
        const id = ctx.db.normalizeId('books', raw)
        return id ? await ctx.db.get(id) : null
      }),
    )
    return books.filter((book): book is Doc<'books'> => !!book && isPublic(book)).map(toSummary)
  },
})

// Pocket "Books" tab: newest first, or title search.
export const searchPublished = query({
  args: { query: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, { query: text, limit = 30 }) => {
    const take = Math.min(Math.max(1, limit), 50)
    const term = text.trim()

    const books = term
      ? await ctx.db
          .query('books')
          .withSearchIndex('search_title', (q) =>
            q.search('title', term).eq('status', 'published').eq('deletedAt', undefined),
          )
          .take(take)
      : await ctx.db
          .query('books')
          .withIndex('by_status_updated', (q) =>
            q.eq('status', 'published').eq('deletedAt', undefined),
          )
          .order('desc')
          .take(take)

    return books.map(toSummary)
  },
})

// Books the signed-in editor can manage (admins: all), drafts included.
export const listManageable = query({
  args: {},
  handler: async (ctx) => {
    const user = await getOptionalUser(ctx)
    if (!user || !isEditor(user)) return []

    const books = isAdmin(user)
      ? await ctx.db.query('books').order('desc').take(200)
      : await ctx.db
          .query('books')
          .withIndex('by_author', (q) => q.eq('authorId', user._id))
          .order('desc')
          .take(200)

    return books.filter((book) => book.deletedAt === undefined).map(toSummary)
  },
})

// --- Mutations ----------------------------------------------------------------------------

export const create = mutation({
  args: bookFields,
  handler: async (ctx, { pages, status, cover, authorImage, ...input }) => {
    const user = await requireEditor(ctx)
    const now = Date.now()

    const bookId = await ctx.db.insert('books', {
      ...cleanBook(input),
      authorImage,
      cover,
      authorId: user._id,
      status,
      updatedAt: now,
      publishedAt: status === 'published' ? now : undefined,
    })
    await replacePages(ctx, bookId, cleanPages(pages))

    return bookId
  },
})

export const update = mutation({
  args: { bookId: v.id('books'), ...bookFields },
  handler: async (ctx, { bookId, pages, status, cover, authorImage, ...input }) => {
    const user = await getAuthenticatedUser(ctx)
    const book = await ctx.db.get(bookId)
    if (!book || book.deletedAt !== undefined) throw new ConvexError('Book not found')
    if (!canManageContent(user, book.authorId)) {
      throw new ConvexError('Only the author or an admin can change this book')
    }

    const now = Date.now()
    await ctx.db.patch(bookId, {
      ...cleanBook(input),
      authorImage,
      cover,
      status,
      updatedAt: now,
      publishedAt: status === 'published' ? (book.publishedAt ?? now) : book.publishedAt,
    })
    await replacePages(ctx, bookId, cleanPages(pages))
  },
})

export const remove = mutation({
  args: { bookId: v.id('books') },
  handler: async (ctx, { bookId }) => {
    const user = await getAuthenticatedUser(ctx)
    const book = await ctx.db.get(bookId)
    if (!book) throw new ConvexError('Book not found')
    if (!canManageContent(user, book.authorId)) {
      throw new ConvexError('Only the author or an admin can delete this book')
    }
    await ctx.db.patch(bookId, { deletedAt: Date.now() })
  },
})
