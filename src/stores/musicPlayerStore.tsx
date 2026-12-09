'use client'

import { create } from 'zustand'
import type { PlayerTrack } from '@/features/music/types'

type MusicPlayerActions = {
  // Replaces the queue and starts `startId` (or the first song).
  playQueue: (tracks: PlayerTrack[], startId?: string) => void
  toggle: () => void
  setPlaying: (playing: boolean) => void
  next: () => void
  previous: () => void
  jumpTo: (index: number) => void
  setExpanded: (expanded: boolean) => void
  close: () => void
}

type MusicPlayerState = {
  queue: PlayerTrack[]
  index: number
  playing: boolean
  expanded: boolean
  actions: MusicPlayerActions
}

// Global player (RFC 016). It lives in the root layout, so music keeps playing while the user
// moves around Manza.
const useMusicPlayerStore = create<MusicPlayerState>((set, get) => ({
  queue: [],
  index: 0,
  playing: false,
  expanded: false,
  actions: {
    playQueue: (tracks, startId) => {
      if (tracks.length === 0) return
      const start = startId ? tracks.findIndex((track) => track.id === startId) : 0
      set({ queue: tracks, index: Math.max(0, start), playing: true })
    },
    toggle: () => set((state) => ({ playing: state.queue.length > 0 && !state.playing })),
    setPlaying: (playing) => set({ playing }),
    next: () => {
      const { index, queue } = get()
      if (index < queue.length - 1) set({ index: index + 1, playing: true })
      else set({ playing: false })
    },
    previous: () => set((state) => ({ index: Math.max(0, state.index - 1), playing: true })),
    jumpTo: (index) =>
      set((state) => (index >= 0 && index < state.queue.length ? { index, playing: true } : state)),
    setExpanded: (expanded) => set({ expanded }),
    close: () => set({ queue: [], index: 0, playing: false, expanded: false }),
  },
}))

export const useMusicQueue = () => useMusicPlayerStore((state) => state.queue)
export const useMusicIndex = () => useMusicPlayerStore((state) => state.index)
export const useMusicPlaying = () => useMusicPlayerStore((state) => state.playing)
export const useMusicExpanded = () => useMusicPlayerStore((state) => state.expanded)
export const useCurrentTrack = () =>
  useMusicPlayerStore((state) => state.queue[state.index] ?? null)
export const useMusicPlayerActions = () => useMusicPlayerStore((state) => state.actions)
