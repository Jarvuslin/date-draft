'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { Calendar as CalendarIcon } from 'lucide-react'
import { createDraftAction, updateDraftAction } from '@/app/actions'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { VIBES, appendVibe, displayActivity, extractVibe, type Vibe } from '@/lib/vibes'
import type { DateDraft } from '@/types'

const TEMPLATES: Record<Vibe, string> = {
  'Casual first date': 'Coffee and a long walk along the waterfront — easy, no pressure.',
  'Flirty evening': 'Cocktails at a low-lit spot, then wherever the night takes us.',
  'Thoughtful date': 'New exhibit at the AGO, then dinner to talk it over.',
  'Low-pressure meet': 'Bookstore browsing at Type Books, then a drink nearby if it clicks.',
  'Dress-up dinner': "Reserve the chef's table — get dressed up, take it slow.",
  'Spontaneous tonight': 'Grab dumplings tonight, find a good bar after.',
}

interface AreaPrediction {
  placeId: string
  name: string
  address: string
}

function createSessionToken() {
  return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)
}

function toDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function defaultExpiryDate() {
  const date = new Date()
  date.setDate(date.getDate() + 7)
  return date
}

function fromDateValue(value: string | null) {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date
}

function formatTimeWindow(date: Date) {
  return `Until ${format(date, 'EEE, MMM d')}`
}

interface Props {
  draft?: DateDraft
}

export default function DraftComposer({ draft }: Props) {
  const router = useRouter()
  const isEditing = Boolean(draft)
  const initialActivity = draft?.activity ?? ''
  const [activity, setActivity] = useState(displayActivity(initialActivity))
  const [area, setArea] = useState(draft?.area ?? '')
  const [areaOpen, setAreaOpen] = useState(false)
  const [areaPredictions, setAreaPredictions] = useState<AreaPrediction[]>([])
  const [areaLoading, setAreaLoading] = useState(false)
  const [areaError, setAreaError] = useState<string | null>(null)
  const [selectedAreaName, setSelectedAreaName] = useState<string | null>(draft?.area ?? null)
  const [expiresAtDate, setExpiresAtDate] = useState<Date | undefined>(() => fromDateValue(draft?.expires_at ?? null) ?? defaultExpiryDate())
  const [activeChip, setActiveChip] = useState<Vibe | null>(() => extractVibe(initialActivity))
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const areaSessionTokenRef = useRef<string>(createSessionToken())

  function handleChip(label: Vibe) {
    setActiveChip(label)
    setActivity(TEMPLATES[label])
  }

  useEffect(() => {
    const query = area.trim()
    if (!areaOpen || query.length < 2 || selectedAreaName === query) {
      setAreaPredictions([])
      setAreaLoading(false)
      setAreaError(null)
      return
    }

    const controller = new AbortController()
    const timeout = window.setTimeout(async () => {
      setAreaLoading(true)
      setAreaError(null)
      try {
        const params = new URLSearchParams({
          input: query,
          sessionToken: areaSessionTokenRef.current,
        })
        const response = await fetch(`/api/places/autocomplete?${params}`, { signal: controller.signal })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error ?? 'Could not load places.')
        setAreaPredictions(data.predictions ?? [])
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setAreaPredictions([])
          setAreaError((err as Error).message)
        }
      } finally {
        if (!controller.signal.aborted) setAreaLoading(false)
      }
    }, 300)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [area, areaOpen, selectedAreaName])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const data = new FormData(e.currentTarget)
    if (activeChip) {
      const typed = (data.get('activity') as string ?? '').trim()
      if (typed) data.set('activity', appendVibe(typed, activeChip))
    }
    startTransition(async () => {
      const result = draft ? await updateDraftAction(draft.id, data) : await createDraftAction(data)
      if (result?.error) setError(result.error)
      else router.push('/onboarding/draft')
    })
  }

  return (
    <>
      <div className="page-scroll" style={{ paddingBottom: 100 }}>
        <div style={{ padding: '28px 22px 0' }}>
          <div className="t-micro">{isEditing ? 'Edit date invite' : 'Ask someone out'}</div>
          <h1 className="t-onboard-h" style={{ marginTop: 14, maxWidth: '14ch' }}>
            {isEditing ? 'Change the date you posted.' : 'Choose the kind of date you want to lead.'}
          </h1>
          <p className="t-body" style={{ marginTop: 14, color: 'var(--ink-muted)', maxWidth: '38ch' }}>
            {isEditing
              ? 'Update the plan, area, or expiry date while your invite is still open.'
              : "Write the date you'd genuinely take her on. The plan is the profile."}
          </p>

          <div className="draft-section-separator">
            <span>{isEditing ? 'Update your invite' : 'Plan your invite'}</span>
          </div>

          <form id="draft-form" onSubmit={handleSubmit} style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="activity">The date</label>
              <input
                id="activity"
                name="activity"
                className="field"
                type="text"
                placeholder="What's the mood? Why this date?"
                value={activity}
                onChange={e => { setActivity(e.target.value); setActiveChip(null) }}
                required
              />
            </div>

            <div className="field-group specifics-combobox">
              <label className="field-label" htmlFor="area">Area</label>
              <input type="hidden" name="area" value={area} />
              <input
                id="area"
                className="field field-sunk specifics-field"
                type="text"
                placeholder="Search a neighbourhood or place"
                value={area}
                onFocus={() => setAreaOpen(true)}
                onChange={event => {
                  setArea(event.target.value)
                  setSelectedAreaName(null)
                  setAreaOpen(true)
                }}
                autoComplete="off"
                required
              />
              {areaOpen && area.trim().length >= 2 && (
                <div className="specifics-menu" role="listbox">
                  {areaLoading && <div className="specifics-status">Searching places...</div>}
                  {!areaLoading && areaError && <div className="specifics-status">{areaError}</div>}
                  {!areaLoading && !areaError && areaPredictions.length === 0 && (
                    <div className="specifics-status">No places found.</div>
                  )}
                  {!areaLoading && !areaError && areaPredictions.map(option => (
                    <button
                      key={option.placeId}
                      type="button"
                      className="specifics-option"
                      onMouseDown={event => event.preventDefault()}
                      onClick={() => {
                        setArea(option.name)
                        setSelectedAreaName(option.name)
                        setAreaOpen(false)
                        areaSessionTokenRef.current = createSessionToken()
                      }}
                    >
                      <span className="specifics-option-main">{option.name}</span>
                      <span className="specifics-option-address">{option.address}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="field-group">
              <input type="hidden" name="time_window" value={expiresAtDate ? formatTimeWindow(expiresAtDate) : ''} />
              <input type="hidden" name="expires_at_date" value={expiresAtDate ? toDateValue(expiresAtDate) : ''} />
              <Label className="field-label">Time window</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="date-time-trigger draft-expiry-trigger"
                  >
                    <CalendarIcon aria-hidden="true" className="h-4 w-4" />
                    <span>{expiresAtDate ? formatTimeWindow(expiresAtDate) : 'Pick an expiry date'}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="calendar-popover p-0">
                  <Calendar
                    mode="single"
                    selected={expiresAtDate}
                    onSelect={setExpiresAtDate}
                    disabled={{ before: new Date() }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </form>

          <div style={{ marginTop: 28 }}>
            <div className="t-micro" style={{ marginBottom: 12 }}>Or pick a vibe to start</div>
            <div className="template-grid">
              {VIBES.map(label => (
                <button
                  key={label}
                  type="button"
                  className="chip"
                  aria-pressed={activeChip === label}
                  onClick={() => handleChip(label)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {error && <div className="error-banner" style={{ marginTop: 16 }}>{error}</div>}
        </div>
      </div>

      <div className="draft-footer">
        <button
          type="submit"
          form="draft-form"
          className="btn btn-primary btn-block draft-submit"
          disabled={isPending}
        >
          {isPending ? (isEditing ? 'Saving...' : 'Posting...') : (isEditing ? 'Save changes' : 'Post the date')}
        </button>
      </div>
    </>
  )
}
