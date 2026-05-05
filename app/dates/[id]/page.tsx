import { notFound, redirect } from 'next/navigation'
import { getCurrentUser, getDatePlan, getPlanMessages } from '@/lib/db'
import AppBar from '@/components/AppBar'
import ChatView from '@/components/ChatView'

export default async function DatePlanPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user) redirect('/signin')

  const plan = await getDatePlan(params.id)
  if (!plan) notFound()

  const isParticipant = plan.creator_id === user.id || plan.matched_user_id === user.id
  if (!isParticipant) notFound()

  const messages = await getPlanMessages(params.id)

  // Determine which name to show as "Drafted by" vs "Joined"
  const draftedBy = { name: plan.creator_name, age: plan.creator_age }
  const joinedBy = { name: plan.matched_user_name, age: plan.matched_user_age }

  return (
    <div className="page-root">
      <AppBar
        back={{ href: '/inbox', label: 'Inbox' }}
        right={
          <span className="t-micro" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--accent)', display: 'inline-block' }} />
            It&apos;s a date
          </span>
        }
      />

      {/* Chat area with message input — ChatView manages its own scroll + input layout */}
      <ChatView
        planId={params.id}
        currentUserId={user.id}
        initialMessages={messages}
        plan={plan}
        draftedBy={draftedBy}
        joinedBy={joinedBy}
      />
    </div>
  )
}
