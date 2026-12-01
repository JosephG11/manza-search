'use client'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useMistralActions, useMistralOpen } from '@/stores/mistralStore'
import { cn } from '@/utilities/ui'
import { MistralChat } from './MistralChat'

// Single AI dialog for the whole site, mounted in the frontend layout. Opened through
// `useMistralActions().setOpen(true)` from the home block, QuiG and Storage (RFC 013).
export function MistralDialog() {
  const open = useMistralOpen()
  const { setOpen } = useMistralActions()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className={cn(
          'sm:px-6 md:h-[90%] md:max-w-[80%]',
          'h-full max-w-full px-0',
          'grid-rows-[minmax(0,1fr)] overflow-hidden',
          'border-black bg-menu',
        )}
        closeButtonStyles="text-white"
      >
        <DialogTitle className="sr-only">Manza AI</DialogTitle>
        <DialogDescription className="sr-only">Chat with the Manza AI</DialogDescription>
        <MistralChat />
      </DialogContent>
    </Dialog>
  )
}
