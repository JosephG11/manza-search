'use client'

import Link from 'next/link'
import { useQuery } from 'convex/react'
import { Pencil, Plus } from 'lucide-react'
import { ImagePlaceholder } from '@/features/shared/components/ImagePlaceholder'
import { api } from '../../../../convex/_generated/api'

type BookSummary = {
  _id: string
  title: string
  authorName: string
  cover: { url: string } | null
  status: 'draft' | 'published'
}

function BookTile({ book, editable }: { book: BookSummary; editable?: boolean }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-border">
      <Link href={book.status === 'published' ? `/books/${book._id}` : `/books/${book._id}/edit`}>
        <div className="relative aspect-[3/4] w-full">
          {book.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={book.cover.url} alt="" className="size-full object-cover" loading="lazy" />
          ) : (
            <ImagePlaceholder />
          )}
          {book.status === 'draft' && (
            <span className="absolute left-2 top-2 rounded-full bg-neutral-200 px-2 text-xs uppercase">
              Draft
            </span>
          )}
        </div>
        <p className="px-2 pt-2 font-serif font-medium capitalize">{book.title}</p>
        <p className="px-2 pb-2 text-sm text-muted-foreground">{book.authorName}</p>
      </Link>
      {editable && (
        <Link
          href={`/books/${book._id}/edit`}
          className="flex items-center gap-1 border-t px-2 py-1 text-sm hover:text-secondary-blue"
        >
          <Pencil className="size-4" /> Edit in Manza Studios
        </Link>
      )}
    </div>
  )
}

export function MonzaBookList() {
  const role = useQuery(api.articles.viewerRole)
  const published = useQuery(api.books.searchPublished, { query: '' })
  const manageable = useQuery(api.books.listManageable, role?.isEditor ? {} : 'skip')
  const manageableIds = new Set(manageable?.map((book) => book._id))
  const drafts = manageable?.filter((book) => book.status === 'draft') ?? []

  return (
    <div className="flex flex-col gap-6">
      {role?.isEditor && (
        <Link
          href="/books/new"
          className="flex w-fit items-center gap-1 rounded border-2 border-black px-3 py-1 font-serif hover:bg-slate-100"
        >
          <Plus className="size-4" /> New book (Manza Studios)
        </Link>
      )}

      {published && published.length === 0 && drafts.length === 0 && (
        <p className="text-muted-foreground">No books yet.</p>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {drafts.map((book) => (
          <BookTile key={book._id} book={book} editable />
        ))}
        {published?.map((book) => (
          <BookTile key={book._id} book={book} editable={manageableIds.has(book._id)} />
        ))}
      </div>
    </div>
  )
}
