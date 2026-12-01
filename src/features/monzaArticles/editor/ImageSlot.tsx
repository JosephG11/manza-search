'use client'

import React, { useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/utilities/ui'
import type { CloudinaryImage } from '../types'
import { ACCEPTED_IMAGE_TYPES, uploadImage } from './uploadImage'

type ImageSlotProps = {
  image?: CloudinaryImage
  label: string
  onChange: (image: CloudinaryImage | undefined) => void
  className?: string
}

// Image placeholder that uploads to Cloudinary on click and shows the result in place.
export function ImageSlot({ image, label, onChange, className }: ImageSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setUploading(true)
    try {
      onChange(await uploadImage(file))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Image upload failed')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className={cn('group relative size-full', className)}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image.url} alt={image.alt ?? label} className="size-full object-cover" />
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex size-full flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-500 bg-card font-serif text-neutral-600 hover:bg-slate-200"
        >
          {uploading ? (
            <Loader2 className="size-8 animate-spin" />
          ) : (
            <ImagePlus className="size-8" />
          )}
          {uploading ? 'Uploading…' : label}
        </button>
      )}

      {image && (
        <div className="absolute right-2 top-2 flex gap-1">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            aria-label={`Replace ${label.toLowerCase()}`}
            className="rounded-full bg-black/70 p-2 text-white hover:bg-black"
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ImagePlus className="size-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onChange(undefined)}
            aria-label={`Remove ${label.toLowerCase()}`}
            className="rounded-full bg-black/70 p-2 text-white hover:bg-red-600"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
    </div>
  )
}
