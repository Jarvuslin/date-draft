'use client'

import { memo, useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { sendMessageAction } from '@/app/actions'
import SpecificsCard from '@/components/SpecificsCard'
import { createClient } from '@/lib/supabase/client'
import { displayActivity } from '@/lib/vibes'
import type { DatePlanDetail, Message } from '@/types'

interface Props {
  planId: string
  currentUserId: string
  initialMessages: Message[]
  plan: DatePlanDetail
  draftedBy: { name: string; age: number }
  joinedBy: { name: string; age: number }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatPlanDate(value: string | null) {
  if (!value) return null
  const [, month, day] = value.split('-').map(Number)
  if (!month || !day) return value
  return `${MONTHS[month - 1]} ${day}`
}

function formatPlanTime(value: string | null) {
  if (!value) return null
  const match = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (!match) return value
  const hour = Number(match[1])
  const minute = match[2]
  const period = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${String(displayHour).padStart(2, '0')}:${minute} ${period}`
}

export default function ChatView({
  planId,
  currentUserId,
  initialMessages,
  plan,
  draftedBy,
  joinedBy,
}: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState('')
  const [specifics, setSpecifics] = useState({
    venue: plan.confirmed_venue,
    address: plan.confirmed_venue_address,
    placeId: plan.confirmed_google_place_id,
    latitude: plan.confirmed_latitude,
    longitude: plan.confirmed_longitude,
    date: plan.confirmed_date,
    time: plan.confirmed_time,
  })
  const [isPending, startTransition] = useTransition()
  const scrollRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const confirmedSpecifics = [
    specifics.venue,
    formatPlanDate(specifics.date),
    formatPlanTime(specifics.time),
  ].filter(Boolean).join(' - ')

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`plan-messages-${planId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `date_plan_id=eq.${planId}`,
        },
        payload => {
          const incoming = payload.new as Message
          setMessages(prev =>
            prev.some(message => message.id === incoming.id) ? prev : [...prev, incoming]
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [planId])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [messages])

  const handleSend = useCallback(() => {
    const body = input.trim()
    if (!body || isPending) return

    setInput('')
    startTransition(async () => {
      try {
        const msg = await sendMessageAction(planId, body)
        if (msg) {
          setMessages(prev =>
            prev.some(message => message.id === (msg as Message).id) ? prev : [...prev, msg as Message]
          )
        }
      } catch (error) {
        console.error(error)
      }
    })
  }, [input, isPending, planId])

  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }, [handleSend])

  return (
    <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div ref={scrollRef} className="page-scroll hide-scrollbar">
        <div className="chat-specifics-wrap">
          <SpecificsCard
            planId={planId}
            initialVenue={specifics.venue}
            initialAddress={specifics.address}
            initialPlaceId={specifics.placeId}
            initialLatitude={specifics.latitude}
            initialLongitude={specifics.longitude}
            initialDate={specifics.date}
            initialTime={specifics.time}
            onSaved={setSpecifics}
          />
        </div>

        <div style={{ padding: '24px 22px 14px' }}>
          <h1 className="t-detail-h" style={{ fontSize: 28 }}>{displayActivity(plan.draft_activity)}</h1>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            marginTop: 18,
            borderTop: '1px solid var(--border)',
            borderBottom: '1px solid var(--border)',
          }}>
            <div style={{ padding: '12px 12px 12px 0', borderRight: '1px solid var(--border)' }}>
              <div className="t-micro" style={{ marginBottom: 4 }}>Asked by</div>
              <div className="t-body" style={{ fontWeight: 500 }}>
                {draftedBy.name}, {draftedBy.age}
              </div>
            </div>
            <div style={{ padding: '12px 0 12px 12px' }}>
              <div className="t-micro" style={{ marginBottom: 4 }}>Said yes</div>
              <div className="t-body" style={{ fontWeight: 500 }}>
                {joinedBy.name}, {joinedBy.age}
              </div>
            </div>
          </div>

          <div className="t-meta" style={{ marginTop: 12 }}>
            {plan.draft_area} - {plan.draft_time_window}
          </div>
          {confirmedSpecifics && (
            <div className="t-meta" style={{ marginTop: 8, color: 'var(--ink)' }}>
              {confirmedSpecifics}
            </div>
          )}
        </div>

        <div style={{ padding: '8px 16px 20px' }}>
          <div className="t-micro" style={{ padding: '0 6px 10px' }}>Conversation</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {messages.length === 0 && (
              <p className="t-meta" style={{ padding: '8px 6px' }}>Break the ice — say hi.</p>
            )}
            {messages.map(message => (
              <MessageRow
                key={message.id}
                message={message}
                isMine={message.sender_id === currentUserId}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        </div>
      </div>

      <div style={{
        flexShrink: 0,
        padding: '12px 16px 20px',
        background: 'var(--bg)',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        gap: 8,
        alignItems: 'center',
      }}>
        <input
          className="field field-sunk"
          type="text"
          placeholder="Set the tone..."
          value={input}
          onChange={event => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          style={{ flex: 1, padding: '11px 14px', fontSize: 14 }}
        />
        <button
          className="btn btn-primary"
          style={{ fontSize: 14, padding: '11px 16px', flexShrink: 0 }}
          onClick={handleSend}
          disabled={isPending || !input.trim()}
        >
          Send
        </button>
      </div>
    </div>
  )
}

const MessageRow = memo(function MessageRow({
  message,
  isMine,
}: {
  message: Message
  isMine: boolean
}) {
  return (
    <div style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start' }}>
      <div className={`msg ${isMine ? 'msg-mine' : 'msg-them'}`}>{message.body}</div>
    </div>
  )
})
