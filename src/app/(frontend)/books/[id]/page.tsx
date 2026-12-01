import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BookCardList } from '@/features/pocket/components/BookCardList'
import { MonzaBadge } from '@/features/monzaArticles/components/MonzaBadge'
import { getPublishedBook } from '@/features/monzaBooks/server'
import { toPayloadBook } from '@/features/monzaBooks/toPayloadBook'

type Args = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { id } = await params
  const book = await getPublishedBook(id)
  return { title: book ? `${book.title} | Manza Search` : 'Book | Manza Search' }
}

export default async function BookPage({ params }: Args) {
  const { id } = await params
  const book = await getPublishedBook(id)
  if (!book) notFound()

  return (
    <div className="container flex flex-col items-center gap-6 py-16">
      <div className="flex items-center gap-3">
        <MonzaBadge />
        <h1 className="font-serif text-3xl capitalize">{book.title}</h1>
      </div>
      {book.summary && <p className="max-w-2xl text-center font-serif">{book.summary}</p>}
      <BookCardList books={[toPayloadBook(book)]} />
    </div>
  )
}
