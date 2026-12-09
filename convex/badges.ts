import { ConvexError, v } from 'convex/values'
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server'
import type { Doc, Id } from './_generated/dataModel'
import { requireEditor } from './_utils'
import { badgeItemInputValidator, indexSectionValidator } from './validators'

// Badges: boxes on the section pages (IMG, LIT, Sound, Art, Travel, H&W) holding link tiles
// that look like app icons. Anyone can see them; editors create, rename, reorder and delete
// them, the same team that creates articles (RFC 008). Tiles keep a copy of title, cover and
// link, so a badge can mix Manza content and outside links.

const MAX_BADGES_PER_SECTION = 60
const MAX_ITEMS_PER_BADGE = 200
const MAX_TITLE_LENGTH = 60
const MAX_ITEM_TITLE_LENGTH = 80

function cleanTitle(raw: string, max: number) {
  const title = raw.trim().replace(/\s+/g, ' ')
  if (!title) throw new ConvexError('Title is required')
  if (title.length > max) throw new ConvexError('Title is too long')
  return title
}

// Same rule as article sources: a path on this site or an http(s) URL.
export function cleanHref(raw: string) {
  const href = raw.trim()
  if (href.startsWith('/') && !href.startsWith('//') && href.length <= 512) return href
  try {
    const url = new URL(href)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && href.length <= 2048) {
      return url.toString()
    }
  } catch {
    // fall through
  }
  throw new ConvexError('Enter a valid link (https://… or /articles/…)')
}

function cleanCoverUrl(raw: string | undefined) {
  const url = raw?.trim()
  if (!url) return undefined
  const isPath = url.startsWith('/') && !url.startsWith('//')
  if ((!isPath && !/^https:\/\//i.test(url)) || url.length > 2048) {
    throw new ConvexError('Invalid cover image')
  }
  return url
}

async function getItems(ctx: QueryCtx, badgeId: Id<'badges'>) {
  return await ctx.db
    .query('badgeItems')
    .withIndex('by_badge_order', (q) => q.eq('badgeId', badgeId))
    .collect()
}

async function getSectionBadges(ctx: QueryCtx, section: Doc<'badges'>['section']) {
  return await ctx.db
    .query('badges')
    .withIndex('by_section_order', (q) => q.eq('section', section))
    .collect()
}

async function getBadge(ctx: MutationCtx, badgeId: Id<'badges'>) {
  const badge = await ctx.db.get(badgeId)
  if (!badge) throw new ConvexError('Badge not found')
  return badge
}

// The entry at `id` and its neighbour in `direction`, to swap their `order`. Null at the edges.
function neighbours<T extends { _id: string; order: number }>(
  list: T[],
  id: string,
  direction: -1 | 1,
) {
  const index = list.findIndex((entry) => entry._id === id)
  const current = list[index]
  const other = list[index + direction]
  return current && other ? ([current, other] as const) : null
}

// --- Queries ------------------------------------------------------------------------------

export const listBySection = query({
  args: { section: indexSectionValidator },
  handler: async (ctx, { section }) => {
    const badges = await getSectionBadges(ctx, section)

    return await Promise.all(
      badges.map(async (badge) => ({
        _id: badge._id,
        title: badge.title,
        items: (await getItems(ctx, badge._id)).map((item) => ({
          _id: item._id,
          title: item.title,
          href: item.href,
          coverUrl: item.coverUrl ?? null,
          coverPublicId: item.coverPublicId ?? null,
        })),
      })),
    )
  },
})

// --- Mutations ----------------------------------------------------------------------------

export const create = mutation({
  args: { section: indexSectionValidator, title: v.string() },
  handler: async (ctx, { section, title }) => {
    const user = await requireEditor(ctx)
    const badges = await getSectionBadges(ctx, section)
    if (badges.length >= MAX_BADGES_PER_SECTION) throw new ConvexError('Too many badges here')

    const now = Date.now()
    return await ctx.db.insert('badges', {
      section,
      title: cleanTitle(title, MAX_TITLE_LENGTH),
      order: (badges.at(-1)?.order ?? 0) + 1,
      createdBy: user._id,
      updatedAt: now,
    })
  },
})

export const rename = mutation({
  args: { badgeId: v.id('badges'), title: v.string() },
  handler: async (ctx, { badgeId, title }) => {
    await requireEditor(ctx)
    await getBadge(ctx, badgeId)
    await ctx.db.patch(badgeId, {
      title: cleanTitle(title, MAX_TITLE_LENGTH),
      updatedAt: Date.now(),
    })
  },
})

export const move = mutation({
  args: { badgeId: v.id('badges'), direction: v.union(v.literal(-1), v.literal(1)) },
  handler: async (ctx, { badgeId, direction }) => {
    await requireEditor(ctx)
    const badge = await getBadge(ctx, badgeId)
    const pair = neighbours(await getSectionBadges(ctx, badge.section), badgeId, direction)
    if (!pair) return
    await ctx.db.patch(pair[0]._id, { order: pair[1].order })
    await ctx.db.patch(pair[1]._id, { order: pair[0].order })
  },
})

export const remove = mutation({
  args: { badgeId: v.id('badges') },
  handler: async (ctx, { badgeId }) => {
    await requireEditor(ctx)
    await getBadge(ctx, badgeId)
    const items = await getItems(ctx, badgeId)
    await Promise.all(items.map((item) => ctx.db.delete(item._id)))
    await ctx.db.delete(badgeId)
  },
})

export const addItem = mutation({
  args: { badgeId: v.id('badges'), item: badgeItemInputValidator },
  handler: async (ctx, { badgeId, item }) => {
    const user = await requireEditor(ctx)
    await getBadge(ctx, badgeId)
    const items = await getItems(ctx, badgeId)
    if (items.length >= MAX_ITEMS_PER_BADGE) throw new ConvexError('This badge is full')

    const href = cleanHref(item.href)
    if (items.some((existing) => existing.href === href)) {
      throw new ConvexError('This link is already in the badge')
    }

    const itemId = await ctx.db.insert('badgeItems', {
      badgeId,
      title: cleanTitle(item.title, MAX_ITEM_TITLE_LENGTH),
      href,
      coverUrl: cleanCoverUrl(item.coverUrl),
      coverPublicId: item.coverPublicId?.trim().slice(0, 256) || undefined,
      order: (items.at(-1)?.order ?? 0) + 1,
      createdBy: user._id,
    })
    await ctx.db.patch(badgeId, { updatedAt: Date.now() })
    return itemId
  },
})

export const moveItem = mutation({
  args: { itemId: v.id('badgeItems'), direction: v.union(v.literal(-1), v.literal(1)) },
  handler: async (ctx, { itemId, direction }) => {
    await requireEditor(ctx)
    const item = await ctx.db.get(itemId)
    if (!item) throw new ConvexError('Item not found')
    const pair = neighbours(await getItems(ctx, item.badgeId), itemId, direction)
    if (!pair) return
    await ctx.db.patch(pair[0]._id, { order: pair[1].order })
    await ctx.db.patch(pair[1]._id, { order: pair[0].order })
  },
})

export const removeItem = mutation({
  args: { itemId: v.id('badgeItems') },
  handler: async (ctx, { itemId }) => {
    await requireEditor(ctx)
    const item = await ctx.db.get(itemId)
    if (!item) return
    await ctx.db.delete(itemId)
  },
})
