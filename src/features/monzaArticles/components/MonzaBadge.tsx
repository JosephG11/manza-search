import { cn } from '@/utilities/ui'

// "Monza" seal for content created in the app (vs. Wikipedia / Payload), RFC 009.
export function MonzaBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center rounded-full border-2 border-black bg-primary-blue px-2 py-[1px] font-serif text-xs uppercase tracking-wide text-white',
        className,
      )}
    >
      Manza
    </span>
  )
}
