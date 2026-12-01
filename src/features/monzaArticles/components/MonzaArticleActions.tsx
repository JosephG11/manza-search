'use client'

import React from 'react'
import { Authenticated, AuthLoading, Unauthenticated, useQuery } from 'convex/react'
import { toast } from 'sonner'
import { ArticleMenuButton } from '@/features/articles/components/ArticleMenuButton'
import { HistoryButton } from '@/features/articles/components/ArticleTopMenu/HistoryButton'
import { ListsButton } from '@/features/articles/components/ArticleTopMenu/Lists/ListsButton'
import { ReadModeButton } from '@/features/articles/components/ArticleTopMenu/ReadModeButton'
import { TextSizeButton } from '@/features/articles/components/ArticleTopMenu/textSize/components/TextSizeButton'
import type { ExternalContentInput } from '@/features/filo/types'
import { getErrorMessage } from '@/features/indexBrowser/errors'
import { useMutationState } from '@/hooks/useMutationState'
import { cn } from '@/utilities/ui'
import scrollToTop from '@/utilities/scrollToTop'
import { api } from '../../../../convex/_generated/api'

// Monza articles aren't Payload docs, so Filo stores them as links (the same way Wikipedia and
// web results are saved), pointing to /articles/[slug].
type FiloToggleProps = { label: 'PIN' | 'SAVE'; item: ExternalContentInput }

function FiloToggleAuthenticated({ label, item }: FiloToggleProps) {
  const isPin = label === 'PIN'
  const current = useQuery(isPin ? api.pin.getPinned : api.save.getSaved, { contentId: item.url })
  const { mutate: add, pending: adding } = useMutationState(
    isPin ? api.pin.pinContent : api.save.saveContent,
  )
  const { mutate: remove, pending: removing } = useMutationState(
    isPin ? api.pin.unpinContent : api.save.unsaveContent,
  )
  const active = !!current
  const verb = isPin ? 'pinned' : 'saved'

  async function toggle() {
    try {
      if (active) {
        await remove({ contentId: item.url })
        toast.success(`Article un${verb}!`)
      } else {
        await add({ contentId: item.url, contentType: 'link', external: item })
        toast.success(`Article ${verb}!`)
      }
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <ArticleMenuButton
      className={cn({ 'text-yellow-200': active })}
      disabled={adding || removing || current === undefined}
      onClick={toggle}
    >
      {label}
    </ArticleMenuButton>
  )
}

function FiloToggle(props: FiloToggleProps) {
  return (
    <>
      <Authenticated>
        <FiloToggleAuthenticated {...props} />
      </Authenticated>
      <Unauthenticated>
        <ArticleMenuButton disabled>{props.label}</ArticleMenuButton>
      </Unauthenticated>
      <AuthLoading>
        <ArticleMenuButton disabled>{props.label}</ArticleMenuButton>
      </AuthLoading>
    </>
  )
}

function ShareButton({ url }: { url: string }) {
  async function share() {
    const href = new URL(url, window.location.origin).toString()
    try {
      if (navigator.share) await navigator.share({ url: href })
      else {
        await navigator.clipboard.writeText(href)
        toast.success('Link copied!')
      }
    } catch {
      // Share sheet dismissed.
    }
  }

  return (
    <ArticleMenuButton dark onClick={share}>
      SHARE
    </ArticleMenuButton>
  )
}

type MonzaArticleActionsProps = {
  item: ExternalContentInput
  className?: string
  children?: React.ReactNode
}

// Actions bar (TOP, HIGHLIGHT, LOVE, PIN, SAVE, History, EXP, RM, LIST, SHARE), same as the
// Payload article. `children` are extra editor actions (Add section, Save, Publish...).
export function MonzaArticleActions({ item, className, children }: MonzaArticleActionsProps) {
  return (
    <div className={cn('sticky top-0 z-10', className)}>
      <div className="flex w-fit max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border-4 border-black bg-menu px-4 py-2 hover:bg-black lg:ml-auto lg:min-h-20">
        <ArticleMenuButton onClick={scrollToTop}>TOP</ArticleMenuButton>
        <ArticleMenuButton>HIGHLIGHT</ArticleMenuButton>
        <ArticleMenuButton>LOVE</ArticleMenuButton>
        <FiloToggle label="PIN" item={item} />
        <FiloToggle label="SAVE" item={item} />
        <HistoryButton />
        <TextSizeButton />
        <ReadModeButton />
        <ListsButton content={{ id: item.url }} contentType="link" external={item} />
        <ShareButton url={item.url} />
        {children}
      </div>
    </div>
  )
}
