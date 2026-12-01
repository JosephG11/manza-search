import Link from 'next/link'
import { Button } from '@/components/ui/button'

export function EditorOnlyNotice({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="container py-28">
      <div className="prose max-w-none">
        <h1 style={{ marginBottom: 0 }}>Editors only</h1>
        <p className="mb-4">
          {signedIn
            ? 'Only Manza editors can create content.'
            : 'Sign in with your Manza editor account to create content.'}
        </p>
      </div>
      <Button asChild variant="default">
        <Link href={signedIn ? '/' : '/signin'}>{signedIn ? 'Go home' : 'Sign in'}</Link>
      </Button>
    </div>
  )
}
