import Link from 'next/link'
import { MonzaBadge } from '@/features/monzaArticles/components/MonzaBadge'
import { ImagePlaceholder } from '@/features/shared/components/ImagePlaceholder'
import type { WikipediaLetterEntry } from '@/features/wikipedia/types'

type ScopeWikiCardProps = WikipediaLetterEntry & {
  // Monza articles (Convex) link to /articles/[slug] and carry the "Monza" seal.
  href?: string
  monza?: boolean
}

export function ScopeWikiCard({ title, thumbnail, href, monza }: ScopeWikiCardProps) {
  return (
    <Link
      href={href ?? `/articles/wiki/${encodeURIComponent(title)}`}
      className="block overflow-hidden rounded-lg border border-border"
    >
      <div className="relative aspect-square w-full">
        {thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbnail}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="size-full object-cover"
          />
        ) : (
          <ImagePlaceholder />
        )}
        {monza && <MonzaBadge className="absolute left-2 top-2" />}
      </div>

      <p className="p-2 text-sm font-medium text-primary">{title}</p>
    </Link>
  )
}
