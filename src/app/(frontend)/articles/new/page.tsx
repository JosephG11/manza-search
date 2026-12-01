import type { ArticleAd } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import type { Metadata } from 'next'
import { currentUser } from '@clerk/nextjs/server'
import { EditorOnlyNotice } from '@/features/monzaArticles/components/EditorOnlyNotice'
import { ArticleEditor } from '@/features/monzaArticles/editor/ArticleEditor'
import { getViewerRole } from '@/features/monzaArticles/server/queries'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'New article | Manza Search',
  robots: { index: false },
}

export default async function NewArticlePage() {
  const role = await getViewerRole()
  if (!role?.isEditor) return <EditorOnlyNotice signedIn={!!role?.userId} />

  const user = await currentUser()
  const authorName = user?.username ?? user?.fullName ?? user?.firstName ?? 'Editor'

  const ads: ArticleAd = await getCachedGlobal('article-ads', 2)()

  return <ArticleEditor authorName={authorName} ads={ads} />
}
