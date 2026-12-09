'use client'

import Link from 'next/link'
import { useQuery } from 'convex/react'
import { Plus } from 'lucide-react'
import TitleBar from '@/blocks/article-blocks/TitleBar'
import { api } from '../../../../convex/_generated/api'
import { AlbumCardList } from './AlbumCard'

// "Albums" row on the Sound page: newest published albums. Editors also get "New album".
export function AlbumShelf() {
  const role = useQuery(api.articles.viewerRole)
  const albums = useQuery(api.albums.listPublished, { limit: 24 })

  if (!albums?.length && !role?.isEditor) return null

  return (
    <section className="my-6 flex w-full flex-col gap-4 p-2" aria-label="Albums">
      <TitleBar title="Albums" />
      <div className="border-content relative w-full">
        {role?.isEditor && (
          <div className="flex justify-end px-4 pt-4">
            <Link
              href="/music/new"
              className="flex items-center gap-1 rounded border-2 border-black px-3 py-1 font-serif hover:bg-slate-100"
            >
              <Plus className="size-4" /> New album
            </Link>
          </div>
        )}
        <div className="custom-scrollbar overflow-x-auto pb-4 pt-8 sm:pb-8">
          <div className="mx-auto flex w-fit items-start gap-8 px-4 xl:px-16">
            {albums?.length ? (
              <AlbumCardList albums={albums} />
            ) : (
              <div className="py-4 text-center font-serif">No albums yet</div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
