'use client'

import { useState } from 'react'
import { useConvexAuth, useQuery } from 'convex/react'
import { Check, Pause, Play } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/features/indexBrowser/errors'
import { useRequireSignIn } from '@/features/indexBrowser/hooks'
import { ImagePlaceholder } from '@/features/shared/components/ImagePlaceholder'
import { useMutationState } from '@/hooks/useMutationState'
import { useCurrentTrack, useMusicPlayerActions, useMusicPlaying } from '@/stores/musicPlayerStore'
import { cn } from '@/utilities/ui'
import { api } from '../../../../convex/_generated/api'
import type { Id } from '../../../../convex/_generated/dataModel'
import { albumToPlayerTracks, formatDuration, playerTrackId, type PublicAlbum } from '../types'

const pill =
  'inline-flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-white bg-black px-2 text-xs text-white hover:text-secondary-blue disabled:pointer-events-none disabled:opacity-40'

const albumUrl = (albumId: string) =>
  typeof window === 'undefined' ? `/music/${albumId}` : `${window.location.origin}/music/${albumId}`

// "RI" (readers information): everything about the album, also future AI context.
function ReadersInformation({ album }: { album: PublicAlbum }) {
  const meta = album.meta
  const rows: [string, string | undefined][] = [
    ['Artist', album.artistName],
    ['Released', meta?.publishedAt],
    ['Publisher', meta?.publisher],
    ['Producers', meta?.producers],
    ['Writers', meta?.writers],
    ['Language', meta?.language],
    ['Audience', meta?.audience],
    ['Genres', meta?.genre?.join(', ')],
  ]

  return (
    <div className="space-y-2 bg-black/40 p-3 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-white/60">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      {album.information && <p className="whitespace-pre-line">{album.information}</p>}
    </div>
  )
}

// The album pop-up (RFC 016): cover, DL / RI / SH and the song list with P (play),
// D (save to My music) and S (share).
export function AlbumPanel({ album, className }: { album: PublicAlbum; className?: string }) {
  const [showInfo, setShowInfo] = useState(false)
  const requireSignIn = useRequireSignIn()
  const { isAuthenticated } = useConvexAuth()
  const saved = useQuery(api.myMusic.list, isAuthenticated ? {} : 'skip')
  const savedKeys = new Set(
    saved?.filter((track) => track.albumId === album._id).map((track) => track.trackKey),
  )
  const { mutate: saveTrack } = useMutationState(api.myMusic.saveTrack)
  const { mutate: saveAlbum, pending: savingAlbum } = useMutationState(api.myMusic.saveAlbum)

  const current = useCurrentTrack()
  const playing = useMusicPlaying()
  const { playQueue, toggle } = useMusicPlayerActions()
  const playable = albumToPlayerTracks(album)
  const albumId = album._id as Id<'albums'>
  const shopUrl = album.shop?.url

  function play(trackKey: string) {
    const id = playerTrackId(album._id, trackKey)
    if (current?.id === id) return toggle()
    playQueue(playable, id)
  }

  function downloadAll() {
    requireSignIn(async () => {
      try {
        const { added } = await saveAlbum({ albumId })
        toast.success(
          added > 0
            ? `${added} song${added > 1 ? 's' : ''} added to My music`
            : 'Already in My music',
        )
      } catch (error) {
        toast.error(getErrorMessage(error))
      }
    })
  }

  function download(trackKey: string) {
    requireSignIn(async () => {
      try {
        await saveTrack({ albumId, trackKey })
        toast.success('Added to My music')
      } catch (error) {
        toast.error(getErrorMessage(error))
      }
    })
  }

  async function share(title: string) {
    const text = `${title} — ${album.artistName} (${album.title}) ${albumUrl(album._id)}`
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Song copied, paste it to share')
    } catch {
      toast.error('Unable to copy')
    }
  }

  const cover = album.popupCover ?? album.cover

  return (
    <div className={cn('w-full max-w-sm bg-primary-blue font-serif text-white', className)}>
      <div className="relative aspect-square w-full bg-black">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover.url} alt="" className="size-full object-cover" />
        ) : (
          <ImagePlaceholder />
        )}
      </div>

      <div className="flex items-center justify-center gap-2 bg-black py-2">
        <button
          type="button"
          className={pill}
          onClick={downloadAll}
          disabled={savingAlbum || album.tracks.length === 0}
          title="DL: add every song to My music"
        >
          DL
        </button>
        <button
          type="button"
          className={cn(pill, showInfo && 'bg-secondary-blue')}
          onClick={() => setShowInfo((value) => !value)}
          aria-expanded={showInfo}
          title="RI: readers information"
        >
          RI
        </button>
        {shopUrl ? (
          <a
            href={shopUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={pill}
            title={album.shop?.name ? `SH: ${album.shop.name}` : 'SH: shop'}
          >
            SH
          </a>
        ) : (
          <button type="button" className={pill} disabled title="No shop yet">
            SH
          </button>
        )}
      </div>

      {showInfo && <ReadersInformation album={album} />}

      <ol className="custom-scrollbar max-h-72 overflow-y-auto">
        {album.tracks.length === 0 && (
          <li className="p-3 text-center text-sm text-white/60">No songs yet</li>
        )}
        {album.tracks.map((track, index) => {
          const isCurrent = current?.id === playerTrackId(album._id, track.key)
          const isSaved = savedKeys.has(track.key)
          return (
            <li
              key={track.key}
              className={cn(
                'flex items-center gap-2 border-b border-white/10 px-3 py-1.5 text-sm',
                isCurrent && 'bg-white/10',
              )}
            >
              <span className="min-w-0 flex-1 truncate">
                {index + 1}.) {track.title}
              </span>
              <span className="text-xs tabular-nums text-white/50">
                {formatDuration(track.duration)}
              </span>
              <button
                type="button"
                className={pill}
                disabled={!track.url}
                onClick={() => play(track.key)}
                aria-label={isCurrent && playing ? `Pause ${track.title}` : `Play ${track.title}`}
                title="P: play"
              >
                {isCurrent && playing ? <Pause className="size-3" /> : <Play className="size-3" />}
              </button>
              <button
                type="button"
                className={pill}
                disabled={isSaved}
                onClick={() => download(track.key)}
                aria-label={
                  isSaved ? `${track.title} is in My music` : `Add ${track.title} to My music`
                }
                title="D: add to My music"
              >
                {isSaved ? <Check className="size-3" /> : 'D'}
              </button>
              <button
                type="button"
                className={pill}
                onClick={() => share(track.title)}
                aria-label={`Share ${track.title}`}
                title="S: share"
              >
                S
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
