'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useQuery } from 'convex/react'
import { format } from 'date-fns'
import { Pencil, Plus } from 'lucide-react'
import { IndexTableOfContent } from '@/features/indexBrowser/components/IndexTableOfContent'
import { ImagePlaceholder } from '@/features/shared/components/ImagePlaceholder'
import { api } from '../../../../convex/_generated/api'
import { isIndexLetter, type IndexLetter } from '../../../../convex/indexLetter'
import type { CloudinaryImage } from '../types'
import { MonzaBadge } from './MonzaBadge'

type Summary = {
  _id: string
  title: string
  slug: string
  status: 'draft' | 'published'
  hero: CloudinaryImage | null
  updatedAt: number
  publishedAt: number | null
}

const DEFAULT_LETTER: IndexLetter = 'A'

const grid = 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4'

// Scope-style card: square image, title, the date it was printed and, for its author or an
// admin, the edit link.
function ArticleTile({ article, editable }: { article: Summary; editable: boolean }) {
  const href = `/articles/${article.slug}`
  const date = article.publishedAt ?? article.updatedAt

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-border bg-card">
      <Link href={article.status === 'published' ? href : `${href}/edit`} className="block">
        <div className="relative aspect-square w-full">
          {article.hero ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={article.hero.url} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <ImagePlaceholder />
          )}
          <MonzaBadge className="absolute left-2 top-2" />
          {article.status === 'draft' && (
            <span className="absolute right-2 top-2 rounded-full bg-neutral-200 px-2 text-xs uppercase">
              Draft
            </span>
          )}
        </div>
        <p className="px-2 pt-2 text-sm font-medium text-primary">{article.title}</p>
      </Link>
      <div className="mt-auto flex items-center justify-between gap-2 px-2 pb-2 pt-1 text-xs text-slate-600">
        <time dateTime={new Date(date).toISOString()}>{format(date, 'MM/dd/yyyy')}</time>
        {editable && (
          <Link
            href={`${href}/edit`}
            className="flex items-center gap-1 hover:text-secondary-blue"
            aria-label={`Edit ${article.title}`}
          >
            <Pencil className="size-3" /> Edit
          </Link>
        )}
      </div>
    </div>
  )
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto mb-4 flex w-fit justify-center rounded-b-[10px] bg-black px-8">
      <h2 className="py-2 text-center font-serif text-xl uppercase text-white">{children}</h2>
    </div>
  )
}

// /articles (2026-12 week 1): Manza articles in the Scope format. "Recently added" lists what was
// printed in the last 30 days, newest first; every article also sits under its first letter in
// the A–Z table of contents.
export function MonzaArticleIndex() {
  const searchParams = useSearchParams()
  const letterParam = searchParams.get('letter')?.toUpperCase() ?? ''
  const letter = isIndexLetter(letterParam) ? letterParam : DEFAULT_LETTER

  const role = useQuery(api.articles.viewerRole)
  const recent = useQuery(api.articles.listRecent)
  const byLetter = useQuery(api.articles.listByLetter, { letter })
  const manageable = useQuery(api.articles.listManageable, role?.isEditor ? {} : 'skip')
  const manageableIds = new Set(manageable?.map((article) => article._id))
  const drafts = manageable?.filter((article) => article.status === 'draft') ?? []

  return (
    <>
      <IndexTableOfContent active={letter} />

      <div className="mx-auto mb-16 flex w-full max-w-5xl flex-col gap-10 px-4 lg:pl-32">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl">Manza articles</h2>
          {role?.isEditor && (
            <Link
              href="/articles/new"
              className="flex items-center gap-1 rounded border-2 border-black px-3 py-1 font-serif hover:bg-slate-100"
            >
              <Plus className="size-4" /> New article
            </Link>
          )}
        </div>

        {drafts.length > 0 && (
          <section aria-label="Your drafts">
            <SectionHeader>Your drafts</SectionHeader>
            <div className={grid}>
              {drafts.map((article) => (
                <ArticleTile key={article._id} article={article} editable />
              ))}
            </div>
          </section>
        )}

        <section aria-label="Recently added">
          <SectionHeader>Recently added</SectionHeader>
          {recent === undefined ? null : recent.length === 0 ? (
            <p className="text-center font-serif text-sm text-muted-foreground">
              Nothing printed in the last 30 days.
            </p>
          ) : (
            <div className={grid}>
              {recent.map((article) => (
                <ArticleTile
                  key={article._id}
                  article={article}
                  editable={manageableIds.has(article._id)}
                />
              ))}
            </div>
          )}
        </section>

        <section aria-label={`Articles under ${letter}`}>
          <SectionHeader>{letter}</SectionHeader>
          {byLetter === undefined ? null : byLetter.length === 0 ? (
            <p className="text-center font-serif text-sm text-muted-foreground">
              No Manza articles under {letter} yet.
            </p>
          ) : (
            <div className={grid}>
              {byLetter.map((article) => (
                <ArticleTile
                  key={article._id}
                  article={article}
                  editable={manageableIds.has(article._id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
