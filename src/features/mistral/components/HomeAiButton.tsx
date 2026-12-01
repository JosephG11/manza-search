'use client'

import { Button } from '@/components/ui/button'
import { useMistralActions } from '@/stores/mistralStore'
import { AiIcon } from './AiIcon'

// Home block that used to open the dictionary ("D"); now opens the AI (RFC 013).
export function HomeAiButton() {
  const { setOpen } = useMistralActions()

  return (
    <Button
      aria-label="Open Manza AI"
      onClick={() => setOpen(true)}
      className="flex h-16 w-16 items-center justify-center rounded-primary border border-black bg-menu-red text-black hover:bg-black hover:text-white sm:h-32 sm:w-32 xl:h-40 xl:w-40"
    >
      <AiIcon className="size-12 sm:size-20 xl:size-24" />
    </Button>
  )
}
