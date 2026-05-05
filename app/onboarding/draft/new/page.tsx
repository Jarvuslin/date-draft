import { redirect } from 'next/navigation'
import AppBar from '@/components/AppBar'
import DraftComposer from '@/components/DraftComposer'
import { getCurrentUser } from '@/lib/db'

export default async function NewDraftPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/signin')

  return (
    <div className="page-root">
      <AppBar back={{ href: '/onboarding/draft', label: 'Back' }} />
      <DraftComposer />
    </div>
  )
}
