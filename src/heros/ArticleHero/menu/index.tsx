'use client'

import { Authenticated, AuthLoading, Unauthenticated } from 'convex/react'
import { Folder } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertCircle } from 'lucide-react'
import { useFiloActions } from '@/stores/filoStore'
import { cn } from '@/utilities/ui'

// Scope section entry point to Filo: just the icon with the "Filo" label (RFC 009). The
// pin/save/history/lists tabs live inside the Filo dialog itself.
function FiloIcon({ disabled, onClick }: { disabled?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label="Open Filo"
      className={cn(
        'group flex flex-col items-center gap-2 font-serif text-xl focus:outline-none',
        'hover:text-secondary-blue disabled:opacity-50',
      )}
    >
      <span className="flex size-20 items-center justify-center rounded-full border-4 border-black bg-[#c9a227] text-white shadow-[6px_6px_8px_black] group-hover:text-white/60">
        <Folder className="size-9" />
      </span>
      Filo
    </button>
  )
}

export function ArticleHeroMenu() {
  const { setOpen, setSection } = useFiloActions()

  return (
    <>
      <Authenticated>
        <FiloIcon
          onClick={() => {
            setSection('pin')
            setOpen(true)
          }}
        />
      </Authenticated>

      <Unauthenticated>
        <Popover>
          <PopoverTrigger asChild>
            <div>
              <FiloIcon />
            </div>
          </PopoverTrigger>
          <PopoverContent className="min-w-fit max-w-md border-black bg-menu text-white" asChild>
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle className="mt-1 text-red-400">Unable to open Filo</AlertTitle>
              <AlertDescription>Sign in to use Filo</AlertDescription>
            </Alert>
          </PopoverContent>
        </Popover>
      </Unauthenticated>

      <AuthLoading>
        <FiloIcon disabled />
      </AuthLoading>
    </>
  )
}
