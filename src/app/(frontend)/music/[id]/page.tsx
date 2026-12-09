import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { MonzaBadge } from '@/features/monzaArticles/components/MonzaBadge'
import { AlbumCardList } from '@/features/music/components/AlbumCard'
import { AlbumPanel } from '@/features/music/components/AlbumPanel'
import { getPublishedAlbum } from '@/features/music/server'

export const dynamic = 'force-dynamic'

type Args = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { id } = await params
  const album = await getPublishedAlbum(id)
  return {
    title: album ? `${album.title} · ${album.artistName} | Manza Search` : 'Album | Manza Search',
  }
}

// Shareable album page (the "S" button copies this link): card and the album pop-up side by side.
export default async function AlbumPage({ params }: Args) {
  const { id } = await params
  const album = await getPublishedAlbum(id)
  if (!album) notFound()

  return (
    <div className="container flex flex-col items-center gap-6 py-16">
      <div className="flex items-center gap-3">
        <MonzaBadge />
        <h1 className="font-serif text-3xl capitalize">{album.title}</h1>
      </div>
      <p className="font-serif text-xl">{album.artistName}</p>
      <div className="flex flex-wrap items-start justify-center gap-8">
        <AlbumCardList albums={[album]} />
        <AlbumPanel album={album} className="border-4 border-black" />
      </div>
    </div>
  )
}
