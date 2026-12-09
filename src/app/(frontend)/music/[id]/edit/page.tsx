import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AlbumStudio } from '@/features/music/editor/AlbumStudio'
import { getAlbumForEdit } from '@/features/music/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Manza Studios | Manza Search',
  robots: { index: false },
}

type Args = { params: Promise<{ id: string }> }

// Author and admins only; everyone else gets a 404.
export default async function EditAlbumPage({ params }: Args) {
  const { id } = await params
  const album = await getAlbumForEdit(id)
  if (!album) notFound()

  return (
    <AlbumStudio
      defaultArtist={album.artistName}
      initial={{
        albumId: album._id,
        title: album.title,
        artistName: album.artistName,
        cover: album.cover,
        popupCover: album.popupCover,
        information: album.information,
        meta: album.meta,
        shop: album.shop,
        status: album.status,
        tracks: album.tracks.map((track) => ({
          key: track.key,
          title: track.title,
          audio: track.audio,
        })),
      }}
    />
  )
}
