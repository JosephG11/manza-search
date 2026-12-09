import { ConvexError, v } from 'convex/values'
import { mutation, query, type MutationCtx } from './_generated/server'
import type { Doc, Id } from './_generated/dataModel'
import { getAuthenticatedUser, getOptionalUser } from './_utils'
import { getTracks, isPublicAlbum } from './albums'

// "My music" (RFC 016): songs saved from album pop-ups, newest first. "D" saves one song, "DL"
// saves the whole album. Saved by reference: a song removed from its album, or an album that
// is unpublished or deleted, drops out of the list.

const MAX_SAVED = 500

async function getPublicAlbum(ctx: MutationCtx, albumId: Id<'albums'>) {
  const album = await ctx.db.get(albumId)
  if (!isPublicAlbum(album)) throw new ConvexError('Album not found')
  return album
}

async function findSaved(
  ctx: MutationCtx,
  userId: Id<'users'>,
  albumId: Id<'albums'>,
  trackKey: string,
) {
  return await ctx.db
    .query('savedTracks')
    .withIndex('by_user_album_track', (q) =>
      q.eq('userId', userId).eq('albumId', albumId).eq('trackKey', trackKey),
    )
    .first()
}

async function countSaved(ctx: MutationCtx, userId: Id<'users'>) {
  return (
    await ctx.db
      .query('savedTracks')
      .withIndex('by_user_savedAt', (q) => q.eq('userId', userId))
      .take(MAX_SAVED + 1)
  ).length
}

// Saved songs resolved against their album. Empty when signed out.
export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await getOptionalUser(ctx)
    if (!user) return []

    const saved = await ctx.db
      .query('savedTracks')
      .withIndex('by_user_savedAt', (q) => q.eq('userId', user._id))
      .order('desc')
      .take(MAX_SAVED)

    const albums = new Map<Id<'albums'>, { album: Doc<'albums'>; tracks: Doc<'albumTracks'>[] }>()
    for (const albumId of new Set(saved.map((entry) => entry.albumId))) {
      const album = await ctx.db.get(albumId)
      if (isPublicAlbum(album))
        albums.set(albumId, { album, tracks: await getTracks(ctx, albumId) })
    }

    return saved.flatMap((entry) => {
      const found = albums.get(entry.albumId)
      const track = found?.tracks.find((item) => item.key === entry.trackKey)
      if (!found || !track) return []

      return [
        {
          _id: entry._id,
          albumId: entry.albumId,
          albumTitle: found.album.title,
          artistName: found.album.artistName,
          cover: found.album.cover?.url ?? null,
          trackKey: track.key,
          title: track.title,
          url: track.audio?.url ?? null,
          duration: track.audio?.duration ?? null,
          savedAt: entry.savedAt,
        },
      ]
    })
  },
})

export const saveTrack = mutation({
  args: { albumId: v.id('albums'), trackKey: v.string() },
  handler: async (ctx, { albumId, trackKey }) => {
    const user = await getAuthenticatedUser(ctx)
    await getPublicAlbum(ctx, albumId)
    const tracks = await getTracks(ctx, albumId)
    if (!tracks.some((track) => track.key === trackKey)) throw new ConvexError('Song not found')

    if (await findSaved(ctx, user._id, albumId, trackKey)) return { added: 0 }
    if ((await countSaved(ctx, user._id)) >= MAX_SAVED) {
      throw new ConvexError(`My music holds up to ${MAX_SAVED} songs`)
    }

    await ctx.db.insert('savedTracks', { userId: user._id, albumId, trackKey, savedAt: Date.now() })
    return { added: 1 }
  },
})

// "DL": every song of the album, in album order (the first song ends up on top).
export const saveAlbum = mutation({
  args: { albumId: v.id('albums') },
  handler: async (ctx, { albumId }) => {
    const user = await getAuthenticatedUser(ctx)
    await getPublicAlbum(ctx, albumId)
    const tracks = await getTracks(ctx, albumId)
    let room = MAX_SAVED - (await countSaved(ctx, user._id))
    const now = Date.now()
    let added = 0

    // Reverse + decreasing timestamps keep album order in a newest-first list.
    for (const [index, track] of [...tracks].reverse().entries()) {
      if (room <= 0) break
      if (await findSaved(ctx, user._id, albumId, track.key)) continue
      await ctx.db.insert('savedTracks', {
        userId: user._id,
        albumId,
        trackKey: track.key,
        savedAt: now + index,
      })
      room -= 1
      added += 1
    }

    return { added, total: tracks.length }
  },
})

export const removeTrack = mutation({
  args: { savedId: v.id('savedTracks') },
  handler: async (ctx, { savedId }) => {
    const user = await getAuthenticatedUser(ctx)
    const saved = await ctx.db.get(savedId)
    if (!saved) return
    if (saved.userId !== user._id) throw new ConvexError('Unauthorized')
    await ctx.db.delete(savedId)
  },
})
