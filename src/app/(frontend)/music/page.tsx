import type { Metadata } from 'next'
import { MonzaAlbumList } from '@/features/music/components/MonzaAlbumList'

export const metadata: Metadata = { title: 'Music | Manza Search' }

export default function MusicPage() {
  return (
    <div className="container pb-24 pt-24">
      <div className="prose mb-12 max-w-none">
        <h1>Music</h1>
      </div>
      <MonzaAlbumList />
    </div>
  )
}
