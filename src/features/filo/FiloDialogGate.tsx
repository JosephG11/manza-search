'use client'

import { useUser } from '@clerk/nextjs'
import { useConvexAuth } from 'convex/react'
import { FiloDialog } from './FiloDialog'
import { useFiloActions, useFiloOpen } from '@/stores/filoStore'
import { SignInRequiredDialog } from '../shared/components/SignInRequiredDialog'

export function FiloDialogGate() {
  const { isSignedIn, isLoaded } = useUser()
  // Filo's queries require a Convex identity. Clerk can report "signed in" before Convex has
  // the token, and an unauthenticated query throws, so wait for Convex too.
  const { isAuthenticated, isLoading } = useConvexAuth()
  const open = useFiloOpen()
  const { setOpen } = useFiloActions()

  if (!isLoaded) return null

  if (!isSignedIn) return <SignInRequiredDialog open={open} onOpenChange={setOpen} />

  if (isLoading || !isAuthenticated) return null

  return <FiloDialog />
}
