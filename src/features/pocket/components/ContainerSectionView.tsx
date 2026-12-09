import TitleBar from '@/blocks/article-blocks/TitleBar'
import { AlbumCardList } from '@/features/music/components/AlbumCard'
import { getConvexAlbums, getConvexBooks, getPayloadBooks, resolvePocketItems } from '../server'
import type { ContainerItem } from '../types'
import { ArticleRefCard } from './ArticleRefCard'
import { BookCardList } from './BookCardList'
import { ContainerLayout } from './ContainerLayout'

type ContainerSectionViewProps = {
  id: string
  label: string
  items: ContainerItem[]
}

// Published container: resolves the references at render time, so editing the original
// content updates every article that shows it (reference, not copy).
export async function ContainerSectionView({ id, label, items }: ContainerSectionViewProps) {
  const books = items.filter((item) => item.kind === 'book')
  const albumIds = items
    .filter((item) => item.kind === 'music' && item.source === 'convex')
    .map((item) => item.refId)
  const others = items.filter((item) => item.kind !== 'book' && item.kind !== 'music')
  const idsFrom = (source: ContainerItem['source']) =>
    books.filter((item) => item.source === source).map((item) => item.refId)

  const [resolved, payloadBooks, convexBooks, albums] = await Promise.all([
    resolvePocketItems(others),
    getPayloadBooks(idsFrom('payload')),
    getConvexBooks(idsFrom('convex')),
    getConvexAlbums(albumIds),
  ])

  // Keep the order the editor chose.
  const byId = new Map([...payloadBooks, ...convexBooks].map((book) => [book.id, book]))
  const orderedBooks = books.flatMap((item) => byId.get(item.refId) ?? [])

  return (
    <ContainerLayout
      id={id}
      title={<TitleBar title={label} />}
      isEmpty={resolved.length === 0 && orderedBooks.length === 0 && albums.length === 0}
    >
      {resolved.map((item) => (
        <ArticleRefCard key={`${item.source}:${item.refId}`} item={item} />
      ))}
      {orderedBooks.length > 0 && <BookCardList books={orderedBooks} />}
      {albums.length > 0 && <AlbumCardList albums={albums} />}
    </ContainerLayout>
  )
}
