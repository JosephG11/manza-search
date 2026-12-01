import React from 'react'
import ContentButtons from '@/blocks/article-blocks/ContentSection/ContentButtons'
import { cn } from '@/utilities/ui'
import type { ArticleSectionType } from '../types'

type SectionLayoutProps = {
  id: string
  type: ArticleSectionType
  title: React.ReactNode
  images: React.ReactNode[]
  body: React.ReactNode
  toolbar?: React.ReactNode
}

// Frame shared by the article page and the editor, so both look exactly the same. Mirrors
// Payload's ContentSection (title bar + bordered box with the B / A / LM buttons).
export function SectionLayout({ id, type, title, images, body, toolbar }: SectionLayoutProps) {
  const [first, second] = images

  return (
    <section className="my-[2px] scroll-mt-24" id={id}>
      <div className="flex w-full flex-col gap-4 p-2">
        {title}

        <div className="border-content flex w-full flex-col gap-4 px-4 py-4 sm:px-10">
          <div className="flex flex-wrap items-center justify-end gap-2">
            {toolbar}
            <ContentButtons />
          </div>

          {type === 'imageCenter' ? (
            <div className="flex flex-col items-center gap-6">
              {first}
              <div className="w-full">{body}</div>
            </div>
          ) : (
            <div
              className={cn(
                'flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-8',
                type === 'imageRight' && 'xl:flex-row-reverse',
              )}
            >
              {(type === 'imageLeft' || type === 'imageRight' || type === 'imageDouble') && first}
              <div className="min-w-0 flex-1">{body}</div>
              {type === 'imageDouble' && second}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export function SectionImageFrame({
  big,
  className,
  children,
}: {
  big?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'border-content relative mx-auto shrink-0 overflow-hidden rounded-primary bg-card',
        big ? 'aspect-video w-full max-w-3xl' : 'h-64 w-full sm:w-64 xl:h-[304px]',
        className,
      )}
    >
      {children}
    </div>
  )
}
