import React from 'react'
import { ArticleHeroMenu } from '@/heros/ArticleHero/menu'
import { ScrollToSection } from '@/features/shared/components/ScrollToSection'
import type { sectionTitle } from '@/utilities/getSectionTitles'
import { MonzaBadge } from './MonzaBadge'

type MonzaScopeSectionProps = {
  title: React.ReactNode
  heroImage: React.ReactNode
  sectionTitles: sectionTitle[]
}

// Fixed "Scope Section" on top of every Monza article: title, Filo, Shop tab, the table of
// contents (derived from the section labels, never edited by hand) and the hero image.
export function MonzaScopeSection({ title, heroImage, sectionTitles }: MonzaScopeSectionProps) {
  return (
    <div className="w-full p-2">
      <div className="border-content border-4">
        <div className="mx-auto flex w-3/4 justify-center rounded-b-[10px] bg-black md:w-1/2 xl:w-1/3">
          <h2 className="py-2 font-serif text-xl uppercase text-white">Scope Section</h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 px-4 pt-4 sm:px-6">
          <MonzaBadge />
          <div className="min-w-0 flex-1">{title}</div>
        </div>

        <div className="flex flex-wrap-reverse justify-center gap-2 px-2 pb-4 pt-2 lg:pb-8 xl:flex-nowrap xl:justify-between">
          <div className="flex w-full flex-col items-center gap-2 md:flex-row md:items-stretch">
            <div className="flex w-full items-center justify-center bg-slate-100 px-12 py-6 sm:w-[480px] md:w-full">
              <ArticleHeroMenu />
            </div>

            <div className="flex w-full items-center justify-center bg-slate-100 px-12 py-6 sm:w-[480px] md:w-full">
              <div className="flex items-center gap-10">
                {/* Shop page doesn't exist yet (RFC 009, phase 4). */}
                <p
                  className="cursor-default font-serif text-xl text-neutral-500"
                  title="Coming soon"
                >
                  Shop
                </p>

                <div className="flex max-w-44 flex-col items-center border-2 border-black">
                  <div className="w-full text-nowrap bg-black px-6 py-[2px] text-center font-serif text-white underline underline-offset-2">
                    Table of Content
                  </div>

                  <ul className="h-52 w-full list-outside list-disc overflow-y-auto p-2 pl-7 font-serif text-lg">
                    {sectionTitles.length === 0 && (
                      <li className="list-none text-sm text-neutral-500">No sections yet</li>
                    )}
                    {sectionTitles.map(({ id, title: sectionLabel }) => (
                      <li key={id} className="max-w-full cursor-pointer hover:text-secondary-blue">
                        <ScrollToSection className="capitalize" id={id ?? ''}>
                          {sectionLabel}
                        </ScrollToSection>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="flex w-full items-center justify-center bg-slate-100 px-4 py-6 sm:w-fit sm:px-12">
            <div className="relative h-64 w-96 max-w-full overflow-hidden shadow-[10px_10px_10px_black]">
              {heroImage}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
