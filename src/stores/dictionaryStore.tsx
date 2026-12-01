'use client'

import { create } from 'zustand'

type DictionaryState = {
  open: boolean
  actions: { setOpen: (open: boolean) => void }
}

// Global open state, so the dialog can be opened from the home block, QuiG and Storage.
const useDictionaryStore = create<DictionaryState>((set) => ({
  open: false,
  actions: { setOpen: (open) => set({ open }) },
}))

export const useDictionaryOpen = () => useDictionaryStore((state) => state.open)

export const useDictionaryActions = () => useDictionaryStore((state) => state.actions)
