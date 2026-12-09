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
import {
  albumMetaValidator,
  albumTrackInputValidator,
  bookShopValidator,
  cloudinaryImageValidator,
  contentStatusValidator,
} from './validators'

// Music albums (RFC 016). Same rules as books (RFC 011): editors create, only the author and
// admins edit/delete, soft delete, draft/published (only published reach the pocket, the Sound
// page and "My music").

const MAX_TITLE_LENGTH = 160
const MAX_TEXT_LENGTH = 5000
const MAX_TRACKS = 100

type TrackInput = Infer<typeof albumTrackInputValidator>

const albumFields = {
  title: v.string(),
  artistName: v.string(),
  cover: v.optional(cloudinaryImageValidator),
  popupCover: v.optional(cloudinaryImageValidator),
  information: v.optional(v.string()),
  meta: v.optional(albumMetaValidator),
  shop: v.optional(bookShopValidator),
  status: contentStatusValidator,
  tracks: v.array(albumTrackInputValidator),
}

type AlbumInput = {
  title: string
  artistName: string
  information?: string
  meta?: Doc<'albums'>['meta']
  shop?: Doc<'albums'>['shop']
}

const trimTo = (value: string | undefined, max: number) => {
  const text = value?.trim()
  return text ? text.slice(0, max) : undefined
}

function cleanAlbum(input: AlbumInput) {
  const title = input.title.trim().replace(/\s+/g, ' ')
  if (!title) throw new ConvexError('Title is required')
  if (title.length > MAX_TITLE_LENGTH) throw new ConvexError('Title is too long')

  const artistName = input.artistName.trim().slice(0, 80)
  if (!artistName) throw new ConvexError('Artist is required')

  const shopName = trimTo(input.shop?.name, 80)
  const shopUrl = trimTo(input.shop?.url, 2048)
  if (shopUrl && !/^https?:\/\//i.test(shopUrl))
    throw new ConvexError('Shop link must start with https://')
  const price = input.shop?.price
  if (price !== undefined && (!Number.isFinite(price) || price < 0)) {
    throw new ConvexError('Invalid price')
  }

  const meta = input.meta && {
    publishedAt: trimTo(input.meta.publishedAt, 40),
    publisher: trimTo(input.meta.publisher, 120),
    language: trimTo(input.meta.language, 60),
    genre: input.meta.genre
      ?.map((genre) => genre.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 10),
    audience: trimTo(input.meta.audience, 80),
    producers: trimTo(input.meta.producers, 300),
    writers: trimTo(input.meta.writers, 300),
  }

  return {
    title,
    titleLower: title.toLowerCase(),
    artistName,
    information: trimTo(input.information, MAX_TEXT_LENGTH),
    meta,
    shop:
      shopName || shopUrl || price !== undefined
        ? { name: shopName ?? '', url: shopUrl, price }
        : undefined,
  }
}

function cleanTracks(tracks: TrackInput[]) {
  if (tracks.length > MAX_TRACKS)
    throw new ConvexError(`An album can have up to ${MAX_TRACKS} songs`)
  const keys = new Set<string>()

  return tracks.map((track, order) => {
    if (!track.key || track.key.length > 64 || keys.has(track.key))
      throw new ConvexError('Invalid song key')
    keys.add(track.key)

    const title = track.title.trim().replace(/\s+/g, ' ').slice(0, 160)
    if (!title) throw new ConvexError(`Song ${order + 1} needs a title`)
    if (track.audio && !/^https:\/\//i.test(track.audio.url))
      throw new ConvexError('Invalid audio file')

    return { key: track.key, order, title, audio: track.audio }
  })
}

export async function getTracks(ctx: QueryCtx, albumId: Id<'albums'>) {
  return await ctx.db
    .query('albumTracks')
    .withIndex('by_album_order', (q) => q.eq('albumId', albumId))
    .collect()
}

async function replaceTracks(
  ctx: MutationCtx,
  albumId: Id<'albums'>,
  tracks: ReturnType<typeof cleanTracks>,
) {
  const existing = await getTracks(ctx, albumId)
  await Promise.all(existing.map((track) => ctx.db.delete(track._id)))
  await Promise.all(tracks.map((track) => ctx.db.insert('albumTracks', { albumId, ...track })))
}

function toSummary(album: Doc<'albums'>) {
  return {
    _id: album._id,
    title: album.title,
    artistName: album.artistName,
    cover: album.cover ?? null,
    status: album.status,
    updatedAt: album.updatedAt,
  }
}

export const isPublicAlbum = (album: Doc<'albums'> | null): album is Doc<'albums'> =>
  !!album && album.status === 'published' && album.deletedAt === undefined

// Public shape of an album with its songs (pop-up, player).
async function withTracks(ctx: QueryCtx, album: Doc<'albums'>) {
  const tracks = await getTracks(ctx, album._id)
  return {
    _id: album._id,
    title: album.title,
    artistName: album.artistName,
    cover: album.cover ?? null,
    popupCover: album.popupCover ?? null,
    information: album.information ?? null,
    meta: album.meta ?? null,
    shop: album.shop ?? null,
    updatedAt: album.updatedAt,
    tracks: tracks.map((track) => ({
      key: track.key,
      title: track.title,
      url: track.audio?.url ?? null,
      duration: track.audio?.duration ?? null,
    })),
  }
}

// --- Queries ------------------------------------------------------------------------------

// Full album for Manza Studios (author/admin only). Null when not allowed.
export const getForEdit = query({
  args: { albumId: v.string() },
  handler: async (ctx, { albumId }) => {
    const id = ctx.db.normalizeId('albums', albumId)
    const user = await getOptionalUser(ctx)
    if (!id || !user) return null

    const album = await ctx.db.get(id)
    if (!album || album.deletedAt !== undefined || !canManageContent(user, album.authorId))
      return null

    return { ...album, tracks: await getTracks(ctx, album._id) }
  },
})

// Published albums with their songs (containers, album page). Keeps `ids` order.
export const getPublished = query({
  args: { ids: v.array(v.string()) },
  handler: async (ctx, { ids }) => {
    const albums = await Promise.all(
      ids.slice(0, 50).map(async (raw) => {
        const id = ctx.db.normalizeId('albums', raw)
        const album = id ? await ctx.db.get(id) : null
        return isPublicAlbum(album) ? await withTracks(ctx, album) : null
      }),
    )
    return albums.filter((album) => album !== null)
  },
})

export const getPublishedSummaries = query({
  args: { ids: v.array(v.string()) },
  handler: async (ctx, { ids }) => {
    const albums = await Promise.all(
      ids.slice(0, 100).map(async (raw) => {
        const id = ctx.db.normalizeId('albums', raw)
        return id ? await ctx.db.get(id) : null
      }),
    )
    return albums.filter(isPublicAlbum).map(toSummary)
  },
})

// Newest published albums with their songs (Sound page "Albums" shelf, /music).
export const listPublished = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit = 24 }) => {
    const albums = await ctx.db
      .query('albums')
      .withIndex('by_status_updated', (q) => q.eq('status', 'published').eq('deletedAt', undefined))
      .order('desc')
      .take(Math.min(Math.max(1, limit), 50))
    return await Promise.all(albums.map((album) => withTracks(ctx, album)))
  },
})

// Pocket "Music" tab: newest first, or title search.
export const searchPublished = query({
  args: { query: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, { query: text, limit = 30 }) => {
    const take = Math.min(Math.max(1, limit), 50)
    const term = text.trim()

    const albums = term
      ? await ctx.db
          .query('albums')
          .withSearchIndex('search_title', (q) =>
            q.search('title', term).eq('status', 'published').eq('deletedAt', undefined),
          )
          .take(take)
      : await ctx.db
          .query('albums')
          .withIndex('by_status_updated', (q) =>
            q.eq('status', 'published').eq('deletedAt', undefined),
          )
          .order('desc')
          .take(take)

    return albums.map(toSummary)
  },
})

// Albums the signed-in editor can manage (admins: all), drafts included.
export const listManageable = query({
  args: {},
  handler: async (ctx) => {
    const user = await getOptionalUser(ctx)
    if (!user || !isEditor(user)) return []

    const albums = isAdmin(user)
      ? await ctx.db.query('albums').order('desc').take(200)
      : await ctx.db
          .query('albums')
          .withIndex('by_author', (q) => q.eq('authorId', user._id))
          .order('desc')
          .take(200)

    return albums.filter((album) => album.deletedAt === undefined).map(toSummary)
  },
})

// --- Mutations ----------------------------------------------------------------------------

export const create = mutation({
  args: albumFields,
  handler: async (ctx, { tracks, status, cover, popupCover, ...input }) => {
    const user = await requireEditor(ctx)
    const now = Date.now()

    const albumId = await ctx.db.insert('albums', {
      ...cleanAlbum(input),
      cover,
      popupCover,
      authorId: user._id,
      status,
      updatedAt: now,
      publishedAt: status === 'published' ? now : undefined,
    })
    await replaceTracks(ctx, albumId, cleanTracks(tracks))

    return albumId
  },
})

export const update = mutation({
  args: { albumId: v.id('albums'), ...albumFields },
  handler: async (ctx, { albumId, tracks, status, cover, popupCover, ...input }) => {
    const user = await getAuthenticatedUser(ctx)
    const album = await ctx.db.get(albumId)
    if (!album || album.deletedAt !== undefined) throw new ConvexError('Album not found')
    if (!canManageContent(user, album.authorId)) {
      throw new ConvexError('Only the author or an admin can change this album')
    }

    const now = Date.now()
    await ctx.db.patch(albumId, {
      ...cleanAlbum(input),
      cover,
      popupCover,
      status,
      updatedAt: now,
      publishedAt: status === 'published' ? (album.publishedAt ?? now) : album.publishedAt,
    })
    await replaceTracks(ctx, albumId, cleanTracks(tracks))
  },
})

export const remove = mutation({
  args: { albumId: v.id('albums') },
  handler: async (ctx, { albumId }) => {
    const user = await getAuthenticatedUser(ctx)
    const album = await ctx.db.get(albumId)
    if (!album) throw new ConvexError('Album not found')
    if (!canManageContent(user, album.authorId)) {
      throw new ConvexError('Only the author or an admin can delete this album')
    }
    await ctx.db.patch(albumId, { deletedAt: Date.now() })
  },
})
