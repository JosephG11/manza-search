'use client'

import { useEffect, useRef, useState } from 'react'
import { useConvexAuth, useQuery } from 'convex/react'
import { ListMusic, Music, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import { cn } from '@/utilities/ui'
import {
  useCurrentTrack,
  useMusicExpanded,
  useMusicIndex,
  useMusicPlayerActions,
  useMusicPlaying,
  useMusicQueue,
} from '@/stores/musicPlayerStore'
import { api } from '../../../../convex/_generated/api'
import { formatDuration, savedToPlayerTracks } from '../types'

const controlButton =
  'flex size-9 items-center justify-center rounded-full text-white hover:bg-white/15 disabled:opacity-30'

// "My music" songs, to fill the queue from the player itself.
function MyMusicQueueButton() {
  const { isAuthenticated } = useConvexAuth()
  const saved = useQuery(api.myMusic.list, isAuthenticated ? {} : 'skip')
  const { playQueue } = useMusicPlayerActions()
  const tracks = saved ? savedToPlayerTracks(saved) : []

  if (!isAuthenticated) return null

  return (
    <button
      type="button"
      disabled={tracks.length === 0}
      onClick={() => playQueue(tracks)}
      className="rounded bg-secondary-blue px-2 py-1 text-xs text-white hover:bg-secondary-blue/80 disabled:opacity-40"
    >
      Play My music ({tracks.length})
    </button>
  )
}

// Floating player (RFC 016): play/pause, previous/next, seek and pick a song from the queue.
// Mounted once in the root layout, so the music keeps going while the user browses.
export function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const queue = useMusicQueue()
  const index = useMusicIndex()
  const playing = useMusicPlaying()
  const expanded = useMusicExpanded()
  const track = useCurrentTrack()
  const { toggle, next, previous, jumpTo, setPlaying, setExpanded, close } = useMusicPlayerActions()
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState<number | null>(null)

  // New song: load it. Play/pause follows the store.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!track) {
      audio.pause()
      audio.removeAttribute('src')
      return
    }
    if (audio.src !== track.url) {
      audio.src = track.url
      setTime(0)
      setDuration(track.duration)
    }
  }, [track])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !track) return
    if (playing) audio.play().catch(() => setPlaying(false))
    else audio.pause()
  }, [playing, track, setPlaying])

  if (!track) return <audio ref={audioRef} preload="none" className="hidden" />

  return (
    <div
      role="region"
      aria-label="Music player"
      className="fixed bottom-20 right-2 z-50 w-[min(22rem,calc(100vw-1rem))] rounded-xl border-4 border-black bg-primary-blue font-serif text-white shadow-[6px_6px_0_black] sm:right-4"
    >
      <audio
        ref={audioRef}
        preload="metadata"
        className="hidden"
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) =>
          Number.isFinite(event.currentTarget.duration) && setDuration(event.currentTarget.duration)
        }
        onEnded={next}
      />

      <div className="flex items-center gap-3 p-2">
        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded bg-black">
          {track.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={track.cover} alt="" className="size-full object-cover" />
          ) : (
            <Music className="size-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm">{track.title}</p>
          <p className="truncate text-xs text-white/60">
            {track.artistName} · {track.albumTitle}
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close the player"
          className="self-start rounded-full p-1 text-white/70 hover:text-white"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="flex items-center gap-2 px-3 text-[11px] tabular-nums text-white/70">
        <span>{formatDuration(time)}</span>
        <input
          type="range"
          min={0}
          max={duration ?? 0}
          step={1}
          value={Math.min(time, duration ?? 0)}
          disabled={!duration}
          onChange={(event) => {
            const audio = audioRef.current
            if (audio) audio.currentTime = Number(event.target.value)
          }}
          aria-label="Seek"
          className="h-1 flex-1 accent-secondary-blue"
        />
        <span>{formatDuration(duration)}</span>
      </div>

      <div className="flex items-center justify-center gap-2 p-2">
        <button
          type="button"
          onClick={previous}
          disabled={index === 0}
          aria-label="Previous song"
          className={controlButton}
        >
          <SkipBack className="size-5" />
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? 'Pause' : 'Play'}
          className="flex size-11 items-center justify-center rounded-full border-2 border-white bg-black hover:text-secondary-blue"
        >
          {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
        </button>
        <button
          type="button"
          onClick={next}
          disabled={index >= queue.length - 1}
          aria-label="Next song"
          className={controlButton}
        >
          <SkipForward className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-label={expanded ? 'Hide the song list' : 'Show the song list'}
          aria-expanded={expanded}
          className={cn(controlButton, 'ml-2', expanded && 'bg-white/15')}
        >
          <ListMusic className="size-5" />
        </button>
      </div>

      {expanded && (
        <div className="border-t-2 border-black bg-black/40 p-2">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs uppercase tracking-wide text-white/70">Up next</span>
            <MyMusicQueueButton />
          </div>
          <ol className="custom-scrollbar max-h-56 overflow-y-auto">
            {queue.map((item, position) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => jumpTo(position)}
                  aria-current={position === index ? 'true' : undefined}
                  className={cn(
                    'flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-white/10',
                    position === index && 'bg-white/15 text-secondary-blue',
                  )}
                >
                  <span className="w-5 shrink-0 text-xs text-white/50">{position + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  <span className="text-xs tabular-nums text-white/50">
                    {formatDuration(item.duration)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
