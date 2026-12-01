'use client'

import { BookCard } from '@/features/articles/components/BooksSection/BookCard'
import type { Book } from '@/payload-types'

// BookCard lazy-loads the reader (client only), so the list must be a client component.
export function BookCardList({ books }: { books: Book[] }) {
  return (
    <>
      {books.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </>
  )
}
