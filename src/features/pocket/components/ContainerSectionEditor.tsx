'use client'

import React, { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/utilities/ui'
import { sectionAnchorId, type ArticleSectionData } from '@/features/monzaArticles/types'
import { POCKET_KINDS, pocketItemKey, type PocketItem, type PocketKind } from '../types'
import { ContainerLayout } from './ContainerLayout'
import { PocketDialog, PocketThumb } from './PocketDialog'

type ContainerSectionEditorProps = {
  section: ArticleSectionData
  index: number
  total: number
  excludeKey?: string
  isShortcut: boolean
  onChange: (section: ArticleSectionData) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
  onToggleShortcut: () => void
}

const iconButton =
  'flex size-9 items-center justify-center rounded border-2 border-black bg-slate-200 text-black hover:bg-slate-300 disabled:opacity-40'

const MAX_ITEMS = 50

// Summaries of items already saved in the container, for the previews.
function useResolvedItems(section: ArticleSectionData) {
  const [resolved, setResolved] = useState<Map<string, PocketItem>>(new Map())

  useEffect(() => {
    const items = section.items ?? []
    if (items.length === 0) return
    const controller = new AbortController()

    fetch('/api/pocket/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((json: { items: PocketItem[] }) =>
        setResolved(
          (current) =>
            new Map([
              ...current,
              ...json.items.map((item) => [pocketItemKey(item), item] as const),
            ]),
        ),
      )
      .catch(() => {})

    return () => controller.abort()
    // Only on mount: items added later come with their summary from the pocket.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return [resolved, setResolved] as const
}

export function ContainerSectionEditor({
  section,
  index,
  total,
  excludeKey,
  isShortcut,
  onChange,
  onMove,
  onRemove,
  onToggleShortcut,
}: ContainerSectionEditorProps) {
  const [pocketOpen, setPocketOpen] = useState(false)
  const [resolved, setResolved] = useResolvedItems(section)
  const kind: PocketKind = section.containerKind ?? 'article'
  const items = section.items ?? []
  const kindLabel = POCKET_KINDS.find((option) => option.kind === kind)?.label ?? kind

  function addItem(item: PocketItem) {
    if (items.length >= MAX_ITEMS) return
    setResolved((current) => new Map(current).set(pocketItemKey(item), item))
    onChange({
      ...section,
      items: [...items, { kind: item.kind, source: item.source, refId: item.refId }],
    })
  }

  function moveItem(position: number, direction: -1 | 1) {
    const target = position + direction
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[position], next[target]] = [next[target]!, next[position]!]
    onChange({ ...section, items: next })
  }

  function removeItem(position: number) {
    onChange({ ...section, items: items.filter((_, itemIndex) => itemIndex !== position) })
  }

  return (
    <>
      <ContainerLayout
        id={sectionAnchorId(section.key)}
        isEmpty={items.length === 0}
        empty={
          <button
            type="button"
            onClick={() => setPocketOpen(true)}
            className="flex h-48 w-[260px] flex-col items-center justify-center gap-2 rounded-primary border-4 border-dashed border-black font-serif hover:bg-slate-100"
          >
            <Plus className="size-8" /> Add {kindLabel.toLowerCase()} from the pocket
          </button>
        }
        title={
          <div className="border-content w-full bg-primary-blue px-4 sm:pl-10">
            <input
              value={section.label}
              onChange={(event) => onChange({ ...section, label: event.target.value })}
              placeholder={`${kindLabel} (section label)`}
              aria-label={`Section ${index + 1} label`}
              maxLength={120}
              className="min-h-[28px] w-full bg-transparent font-serif text-lg capitalize text-white placeholder:normal-case placeholder:text-white/60 focus:outline-none"
            />
          </div>
        }
        toolbar={
          <>
            <span className="rounded border-2 border-black bg-white px-2 py-1 font-serif">
              Container · {kindLabel}
            </span>
            <button
              type="button"
              className={cn(iconButton, 'w-auto gap-1 px-2 font-serif')}
              onClick={() => setPocketOpen(true)}
              disabled={items.length >= MAX_ITEMS}
            >
              <Plus className="size-4" /> Add
            </button>
            <span className="ml-auto" />
            <button
              type="button"
              className={iconButton}
              onClick={() => onMove(-1)}
              disabled={index === 0}
              aria-label="Move section up"
            >
              <ArrowUp className="size-4" />
            </button>
            <button
              type="button"
              className={iconButton}
              onClick={() => onMove(1)}
              disabled={index === total - 1}
              aria-label="Move section down"
            >
              <ArrowDown className="size-4" />
            </button>
            <button
              type="button"
              className={cn(iconButton, isShortcut && 'bg-yellow-200')}
              onClick={onToggleShortcut}
              disabled={!section.label.trim()}
              aria-pressed={isShortcut}
              aria-label={isShortcut ? 'Remove sidebar shortcut' : 'Add sidebar shortcut'}
              title={
                section.label.trim()
                  ? 'Sidebar shortcut'
                  : 'Give the section a label to add a shortcut'
              }
            >
              {isShortcut ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
            </button>
            <button
              type="button"
              className={`${iconButton} hover:bg-red-200`}
              onClick={onRemove}
              aria-label="Delete section"
            >
              <Trash2 className="size-4" />
            </button>
          </>
        }
      >
        {items.map((item, position) => {
          const summary = resolved.get(pocketItemKey(item))
          return (
            <div
              key={pocketItemKey(item)}
              className="border-content relative w-[220px] shrink-0 overflow-hidden rounded-primary bg-primary-blue text-white"
            >
              {summary ? (
                <PocketThumb item={summary} className="h-44 w-full rounded-none" />
              ) : (
                <div className="h-44 w-full bg-card" />
              )}
              <p className="line-clamp-2 p-2 font-serif text-lg capitalize">
                {summary?.title ?? 'Unavailable (unpublished or deleted)'}
              </p>
              <div className="flex justify-between gap-1 p-2 pt-0">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => moveItem(position, -1)}
                    disabled={position === 0}
                    aria-label="Move left"
                    className="rounded bg-black/40 p-1 disabled:opacity-30"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(position, 1)}
                    disabled={position === items.length - 1}
                    aria-label="Move right"
                    className="rounded bg-black/40 p-1 disabled:opacity-30"
                  >
                    <ArrowRight className="size-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(position)}
                  aria-label="Remove from container"
                  className="rounded bg-black/40 p-1 hover:bg-red-600"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
          )
        })}
      </ContainerLayout>

      <PocketDialog
        open={pocketOpen}
        onOpenChange={setPocketOpen}
        kind={kind}
        selectedKeys={new Set(items.map(pocketItemKey))}
        excludeKey={excludeKey}
        onAdd={addItem}
      />
    </>
  )
}
