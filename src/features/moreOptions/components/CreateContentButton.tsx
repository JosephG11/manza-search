'use client'

import Link from 'next/link'
import { useQuery } from 'convex/react'
import { Plus } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { api } from '../../../../convex/_generated/api'
import { MOMenuButton } from './MOMenuButton'

type CreateOption = { label: string; href?: string; hint?: string }

// Music is reserved but disabled until after launch (RFC 012).
const OPTIONS: CreateOption[] = [
  { label: 'Create article', href: '/articles/new' },
  { label: 'Create book', href: '/books/new' },
  { label: 'Create music album', hint: 'Coming soon' },
]

// QuiG "+" (Create): only editors (`@monza.com` or ADMIN_EMAILS) see it (RFC 008).
export function CreateContentButton() {
  const role = useQuery(api.articles.viewerRole)
  if (!role?.isEditor) return null

  return (
    <Popover>
      <PopoverTrigger asChild>
        <MOMenuButton
          className="bg-white text-black hover:text-black/50"
          aria-label="Create"
          title="Create"
        >
          <Plus className="size-7" />
        </MOMenuButton>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        className="w-fit rounded-2xl border-4 border-black bg-white p-4 font-serif uppercase tracking-wide"
      >
        <ul className="flex flex-col gap-3 text-lg">
          {OPTIONS.map(({ label, href, hint }) => (
            <li key={label}>
              {href ? (
                <Link href={href} className="hover:text-secondary-blue">
                  {label}
                </Link>
              ) : (
                <span className="cursor-not-allowed text-neutral-400" title={hint}>
                  {label}
                  {hint && <span className="ml-2 text-xs normal-case">({hint})</span>}
                </span>
              )}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
