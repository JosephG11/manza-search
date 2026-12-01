'use client'

import { MOMenuButton } from '../../moreOptions/components/MOMenuButton'
import { useMistralActions } from '@/stores/mistralStore'
import { AiIcon } from './AiIcon'

// QuiG entry point to the AI.
export function MistralButton({ ...props }) {
  const { setOpen } = useMistralActions()

  return (
    <MOMenuButton
      className="bg-secondary-blue"
      aria-label="Open Manza AI"
      title="AI"
      onClick={() => setOpen(true)}
      {...props}
    >
      <AiIcon className="size-7" />
    </MOMenuButton>
  )
}
