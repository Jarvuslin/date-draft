import Link from 'next/link'
import { redirect } from 'next/navigation'
import AppBar from '@/components/AppBar'
import LiveDraftsList from '@/components/LiveDraftsList'
import { getCurrentUser, getMyLiveDrafts } from '@/lib/db'

export default async function DraftsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/signin')

  const drafts = await getMyLiveDrafts(user.id)

  return (
    <div className="page-root">
      <AppBar activeNav="draft" />

      <div className="page-scroll" style={{ paddingBottom: 32 }}>
        <div className="draft-overview">
          <div>
            <div className="t-micro">Your dates</div>
            <h1 className="t-onboard-h draft-overview-title">
              Dates you&apos;ve invited people to.
            </h1>
            <p className="t-body draft-overview-copy">
              Track who can still say yes, or post a fresh date idea for this week.
            </p>
          </div>

          <Link href="/onboarding/draft/new" className="btn btn-primary draft-create-link">
            Post a date idea
          </Link>

          <div className="draft-section-separator">
            <span>Open invitations</span>
          </div>

          <LiveDraftsList drafts={drafts} />
        </div>
      </div>
    </div>
  )
}
