import Link from 'next/link'
import React from 'react'
import TitleBar from '@/blocks/article-blocks/TitleBar'
import { RichTextWithTextSize } from '@/features/articles/components/ArticleTopMenu/textSize/components/RichTextWithTextSize'
import { ImagePlaceholder } from '@/features/shared/components/ImagePlaceholder'
import { BottomMenu } from '@/features/shared/components/BottomMenu'
import { ArticleAdsContainer } from '@/features/articles/components/ArticleAds/ArticleAdsContainer'
import type { ArticleAd, ContentSection } from '@/payload-types'
import { isRichTextEmpty, sanitizeRichText } from '../../../../convex/lib/richText'
import type { MonzaArticleWithSections } from '../server/queries'
import { sectionAnchorId, type CloudinaryImage } from '../types'
import { MonzaArticleActions } from './MonzaArticleActions'
import { MonzaArticleSidebar, MonzaArticleSidebarMobile } from './MonzaArticleSidebar'
import { MonzaScopeSection } from './MonzaScopeSection'
import { SectionImageFrame, SectionLayout } from './SectionLayout'
import { ContainerSectionView } from '@/features/pocket/components/ContainerSectionView'

export function ArticleImage({ image, alt }: { image?: CloudinaryImage; alt: string }) {
  if (!image) return <ImagePlaceholder />

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image.url} alt={image.alt ?? alt} className="size-full object-cover" loading="lazy" />
  )
}

type MonzaArticleViewProps = {
  article: MonzaArticleWithSections
  // Global article ads (Payload `article-ads`), the same ones Payload articles show (RFC 010).
  ads?: ArticleAd | null
  // Filo dialogs etc., rendered by the route because they need the auth state.
  children?: React.ReactNode
}

export function MonzaArticleView({ article, ads, children }: MonzaArticleViewProps) {
  const url = `/articles/${article.slug}`
  const sectionTitles = article.sections
    .filter((section) => section.label)
    .map((section) => ({ id: sectionAnchorId(section.key), title: section.label }))
  const firstImageSection = article.sections.find((section) => section.images?.length)
  const sidebarProps = {
    articleId: article._id,
    authors: article.authors,
    sources: article.sources,
    sectionTitles,
    sidebarLinks: article.sidebarLinks,
    imagesHref: firstImageSection ? `#${sectionAnchorId(firstImageSection.key)}` : undefined,
    url,
  }
  const filoItem = {
    url,
    title: article.title,
    thumbnail: article.hero?.url,
    source: 'Manza',
  }

  return (
    <article className="pb-16">
      {article.canEdit && (
        <div className="flex flex-wrap items-center justify-center gap-3 bg-black px-4 py-2 font-serif text-white">
          {article.status === 'draft' && <span>Draft: only you and admins can see this page.</span>}
          {article.deletedAt !== undefined && <span>This article was deleted.</span>}
          <Link href={`${url}/edit`} className="underline hover:text-secondary-blue">
            Edit article
          </Link>
        </div>
      )}

      <div className="flex">
        <MonzaArticleSidebar {...sidebarProps} />

        <div className="flex w-full min-w-0 flex-col">
          <div className="flex flex-wrap items-start gap-1 px-1 lg:px-0">
            <MonzaArticleSidebarMobile {...sidebarProps} />
            <MonzaArticleActions item={filoItem} className="min-w-0 flex-1" />
          </div>

          <MonzaScopeSection
            title={<h1 className="font-serif text-3xl">{article.title}</h1>}
            heroImage={<ArticleImage image={article.hero} alt={article.title} />}
            sectionTitles={sectionTitles}
          />

          {ads && <ArticleAdsContainer ads={ads} />}

          {article.sections.map((section) => {
            if (section.type === 'container') {
              return (
                <ContainerSectionView
                  key={section._id}
                  id={sectionAnchorId(section.key)}
                  label={section.label}
                  items={section.items ?? []}
                />
              )
            }

            const content = section.content ? sanitizeRichText(section.content) : null
            const images = section.images ?? []

            return (
              <SectionLayout
                key={section._id}
                id={sectionAnchorId(section.key)}
                type={section.type}
                title={<TitleBar title={section.label} />}
                images={images.map((image, index) => (
                  <SectionImageFrame key={index} big={section.type === 'imageCenter'}>
                    <ArticleImage image={image} alt={section.label} />
                  </SectionImageFrame>
                ))}
                body={
                  content && !isRichTextEmpty(content) ? (
                    <RichTextWithTextSize
                      className="font-serif"
                      content={content as unknown as ContentSection['content']}
                    />
                  ) : null
                }
              />
            )
          })}

          {children}
        </div>
      </div>

      <BottomMenu />
    </article>
  )
}
