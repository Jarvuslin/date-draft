import { redirect } from 'next/navigation'
import { getCurrentUser, getIncomingRequests, getOutgoingRequests, getAcceptedPlans } from '@/lib/db'
import AppBar from '@/components/AppBar'
import InboxClient from '@/components/InboxClient'

export default async function InboxPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/signin')

  const [incoming, pending, accepted] = await Promise.all([
    getIncomingRequests(user.id),
    getOutgoingRequests(user.id),
    getAcceptedPlans(user.id),
  ])

  return (
    <div className="page-root">
      <AppBar activeNav="inbox" />

      <div className="page-scroll" style={{ paddingBottom: 20 }}>
        <div style={{ padding: '28px 22px 0' }}>
          <div className="t-micro">Inbox</div>
          <h1 className="t-masthead" style={{ marginTop: 12, maxWidth: '14ch' }}>Who&apos;s saying yes.</h1>
          <div className="section-rule" />
        </div>

        <InboxClient incoming={incoming} pending={pending} accepted={accepted} />
      </div>
    </div>
  )
}
