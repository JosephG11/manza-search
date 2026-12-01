'use client'

import React from 'react'
import { ArrowDown, ArrowUp, Bookmark, BookmarkCheck, Trash2 } from 'lucide-react'
import { cn } from '@/utilities/ui'
import type { RichTextState } from '../../../../convex/lib/richText'
import { SectionImageFrame, SectionLayout } from '../components/SectionLayout'
import {
  imagesForType,
  SECTION_TYPES,
  sectionAnchorId,
  type ArticleSectionData,
  type CloudinaryImage,
  type EditableSectionType,
} from '../types'
import { ImageSlot } from './ImageSlot'
import { RichTextEditor } from './RichTextEditor'

type SectionEditorProps = {
  section: ArticleSectionData
  index: number
  total: number
  onChange: (section: ArticleSectionData) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
  isShortcut: boolean
  onToggleShortcut: () => void
}

const iconButton =
  'flex size-9 items-center justify-center rounded border-2 border-black bg-slate-200 text-black hover:bg-slate-300 disabled:opacity-40'

export function SectionEditor({
  section,
  index,
  total,
  onChange,
  onMove,
  onRemove,
  isShortcut,
  onToggleShortcut,
}: SectionEditorProps) {
  const imageCount = imagesForType(section.type)
  const images = section.images ?? []

  function setImage(slot: number, image: CloudinaryImage | undefined) {
    const next = [...images]
    if (image) next[slot] = image
    else next.splice(slot, 1)
    onChange({ ...section, images: next.filter(Boolean).slice(0, imageCount) })
  }

  function setType(type: EditableSectionType) {
    onChange({ ...section, type, images: images.slice(0, imagesForType(type)) })
  }

  return (
    <SectionLayout
      id={sectionAnchorId(section.key)}
      type={section.type}
      title={
        <div className="border-content w-full bg-primary-blue px-4 sm:pl-10">
          <input
            value={section.label}
            onChange={(event) => onChange({ ...section, label: event.target.value })}
            placeholder="Section label (shows up in TBL and table of contents)"
            aria-label={`Section ${index + 1} label`}
            maxLength={120}
            className="min-h-[28px] w-full bg-transparent font-serif text-lg capitalize text-white placeholder:normal-case placeholder:text-white/60 focus:outline-none"
          />
        </div>
      }
      toolbar={
        <div className="mr-auto flex flex-wrap items-center gap-2">
          <select
            value={section.type}
            onChange={(event) => setType(event.target.value as EditableSectionType)}
            aria-label={`Section ${index + 1} layout`}
            className="h-9 rounded border-2 border-black bg-white px-2 font-serif"
          >
            {SECTION_TYPES.map((option) => (
              <option key={option.type} value={option.type}>
                {option.label}
              </option>
            ))}
          </select>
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
                ? isShortcut
                  ? 'Remove sidebar shortcut'
                  : 'Add a shortcut to this section in the sidebar'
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
        </div>
      }
      images={Array.from({ length: imageCount }, (_, slot) => (
        <SectionImageFrame key={slot} big={section.type === 'imageCenter'}>
          <ImageSlot
            image={images[slot]}
            label={imageCount > 1 ? `Add image ${slot + 1}` : 'Add image'}
            onChange={(image) => setImage(slot, image)}
          />
        </SectionImageFrame>
      ))}
      body={
        <RichTextEditor
          value={section.content}
          onChange={(content: RichTextState) => onChange({ ...section, content })}
          ariaLabel={`Section ${index + 1} text`}
        />
      }
    />
  )
}
