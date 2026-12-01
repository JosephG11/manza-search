import type { Metadata } from 'next'
import { MonzaBookList } from '@/features/monzaBooks/components/MonzaBookList'

export const metadata: Metadata = { title: 'Books | Manza Search' }

export default function BooksPage() {
  return (
    <div className="container pb-24 pt-24">
      <div className="prose mb-12 max-w-none">
        <h1>Books</h1>
      </div>
      <MonzaBookList />
    </div>
  )
}
