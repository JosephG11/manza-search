import type { ArticleAd } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArticleEditor } from '@/features/monzaArticles/editor/ArticleEditor'
import { getMonzaArticleBySlug } from '@/features/monzaArticles/server/queries'

export const dynamic = 'force-dynamic'

type Args = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const article = await getMonzaArticleBySlug(slug)

  return {
    title: article ? `Edit ${article.title} | Manza Search` : 'Edit article | Manza Search',
    robots: { index: false },
  }
}

// Only the author and admins get here (`canEdit`); everyone else sees a 404.
export default async function EditArticlePage({ params }: Args) {
  const { slug } = await params
  const article = await getMonzaArticleBySlug(slug)

  if (!article?.canEdit || article.deletedAt !== undefined) notFound()

  const ads: ArticleAd = await getCachedGlobal('article-ads', 2)()

  return (
    <ArticleEditor
      ads={ads}
      authorName={article.authors[0]?.name ?? 'Editor'}
      initial={{
        articleId: article._id,
        slug: article.slug,
        title: article.title,
        status: article.status,
        hero: article.hero,
        authors: article.authors,
        sources: article.sources,
        sidebarLinks: article.sidebarLinks,
        sections: article.sections.map((section) => ({
          key: section.key,
          label: section.label,
          type: section.type,
          content: section.content,
          images: section.images ?? [],
          containerKind: section.containerKind,
          items: section.items,
        })),
      }}
    />
  )
}
