'use client'

import { memo, useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { acceptRequestAction, passRequestAction } from '@/app/actions'
import { displayActivity } from '@/lib/vibes'
import type { AcceptedPlan, IncomingRequest, OutgoingRequest } from '@/types'

type Tab = 'incoming' | 'pending' | 'accepted'
const TABS: readonly Tab[] = ['incoming', 'pending', 'accepted']

function withItem<T>(set: Set<T>, item: T): Set<T> {
  if (set.has(item)) return set
  const next = new Set(set)
  next.add(item)
  return next
}

function withoutItem<T>(set: Set<T>, item: T): Set<T> {
  if (!set.has(item)) return set
  const next = new Set(set)
  next.delete(item)
  return next
}

interface Props {
  incoming: IncomingRequest[]
  pending: OutgoingRequest[]
  accepted: AcceptedPlan[]
}

export default function InboxClient({ incoming, pending, accepted }: Props) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [tab, setTab] = useState<Tab>('incoming')
  // Read persisted tab after hydration to avoid SSR/client mismatch.
  useEffect(() => {
    const saved = sessionStorage.getItem('inbox-tab')
    if (saved && (TABS as readonly string[]).includes(saved)) {
      setTab(saved as Tab)
      sessionStorage.removeItem('inbox-tab')
    }
  }, [])
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [pendingId, setPendingId] = useState<string | null>(null)

  const visibleIncoming = useMemo(
    () => incoming.filter(request => !dismissed.has(request.id)),
    [incoming, dismissed]
  )

  const handleAccept = useCallback((requestId: string, draftId: string) => {
    if (pendingId) return
    setPendingId(requestId)
    setDismissed(prev => withItem(prev, requestId))
    startTransition(async () => {
      try {
        const planId = await acceptRequestAction(requestId, draftId)
        sessionStorage.setItem('inbox-tab', 'accepted')
        router.push(`/dates/${planId}`)
      } catch (error) {
        console.error(error)
        setDismissed(prev => withoutItem(prev, requestId))
        setPendingId(null)
        router.refresh()
      }
    })
  }, [pendingId, router])

  const handlePass = useCallback((requestId: string) => {
    if (pendingId) return
    setPendingId(requestId)
    setDismissed(prev => withItem(prev, requestId))
    startTransition(async () => {
      try {
        await passRequestAction(requestId)
      } catch {
        setDismissed(prev => withoutItem(prev, requestId))
      } finally {
        setPendingId(null)
      }
    })
  }, [pendingId])

  const handleOpenPlan = useCallback(
    (id: string) => router.push(`/dates/${id}`),
    [router]
  )

  return (
    <>
      <div style={{ padding: '20px 22px 0' }}>
        <div style={{
          display: 'flex',
          background: 'var(--surface-sunk)',
          borderRadius: 999,
          padding: 4,
          gap: 2,
        }}>
          <TabButton active={tab === 'incoming'} onClick={() => setTab('incoming')}>
            Incoming
            {visibleIncoming.length > 0 && (
              <span className="tab-count">{visibleIncoming.length}</span>
            )}
          </TabButton>
          <TabButton active={tab === 'pending'} onClick={() => setTab('pending')}>
            Sent
          </TabButton>
          <TabButton active={tab === 'accepted'} onClick={() => setTab('accepted')}>
            Matched
          </TabButton>
        </div>
      </div>

      <motion.div
        key={tab}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.1, ease: 'easeOut' }}
      >
        {tab === 'incoming' && (
          <IncomingTab
            requests={visibleIncoming}
            pendingId={pendingId}
            onAccept={handleAccept}
            onPass={handlePass}
          />
        )}
        {tab === 'pending' && <PendingTab requests={pending} />}
        {tab === 'accepted' && <AcceptedTab plans={accepted} onOpen={handleOpenPlan} />}
      </motion.div>
    </>
  )
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className="inbox-tab-button"
      data-active={active ? 'true' : undefined}
    >
      {children}
    </button>
  )
}

const IncomingTab = memo(function IncomingTab({
  requests,
  pendingId,
  onAccept,
  onPass,
}: {
  requests: IncomingRequest[]
  pendingId: string | null
  onAccept: (requestId: string, draftId: string) => void
  onPass: (requestId: string) => void
}) {
  return (
    <div style={{ padding: '24px 22px 0' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
        <div className="t-micro" style={{ color: 'var(--ink)' }}>People who said yes to your date</div>
        {requests.length > 0 && (
          <span className="t-meta" style={{ fontSize: 12 }}>{requests.length} new</span>
        )}
      </div>

      {requests.length === 0 ? (
        <p className="t-meta" style={{ padding: '18px 4px' }}>
          No yeses yet. Your invites are still open.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <AnimatePresence initial={false}>
            {requests.map(request => (
              <IncomingRow
                key={request.id}
                request={request}
                isPending={pendingId === request.id}
                actionsLocked={Boolean(pendingId)}
                onAccept={onAccept}
                onPass={onPass}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
})

const IncomingRow = memo(function IncomingRow({
  request,
  isPending,
  actionsLocked,
  onAccept,
  onPass,
}: {
  request: IncomingRequest
  isPending: boolean
  actionsLocked: boolean
  onAccept: (requestId: string, draftId: string) => void
  onPass: (requestId: string) => void
}) {
  const handleAccept = useCallback(
    () => onAccept(request.id, request.draft_id),
    [onAccept, request.id, request.draft_id]
  )
  const handlePass = useCallback(() => onPass(request.id), [onPass, request.id])

  return (
    <motion.article
      layout
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
      className="card-feed"
      style={{ padding: '18px 18px 16px' }}
    >
      <div className="t-byline" style={{ color: 'var(--ink-muted)', fontWeight: 500, fontSize: 13 }}>
        {request.requester_name}, {request.requester_age} · said yes to
      </div>
      <div className="t-activity" style={{ fontSize: 22, lineHeight: 1.2, marginTop: 6 }}>
        {displayActivity(request.draft_activity)}
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
        <button
          className="btn btn-primary"
          style={{ flex: 1, padding: '11px 14px', fontSize: 14, opacity: isPending ? 0.6 : 1 }}
          onClick={handleAccept}
          disabled={actionsLocked}
        >
          {isPending ? 'Matching...' : 'Match'}
        </button>
        <button
          className="btn btn-quiet"
          style={{ flex: 1, padding: '11px 14px', fontSize: 14 }}
          onClick={handlePass}
          disabled={actionsLocked}
        >
          Pass
        </button>
      </div>
    </motion.article>
  )
})

const PendingTab = memo(function PendingTab({ requests }: { requests: OutgoingRequest[] }) {
  return (
    <div style={{ padding: '24px 22px 28px' }}>
      <div className="t-micro" style={{ color: 'var(--ink)', marginBottom: 14 }}>
        Dates you said yes to
      </div>

      {requests.length === 0 ? (
        <p className="t-meta">No yeses sent yet. Hit the feed.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {requests.map(request => (
            <div key={request.id} className="card-feed" style={{ padding: '16px 16px 16px 18px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="t-byline" style={{ color: 'var(--ink-muted)', fontWeight: 500, fontSize: 13, marginBottom: 6 }}>
                    A date idea from {request.creator_name}, {request.creator_age}
                  </div>
                  <div className="t-activity" style={{ fontSize: 19, lineHeight: 1.25 }}>
                    {displayActivity(request.draft_activity)}
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <span className="t-meta" style={{ fontSize: 12, color: 'var(--accent)' }}>
                      {request.draft_area} · {request.draft_time_window}
                    </span>
                  </div>
                </div>
                <span className="status-pill">Waiting</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="t-meta" style={{ marginTop: 16, fontSize: 12, color: 'var(--accent)' }}>
        Invites that close are removed automatically.
      </p>
    </div>
  )
})

const AcceptedTab = memo(function AcceptedTab({
  plans,
  onOpen,
}: {
  plans: AcceptedPlan[]
  onOpen: (planId: string) => void
}) {
  return (
    <div style={{ padding: '24px 22px 28px' }}>
      <div className="t-micro" style={{ color: 'var(--ink)', marginBottom: 14 }}>
        Matched on a date
      </div>

      {plans.length === 0 ? (
        <p className="t-meta">No matches yet. Keep posting — and saying yes.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {plans.map(plan => (
            <AcceptedRow key={plan.plan_id} plan={plan} onOpen={onOpen} />
          ))}
        </div>
      )}

      <p className="t-meta" style={{ marginTop: 16, fontSize: 12 }}>
        Tap to open the date.
      </p>
    </div>
  )
})

const AcceptedRow = memo(function AcceptedRow({
  plan,
  onOpen,
}: {
  plan: AcceptedPlan
  onOpen: (id: string) => void
}) {
  const handleOpen = useCallback(() => onOpen(plan.plan_id), [onOpen, plan.plan_id])
  return (
    <motion.div
      className="card-feed"
      style={{ padding: '16px 16px 16px 18px', cursor: 'pointer' }}
      onClick={handleOpen}
      role="button"
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.12 }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="t-byline" style={{ color: 'var(--ink-muted)', fontWeight: 500, fontSize: 13, marginBottom: 6 }}>
            With {plan.other_name}, {plan.other_age}
          </div>
          <div className="t-activity" style={{ fontSize: 19, lineHeight: 1.25 }}>
            {displayActivity(plan.draft_activity)}
          </div>
          <div style={{ marginTop: 8 }}>
            <span className="t-meta" style={{ fontSize: 12 }}>
              {plan.draft_area} · {plan.draft_time_window}
            </span>
          </div>
        </div>
        <span className="open-pill">
          Open <span aria-hidden="true">&gt;</span>
        </span>
      </div>
    </motion.div>
  )
})
