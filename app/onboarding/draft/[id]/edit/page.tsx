import { notFound, redirect } from 'next/navigation'
import AppBar from '@/components/AppBar'
import DraftComposer from '@/components/DraftComposer'
import { getCurrentUser, getMyLiveDraft } from '@/lib/db'

export default async function EditDraftPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) redirect('/signin')

  const draft = await getMyLiveDraft(params.id, user.id)
  if (!draft) notFound()

  return (
    <div className="page-root">
      <AppBar back={{ href: '/onboarding/draft', label: 'Back' }} />
      <DraftComposer draft={draft} />
    </div>
  )
}
