'use client'

import { Bookmark } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ReaderMenuButton } from '@/features/bookReader/components/ReaderMenuButton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/utilities/ui'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ReaderMenuBookmarkDropdownProps } from '../types'

const storageKey = (bookId: string) => `book-bookmark:${bookId}`

// The bookmark used to live in component state, so it was lost whenever the reader (or the
// mobile menu) closed. It's now kept per book in localStorage (RFC 011).
function useBookmark(bookId: string) {
  const [bookmarkedPage, setBookmarkedPageState] = useState<null | number>(null)

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey(bookId))
      setBookmarkedPageState(stored === null ? null : Number(stored))
    } catch {
      // Storage unavailable (private mode): keep the in-memory bookmark only.
    }
  }, [bookId])

  function setBookmarkedPage(page: number | null) {
    setBookmarkedPageState(page)
    try {
      if (page === null) window.localStorage.removeItem(storageKey(bookId))
      else window.localStorage.setItem(storageKey(bookId), String(page))
    } catch {
      // ignore
    }
  }

  return [bookmarkedPage, setBookmarkedPage] as const
}

export function ReaderMenuBookmarkDropdown({
  bookId,
  currentPage,
  setCurrentPage,
}: ReaderMenuBookmarkDropdownProps) {
  const [bookmarkedPage, setBookmarkedPage] = useBookmark(bookId)

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <ReaderMenuButton>
              <Bookmark className={cn(bookmarkedPage !== null && 'fill-red-400')} />
            </ReaderMenuButton>
          </DropdownMenuTrigger>
        </TooltipTrigger>

        <TooltipContent>Bookmark</TooltipContent>
      </Tooltip>

      <DropdownMenuContent>
        <DropdownMenuLabel>
          {bookmarkedPage !== null
            ? bookmarkedPage === 0
              ? 'Cover'
              : `Page: ${bookmarkedPage}`
            : ''}
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={() => setBookmarkedPage(currentPage)}>
          Set Bookmark
        </DropdownMenuItem>

        <DropdownMenuItem
          disabled={bookmarkedPage === null}
          onClick={() => setBookmarkedPage(null)}
        >
          Remove Bookmark
        </DropdownMenuItem>

        <DropdownMenuItem
          disabled={bookmarkedPage === null}
          onClick={() => {
            if (bookmarkedPage !== null) setCurrentPage(bookmarkedPage)
          }}
        >
          Go to Bookmark
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
