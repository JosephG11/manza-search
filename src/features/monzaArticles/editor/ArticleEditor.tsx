'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ConvexError } from 'convex/values'
import { Eye, Loader2, Plus, Save, Send, Trash2, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ArticleAdsContainer } from '@/features/articles/components/ArticleAds/ArticleAdsContainer'
import { ArticleMenuButton } from '@/features/articles/components/ArticleMenuButton'
import type { ArticleAd } from '@/payload-types'
import { getErrorMessage } from '@/features/indexBrowser/errors'
import { BottomMenu } from '@/features/shared/components/BottomMenu'
import { useMutationState } from '@/hooks/useMutationState'
import { api } from '../../../../convex/_generated/api'
import type { Id } from '../../../../convex/_generated/dataModel'
import { MonzaArticleActions } from '../components/MonzaArticleActions'
import { MonzaArticleSidebar, MonzaArticleSidebarMobile } from '../components/MonzaArticleSidebar'
import { MonzaScopeSection } from '../components/MonzaScopeSection'
import { resolveArticleSlug } from '../server/actions'
import {
  SECTION_TYPES,
  sectionAnchorId,
  type ArticleAuthor,
  type ArticleSectionData,
  type ArticleSource,
  type CloudinaryImage,
  type EditableSectionType,
} from '../types'
import { ImageSlot } from './ImageSlot'
import { SectionEditor } from './SectionEditor'
import { ContainerSectionEditor } from '@/features/pocket/components/ContainerSectionEditor'
import type { PocketKind } from '@/features/pocket/types'

export type ArticleEditorInitial = {
  articleId: Id<'articles'>
  slug: string
  title: string
  status: 'draft' | 'published'
  hero?: CloudinaryImage
  authors: ArticleAuthor[]
  sources: ArticleSource[]
  sections: ArticleSectionData[]
  sidebarLinks: { label: string; sectionKey: string }[]
}

type ArticleEditorProps = {
  initial?: ArticleEditorInitial
  authorName: string
  ads?: ArticleAd | null
}

const CONTAINER_OPTIONS: { kind: PocketKind; label: string; description: string }[] = [
  { kind: 'article', label: 'Articles', description: 'Link Manza and existing articles' },
  { kind: 'book', label: 'Books', description: 'Books from the library' },
  { kind: 'music', label: 'Music', description: 'Albums from Manza Studios' },
]

const newKey = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12)

function AddSectionMenu({
  onAdd,
  children,
}: {
  onAdd: (type: EditableSectionType | 'container', containerKind?: PocketKind) => void
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-72 rounded-lg border-2 border-black bg-menu p-2 font-serif text-white">
        <p className="px-2 pb-1 text-sm text-white/70">New section layout</p>
        <ul className="flex flex-col">
          {SECTION_TYPES.map((option) => (
            <li key={option.type}>
              <button
                type="button"
                onClick={() => {
                  onAdd(option.type)
                  setOpen(false)
                }}
                className="w-full rounded px-2 py-1 text-left hover:bg-white/10"
              >
                <span className="block">{option.label}</span>
                <span className="block text-xs text-white/60">{option.description}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 border-t border-white/20 px-2 pb-1 pt-2 text-sm text-white/70">
          Container (content from the pocket)
        </p>
        <ul className="flex flex-col">
          {CONTAINER_OPTIONS.map((option) => (
            <li key={option.kind}>
              <button
                type="button"
                onClick={() => {
                  onAdd('container', option.kind)
                  setOpen(false)
                }}
                className="w-full rounded px-2 py-1 text-left hover:bg-white/10"
              >
                <span className="block">{option.label}</span>
                <span className="block text-xs text-white/60">{option.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

// Article page in edit mode: same layout as the published page (sidebar, actions bar, scope
// section), with the title, hero and sections editable in place. Saves the whole article.
export function ArticleEditor({ initial, authorName, ads }: ArticleEditorProps) {
  const router = useRouter()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [hero, setHero] = useState<CloudinaryImage | undefined>(initial?.hero)
  const [sections, setSections] = useState<ArticleSectionData[]>(initial?.sections ?? [])
  const [status, setStatus] = useState(initial?.status ?? 'draft')
  // Sections the editor pinned as sidebar shortcuts (RFC 009 phase 2), in sidebar order.
  const [shortcutKeys, setShortcutKeys] = useState<string[]>(
    initial?.sidebarLinks.map((link) => link.sectionKey) ?? [],
  )
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  const { mutate: createArticle } = useMutationState(api.articles.create)
  const { mutate: updateArticle } = useMutationState(api.articles.update)
  const { mutate: removeArticle, pending: removing } = useMutationState(api.articles.remove)

  const url = initial ? `/articles/${initial.slug}` : '/articles/new'
  const authors = initial?.authors ?? [{ name: authorName }]

  const sectionTitles = useMemo(
    () =>
      sections
        .filter((section) => section.label.trim())
        .map((section) => ({ id: sectionAnchorId(section.key), title: section.label.trim() })),
    [sections],
  )

  // Ads don't depend on the editor state; keep them out of every keystroke re-render.
  const adsBlock = useMemo(() => (ads ? <ArticleAdsContainer ads={ads} /> : null), [ads])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function change<T>(setter: React.Dispatch<React.SetStateAction<T>>) {
    return (value: React.SetStateAction<T>) => {
      setter(value)
      setDirty(true)
    }
  }
  const editSections = change(setSections)
  const editShortcuts = change(setShortcutKeys)

  const sidebarLinks = shortcutKeys.flatMap((key) => {
    const label = sections.find((section) => section.key === key)?.label.trim()
    return label ? [{ sectionKey: key, label }] : []
  })
  const firstImageSection = sections.find((section) => section.images?.length)
  const sidebarProps = {
    articleId: initial?.articleId,
    authors,
    sources: initial?.sources ?? [],
    sectionTitles,
    sidebarLinks,
    imagesHref: firstImageSection ? `#${sectionAnchorId(firstImageSection.key)}` : undefined,
    url,
  }

  function addSection(type: EditableSectionType | 'container', containerKind?: PocketKind) {
    const key = newKey()
    const section: ArticleSectionData =
      type === 'container'
        ? { key, label: '', type, containerKind, items: [] }
        : { key, label: '', type, images: [] }
    editSections((current) => [...current, section])
    requestAnimationFrame(() =>
      document.getElementById(sectionAnchorId(key))?.scrollIntoView({ behavior: 'smooth' }),
    )
  }

  function moveSection(index: number, direction: -1 | 1) {
    editSections((current) => {
      const target = index + direction
      if (target < 0 || target >= current.length) return current
      const next = [...current]
      ;[next[index], next[target]] = [next[target]!, next[index]!]
      return next
    })
  }

  function removeSection(key: string) {
    if (!window.confirm('Delete this section?')) return
    editSections((current) => current.filter((section) => section.key !== key))
  }

  async function save(nextStatus: 'draft' | 'published') {
    if (!title.trim()) {
      toast.error('Give the article a title first')
      return
    }

    const payload = {
      title,
      status: nextStatus,
      hero,
      sections: sections.map(({ key, label, type, content, images, containerKind, items }) => ({
        key,
        label,
        type,
        content,
        images,
        containerKind: containerKind ?? undefined,
        items: items ?? undefined,
      })),
      sidebarLinks,
    }

    setSaving(true)
    try {
      if (initial) {
        await updateArticle({ articleId: initial.articleId, ...payload })
        setStatus(nextStatus)
        setDirty(false)
        toast.success(nextStatus === 'published' ? 'Article published!' : 'Draft saved!')
        router.refresh()
      } else {
        let result: { slug: string } | undefined
        for (let attempt = 0; attempt < 2 && !result; attempt++) {
          const slug = await resolveArticleSlug(title)
          try {
            result = await createArticle({ ...payload, slug })
          } catch (error) {
            const slugTaken = error instanceof ConvexError && /slug/i.test(String(error.data))
            if (!slugTaken || attempt === 1) throw error
          }
        }
        setDirty(false)
        toast.success(nextStatus === 'published' ? 'Article published!' : 'Draft saved!')
        router.replace(`/articles/${result!.slug}/edit`)
      }
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!initial || !window.confirm('Delete this article? It will disappear from every page.')) {
      return
    }
    try {
      await removeArticle({ articleId: initial.articleId })
      setDirty(false)
      toast.success('Article deleted')
      router.replace('/articles')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const busy = saving || removing

  const editorActions = (
    <>
      <span className="mx-1 hidden h-8 w-px bg-white/30 sm:block" />
      <AddSectionMenu onAdd={addSection}>
        <ArticleMenuButton dark className="gap-1">
          <Plus className="size-4" /> ADD SECTION
        </ArticleMenuButton>
      </AddSectionMenu>
      <ArticleMenuButton dark className="gap-1" disabled={busy} onClick={() => save('draft')}>
        {saving ? (
          <Loader2 className="size-4 animate-spin" />
        ) : status === 'published' ? (
          <Undo2 className="size-4" />
        ) : (
          <Save className="size-4" />
        )}
        {status === 'published' ? 'UNPUBLISH' : 'SAVE DRAFT'}
      </ArticleMenuButton>
      <ArticleMenuButton
        dark
        className="gap-1 text-yellow-200"
        disabled={busy}
        onClick={() => save('published')}
      >
        <Send className="size-4" /> {status === 'published' ? 'UPDATE' : 'PUBLISH'}
      </ArticleMenuButton>
    </>
  )

  return (
    <article className="pb-16">
      <div className="flex flex-wrap items-center justify-center gap-3 bg-black px-4 py-2 font-serif text-white">
        <span>
          {initial ? 'Editing' : 'New article'} ·{' '}
          <strong>{status === 'published' ? 'Published' : 'Draft'}</strong>
          {dirty && ' · unsaved changes'}
        </span>
        {initial && (
          <>
            <Link
              href={url}
              className="flex items-center gap-1 underline hover:text-secondary-blue"
            >
              <Eye className="size-4" /> View page
            </Link>
            <button
              type="button"
              onClick={handleDelete}
              disabled={busy}
              className="flex items-center gap-1 underline hover:text-red-400"
            >
              <Trash2 className="size-4" /> Delete
            </button>
          </>
        )}
      </div>

      <div className="flex">
        <MonzaArticleSidebar {...sidebarProps} />

        <div className="flex w-full min-w-0 flex-col">
          <div className="flex flex-wrap items-start gap-1 px-1 lg:px-0">
            <MonzaArticleSidebarMobile {...sidebarProps} />
            <MonzaArticleActions
              item={{
                url,
                title: title || 'Untitled article',
                thumbnail: hero?.url,
                source: 'Manza',
              }}
              className="min-w-0 flex-1"
            >
              {editorActions}
            </MonzaArticleActions>
          </div>

          <MonzaScopeSection
            title={
              <input
                value={title}
                onChange={(event) => change(setTitle)(event.target.value)}
                placeholder="Article title"
                aria-label="Article title"
                maxLength={160}
                className="w-full border-b-2 border-dashed border-neutral-400 bg-transparent font-serif text-3xl focus:border-black focus:outline-none"
              />
            }
            heroImage={<ImageSlot image={hero} label="Add hero image" onChange={change(setHero)} />}
            sectionTitles={sectionTitles}
          />

          {adsBlock}

          {sections.map((section, index) => {
            const common = {
              section,
              index,
              total: sections.length,
              onChange: (next: ArticleSectionData) =>
                editSections((current) =>
                  current.map((item) => (item.key === next.key ? next : item)),
                ),
              onMove: (direction: -1 | 1) => moveSection(index, direction),
              onRemove: () => removeSection(section.key),
              isShortcut: shortcutKeys.includes(section.key),
              onToggleShortcut: () =>
                editShortcuts((current) =>
                  current.includes(section.key)
                    ? current.filter((key) => key !== section.key)
                    : [...current, section.key],
                ),
            }
            return section.type === 'container' ? (
              <ContainerSectionEditor
                key={section.key}
                {...common}
                excludeKey={initial ? `article:convex:${initial.articleId}` : undefined}
              />
            ) : (
              <SectionEditor key={section.key} {...common} />
            )
          })}

          <div className="flex justify-center p-4">
            <AddSectionMenu onAdd={addSection}>
              <button
                type="button"
                className="flex items-center gap-2 rounded-xl border-4 border-dashed border-black px-6 py-3 font-serif text-lg hover:bg-slate-100"
              >
                <Plus className="size-5" /> Add section
              </button>
            </AddSectionMenu>
          </div>
        </div>
      </div>

      <BottomMenu />
    </article>
  )
}
