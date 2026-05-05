'use client'

import { memo, useCallback, useMemo, useState, useTransition } from 'react'
import { motion } from 'framer-motion'
import { createRequestAction } from '@/app/actions'
import { VIBES, displayActivity, extractVibe, type Vibe } from '@/lib/vibes'
import type { DraftWithCreator } from '@/types'

type FilterValue = 'All' | Vibe
const FILTERS: readonly FilterValue[] = ['All', ...VIBES]

const MS_PER_DAY = 86_400_000

function postedPill(createdAt: string): string | null {
  const days = Math.floor((Date.now() - new Date(createdAt).getTime()) / MS_PER_DAY)
  if (days <= 0) return 'Posted today'
  if (days === 1) return 'Posted yesterday'
  if (days <= 7) return 'Posted this week'
  return null
}

function matchesFilter(activity: string, filter: FilterValue): boolean {
  if (filter === 'All') return true
  return extractVibe(activity) === filter
}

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
  drafts: DraftWithCreator[]
  initialRequestedIds: string[]
}

export default function FeedClient({ drafts, initialRequestedIds }: Props) {
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set(initialRequestedIds))
  const [filter, setFilter] = useState<FilterValue>('All')
  const [, startTransition] = useTransition()

  const handleSayYes = useCallback((draftId: string) => {
    setRequestedIds(prev => withItem(prev, draftId))
    startTransition(async () => {
      try {
        await createRequestAction(draftId)
      } catch {
        setRequestedIds(prev => withoutItem(prev, draftId))
      }
    })
  }, [])

  const visibleDrafts = useMemo(
    () => drafts.filter(d => !requestedIds.has(d.id) && matchesFilter(d.activity, filter)),
    [drafts, requestedIds, filter]
  )

  return (
    <div>
      <VibeFilter active={filter} onChange={setFilter} />
      <div style={{ padding: '0 22px' }}>
        {visibleDrafts.length === 0 ? (
          <div style={{ padding: '24px 4px' }}>
            <p className="t-meta">
              {filter === 'All'
                ? "No date ideas open right now. Check back soon — someone's about to ask."
                : 'Nothing matching that vibe right now. Try another mood.'}
            </p>
          </div>
        ) : (
          <FeedList
            drafts={visibleDrafts}
            requestedIds={requestedIds}
            onSayYes={handleSayYes}
          />
        )}
      </div>
    </div>
  )
}

function VibeFilter({
  active,
  onChange,
}: {
  active: FilterValue
  onChange: (v: FilterValue) => void
}) {
  return (
    <div
      className="vibe-filter hide-scrollbar"
      style={{
        display: 'flex',
        gap: 8,
        overflowX: 'auto',
        paddingTop: 20,
        paddingBottom: 16,
        paddingLeft: 22,
        paddingRight: 22,
        scrollSnapType: 'x proximity',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      {FILTERS.map(v => (
        <button
          key={v}
          type="button"
          className="chip"
          aria-pressed={active === v}
          onClick={() => onChange(v)}
          style={{ whiteSpace: 'nowrap', flexShrink: 0, scrollSnapAlign: 'start' }}
        >
          {v}
        </button>
      ))}
    </div>
  )
}

const FeedList = memo(function FeedList({
  drafts,
  requestedIds,
  onSayYes,
}: {
  drafts: DraftWithCreator[]
  requestedIds: Set<string>
  onSayYes: (id: string) => void
}) {
  const [featured, ...rest] = drafts
  return (
    <div style={{ paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <FeaturedCard
        draft={featured}
        requested={requestedIds.has(featured.id)}
        onSayYes={onSayYes}
      />
      {rest.map(draft => (
        <FeedCard
          key={draft.id}
          draft={draft}
          requested={requestedIds.has(draft.id)}
          onSayYes={onSayYes}
        />
      ))}
    </div>
  )
})

const FeaturedCard = memo(function FeaturedCard({
  draft,
  requested,
  onSayYes,
}: {
  draft: DraftWithCreator
  requested: boolean
  onSayYes: (id: string) => void
}) {
  const pill = postedPill(draft.created_at)
  return (
    <article className="card-featured">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <span className="t-micro" style={{ whiteSpace: 'nowrap' }}>Featured date</span>
        {pill ? <span className="pill-new">{pill}</span> : null}
      </div>
      <div className="t-byline" style={{ marginTop: 14, color: 'var(--ink-muted)', fontWeight: 500 }}>
        A date idea from {draft.first_name}, {draft.age}
      </div>
      <div className="t-activity-xl" style={{ marginTop: 10 }}>{displayActivity(draft.activity)}</div>
      <div className="t-meta" style={{ marginTop: 14 }}>
        {draft.area} · {draft.time_window}
      </div>
      <SayYesButton
        draftId={draft.id}
        requested={requested}
        variant="primary"
        onSayYes={onSayYes}
      />
    </article>
  )
})

const FeedCard = memo(function FeedCard({
  draft,
  requested,
  onSayYes,
}: {
  draft: DraftWithCreator
  requested: boolean
  onSayYes: (id: string) => void
}) {
  return (
    <article className="card-feed">
      <div className="t-byline" style={{ color: 'var(--ink-muted)', fontWeight: 500, fontSize: 13 }}>
        A date idea from {draft.first_name}, {draft.age}
      </div>
      <div className="t-activity" style={{ marginTop: 6 }}>{displayActivity(draft.activity)}</div>
      <div className="t-meta" style={{ marginTop: 10 }}>
        {draft.area} · {draft.time_window}
      </div>
      <SayYesButton
        draftId={draft.id}
        requested={requested}
        variant="quiet"
        onSayYes={onSayYes}
      />
    </article>
  )
})

const SayYesButton = memo(function SayYesButton({
  draftId,
  requested,
  variant,
  onSayYes,
}: {
  draftId: string
  requested: boolean
  variant: 'primary' | 'quiet'
  onSayYes: (id: string) => void
}) {
  const handleClick = useCallback(() => onSayYes(draftId), [draftId, onSayYes])
  const label = requested ? '● Requested' : 'Say yes'
  const ariaLabel = requested ? `Requested: ${draftId}` : `Say yes to date: ${draftId}`

  if (variant === 'primary') {
    return (
      <motion.button
        className="btn btn-primary btn-block"
        style={{ marginTop: 22, ...(requested ? { opacity: 0.7, cursor: 'default', pointerEvents: 'none' } : {}) }}
        onClick={handleClick}
        disabled={requested}
        whileTap={requested ? undefined : { scale: 0.97 }}
        transition={{ duration: 0.1 }}
        aria-label={ariaLabel}
      >
        {label}
      </motion.button>
    )
  }

  return (
    <motion.button
      className="btn btn-quiet btn-block"
      data-state={requested ? 'requested' : undefined}
      style={{ marginTop: 18 }}
      onClick={requested ? undefined : handleClick}
      whileTap={requested ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.1 }}
      aria-label={ariaLabel}
    >
      {label}
    </motion.button>
  )
})
