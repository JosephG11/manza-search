'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { BookCardButton } from '@/features/articles/components/BooksSection/BookCardButton'
import { ImagePlaceholder } from '@/features/shared/components/ImagePlaceholder'
import type { PublicAlbum } from '../types'
import { AlbumPanel } from './AlbumPanel'

export function AlbumDialog({
  album,
  open,
  onOpenChange,
}: {
  album: PublicAlbum
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] w-fit max-w-[95vw] overflow-y-auto border-4 border-black bg-primary-blue p-0"
        closeButtonStyles="text-white bg-black/60 rounded-full p-1"
      >
        <DialogTitle className="sr-only">{album.title}</DialogTitle>
        <DialogDescription className="sr-only">
          Songs of {album.title} by {album.artistName}
        </DialogDescription>
        <AlbumPanel album={album} className="w-[min(24rem,95vw)]" />
      </DialogContent>
    </Dialog>
  )
}

// Album in a container or on the Sound page: cover, name, shop and price, with "R" (and a click
// on the cover) opening the album pop-up.
export function AlbumCard({ album }: { album: PublicAlbum }) {
  const [open, setOpen] = useState(false)
  const shopUrl = album.shop?.url
  const price = album.shop?.price

  return (
    <div className="border-content h-fit w-[300px] shrink-0 overflow-hidden rounded-primary bg-primary-blue">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative block aspect-square w-full bg-black"
        aria-label={`Open ${album.title}`}
      >
        {album.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={album.cover.url} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <ImagePlaceholder />
        )}
      </button>

      <div className="flex flex-col gap-2 p-2">
        <div className="mb-2 font-serif text-xl text-white">
          <div className="truncate capitalize">{`Name: ${album.title}`}</div>
          <div className="truncate">{`Artist: ${album.artistName}`}</div>
          <div className="flex gap-2">
            <span>Shop:</span>
            <span className="truncate capitalize text-blue-300">
              {shopUrl ? (
                <a href={shopUrl} target="_blank" rel="noopener noreferrer">
                  {album.shop?.name || 'Shop'}
                </a>
              ) : (
                album.shop?.name || 'Not available'
              )}
            </span>
          </div>
          {price !== undefined && price !== null && (
            <div>
              Price: <span className="text-blue-300">${price.toFixed(2)}</span>
            </div>
          )}
        </div>

        <div className="mb-3 flex justify-center gap-4">
          {shopUrl ? (
            <a
              href={shopUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Buy"
              className="inline-flex size-14 items-center justify-center rounded-full border-4 border-white bg-black font-medium text-white hover:text-secondary-blue"
            >
              $
            </a>
          ) : (
            <BookCardButton disabled title="No shop yet">
              $
            </BookCardButton>
          )}
          <BookCardButton onClick={() => setOpen(true)} title="R: open the album">
            R
          </BookCardButton>
        </div>
      </div>

      <AlbumDialog album={album} open={open} onOpenChange={setOpen} />
    </div>
  )
}

export function AlbumCardList({ albums }: { albums: PublicAlbum[] }) {
  return (
    <>
      {albums.map((album) => (
        <AlbumCard key={album._id} album={album} />
      ))}
    </>
  )
}
