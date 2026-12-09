import type { FunctionReturnType } from 'convex/server'
import type { api } from '../../../convex/_generated/api'

export type PublicAlbum = FunctionReturnType<typeof api.albums.getPublished>[number]
export type AlbumTrack = PublicAlbum['tracks'][number]
export type SavedTrack = FunctionReturnType<typeof api.myMusic.list>[number]

// What the player needs to play a song, wherever it came from (album pop-up or My music).
export type PlayerTrack = {
  id: string // `${albumId}:${trackKey}`
  albumId: string
  trackKey: string
  title: string
  albumTitle: string
  artistName: string
  cover: string | null
  url: string
  duration: number | null
}

export const playerTrackId = (albumId: string, trackKey: string) => `${albumId}:${trackKey}`

export function albumToPlayerTracks(album: PublicAlbum): PlayerTrack[] {
  return album.tracks.flatMap((track) =>
    track.url
      ? [
          {
            id: playerTrackId(album._id, track.key),
            albumId: album._id,
            trackKey: track.key,
            title: track.title,
            albumTitle: album.title,
            artistName: album.artistName,
            cover: album.cover?.url ?? null,
            url: track.url,
            duration: track.duration,
          },
        ]
      : [],
  )
}

export function savedToPlayerTracks(saved: SavedTrack[]): PlayerTrack[] {
  return saved.flatMap((track) =>
    track.url
      ? [
          {
            id: playerTrackId(track.albumId, track.trackKey),
            albumId: track.albumId,
            trackKey: track.trackKey,
            title: track.title,
            albumTitle: track.albumTitle,
            artistName: track.artistName,
            cover: track.cover,
            url: track.url,
            duration: track.duration,
          },
        ]
      : [],
  )
}

export function formatDuration(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(seconds)) return '--:--'
  const total = Math.max(0, Math.round(seconds))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}
