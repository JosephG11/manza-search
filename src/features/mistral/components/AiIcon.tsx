import React from 'react'

// Monza AI icon ("ring"). PLACEHOLDER until Joseph's asset arrives (RFC 013: 1000x1000 PNG,
// transparent background, no "AI" text). To swap it, drop the file in /public and render an
// <img> here: every entry point (home block, QuiG, Storage, start page) uses this component.
export function AiIcon({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      aria-hidden
      className={className}
      {...props}
    >
      <circle cx="24" cy="24" r="18" />
      <circle cx="24" cy="24" r="8" strokeWidth={3} />
      <circle cx="24" cy="6" r="3" fill="currentColor" stroke="none" />
    </svg>
  )
}
