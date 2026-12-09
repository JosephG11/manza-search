import { ConvexError, v, type Infer } from 'convex/values'
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server'
import type { Doc, Id } from './_generated/dataModel'
import {
  canManageContent,
  getAuthenticatedUser,
  getOptionalUser,
  isAdmin,
  isEditor,
  requireAdmin,
  requireEditor,
} from './_utils'
import { sanitizeRichText } from './lib/richText'
import {
  articleSectionInputValidator,
  articleSidebarLinkValidator,
  cloudinaryImageValidator,
  contentStatusValidator,
} from './validators'

// Monza articles (RFC 008/009). Drafts are only visible to their author and admins; only
// published, non-deleted articles show up in /articles, the Scope A–Z, search and the pocket.

const MAX_TITLE_LENGTH = 160
const MAX_LABEL_LENGTH = 120
const MAX_SECTIONS = 60
const MAX_CONTAINER_ITEMS = 50
const MAX_SLUG_LENGTH = 120
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
// Static routes under /articles that a slug must never shadow.
const RESERVED_SLUGS = new Set(['new', 'wiki', 'edit', 'images'])

const IMAGES_PER_TYPE: Record<Doc<'articleSections'>['type'], number> = {
  text: 0,
  imageLeft: 1,
  imageRight: 1,
  imageDouble: 2,
  imageCenter: 1,
  container: 0,
}

type SectionInput = Infer<typeof articleSectionInputValidator>

export function titleLetter(title: string) {
  const first = title.trim().normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase()
  return /^[A-Z]$/.test(first) ? first : '#'
}

function cleanTitle(raw: string) {
  const title = raw.trim().replace(/\s+/g, ' ')
  if (!title) throw new ConvexError('Title is required')
  if (title.length > MAX_TITLE_LENGTH) throw new ConvexError('Title is too long')
  return title
}

function assertValidSlug(slug: string) {
  if (!SLUG_PATTERN.test(slug) || slug.length > MAX_SLUG_LENGTH) {
    throw new ConvexError('Invalid slug')
  }
  if (RESERVED_SLUGS.has(slug)) throw new ConvexError('This slug is reserved')
}

function cleanSections(sections: SectionInput[]) {
  if (sections.length > MAX_SECTIONS) throw new ConvexError('Too many sections')

  const keys = new Set<string>()

  return sections.map((section, order) => {
    if (!section.key || section.key.length > 64 || keys.has(section.key)) {
      throw new ConvexError('Invalid section key')
    }
    keys.add(section.key)

    const label = section.label.trim().replace(/\s+/g, ' ')
    if (label.length > MAX_LABEL_LENGTH) throw new ConvexError('Section label is too long')

    const isContainer = section.type === 'container'
    if (isContainer && !section.containerKind) throw new ConvexError('Container needs a type')
    const images = (section.images ?? []).slice(0, IMAGES_PER_TYPE[section.type])

    return {
      key: section.key,
      order,
      label,
      type: section.type,
      content: isContainer ? undefined : sanitizeRichText(section.content),
      images: images.length > 0 ? images : undefined,
      containerKind: isContainer ? section.containerKind : undefined,
      // One type per container (RFC 008): items of another kind are dropped.
      items: isContainer
        ? (section.items ?? [])
            .filter((item) => item.kind === section.containerKind)
            .slice(0, MAX_CONTAINER_ITEMS)
        : undefined,
    }
  })
}

const MAX_SIDEBAR_LINKS = 6
const MAX_AUTHORS = 30
const MAX_SOURCES = 30

// Sidebar shortcuts point to sections; drop the ones whose section is gone and use the
// section's current label.
function cleanSidebarLinks(
  links: Doc<'articles'>['sidebarLinks'],
  sections: { key: string; label: string }[],
) {
  const labels = new Map(sections.map((section) => [section.key, section.label]))
  const seen = new Set<string>()

  return links
    .filter((link) => {
      if (!labels.get(link.sectionKey) || seen.has(link.sectionKey)) return false
      seen.add(link.sectionKey)
      return true
    })
    .slice(0, MAX_SIDEBAR_LINKS)
    .map((link) => ({
      sectionKey: link.sectionKey,
      label: labels.get(link.sectionKey)!.slice(0, 24),
    }))
}

function cleanSourceUrl(raw: string) {
  const url = raw.trim()
  if (url.startsWith('/') && !url.startsWith('//') && url.length <= 512) return url
  try {
    const parsed = new URL(url)
    if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && url.length <= 2048) {
      return parsed.toString()
    }
  } catch {
    // fall through
  }
  throw new ConvexError('Enter a valid link (https://… or /articles/…)')
}

async function getLiveArticle(ctx: MutationCtx, articleId: Id<'articles'>) {
  const article = await ctx.db.get(articleId)
  if (!article || article.deletedAt !== undefined) throw new ConvexError('Article not found')
  return article
}

async function getSections(ctx: QueryCtx, articleId: Id<'articles'>) {
  return await ctx.db
    .query('articleSections')
    .withIndex('by_article_order', (q) => q.eq('articleId', articleId))
    .collect()
}

async function replaceSections(
  ctx: MutationCtx,
  articleId: Id<'articles'>,
  sections: ReturnType<typeof cleanSections>,
) {
  const existing = await getSections(ctx, articleId)
  await Promise.all(existing.map((section) => ctx.db.delete(section._id)))
  await Promise.all(
    sections.map((section) => ctx.db.insert('articleSections', { articleId, ...section })),
  )
}

async function getBySlugInternal(ctx: QueryCtx, slug: string) {
  return await ctx.db
    .query('articles')
    .withIndex('by_slug', (q) => q.eq('slug', slug))
    .unique()
}

async function getManageable(ctx: MutationCtx, articleId: Id<'articles'>) {
  const user = await getAuthenticatedUser(ctx)
  const article = await ctx.db.get(articleId)

  if (!article) throw new ConvexError('Article not found')
  if (!canManageContent(user, article.authorId)) {
    throw new ConvexError('Only the author or an admin can change this article')
  }

  return { user, article }
}

function toSummary(article: Doc<'articles'>) {
  return {
    _id: article._id,
    title: article.title,
    slug: article.slug,
    status: article.status,
    hero: article.hero ?? null,
    updatedAt: article.updatedAt,
    publishedAt: article.publishedAt ?? null,
  }
}

// --- Queries ------------------------------------------------------------------------------

// Role of the signed-in user. Never throws, so the UI can call it while signed out.
export const viewerRole = query({
  args: {},
  handler: async (ctx) => {
    const user = await getOptionalUser(ctx)
    if (!user) return { userId: null, isEditor: false, isAdmin: false }

    return { userId: user._id, isEditor: isEditor(user), isAdmin: isAdmin(user) }
  },
})

// Used by the slug resolver (Next server action) together with the Payload check.
export const isSlugTaken = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => (await getBySlugInternal(ctx, slug)) !== null,
})

// Full article for the public page. Drafts and deleted articles are only returned to the
// author and admins (`canEdit`), so they can preview them.
export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const article = await getBySlugInternal(ctx, slug)
    if (!article) return null

    const user = await getOptionalUser(ctx)
    const canEdit = !!user && canManageContent(user, article.authorId)
    const isPublic = article.status === 'published' && article.deletedAt === undefined

    if (!isPublic && !canEdit) return null

    return { ...article, sections: await getSections(ctx, article._id), canEdit }
  },
})

export const listPublished = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit = 24 }) => {
    const articles = await ctx.db
      .query('articles')
      .withIndex('by_status_updated', (q) => q.eq('status', 'published').eq('deletedAt', undefined))
      .order('desc')
      .take(Math.min(Math.max(1, limit), 100))

    return articles.map(toSummary)
  },
})

const RECENT_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000

// "Recently added" on /articles: published in the last 30 days, newest first. After 30 days an
// article only shows under its letter.
export const listRecent = query({
  args: {},
  handler: async (ctx) => {
    const since = Date.now() - RECENT_DAYS * DAY_MS
    const articles = await ctx.db
      .query('articles')
      .withIndex('by_status_published', (q) =>
        q.eq('status', 'published').eq('deletedAt', undefined).gte('publishedAt', since),
      )
      .order('desc')
      .take(100)

    return articles.map(toSummary)
  },
})

// Published articles whose title starts with `letter`, alphabetically (Scope A–Z).
export const listByLetter = query({
  args: { letter: v.string() },
  handler: async (ctx, { letter }) => {
    const articles = await ctx.db
      .query('articles')
      .withIndex('by_status_letter', (q) =>
        q.eq('status', 'published').eq('deletedAt', undefined).eq('letter', letter.toUpperCase()),
      )
      .take(200)

    return articles.map(toSummary)
  },
})

// Title search over published articles (pocket and site search).
export const searchPublished = query({
  args: { query: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, { query: text, limit = 10 }) => {
    const term = text.trim()
    if (!term) return []

    const articles = await ctx.db
      .query('articles')
      .withSearchIndex('search_title', (q) =>
        q.search('title', term).eq('status', 'published').eq('deletedAt', undefined),
      )
      .take(Math.min(Math.max(1, limit), 50))

    return articles.map(toSummary)
  },
})

// Articles the signed-in user can manage (own drafts and published). Admins see everything.
export const listManageable = query({
  args: {},
  handler: async (ctx) => {
    const user = await getOptionalUser(ctx)
    if (!user || !isEditor(user)) return []

    const articles = isAdmin(user)
      ? await ctx.db.query('articles').order('desc').take(200)
      : await ctx.db
          .query('articles')
          .withIndex('by_author', (q) => q.eq('authorId', user._id))
          .order('desc')
          .take(200)

    return articles
      .filter((article) => article.deletedAt === undefined)
      .map((article) => ({ ...toSummary(article), mine: article.authorId === user._id }))
  },
})

// --- Mutations ----------------------------------------------------------------------------

export const create = mutation({
  args: {
    title: v.string(),
    slug: v.string(),
    status: contentStatusValidator,
    hero: v.optional(cloudinaryImageValidator),
    sections: v.array(articleSectionInputValidator),
    sidebarLinks: v.optional(v.array(articleSidebarLinkValidator)),
  },
  handler: async (ctx, args) => {
    const user = await requireEditor(ctx)
    const title = cleanTitle(args.title)

    assertValidSlug(args.slug)
    if (await getBySlugInternal(ctx, args.slug)) {
      throw new ConvexError('An article with this slug already exists')
    }

    const sections = cleanSections(args.sections)
    const now = Date.now()

    const articleId = await ctx.db.insert('articles', {
      title,
      titleLower: title.toLowerCase(),
      letter: titleLetter(title),
      slug: args.slug,
      authorId: user._id,
      status: args.status,
      hero: args.hero,
      authors: [{ name: user.username, userId: user._id }],
      sources: [],
      sidebarLinks: cleanSidebarLinks(args.sidebarLinks ?? [], sections),
      updatedAt: now,
      publishedAt: args.status === 'published' ? now : undefined,
    })

    await replaceSections(ctx, articleId, sections)

    return { articleId, slug: args.slug }
  },
})

// Saves the whole article (title, hero, status and every section). Last write wins (v1).
export const update = mutation({
  args: {
    articleId: v.id('articles'),
    title: v.string(),
    status: contentStatusValidator,
    hero: v.optional(cloudinaryImageValidator),
    sections: v.array(articleSectionInputValidator),
    sidebarLinks: v.optional(v.array(articleSidebarLinkValidator)),
  },
  handler: async (ctx, args) => {
    const { article } = await getManageable(ctx, args.articleId)
    if (article.deletedAt !== undefined) throw new ConvexError('Article was deleted')

    const title = cleanTitle(args.title)
    const sections = cleanSections(args.sections)
    const now = Date.now()

    await ctx.db.patch(article._id, {
      title,
      titleLower: title.toLowerCase(),
      letter: titleLetter(title),
      status: args.status,
      hero: args.hero,
      sidebarLinks: cleanSidebarLinks(args.sidebarLinks ?? article.sidebarLinks, sections),
      updatedAt: now,
      publishedAt: args.status === 'published' ? (article.publishedAt ?? now) : article.publishedAt,
    })

    await replaceSections(ctx, article._id, sections)

    return { articleId: article._id, slug: article.slug }
  },
})

// Soft delete: the article disappears from every list and its page, but can be restored.
export const remove = mutation({
  args: { articleId: v.id('articles') },
  handler: async (ctx, { articleId }) => {
    const { article } = await getManageable(ctx, articleId)
    await ctx.db.patch(article._id, { deletedAt: Date.now() })
  },
})

export const restore = mutation({
  args: { articleId: v.id('articles') },
  handler: async (ctx, { articleId }) => {
    const { article } = await getManageable(ctx, articleId)
    await ctx.db.patch(article._id, { deletedAt: undefined, updatedAt: Date.now() })
  },
})

// --- Sidebar: Authors and OVS (RFC 009 phase 2) -------------------------------------------

// Any editor can credit themselves on an article they contributed to.
export const addAuthorCredit = mutation({
  args: { articleId: v.id('articles'), role: v.optional(v.string()) },
  handler: async (ctx, { articleId, role }) => {
    const user = await requireEditor(ctx)
    const article = await getLiveArticle(ctx, articleId)

    if (article.authors.some((author) => author.userId === user._id)) {
      throw new ConvexError('You are already credited on this article')
    }
    if (article.authors.length >= MAX_AUTHORS) throw new ConvexError('Too many authors')

    const cleanRole = role?.trim().slice(0, 40) || undefined
    await ctx.db.patch(article._id, {
      authors: [...article.authors, { name: user.username, role: cleanRole, userId: user._id }],
    })
  },
})

// Editors remove their own credit; admins remove anyone's.
export const removeAuthorCredit = mutation({
  args: { articleId: v.id('articles'), index: v.number() },
  handler: async (ctx, { articleId, index }) => {
    const user = await requireEditor(ctx)
    const article = await getLiveArticle(ctx, articleId)
    const author = article.authors[index]

    if (!author) throw new ConvexError('Author not found')
    if (author.userId !== user._id && !isAdmin(user)) {
      throw new ConvexError('Only admins can remove other authors')
    }

    await ctx.db.patch(article._id, {
      authors: article.authors.filter((_, position) => position !== index),
    })
  },
})

export const addSource = mutation({
  args: { articleId: v.id('articles'), name: v.string(), url: v.string() },
  handler: async (ctx, { articleId, name, url }) => {
    await requireAdmin(ctx)
    const article = await getLiveArticle(ctx, articleId)
    const cleanUrl = cleanSourceUrl(url)

    if (article.sources.length >= MAX_SOURCES) throw new ConvexError('Too many sources')
    if (article.sources.some((source) => source.url === cleanUrl)) {
      throw new ConvexError('This source is already listed')
    }

    const cleanName = name.trim().slice(0, 80) || cleanUrl
    await ctx.db.patch(article._id, {
      sources: [...article.sources, { name: cleanName, url: cleanUrl }],
    })
  },
})

export const removeSource = mutation({
  args: { articleId: v.id('articles'), index: v.number() },
  handler: async (ctx, { articleId, index }) => {
    await requireAdmin(ctx)
    const article = await getLiveArticle(ctx, articleId)

    await ctx.db.patch(article._id, {
      sources: article.sources.filter((_, position) => position !== index),
    })
  },
})

// Published summaries for container references (pocket). Unknown, draft or deleted ids are
// skipped, so a removed article simply disappears from every container (soft delete).
export const getPublishedSummaries = query({
  args: { ids: v.array(v.string()) },
  handler: async (ctx, { ids }) => {
    const articles = await Promise.all(
      ids.slice(0, 100).map(async (raw) => {
        const id = ctx.db.normalizeId('articles', raw)
        return id ? await ctx.db.get(id) : null
      }),
    )

    return articles
      .filter(
        (article): article is Doc<'articles'> =>
          !!article && article.status === 'published' && article.deletedAt === undefined,
      )
      .map(toSummary)
  },
})
