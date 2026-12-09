'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FileAudio,
  Info,
  Loader2,
  Save,
  Send,
  ShoppingBag,
  Trash2,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { getErrorMessage } from '@/features/indexBrowser/errors'
import { ImageSlot } from '@/features/monzaArticles/editor/ImageSlot'
import type { CloudinaryImage } from '@/features/monzaArticles/types'
import { useMutationState } from '@/hooks/useMutationState'
import { cn } from '@/utilities/ui'
import { api } from '../../../../convex/_generated/api'
import type { Doc, Id } from '../../../../convex/_generated/dataModel'
import { formatDuration } from '../types'
import {
  ACCEPTED_AUDIO_TYPES,
  titleFromFileName,
  uploadAudio,
  type CloudinaryAudio,
} from '../uploadAudio'

type AlbumMeta = NonNullable<Doc<'albums'>['meta']>

export type StudioTrack = {
  key: string
  title: string
  audio?: CloudinaryAudio
}

export type AlbumStudioInitial = {
  albumId: Id<'albums'>
  title: string
  artistName: string
  cover?: CloudinaryImage
  popupCover?: CloudinaryImage
  information?: string
  meta?: AlbumMeta
  shop?: Doc<'albums'>['shop']
  status: 'draft' | 'published'
  tracks: StudioTrack[]
}

const newKey = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12)

const menuButton =
  'flex h-9 items-center gap-1 rounded bg-secondary-blue px-3 font-serif text-white hover:bg-secondary-blue/80 disabled:opacity-40'
const panel = 'w-80 border-2 border-black bg-black p-3 font-serif text-white'
const field = 'w-full rounded border border-white/30 bg-white px-2 py-1 text-sm text-black'
const iconButton =
  'rounded border border-white/40 p-1 text-white hover:bg-white/10 disabled:opacity-30'

const META_FIELDS = [
  ['publisher', 'Publisher'],
  ['publishedAt', 'Released'],
  ['language', 'Language'],
  ['audience', 'Audience'],
  ['producers', 'Producers'],
  ['writers', 'Writers'],
] as const

// Manza Studios for music (RFC 016): same flow as books. Cover for the card, a second image for
// the pop-up, RI (readers information), SH (shop) and the MP3 list.
export function AlbumStudio({
  initial,
  defaultArtist,
}: {
  initial?: AlbumStudioInitial
  defaultArtist: string
}) {
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(initial?.title ?? '')
  const [artistName, setArtistName] = useState(initial?.artistName ?? defaultArtist)
  const [cover, setCover] = useState(initial?.cover)
  const [popupCover, setPopupCover] = useState(initial?.popupCover)
  const [information, setInformation] = useState(initial?.information ?? '')
  const [meta, setMeta] = useState<AlbumMeta>(initial?.meta ?? {})
  const [shop, setShop] = useState({
    name: initial?.shop?.name ?? '',
    url: initial?.shop?.url ?? '',
    price: initial?.shop?.price?.toString() ?? '',
  })
  const [tracks, setTracks] = useState<StudioTrack[]>(initial?.tracks ?? [])
  const [uploading, setUploading] = useState<Set<string>>(new Set())
  const [status, setStatus] = useState(initial?.status ?? 'draft')
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  const { mutate: createAlbum } = useMutationState(api.albums.create)
  const { mutate: updateAlbum } = useMutationState(api.albums.update)
  const { mutate: removeAlbum, pending: removing } = useMutationState(api.albums.remove)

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

  function updateTrack(key: string, next: Partial<StudioTrack>) {
    setTracks((all) => all.map((track) => (track.key === key ? { ...track, ...next } : track)))
    setDirty(true)
  }

  function moveTrack(index: number, direction: -1 | 1) {
    const to = index + direction
    if (to < 0 || to >= tracks.length) return
    setTracks((all) => {
      const next = [...all]
      ;[next[index], next[to]] = [next[to]!, next[index]!]
      return next
    })
    setDirty(true)
  }

  function removeTrack(track: StudioTrack) {
    if (!window.confirm(`Remove "${track.title}"?`)) return
    setTracks((all) => all.filter((item) => item.key !== track.key))
    setDirty(true)
  }

  // Each file becomes a song (title from the file name), uploaded one after the other.
  async function addFiles(files: FileList | null) {
    if (!files?.length) return
    const added = Array.from(files).map((file) => ({
      file,
      track: { key: newKey(), title: titleFromFileName(file.name) } as StudioTrack,
    }))
    setTracks((all) => [...all, ...added.map(({ track }) => track)])
    setDirty(true)

    for (const { file, track } of added) {
      setUploading((keys) => new Set(keys).add(track.key))
      try {
        const audio = await uploadAudio(file)
        setTracks((all) => all.map((item) => (item.key === track.key ? { ...item, audio } : item)))
      } catch (error) {
        toast.error(`${track.title}: ${error instanceof Error ? error.message : 'upload failed'}`)
        setTracks((all) => all.filter((item) => item.key !== track.key))
      } finally {
        setUploading((keys) => {
          const next = new Set(keys)
          next.delete(track.key)
          return next
        })
      }
    }
  }

  function buildPayload(nextStatus: 'draft' | 'published') {
    const price = shop.price.trim() === '' ? undefined : Number(shop.price)
    return {
      title,
      artistName,
      cover,
      popupCover,
      information: information || undefined,
      meta,
      shop:
        shop.name || shop.url || price !== undefined
          ? { name: shop.name, url: shop.url || undefined, price }
          : undefined,
      status: nextStatus,
      tracks: tracks.map(({ key, title: trackTitle, audio }) => ({
        key,
        title: trackTitle,
        audio,
      })),
    }
  }

  async function save(nextStatus: 'draft' | 'published') {
    if (!title.trim()) return toast.error('Give the album a title first')
    if (!artistName.trim()) return toast.error('Add the artist name')
    if (uploading.size > 0) return toast.error('Wait for the songs to finish uploading')
    if (tracks.some((track) => !track.title.trim())) return toast.error('Every song needs a title')
    if (shop.price.trim() && Number.isNaN(Number(shop.price)))
      return toast.error('Price must be a number')
    if (nextStatus === 'published' && !tracks.some((track) => track.audio))
      return toast.error('Add at least one MP3 before publishing')

    setSaving(true)
    try {
      if (initial) {
        await updateAlbum({ albumId: initial.albumId, ...buildPayload(nextStatus) })
        setStatus(nextStatus)
        setDirty(false)
        toast.success(nextStatus === 'published' ? 'Album published!' : 'Draft saved!')
        router.refresh()
      } else {
        const albumId = await createAlbum(buildPayload(nextStatus))
        setDirty(false)
        toast.success(nextStatus === 'published' ? 'Album published!' : 'Draft saved!')
        router.replace(`/music/${albumId}/edit`)
      }
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!initial || !window.confirm('Delete this album? It will disappear from every page.')) return
    try {
      await removeAlbum({ albumId: initial.albumId })
      setDirty(false)
      toast.success('Album deleted')
      router.replace('/music')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const busy = saving || removing

  return (
    <div className="container flex flex-col items-center gap-4 py-8">
      <div className="flex w-full max-w-[700px] flex-wrap items-center justify-between gap-2 rounded bg-black px-4 py-2 font-serif text-white">
        <span>
          Manza Studios · Music · <strong>{status === 'published' ? 'Published' : 'Draft'}</strong>
          {dirty && ' · unsaved changes'}
        </span>
        <div className="flex flex-wrap gap-2">
          {initial && status === 'published' && (
            <Link href={`/music/${initial.albumId}`} className={menuButton}>
              <ExternalLink className="size-4" /> View
            </Link>
          )}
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

      <div className="flex w-full max-w-[700px] flex-col gap-3 border-4 border-black bg-primary-blue p-2 font-serif sm:p-6">
        <input
          value={title}
          onChange={(event) => edit(setTitle)(event.target.value)}
          placeholder="Album title"
          aria-label="Album title"
          maxLength={160}
          className="border-b-2 border-dashed border-white/50 bg-transparent px-4 text-3xl capitalize text-white placeholder:normal-case placeholder:text-white/50 focus:border-white focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-black p-3">
          <input
            value={artistName}
            onChange={(event) => edit(setArtistName)(event.target.value)}
            placeholder="Artist / band"
            aria-label="Artist name"
            maxLength={80}
            className="h-9 w-44 rounded bg-white/10 px-2 text-white placeholder:text-white/50"
          />

          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={menuButton}
                title="RI: readers information"
                aria-label="Readers information"
              >
                <Info className="size-4" /> RI
              </button>
            </PopoverTrigger>
            <PopoverContent className={panel}>
              <p className="mb-2 text-lg">Readers information</p>
              <textarea
                value={information}
                onChange={(event) => edit(setInformation)(event.target.value)}
                rows={5}
                maxLength={5000}
                placeholder="About the album"
                className={cn(field, 'resize-y')}
              />
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {META_FIELDS.map(([key, label]) => (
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
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className={menuButton} title="SH: shop" aria-label="Shop">
                <ShoppingBag className="size-4" /> SH
              </button>
            </PopoverTrigger>
            <PopoverContent className={panel}>
              <p className="mb-2 text-lg">Shop</p>
              <div className="flex flex-col gap-2 text-xs">
                {(
                  [
                    ['name', 'Shop name', 'text'],
                    ['url', 'Link (https://…)', 'url'],
                    ['price', 'Album price (USD)', 'number'],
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
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1 text-sm text-white">
            Step 1: album cover
            <div className="relative aspect-square w-full bg-white">
              <ImageSlot image={cover} label="Add cover" onChange={edit(setCover)} />
            </div>
          </div>
          <div className="flex flex-col gap-1 text-sm text-white">
            Pop-up cover (optional, uses the album cover if empty)
            <div className="relative aspect-square w-full bg-white">
              <ImageSlot
                image={popupCover}
                label="Add pop-up cover"
                onChange={edit(setPopupCover)}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded bg-black p-3 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Step 2: songs ({tracks.length})</span>
            <button type="button" className={menuButton} onClick={() => fileInput.current?.click()}>
              <Upload className="size-4" /> Add MP3 files
            </button>
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPTED_AUDIO_TYPES}
              multiple
              hidden
              onChange={(event) => {
                void addFiles(event.target.files)
                event.target.value = ''
              }}
            />
          </div>

          {tracks.length === 0 && (
            <p className="py-6 text-center text-sm text-white/60">
              No songs yet. Add MP3 files: each one becomes a song in this order.
            </p>
          )}

          <ol className="flex flex-col gap-1">
            {tracks.map((track, index) => {
              const isUploading = uploading.has(track.key)
              return (
                <li
                  key={track.key}
                  className="flex flex-wrap items-center gap-2 rounded bg-white/5 px-2 py-1"
                >
                  <span className="w-6 text-right text-sm text-white/60">{index + 1}.)</span>
                  <input
                    value={track.title}
                    onChange={(event) => updateTrack(track.key, { title: event.target.value })}
                    aria-label={`Song ${index + 1} title`}
                    maxLength={160}
                    className="h-8 min-w-0 flex-1 rounded bg-white/10 px-2 text-sm"
                  />
                  <span className="flex w-16 items-center justify-end gap-1 text-xs tabular-nums text-white/60">
                    {isUploading ? (
                      <Loader2 className="size-4 animate-spin" aria-label="Uploading" />
                    ) : track.audio ? (
                      formatDuration(track.audio.duration)
                    ) : (
                      <FileAudio className="size-4 text-red-400" aria-label="No file" />
                    )}
                  </span>
                  <button
                    type="button"
                    className={iconButton}
                    onClick={() => moveTrack(index, -1)}
                    disabled={index === 0}
                    aria-label="Move song up"
                  >
                    <ArrowUp className="size-4" />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    onClick={() => moveTrack(index, 1)}
                    disabled={index === tracks.length - 1}
                    aria-label="Move song down"
                  >
                    <ArrowDown className="size-4" />
                  </button>
                  <button
                    type="button"
                    className={cn(iconButton, 'hover:bg-red-700')}
                    onClick={() => removeTrack(track)}
                    disabled={isUploading}
                    aria-label="Remove song"
                  >
                    <Trash2 className="size-4" />
                  </button>
                  {track.audio && (
                    <audio controls preload="none" src={track.audio.url} className="h-8 w-full" />
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </div>
  )
}
