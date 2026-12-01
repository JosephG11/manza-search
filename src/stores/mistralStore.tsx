'use client'

import { create } from 'zustand'

type MistralState = {
  open: boolean
  actions: { setOpen: (open: boolean) => void }
}

// Global open state, so the dialog can be opened from the home block, QuiG and Storage.
const useMistralStore = create<MistralState>((set) => ({
  open: false,
  actions: { setOpen: (open) => set({ open }) },
}))

export const useMistralOpen = () => useMistralStore((state) => state.open)

export const useMistralActions = () => useMistralStore((state) => state.actions)
