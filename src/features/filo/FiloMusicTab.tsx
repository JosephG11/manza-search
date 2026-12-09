'use client'

import { useQuery } from 'convex/react'
import { Music, Pause, Play, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { getErrorMessage } from '@/features/indexBrowser/errors'
import { formatDuration, playerTrackId, savedToPlayerTracks } from '@/features/music/types'
import { useMutationState } from '@/hooks/useMutationState'
import { useCurrentTrack, useMusicPlayerActions, useMusicPlaying } from '@/stores/musicPlayerStore'
import { api } from '../../../convex/_generated/api'

// "My music" (RFC 016): songs saved with D / DL, newest first, each with the album icon, title,
// length and a play button. Playing one queues the whole list in the floating player.
export function FiloMusicTab() {
  const saved = useQuery(api.myMusic.list)
  const { mutate: removeTrack, pending } = useMutationState(api.myMusic.removeTrack)
  const current = useCurrentTrack()
  const playing = useMusicPlaying()
  const { playQueue, toggle } = useMusicPlayerActions()

  if (saved === undefined) {
    return (
      <div className="mt-4 flex w-full justify-center">
        <Spinner className="size-12" />
      </div>
    )
  }

  if (saved.length === 0) {
    return (
      <p className="w-full py-8 text-center font-serif">
        No songs yet. Open an album and press D (one song) or DL (the whole album).
      </p>
    )
  }

  const queue = savedToPlayerTracks(saved)

  async function handleRemove(savedId: string) {
    try {
      await removeTrack({ savedId })
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <ul className="w-full space-y-2 pr-2 font-serif">
      {saved.map((track) => {
        const id = playerTrackId(track.albumId, track.trackKey)
        const isCurrent = current?.id === id
        return (
          <li key={track._id} className="flex items-center gap-3 border-b border-white/20 pb-2">
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden border border-black bg-white text-black">
              {track.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={track.cover} alt="" className="size-full object-cover" />
              ) : (
                <Music className="size-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate">{track.title}</p>
              <p className="truncate text-xs text-white/70">
                {track.artistName} · {track.albumTitle}
              </p>
            </div>
            <span className="text-sm tabular-nums">{formatDuration(track.duration)}</span>
            <Button
              size="icon"
              disabled={!track.url}
              onClick={() => (isCurrent ? toggle() : playQueue(queue, id))}
              aria-label={isCurrent && playing ? `Pause ${track.title}` : `Play ${track.title}`}
              className="size-8 rounded-full border-2 border-white bg-black text-white hover:text-secondary-blue"
            >
              {isCurrent && playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            </Button>
            <Button
              size="icon"
              disabled={pending}
              onClick={() => handleRemove(track._id)}
              aria-label={`Remove ${track.title} from My music`}
              className="size-8 rounded-full bg-black/50 p-1 text-white"
            >
              <X className="size-5" />
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
