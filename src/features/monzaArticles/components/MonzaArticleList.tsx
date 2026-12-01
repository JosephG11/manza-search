'use client'

import Link from 'next/link'
import { useQuery } from 'convex/react'
import { Pencil, Plus } from 'lucide-react'
import MissingImage from '@/components/ImageMissing'
import { formatDateTime } from '@/utilities/formatDateTime'
import { api } from '../../../../convex/_generated/api'
import type { CloudinaryImage } from '../types'
import { MonzaBadge } from './MonzaBadge'

type Summary = {
  _id: string
  title: string
  slug: string
  status: 'draft' | 'published'
  hero: CloudinaryImage | null
  updatedAt: number
}

function MonzaArticleCard({ article, editable }: { article: Summary; editable?: boolean }) {
  const href = `/articles/${article.slug}`

  return (
    <article className="flex flex-col rounded-lg border border-border bg-card lg:flex-row">
      <Link
        href={href}
        className="relative block h-36 w-56 shrink-0 overflow-hidden lg:h-auto lg:min-h-36"
      >
        {article.hero ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={article.hero.url} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <div className="flex size-full items-center justify-center">
            <MissingImage />
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <MonzaBadge />
          {article.status === 'draft' && (
            <span className="rounded-full bg-neutral-200 px-2 text-xs uppercase">Draft</span>
          )}
        </div>
        <h3 className="prose text-2xl font-semibold">
          <Link className="not-prose hover:text-secondary-blue" href={href}>
            {article.title}
          </Link>
        </h3>
        <div className="flex items-center justify-between gap-2 text-sm text-slate-600">
          <span>
            Updated: <time>{formatDateTime(new Date(article.updatedAt).toISOString())}</time>
          </span>
          {editable && (
            <Link
              href={`${href}/edit`}
              className="flex items-center gap-1 hover:text-secondary-blue"
            >
              <Pencil className="size-4" /> Edit
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

// Monza (Convex) articles on /articles. Editors also get their drafts and a "New article" link.
export function MonzaArticleList() {
  const role = useQuery(api.articles.viewerRole)
  const published = useQuery(api.articles.listPublished, { limit: 24 })
  const manageable = useQuery(api.articles.listManageable, role?.isEditor ? {} : 'skip')
  const drafts = manageable?.filter((article) => article.status === 'draft') ?? []
  const manageableIds = new Set(manageable?.map((article) => article._id))

  if (!published?.length && !role?.isEditor) return null

  return (
    <div className="container mb-12 flex flex-col gap-6">
      {role?.isEditor && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl">Manza articles</h2>
          <Link
            href="/articles/new"
            className="flex items-center gap-1 rounded border-2 border-black px-3 py-1 font-serif hover:bg-slate-100"
          >
            <Plus className="size-4" /> New article
          </Link>
        </div>
      )}

      {drafts.map((article) => (
        <MonzaArticleCard key={article._id} article={article} editable />
      ))}

      {published?.map((article) => (
        <MonzaArticleCard
          key={article._id}
          article={article}
          editable={manageableIds.has(article._id)}
        />
      ))}
    </div>
  )
}
