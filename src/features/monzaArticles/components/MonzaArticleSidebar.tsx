'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery } from 'convex/react'
import { Globe, Pencil, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ArticleMenuButton } from '@/features/articles/components/ArticleMenuButton'
import { ArticlePopoverButton } from '@/features/articles/components/ArticlePopoverButton'
import { getErrorMessage } from '@/features/indexBrowser/errors'
import { getFaviconUrl, getHostname } from '@/features/linkStack/utils'
import { DropdownMenu } from '@/features/shared/components/DropdownMenu'
import { useMutationState } from '@/hooks/useMutationState'
import type { sectionTitle } from '@/utilities/getSectionTitles'
import scrollToTop from '@/utilities/scrollToTop'
import { api } from '../../../../convex/_generated/api'
import type { Doc, Id } from '../../../../convex/_generated/dataModel'
import { sectionAnchorId, type ArticleAuthor, type ArticleSource } from '../types'

type SidebarLink = Doc<'articles'>['sidebarLinks'][number]

export type MonzaArticleSidebarProps = {
  // Missing while the article hasn't been saved yet (editor on /articles/new).
  articleId?: Id<'articles'>
  authors: ArticleAuthor[]
  sources: ArticleSource[]
  sectionTitles: sectionTitle[]
  sidebarLinks?: SidebarLink[]
  imagesHref?: string
  url: string
}

const MenuSeparator = () => <div className="mb-2 h-1 w-full bg-black" />

const panelClass =
  'w-72 rounded-lg border-2 border-black bg-menu p-3 font-serif text-white shadow-lg'

const inputClass =
  'h-9 w-full rounded border border-white/40 bg-white px-2 text-sm text-black placeholder:text-neutral-500'

function scrollToSection(key: string) {
  document.getElementById(sectionAnchorId(key))?.scrollIntoView({ behavior: 'smooth' })
}

function PanelHeader({
  title,
  editable,
  editing,
  onToggle,
  editLabel,
}: {
  title: string
  editable: boolean
  editing: boolean
  onToggle: () => void
  editLabel: string
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <span className="text-lg">{title}</span>
      {editable && (
        <button
          type="button"
          onClick={onToggle}
          aria-label={editing ? 'Close' : editLabel}
          title={editing ? 'Close' : editLabel}
          className="rounded p-1 hover:bg-white/10"
        >
          {editing ? <X className="size-4" /> : <Pencil className="size-4" />}
        </button>
      )}
    </div>
  )
}

function AuthorsPopover({
  articleId,
  authors,
}: {
  articleId?: Id<'articles'>
  authors: ArticleAuthor[]
}) {
  const router = useRouter()
  const role = useQuery(api.articles.viewerRole)
  const [editing, setEditing] = useState(false)
  const [credit, setCredit] = useState('')
  const { mutate: addCredit, pending: adding } = useMutationState(api.articles.addAuthorCredit)
  const { mutate: removeCredit, pending: removing } = useMutationState(
    api.articles.removeAuthorCredit,
  )

  const canEdit = !!articleId && !!role?.isEditor
  const alreadyCredited = authors.some((author) => author.userId && author.userId === role?.userId)

  async function run(action: () => Promise<unknown>, message: string) {
    try {
      await action()
      toast.success(message)
      router.refresh()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Popover onOpenChange={(open) => !open && setEditing(false)}>
      <PopoverTrigger asChild>
        <ArticleMenuButton>Authors</ArticleMenuButton>
      </PopoverTrigger>
      <PopoverContent side="right" className={panelClass}>
        <PanelHeader
          title="Authors"
          editable={canEdit}
          editing={editing}
          onToggle={() => setEditing((value) => !value)}
          editLabel="Credit yourself"
        />

        <ul className="flex flex-col gap-1">
          {authors.length === 0 && <li className="text-white/60">No authors yet.</li>}
          {authors.map((author, index) => {
            const removable =
              editing && (role?.isAdmin || (author.userId && author.userId === role?.userId))
            return (
              <li
                key={`${author.name}-${index}`}
                className="flex items-center justify-between gap-2"
              >
                <span>
                  {author.name}
                  {author.role && <span className="text-white/60"> | {author.role}</span>}
                </span>
                {removable && (
                  <button
                    type="button"
                    disabled={removing}
                    onClick={() => run(() => removeCredit({ articleId, index }), 'Author removed')}
                    aria-label={`Remove ${author.name}`}
                    className="hover:text-red-400"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>

        {editing && !alreadyCredited && (
          <form
            className="mt-3 flex flex-col gap-2 border-t border-white/20 pt-3"
            onSubmit={(event) => {
              event.preventDefault()
              run(
                () => addCredit({ articleId, role: credit || undefined }),
                'You were added as an author',
              ).then(() => setCredit(''))
            }}
          >
            <input
              value={credit}
              onChange={(event) => setCredit(event.target.value)}
              placeholder="Your role (optional), e.g. Web Dev"
              maxLength={40}
              className={inputClass}
            />
            <button
              type="submit"
              disabled={adding}
              className="h-9 rounded bg-white font-sans text-sm text-black hover:bg-white/80 disabled:opacity-50"
            >
              Add my name
            </button>
          </form>
        )}
      </PopoverContent>
    </Popover>
  )
}

function SourceIcon({ url }: { url: string }) {
  const [failed, setFailed] = useState(false)
  const internal = url.startsWith('/')

  return (
    <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white">
      {internal || failed ? (
        <Globe className="size-5 text-black" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={getFaviconUrl(url)} alt="" className="size-5" onError={() => setFailed(true)} />
      )}
    </span>
  )
}

// Other verified sources, with the Link Stack look (favicon, name, host). Admins add/remove.
function SourcesPopover({
  articleId,
  sources,
}: {
  articleId?: Id<'articles'>
  sources: ArticleSource[]
}) {
  const router = useRouter()
  const role = useQuery(api.articles.viewerRole)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ url: '', name: '' })
  const { mutate: addSource, pending: adding } = useMutationState(api.articles.addSource)
  const { mutate: removeSource, pending: removing } = useMutationState(api.articles.removeSource)

  const canEdit = !!articleId && !!role?.isAdmin

  async function run(action: () => Promise<unknown>, message: string) {
    try {
      await action()
      toast.success(message)
      router.refresh()
      return true
    } catch (error) {
      toast.error(getErrorMessage(error))
      return false
    }
  }

  return (
    <Popover onOpenChange={(open) => !open && setEditing(false)}>
      <PopoverTrigger asChild>
        <ArticleMenuButton dark>OVS</ArticleMenuButton>
      </PopoverTrigger>
      <PopoverContent side="right" className={panelClass}>
        <PanelHeader
          title="Other verified sources"
          editable={canEdit}
          editing={editing}
          onToggle={() => setEditing((value) => !value)}
          editLabel="Edit sources"
        />

        {editing && (
          <form
            className="mb-3 flex flex-col gap-2 border-b border-white/20 pb-3"
            onSubmit={async (event) => {
              event.preventDefault()
              const ok = await run(() => addSource({ articleId, ...form }), 'Source added')
              if (ok) setForm({ url: '', name: '' })
            }}
          >
            <input
              value={form.url}
              onChange={(event) => setForm({ ...form, url: event.target.value })}
              placeholder="https://www.example.com or /articles/…"
              required
              className={inputClass}
            />
            <div className="flex gap-2">
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Name (optional)"
                maxLength={80}
                className={inputClass}
              />
              <button
                type="submit"
                disabled={adding}
                className="h-9 shrink-0 rounded bg-white px-3 font-sans text-sm text-black hover:bg-white/80 disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </form>
        )}

        <ul className="custom-scrollbar flex max-h-80 flex-col gap-1 overflow-y-auto">
          {sources.length === 0 && <li className="text-white/60">No sources yet.</li>}
          {sources.map((source, index) => {
            const internal = source.url.startsWith('/')
            return (
              <li
                key={source.url}
                className="flex items-center gap-3 rounded-primary px-1 py-1 hover:bg-white/10"
              >
                <SourceIcon url={source.url} />
                <a
                  href={source.url}
                  target={internal ? undefined : '_blank'}
                  rel={internal ? undefined : 'noopener noreferrer'}
                  title={source.url}
                  className="min-w-0 flex-1 hover:underline"
                >
                  <span className="block truncate">{source.name}</span>
                  <span className="block truncate text-xs text-white/60">
                    {internal ? 'Manza' : getHostname(source.url)}
                  </span>
                </a>
                {editing && (
                  <button
                    type="button"
                    disabled={removing}
                    onClick={() => run(() => removeSource({ articleId, index }), 'Source removed')}
                    aria-label={`Remove ${source.name}`}
                    className="shrink-0 hover:text-red-400"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

function MonzaLeftMenu({
  articleId,
  authors,
  sources,
  sectionTitles,
  sidebarLinks = [],
  imagesHref,
}: MonzaArticleSidebarProps) {
  return (
    <>
      <div className="flex flex-col items-center gap-4">
        <ArticleMenuButton onClick={scrollToTop}>TOP</ArticleMenuButton>
        {imagesHref ? (
          <ArticleMenuButton asChild>
            <Link href={imagesHref}>IMG</Link>
          </ArticleMenuButton>
        ) : (
          <ArticleMenuButton disabled>IMG</ArticleMenuButton>
        )}
        <ArticleMenuButton disabled>VIDS</ArticleMenuButton>
      </div>

      <MenuSeparator />

      <div className="flex flex-col items-center gap-4">
        <ArticlePopoverButton data={sectionTitles} dark>
          TBL
        </ArticlePopoverButton>
        <ArticleMenuButton disabled>Articles</ArticleMenuButton>
        <ArticleMenuButton disabled>SHOP</ArticleMenuButton>

        {/* Modular shortcuts chosen by the editor: jump straight to a section. */}
        {sidebarLinks.map((link) => (
          <ArticleMenuButton
            key={link.sectionKey}
            className="max-w-24 truncate"
            title={link.label}
            onClick={() => scrollToSection(link.sectionKey)}
          >
            {link.label}
          </ArticleMenuButton>
        ))}

        <AuthorsPopover articleId={articleId} authors={authors} />
      </div>

      <MenuSeparator />

      <div className="flex flex-col items-center">
        <SourcesPopover articleId={articleId} sources={sources} />
      </div>
    </>
  )
}

// Left sidebar (TOP, IMG, VIDS, TBL, Articles, SHOP, shortcuts, Authors, OVS). TBL comes from
// the section labels, so it's always in sync with the page.
export function MonzaArticleSidebar(props: MonzaArticleSidebarProps) {
  return (
    <div className="sticky top-0 hidden min-h-[650px] w-28 shrink-0 flex-col rounded-r-xl border-4 border-black bg-menu py-4 hover:bg-black lg:flex">
      <MonzaLeftMenu {...props} />
    </div>
  )
}

export function MonzaArticleSidebarMobile(props: MonzaArticleSidebarProps) {
  return (
    <div className="px-1 lg:hidden">
      <DropdownMenu label="Resources">
        <MonzaLeftMenu {...props} />
      </DropdownMenu>
    </div>
  )
}
