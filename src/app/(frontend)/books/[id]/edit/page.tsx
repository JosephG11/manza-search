import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BookStudio } from '@/features/monzaBooks/editor/BookStudio'
import { getBookForEdit } from '@/features/monzaBooks/server'
import type { RichTextState } from '../../../../../../convex/lib/richText'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Manza Studios | Manza Search',
  robots: { index: false },
}

type Args = { params: Promise<{ id: string }> }

// Author and admins only; everyone else gets a 404.
export default async function EditBookPage({ params }: Args) {
  const { id } = await params
  const book = await getBookForEdit(id)
  if (!book) notFound()

  return (
    <BookStudio
      defaultAuthor={book.authorName}
      initial={{
        bookId: book._id,
        title: book.title,
        authorName: book.authorName,
        authorImage: book.authorImage,
        summary: book.summary,
        information: book.information,
        meta: book.meta,
        cover: book.cover,
        shop: book.shop,
        status: book.status,
        pages: book.pages.map((page) => ({
          key: page.key,
          chapterTitle: page.chapterTitle,
          content: page.content as RichTextState | undefined,
          image: page.image,
          caption: page.caption,
        })),
      }}
    />
  )
}
