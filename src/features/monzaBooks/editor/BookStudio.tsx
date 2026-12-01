'use client'

import React, { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilePlus2,
  Info,
  Loader2,
  Save,
  Send,
  ShoppingBag,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { getErrorMessage } from '@/features/indexBrowser/errors'
import { ImageSlot } from '@/features/monzaArticles/editor/ImageSlot'
import { RichTextEditor } from '@/features/monzaArticles/editor/RichTextEditor'
import type { CloudinaryImage } from '@/features/monzaArticles/types'
import { useMutationState } from '@/hooks/useMutationState'
import { cn } from '@/utilities/ui'
import { api } from '../../../../convex/_generated/api'
import type { Doc, Id } from '../../../../convex/_generated/dataModel'
import type { RichTextState } from '../../../../convex/lib/richText'
import { toPayloadBook, type MonzaBookWithPages } from '../toPayloadBook'

const BookReader = dynamic(
  () => import('@/features/bookReader/components/BookReader').then((m) => m.BookReader),
  { ssr: false },
)

export type StudioPage = {
  key: string
  chapterTitle?: string
  content?: RichTextState
  image?: CloudinaryImage
  caption?: string
}

type BookMeta = NonNullable<Doc<'books'>['meta']>

export type BookStudioInitial = {
  bookId: Id<'books'>
  title: string
  authorName: string
  authorImage?: CloudinaryImage
  summary?: string
  information?: string
  meta?: BookMeta
  cover?: CloudinaryImage
  shop?: Doc<'books'>['shop']
  status: 'draft' | 'published'
  pages: StudioPage[]
}

const newKey = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12)

const menuButton =
  'flex h-9 items-center gap-1 rounded bg-secondary-blue px-3 font-serif text-white hover:bg-secondary-blue/80 disabled:opacity-40'
const panel = 'w-80 border-2 border-black bg-black p-3 font-serif text-white'
const field = 'w-full rounded border border-white/30 bg-white px-2 py-1 text-sm text-black'

function TextPopover({
  label,
  title,
  value,
  onChange,
  children,
}: {
  label: React.ReactNode
  title: string
  value: string
  onChange: (value: string) => void
  children?: React.ReactNode
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className={menuButton} title={title} aria-label={title}>
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent className={panel}>
        <p className="mb-2 text-lg">{title}</p>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={6}
          maxLength={5000}
          className={cn(field, 'resize-y')}
        />
        {children}
      </PopoverContent>
    </Popover>
  )
}

// Monza Studios (RFC 011): the book reader in edit mode. Cover first, then pages written with
// the same editor as articles; numbering is automatic and chapter titles become anchors.
export function BookStudio({
  initial,
  defaultAuthor,
}: {
  initial?: BookStudioInitial
  defaultAuthor: string
}) {
  const router = useRouter()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [authorName, setAuthorName] = useState(initial?.authorName ?? defaultAuthor)
  const [authorImage, setAuthorImage] = useState(initial?.authorImage)
  const [summary, setSummary] = useState(initial?.summary ?? '')
  const [information, setInformation] = useState(initial?.information ?? '')
  const [meta, setMeta] = useState<BookMeta>(initial?.meta ?? {})
  const [cover, setCover] = useState(initial?.cover)
  const [shop, setShop] = useState({
    name: initial?.shop?.name ?? '',
    url: initial?.shop?.url ?? '',
    price: initial?.shop?.price?.toString() ?? '',
  })
  const [pages, setPages] = useState<StudioPage[]>(initial?.pages ?? [])
  const [status, setStatus] = useState(initial?.status ?? 'draft')
  // 0 = cover, N = page N.
  const [current, setCurrent] = useState(0)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  const { mutate: createBook } = useMutationState(api.books.create)
  const { mutate: updateBook } = useMutationState(api.books.update)
  const { mutate: removeBook, pending: removing } = useMutationState(api.books.remove)

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function edit<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value)
      setDirty(true)
    }
  }

  const page = current > 0 ? pages[current - 1] : undefined

  function updatePage(next: Partial<StudioPage>) {
    if (!page) return
    setPages((all) => all.map((item) => (item.key === page.key ? { ...item, ...next } : item)))
    setDirty(true)
  }

  function addPage() {
    const key = newKey()
    setPages((all) => {
      const next = [...all]
      next.splice(current, 0, { key })
      return next
    })
    setCurrent((value) => value + 1)
    setDirty(true)
  }

  function removePage() {
    if (!page || !window.confirm(`Delete page ${current}?`)) return
    setPages((all) => all.filter((item) => item.key !== page.key))
    setCurrent((value) => Math.min(value, pages.length - 1))
    setDirty(true)
  }

  function movePage(direction: -1 | 1) {
    const from = current - 1
    const to = from + direction
    if (!page || to < 0 || to >= pages.length) return
    setPages((all) => {
      const next = [...all]
      ;[next[from], next[to]] = [next[to]!, next[from]!]
      return next
    })
    setCurrent(to + 1)
    setDirty(true)
  }

  // Page selector anchors: cover, chapter titles and every page.
  const anchors = useMemo(() => {
    const list: { value: number; label: string; chapter?: boolean }[] = [
      { value: 0, label: 'Cover' },
    ]
    pages.forEach((item, index) => {
      if (item.chapterTitle?.trim())
        list.push({ value: index + 1, label: item.chapterTitle.trim(), chapter: true })
      list.push({ value: index + 1, label: `Page ${index + 1}` })
    })
    return list
  }, [pages])

  function buildPayload(nextStatus: 'draft' | 'published') {
    const price = shop.price.trim() === '' ? undefined : Number(shop.price)
    return {
      title,
      authorName,
      authorImage,
      summary: summary || undefined,
      information: information || undefined,
      meta,
      cover,
      shop:
        shop.name || shop.url || price !== undefined
          ? { name: shop.name, url: shop.url || undefined, price }
          : undefined,
      status: nextStatus,
      pages: pages.map(({ key, chapterTitle, content, image, caption }) => ({
        key,
        chapterTitle: chapterTitle || undefined,
        content,
        image,
        caption: caption || undefined,
      })),
    }
  }

  // Live preview in the real reader.
  const previewBook = useMemo(() => {
    const payload = buildPayload(status)
    const now = Date.now()
    const book = {
      _id: (initial?.bookId ?? 'preview') as Id<'books'>,
      _creationTime: now,
      ...payload,
      titleLower: '',
      authorId: '' as Id<'users'>,
      updatedAt: now,
      pages: payload.pages.map((item, order) => ({
        ...item,
        _id: item.key as Id<'bookPages'>,
        _creationTime: now,
        bookId: '' as Id<'books'>,
        order,
      })),
    } as unknown as MonzaBookWithPages
    return toPayloadBook(book)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, authorName, authorImage, summary, information, meta, cover, shop, pages, status])

  async function save(nextStatus: 'draft' | 'published') {
    if (!title.trim()) return toast.error('Give the book a title first')
    if (!authorName.trim()) return toast.error('Add the author name')
    if (shop.price.trim() && Number.isNaN(Number(shop.price)))
      return toast.error('Price must be a number')

    setSaving(true)
    try {
      if (initial) {
        await updateBook({ bookId: initial.bookId, ...buildPayload(nextStatus) })
        setStatus(nextStatus)
        setDirty(false)
        toast.success(nextStatus === 'published' ? 'Book published!' : 'Draft saved!')
        router.refresh()
      } else {
        const bookId = await createBook(buildPayload(nextStatus))
        setDirty(false)
        toast.success(nextStatus === 'published' ? 'Book published!' : 'Draft saved!')
        router.replace(`/books/${bookId}/edit`)
      }
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!initial || !window.confirm('Delete this book? It will disappear from every page.')) return
    try {
      await removeBook({ bookId: initial.bookId })
      setDirty(false)
      toast.success('Book deleted')
      router.replace('/books')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const busy = saving || removing

  return (
    <div className="container flex flex-col items-center gap-4 py-8">
      <div className="flex w-full max-w-[700px] flex-wrap items-center justify-between gap-2 rounded bg-black px-4 py-2 font-serif text-white">
        <span>
          Manza Studios · <strong>{status === 'published' ? 'Published' : 'Draft'}</strong>
          {dirty && ' · unsaved changes'}
        </span>
        <div className="flex flex-wrap gap-2">
          <BookReader book={previewBook}>
            <button type="button" className={menuButton}>
              <Eye className="size-4" /> Preview
            </button>
          </BookReader>
          <button
            type="button"
            className={menuButton}
            disabled={busy}
            onClick={() => save('draft')}
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {status === 'published' ? 'Unpublish' : 'Save draft'}
          </button>
          <button
            type="button"
            className={cn(menuButton, 'bg-yellow-500 text-black hover:bg-yellow-400')}
            disabled={busy}
            onClick={() => save('published')}
          >
            <Send className="size-4" /> {status === 'published' ? 'Update' : 'Publish'}
          </button>
          {initial && (
            <button
              type="button"
              className={cn(menuButton, 'bg-red-700')}
              disabled={busy}
              onClick={handleDelete}
            >
              <Trash2 className="size-4" /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="flex h-[85vh] min-h-[640px] w-full max-w-[700px] flex-col gap-3 border-4 border-black bg-primary-blue p-2 font-serif sm:p-6">
        <input
          value={title}
          onChange={(event) => edit(setTitle)(event.target.value)}
          placeholder="Book title"
          aria-label="Book title"
          maxLength={160}
          className="border-b-2 border-dashed border-white/50 bg-transparent px-4 text-3xl capitalize text-white placeholder:normal-case placeholder:text-white/50 focus:border-white focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-black p-3">
          <div className="flex items-center gap-2">
            <div className="size-10 shrink-0 overflow-hidden rounded-full bg-white">
              <ImageSlot
                image={authorImage}
                label="+"
                onChange={edit(setAuthorImage)}
                className="text-xs"
              />
            </div>
            <input
              value={authorName}
              onChange={(event) => edit(setAuthorName)(event.target.value)}
              placeholder="Author"
              aria-label="Author name"
              maxLength={80}
              className="h-9 w-36 rounded bg-white/10 px-2 text-white placeholder:text-white/50"
            />
          </div>

          <TextPopover label="S" title="Summary" value={summary} onChange={edit(setSummary)} />

          <TextPopover
            label={<Info className="size-4" />}
            title="Information"
            value={information}
            onChange={edit(setInformation)}
          >
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              {(
                [
                  ['publisher', 'Publisher'],
                  ['publishedAt', 'Published'],
                  ['language', 'Language'],
                  ['audience', 'Audience'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex flex-col gap-1">
                  {label}
                  <input
                    value={meta[key] ?? ''}
                    onChange={(event) =>
                      edit(setMeta)({ ...meta, [key]: event.target.value || undefined })
                    }
                    className={field}
                  />
                </label>
              ))}
              <label className="col-span-2 flex flex-col gap-1">
                Genres (comma separated)
                <input
                  value={meta.genre?.join(', ') ?? ''}
                  onChange={(event) =>
                    edit(setMeta)({
                      ...meta,
                      genre: event.target.value
                        .split(',')
                        .map((genre) => genre.trim())
                        .filter(Boolean),
                    })
                  }
                  className={field}
                />
              </label>
            </div>
          </TextPopover>

          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className={menuButton} title="Shop" aria-label="Shop">
                <ShoppingBag className="size-4" />
              </button>
            </PopoverTrigger>
            <PopoverContent className={panel}>
              <p className="mb-2 text-lg">Shop</p>
              <div className="flex flex-col gap-2 text-xs">
                {(
                  [
                    ['name', 'Shop name', 'text'],
                    ['url', 'Link (https://…)', 'url'],
                    ['price', 'Price (USD)', 'number'],
                  ] as const
                ).map(([key, label, type]) => (
                  <label key={key} className="flex flex-col gap-1">
                    {label}
                    <input
                      type={type}
                      min={type === 'number' ? 0 : undefined}
                      step={type === 'number' ? '0.01' : undefined}
                      value={shop[key]}
                      onChange={(event) => edit(setShop)({ ...shop, [key]: event.target.value })}
                      className={field}
                    />
                  </label>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          <select
            value={current}
            onChange={(event) => setCurrent(Number(event.target.value))}
            aria-label="Go to page"
            className="h-9 min-w-0 flex-1 rounded bg-white px-2 text-black"
          >
            {anchors.map((anchor, index) => (
              <option
                key={index}
                value={anchor.value}
                className={cn(anchor.chapter && 'font-bold')}
              >
                {anchor.chapter ? `§ ${anchor.label}` : anchor.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={menuButton}
            onClick={addPage}
            title="Add a page after this one"
          >
            <FilePlus2 className="size-4" /> Page
          </button>
        </div>

        <div className="flex min-h-0 flex-1 items-stretch gap-1">
          <button
            type="button"
            className="hidden items-center rounded-l bg-black/40 px-1 text-white disabled:opacity-30 sm:flex"
            disabled={current === 0}
            onClick={() => setCurrent((value) => value - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </button>

          <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-white p-4">
            {current === 0 ? (
              <div className="flex h-full min-h-80 flex-col gap-2">
                <p className="text-sm text-muted-foreground">Step 1: the cover</p>
                <div className="relative flex-1">
                  <ImageSlot image={cover} label="Add cover" onChange={edit(setCover)} />
                </div>
                {pages.length === 0 && (
                  <button type="button" className={cn(menuButton, 'self-center')} onClick={addPage}>
                    <FilePlus2 className="size-4" /> Step 2: write the first page
                  </button>
                )}
              </div>
            ) : page ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => movePage(-1)}
                      disabled={current === 1}
                      aria-label="Move page earlier"
                      className="rounded border p-1 disabled:opacity-30"
                    >
                      <ArrowLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePage(1)}
                      disabled={current === pages.length}
                      aria-label="Move page later"
                      className="rounded border p-1 disabled:opacity-30"
                    >
                      <ArrowRight className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={removePage}
                      aria-label="Delete page"
                      className="rounded border p-1 hover:bg-red-100"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <span>Page: {current}</span>
                </div>

                <input
                  value={page.chapterTitle ?? ''}
                  onChange={(event) => updatePage({ chapterTitle: event.target.value })}
                  placeholder="Chapter title (optional: starts a new chapter here)"
                  aria-label="Chapter title"
                  maxLength={120}
                  className="border-b border-dashed border-neutral-400 text-2xl focus:border-black focus:outline-none"
                />

                <div className="relative h-56 w-full shrink-0">
                  <ImageSlot
                    image={page.image}
                    label="Add an image (optional)"
                    onChange={(image) => updatePage({ image })}
                  />
                </div>
                {page.image && (
                  <input
                    value={page.caption ?? ''}
                    onChange={(event) => updatePage({ caption: event.target.value })}
                    placeholder="Caption"
                    aria-label="Image caption"
                    maxLength={200}
                    className="text-center italic focus:outline-none"
                  />
                )}

                <RichTextEditor
                  key={page.key}
                  value={page.content}
                  onChange={(content) => updatePage({ content })}
                  ariaLabel={`Page ${current} text`}
                  placeholder="Write the page…"
                />
              </>
            ) : null}
          </div>

          <button
            type="button"
            className="hidden items-center rounded-r bg-black/40 px-1 text-white disabled:opacity-30 sm:flex"
            disabled={current >= pages.length}
            onClick={() => setCurrent((value) => value + 1)}
            aria-label="Next page"
          >
            <ChevronRight />
          </button>
        </div>

        <div className="flex justify-between gap-2 sm:hidden">
          <button
            type="button"
            className={menuButton}
            disabled={current === 0}
            onClick={() => setCurrent((value) => value - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            className={menuButton}
            disabled={current >= pages.length}
            onClick={() => setCurrent((value) => value + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </div>
  )
}
