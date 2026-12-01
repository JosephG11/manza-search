import Link from 'next/link'
import { MonzaBadge } from '@/features/monzaArticles/components/MonzaBadge'
import { ImagePlaceholder } from '@/features/shared/components/ImagePlaceholder'
import type { PocketItem } from '../types'

// Article referenced inside a container (Monza or Payload).
export function ArticleRefCard({ item }: { item: PocketItem }) {
  const body = (
    <>
      <div className="relative h-56 w-full">
        {item.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.thumbnail} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <ImagePlaceholder />
        )}
        {item.source === 'convex' && <MonzaBadge className="absolute left-2 top-2" />}
      </div>
      <p className="line-clamp-2 p-3 font-serif text-xl capitalize text-white">{item.title}</p>
    </>
  )

  return (
    <div className="border-content w-[260px] shrink-0 overflow-hidden rounded-primary bg-primary-blue">
      {item.href ? (
        <Link href={item.href} className="block hover:opacity-90">
          {body}
        </Link>
      ) : (
        body
      )}
    </div>
  )
}
