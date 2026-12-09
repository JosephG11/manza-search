'use client'

import React, { useState } from 'react'
import { Loader2, Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { getErrorMessage } from '@/features/indexBrowser/errors'
import { ImageSlot } from '@/features/monzaArticles/editor/ImageSlot'
import type { CloudinaryImage } from '@/features/monzaArticles/types'
import { PocketThumb, usePocketSearch } from '@/features/pocket/components/PocketDialog'
import { POCKET_KINDS, type PocketItem, type PocketKind } from '@/features/pocket/types'
import { useMutationState } from '@/hooks/useMutationState'
import { cn } from '@/utilities/ui'
import { api } from '../../../../convex/_generated/api'
import type { Id } from '../../../../convex/_generated/dataModel'

type Tab = PocketKind | 'link'

const tabButton = 'rounded bg-secondary-blue px-3 py-1 text-white'
const field = 'h-9 w-full rounded bg-white px-2 text-black'

// Where a library item opens. Payload books have no page of their own, so they can't be tiles.
function itemHref(item: PocketItem) {
  if (item.href) return item.href
  if (item.kind === 'book' && item.source === 'convex') return `/books/${item.refId}`
  return null
}

function LibraryTab({
  kind,
  existingHrefs,
  onPick,
}: {
  kind: PocketKind
  existingHrefs: Set<string>
  onPick: (item: PocketItem, href: string) => Promise<void>
}) {
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState<string | null>(null)
  const { items, status } = usePocketSearch(kind, query, true)

  return (
    <>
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
        {status === 'idle' && items.length === 0 && (
          <li className="py-6 text-center text-white/70">Nothing found.</li>
        )}
        {status === 'idle' &&
          items.map((item) => {
            const href = itemHref(item)
            const added = !!href && existingHrefs.has(href)
            const key = `${item.source}:${item.refId}`
            return (
              <li
                key={key}
                className="flex items-center gap-3 rounded-primary px-1 py-1 hover:bg-white/10"
              >
                <PocketThumb item={item} />
                <div className="min-w-0 flex-1">
                  <span className="block truncate">{item.title}</span>
                  {item.subtitle && (
                    <span className="block truncate text-xs text-white/60">{item.subtitle}</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!href || added || adding !== null}
                  title={!href ? 'This item has no page to link to' : undefined}
                  onClick={async () => {
                    if (!href) return
                    setAdding(key)
                    await onPick(item, href)
                    setAdding(null)
                  }}
                  className="flex shrink-0 items-center gap-1 rounded bg-white px-2 py-1 text-sm text-black hover:bg-white/80 disabled:opacity-50"
                >
                  {adding === key ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : added ? (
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
    </>
  )
}

function LinkTab({ onAdd }: { onAdd: (link: LinkInput) => Promise<boolean> }) {
  const [title, setTitle] = useState('')
  const [href, setHref] = useState('')
  const [cover, setCover] = useState<CloudinaryImage | undefined>()
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    const ok = await onAdd({ title, href, cover })
    setPending(false)
    if (ok) {
      setTitle('')
      setHref('')
      setCover(undefined)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-3">
      <div className="relative mx-auto size-28 overflow-hidden rounded-xl bg-white">
        <ImageSlot image={cover} label="Cover" onChange={setCover} className="text-xs" />
      </div>
      <input
        required
        maxLength={80}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Label"
        aria-label="Label"
        className={field}
      />
      <input
        required
        value={href}
        onChange={(event) => setHref(event.target.value)}
        placeholder="https://… or /articles/…"
        aria-label="Link"
        className={field}
      />
      <button
        type="submit"
        disabled={pending}
        className="flex items-center justify-center gap-1 self-end rounded bg-white px-3 py-1 text-black hover:bg-white/80 disabled:opacity-50"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add
      </button>
    </form>
  )
}

type LinkInput = { title: string; href: string; cover?: CloudinaryImage }

type AddBadgeItemDialogProps = {
  badgeId: Id<'badges'>
  badgeTitle: string
  existingHrefs: Set<string>
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Adds a tile to a badge: Manza content from the library (articles, books, albums) or any link
// with its own cover. Uses the pocket's look and search.
export function AddBadgeItemDialog({
  badgeId,
  badgeTitle,
  existingHrefs,
  open,
  onOpenChange,
}: AddBadgeItemDialogProps) {
  const [tab, setTab] = useState<Tab>('article')
  const { mutate: addItem } = useMutationState(api.badges.addItem)

  async function add(item: {
    title: string
    href: string
    coverUrl?: string
    coverPublicId?: string
  }) {
    try {
      await addItem({ badgeId, item })
      toast.success(`Added to ${badgeTitle}`)
      return true
    } catch (error) {
      toast.error(getErrorMessage(error))
      return false
    }
  }

  const tabs: { value: Tab; label: string }[] = [
    ...POCKET_KINDS.filter((option) => option.enabled).map((option) => ({
      value: option.kind as Tab,
      label: option.label,
    })),
    { value: 'link', label: 'Link' },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex h-[560px] max-h-[90vh] flex-col gap-3 overflow-hidden border-black bg-menu p-8 font-serif text-white"
        closeButtonStyles="text-white"
      >
        <DialogTitle className="text-lg">Add to “{badgeTitle}”</DialogTitle>
        <DialogDescription className="sr-only">
          Pick Manza content or paste a link to show in this badge
        </DialogDescription>

        <div
          role="tablist"
          aria-label="Source"
          className="flex flex-wrap items-center gap-2 rounded-primary bg-neutral-500 p-2"
        >
          {tabs.map((option) => (
            <button
              key={option.value}
              role="tab"
              type="button"
              aria-selected={tab === option.value}
              onClick={() => setTab(option.value)}
              className={cn(tabButton, tab === option.value ? 'ring-2 ring-white' : 'opacity-60')}
            >
              {option.label}
            </button>
          ))}
        </div>

        {tab === 'link' ? (
          <LinkTab
            onAdd={({ title, href, cover }) =>
              add({ title, href, coverUrl: cover?.url, coverPublicId: cover?.publicId })
            }
          />
        ) : (
          <LibraryTab
            key={tab}
            kind={tab}
            existingHrefs={existingHrefs}
            onPick={async (item, href) => {
              await add({ title: item.title, href, coverUrl: item.thumbnail ?? undefined })
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
