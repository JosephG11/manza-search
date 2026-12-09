'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery } from 'convex/react'
import { ArrowLeft, ArrowRight, Check, ImageIcon, Pencil, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Spinner } from '@/components/ui/spinner'
import { getErrorMessage } from '@/features/indexBrowser/errors'
import type { IndexSection } from '@/features/indexBrowser/types'
import { useMutationState } from '@/hooks/useMutationState'
import { cn } from '@/utilities/ui'
import type { FunctionReturnType } from 'convex/server'
import { api } from '../../../../convex/_generated/api'
import type { Id } from '../../../../convex/_generated/dataModel'
import { AddBadgeItemDialog } from './AddBadgeItemDialog'

type Badge = FunctionReturnType<typeof api.badges.listBySection>[number]
type BadgeItem = Badge['items'][number]

const editorButton =
  'flex size-7 items-center justify-center rounded border border-white/50 bg-black text-white hover:bg-white hover:text-black disabled:opacity-30'

function TitleForm({
  initial,
  placeholder,
  onSubmit,
  onCancel,
}: {
  initial?: string
  placeholder: string
  onSubmit: (title: string) => Promise<boolean>
  onCancel: () => void
}) {
  const [value, setValue] = useState(initial ?? '')
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!value.trim()) return
    setPending(true)
    const ok = await onSubmit(value)
    setPending(false)
    if (ok) onCancel()
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-1">
      <input
        autoFocus
        required
        maxLength={60}
        value={value}
        disabled={pending}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && onCancel()}
        className="h-8 w-44 rounded border-2 border-white bg-black px-2 font-serif text-white placeholder:text-white/50"
      />
      <button type="submit" className={editorButton} aria-label="Save" disabled={pending}>
        <Check className="size-4" />
      </button>
      <button type="button" className={editorButton} aria-label="Cancel" onClick={onCancel}>
        <X className="size-4" />
      </button>
    </form>
  )
}

// One tile: a 100×100 "app icon" with the label under it.
function BadgeTile({
  item,
  editable,
  isFirst,
  isLast,
}: {
  item: BadgeItem
  editable: boolean
  isFirst: boolean
  isLast: boolean
}) {
  const { mutate: removeItem } = useMutationState(api.badges.removeItem)
  const { mutate: moveItem } = useMutationState(api.badges.moveItem)
  const [coverFailed, setCoverFailed] = useState(false)
  const isInternal = item.href.startsWith('/')
  const itemId = item._id as Id<'badgeItems'>

  const icon = (
    <>
      <span className="relative block aspect-square w-full overflow-hidden rounded-xl bg-white shadow-[3px_3px_8px_black] transition-transform group-hover:scale-105">
        {item.coverUrl && !coverFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.coverUrl}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="size-full object-cover"
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <span className="flex size-full items-center justify-center text-neutral-400">
            <ImageIcon className="size-1/2" aria-hidden />
          </span>
        )}
      </span>
      <span className="mt-1 line-clamp-2 block text-center font-serif text-xs leading-tight text-white">
        {item.title}
      </span>
    </>
  )

  const run = (action: Promise<unknown>) =>
    action.catch((error: unknown) => toast.error(getErrorMessage(error)))

  return (
    <li className="group relative">
      {isInternal ? (
        <Link href={item.href} className="block">
          {icon}
        </Link>
      ) : (
        <a
          href={item.href}
          target="_blank"
          rel="noopener noreferrer nofollow ugc"
          className="block"
        >
          {icon}
        </a>
      )}

      {editable && (
        <div className="absolute -top-2 left-0 right-0 hidden justify-between group-focus-within:flex group-hover:flex">
          <div className="flex gap-0.5">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => run(moveItem({ itemId, direction: -1 }))}
              aria-label={`Move ${item.title} earlier`}
              className={cn(editorButton, 'size-5')}
            >
              <ArrowLeft className="size-3" />
            </button>
            <button
              type="button"
              disabled={isLast}
              onClick={() => run(moveItem({ itemId, direction: 1 }))}
              aria-label={`Move ${item.title} later`}
              className={cn(editorButton, 'size-5')}
            >
              <ArrowRight className="size-3" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => window.confirm(`Remove "${item.title}"?`) && run(removeItem({ itemId }))}
            aria-label={`Remove ${item.title}`}
            className={cn(editorButton, 'size-5 hover:bg-red-600 hover:text-white')}
          >
            <X className="size-3" />
          </button>
        </div>
      )}
    </li>
  )
}

function BadgeBox({
  badge,
  editable,
  isFirst,
  isLast,
}: {
  badge: Badge
  editable: boolean
  isFirst: boolean
  isLast: boolean
}) {
  const [renaming, setRenaming] = useState(false)
  const [adding, setAdding] = useState(false)
  const { mutate: rename } = useMutationState(api.badges.rename)
  const { mutate: move } = useMutationState(api.badges.move)
  const { mutate: remove } = useMutationState(api.badges.remove)
  const badgeId = badge._id as Id<'badges'>

  const run = (action: Promise<unknown>) =>
    action.catch((error: unknown) => toast.error(getErrorMessage(error)))

  return (
    <section
      aria-label={badge.title}
      className="relative flex flex-col rounded-xl border-4 border-black bg-primary-blue px-4 pb-5 pt-10 shadow-[6px_6px_0_black]"
    >
      <div className="absolute -top-4 left-1/2 flex -translate-x-1/2 items-center gap-1">
        {renaming ? (
          <TitleForm
            initial={badge.title}
            placeholder="Badge title"
            onCancel={() => setRenaming(false)}
            onSubmit={(title) =>
              rename({ badgeId, title })
                .then(() => true)
                .catch((error: unknown) => {
                  toast.error(getErrorMessage(error))
                  return false
                })
            }
          />
        ) : (
          <h3 className="whitespace-nowrap rounded border-2 border-white bg-black px-4 py-1 font-serif text-lg text-white">
            {badge.title}
          </h3>
        )}
      </div>

      {editable && !renaming && (
        <div className="absolute right-2 top-2 flex gap-1">
          <button
            type="button"
            className={editorButton}
            disabled={isFirst}
            onClick={() => run(move({ badgeId, direction: -1 }))}
            aria-label={`Move ${badge.title} earlier`}
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            className={editorButton}
            disabled={isLast}
            onClick={() => run(move({ badgeId, direction: 1 }))}
            aria-label={`Move ${badge.title} later`}
          >
            <ArrowRight className="size-4" />
          </button>
          <button
            type="button"
            className={editorButton}
            onClick={() => setRenaming(true)}
            aria-label={`Rename ${badge.title}`}
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            className={cn(editorButton, 'hover:bg-red-600 hover:text-white')}
            onClick={() =>
              window.confirm(
                `Delete the badge "${badge.title}" and its ${badge.items.length} links?`,
              ) && run(remove({ badgeId }))
            }
            aria-label={`Delete ${badge.title}`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      )}

      {/* Rows of four tiles, as many rows as needed. */}
      <ul className="grid grid-cols-4 gap-x-3 gap-y-4">
        {badge.items.map((item, index) => (
          <BadgeTile
            key={item._id}
            item={item}
            editable={editable}
            isFirst={index === 0}
            isLast={index === badge.items.length - 1}
          />
        ))}
        {editable && (
          <li>
            <button
              type="button"
              onClick={() => setAdding(true)}
              aria-label={`Add to ${badge.title}`}
              title="Add"
              className="flex aspect-square w-full items-center justify-center rounded-xl border-2 border-dashed border-white/70 text-white hover:bg-white hover:text-black"
            >
              <Plus className="size-6" />
            </button>
          </li>
        )}
      </ul>

      {badge.items.length === 0 && !editable && (
        <p className="py-4 text-center font-serif text-sm text-white/60">Nothing here yet</p>
      )}

      {editable && adding && (
        <AddBadgeItemDialog
          badgeId={badgeId}
          badgeTitle={badge.title}
          existingHrefs={new Set(badge.items.map((item) => item.href))}
          open={adding}
          onOpenChange={setAdding}
        />
      )}
    </section>
  )
}

// Badges (2026-12 week 1): curated "aisles" on the section pages. Rows of three badges; each badge
// holds rows of four app-icon tiles that link to articles, books, albums or any site.
export function BadgeBoard({ section }: { section: IndexSection }) {
  const badges = useQuery(api.badges.listBySection, { section })
  const role = useQuery(api.articles.viewerRole)
  const { mutate: create } = useMutationState(api.badges.create)
  const [creating, setCreating] = useState(false)
  const editable = !!role?.isEditor

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      {editable && (
        <div className="mb-8 flex justify-start">
          {creating ? (
            <TitleForm
              placeholder="New badge title"
              onCancel={() => setCreating(false)}
              onSubmit={(title) =>
                create({ section, title })
                  .then(() => true)
                  .catch((error: unknown) => {
                    toast.error(getErrorMessage(error))
                    return false
                  })
              }
            />
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="flex items-center gap-1 rounded border-2 border-black bg-white px-3 py-1 font-serif hover:bg-slate-100"
            >
              <Plus className="size-4" /> Add badge
            </button>
          )}
        </div>
      )}

      {badges === undefined && (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      )}

      {badges?.length === 0 && !editable && (
        <p className="py-8 text-center font-serif text-muted-foreground">Nothing here yet.</p>
      )}

      {/* Rows of three badges. */}
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {badges?.map((badge, index) => (
          <BadgeBox
            key={badge._id}
            badge={badge}
            editable={editable}
            isFirst={index === 0}
            isLast={index === badges.length - 1}
          />
        ))}
      </div>
    </div>
  )
}
