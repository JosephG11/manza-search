import type { Metadata } from 'next'
import { currentUser } from '@clerk/nextjs/server'
import { EditorOnlyNotice } from '@/features/monzaArticles/components/EditorOnlyNotice'
import { getViewerRole } from '@/features/monzaArticles/server/queries'
import { AlbumStudio } from '@/features/music/editor/AlbumStudio'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Manza Studios | Manza Search',
  robots: { index: false },
}

export default async function NewAlbumPage() {
  const role = await getViewerRole()
  if (!role?.isEditor) return <EditorOnlyNotice signedIn={!!role?.userId} />

  const user = await currentUser()
  return <AlbumStudio defaultArtist={user?.fullName ?? user?.username ?? ''} />
}
