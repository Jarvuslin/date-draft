import { redirect } from 'next/navigation'
import { getCurrentUser, getOpenDrafts, getMyRequestedDraftIds } from '@/lib/db'
import AppBar from '@/components/AppBar'
import FeedClient from '@/components/FeedClient'

export default async function FeedPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/signin')

  const [drafts, requestedIds] = await Promise.all([
    getOpenDrafts(user.id),
    getMyRequestedDraftIds(user.id),
  ])

  return (
    <div className="page-root">
      <AppBar activeNav="feed" />

      <div className="page-scroll" style={{ paddingBottom: 20 }}>
        {/* Masthead */}
        <div style={{ padding: '32px 22px 0' }}>
          <h1 className="t-masthead" style={{ maxWidth: '14ch' }}>
            Date ideas open right now.
          </h1>
          <p className="t-body" style={{ marginTop: 12, color: 'var(--ink-muted)', maxWidth: '34ch' }}>
            Someone&apos;s already planning. Say yes to the one that pulls you in.
          </p>
          <div className="section-rule" />
        </div>

        <FeedClient drafts={drafts} initialRequestedIds={requestedIds} />
      </div>
    </div>
  )
}
