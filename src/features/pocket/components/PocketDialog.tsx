'use client'

import React, { useEffect, useState } from 'react'
import { BookOpen, FileText, Loader2, Music, Plus, Search } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/utilities/ui'
import { MonzaBadge } from '@/features/monzaArticles/components/MonzaBadge'
import { POCKET_KINDS, pocketItemKey, type PocketItem, type PocketKind } from '../types'

type PocketDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  // One type per container (RFC 008): the other tabs are shown but disabled.
  kind: PocketKind
  // Items already in the container, shown as "Added".
  selectedKeys: Set<string>
  // Skips the article being edited, so it can't contain itself.
  excludeKey?: string
  onAdd: (item: PocketItem) => void
}

const SEARCH_DEBOUNCE_MS = 250

export function usePocketSearch(kind: PocketKind, query: string, enabled: boolean) {
  const [items, setItems] = useState<PocketItem[]>([])
  const [status, setStatus] = useState<'loading' | 'idle' | 'error'>('loading')

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    setStatus('loading')

    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ kind, q: query.trim() })
        const res = await fetch(`/api/pocket?${params}`, { signal: controller.signal })
        if (!res.ok) throw new Error(`Request failed with ${res.status}`)
        const json: { items: PocketItem[] } = await res.json()
        setItems(json.items)
        setStatus('idle')
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('pocket search failed:', error)
          setStatus('error')
        }
      }
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [kind, query, enabled])

  return { items, status }
}

export function PocketThumb({ item, className }: { item: PocketItem; className?: string }) {
  const Icon = item.kind === 'book' ? BookOpen : item.kind === 'music' ? Music : FileText

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded bg-white text-black',
        className ?? 'size-10',
      )}
    >
      {item.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.thumbnail} alt="" className="size-full object-cover" />
      ) : (
        <Icon className="size-5" />
      )}
    </span>
  )
}

// Library picker with the Link Stack look (tabs, list, add). Newest first, search by title.
export function PocketDialog({
  open,
  onOpenChange,
  kind,
  selectedKeys,
  excludeKey,
  onAdd,
}: PocketDialogProps) {
  const [query, setQuery] = useState('')
  const { items, status } = usePocketSearch(kind, query, open)
  const visible = items.filter((item) => pocketItemKey(item) !== excludeKey)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex h-[560px] max-h-[90vh] flex-col gap-3 overflow-hidden border-black bg-menu p-8 font-serif text-white"
        closeButtonStyles="text-white"
      >
        <DialogTitle className="sr-only">Pocket</DialogTitle>
        <DialogDescription className="sr-only">
          Pick content from the Manza library to show in this container
        </DialogDescription>

        <div
          role="tablist"
          aria-label="Library"
          className="flex flex-wrap items-center gap-2 rounded-primary bg-neutral-500 p-2"
        >
          {POCKET_KINDS.map((option) => {
            const active = option.kind === kind
            return (
              <button
                key={option.kind}
                role="tab"
                type="button"
                aria-selected={active}
                disabled={!active}
                title={
                  !option.enabled
                    ? 'Coming soon'
                    : active
                      ? undefined
                      : 'Containers hold one type of content'
                }
                className={cn(
                  'rounded bg-secondary-blue px-3 py-1 text-white',
                  active ? 'ring-2 ring-white' : 'cursor-not-allowed opacity-40',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <label className="flex items-center gap-2 rounded bg-white px-2 text-black">
          <Search className="size-4 shrink-0 text-neutral-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title"
            aria-label="Search the library by title"
            className="h-9 w-full bg-transparent outline-none"
          />
        </label>

        <ul className="custom-scrollbar flex flex-1 flex-col gap-1 overflow-y-auto pr-1">
          {status === 'loading' && (
            <li className="flex justify-center py-6">
              <Loader2 className="size-6 animate-spin" />
            </li>
          )}
          {status === 'error' && <li className="py-6 text-center">Unable to load the library.</li>}
          {status === 'idle' && visible.length === 0 && (
            <li className="py-6 text-center text-white/70">Nothing found.</li>
          )}
          {status === 'idle' &&
            visible.map((item) => {
              const added = selectedKeys.has(pocketItemKey(item))
              return (
                <li
                  key={pocketItemKey(item)}
                  className="flex items-center gap-3 rounded-primary px-1 py-1 hover:bg-white/10"
                >
                  <PocketThumb item={item} />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate">{item.title}</span>
                    <span className="flex items-center gap-2 text-xs text-white/60">
                      {item.source === 'convex' && <MonzaBadge className="text-[10px]" />}
                      {item.subtitle && item.source !== 'convex' && item.subtitle}
                      <span>{new Date(item.updatedAt).toLocaleDateString()}</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={added}
                    onClick={() => onAdd(item)}
                    className="flex shrink-0 items-center gap-1 rounded bg-white px-2 py-1 text-sm text-black hover:bg-white/80 disabled:opacity-50"
                  >
                    {added ? (
                      'Added'
                    ) : (
                      <>
                        <Plus className="size-4" /> add
                      </>
                    )}
                  </button>
                </li>
              )
            })}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
