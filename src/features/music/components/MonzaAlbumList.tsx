'use client'

import Link from 'next/link'
import { useQuery } from 'convex/react'
import { Pencil, Plus } from 'lucide-react'
import { api } from '../../../../convex/_generated/api'
import { AlbumCardList } from './AlbumCard'

// /music: published albums; editors also get their drafts and "New album".
export function MonzaAlbumList() {
  const role = useQuery(api.articles.viewerRole)
  const albums = useQuery(api.albums.listPublished, { limit: 50 })
  const manageable = useQuery(api.albums.listManageable, role?.isEditor ? {} : 'skip')

  return (
    <div className="flex flex-col gap-8">
      {role?.isEditor && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl">Your albums</h2>
            <Link
              href="/music/new"
              className="flex items-center gap-1 rounded border-2 border-black px-3 py-1 font-serif hover:bg-slate-100"
            >
              <Plus className="size-4" /> New album
            </Link>
          </div>
          <ul className="flex flex-wrap gap-2 font-serif">
            {manageable?.map((album) => (
              <li key={album._id}>
                <Link
                  href={`/music/${album._id}/edit`}
                  className="flex items-center gap-2 rounded border border-border px-3 py-1 hover:bg-slate-100"
                >
                  <Pencil className="size-3" /> {album.title}
                  {album.status === 'draft' && (
                    <span className="rounded-full bg-neutral-200 px-2 text-xs uppercase">
                      Draft
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {albums === undefined ? null : albums.length === 0 ? (
        <p className="font-serif text-muted-foreground">No albums yet.</p>
      ) : (
        <div className="flex flex-wrap justify-center gap-8 sm:justify-start">
          <AlbumCardList albums={albums} />
        </div>
      )}
    </div>
  )
}
