'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Pencil, Trash2, X } from 'lucide-react'
import { deleteDraftAction } from '@/app/actions'
import { displayActivity } from '@/lib/vibes'
import type { DateDraft } from '@/types'

interface Props {
  drafts: DateDraft[]
}

export default function LiveDraftsList({ drafts: initialDrafts }: Props) {
  const [drafts, setDrafts] = useState(initialDrafts)
  const [draftToDelete, setDraftToDelete] = useState<DateDraft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleDelete() {
    if (!draftToDelete) return
    const draftId = draftToDelete.id
    setError(null)

    startTransition(async () => {
      const result = await deleteDraftAction(draftId)
      if (result?.error) {
        setError(result.error)
        return
      }
      setDrafts(prev => prev.filter(draft => draft.id !== draftId))
      setDraftToDelete(null)
    })
  }

  return (
    <>
      <div className="draft-live-list">
        {drafts.length === 0 ? (
          <div className="draft-empty">
            <div className="t-micro">No open invitations</div>
            <p className="t-meta">Post a date idea when there&apos;s something you&apos;d genuinely want to take someone to.</p>
          </div>
        ) : (
          drafts.map(draft => {
            const text = displayActivity(draft.activity)
            return (
            <article key={draft.id} className="draft-live-card">
              <div className="draft-live-card-head">
                <div className="t-activity draft-live-activity">{text}</div>
                <div className="draft-card-actions">
                  <Link
                    href={`/onboarding/draft/${draft.id}/edit`}
                    className="draft-icon-button"
                    aria-label={`Edit date idea: ${text}`}
                  >
                    <Pencil aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    className="draft-icon-button draft-delete-button"
                    aria-label={`Withdraw date invite: ${text}`}
                    onClick={() => setDraftToDelete(draft)}
                  >
                    <Trash2 aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="draft-live-meta">
                <span>{draft.area}</span>
                <span aria-hidden="true">{'·'}</span>
                <span>{draft.time_window}</span>
              </div>
              <div className="draft-live-foot">
                <span className="open-pill">Date request open</span>
                <span className="t-meta">
                  Closes {new Date(draft.expires_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </article>
            )
          })
        )}
      </div>

      {draftToDelete && (
        <div className="draft-confirm-backdrop">
          <div
            className="draft-confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-draft-title"
          >
            <div className="draft-confirm-head">
              <div>
                <div className="t-micro">Withdraw invite</div>
                <h2 id="delete-draft-title">Take this date idea down?</h2>
              </div>
              <button
                type="button"
                className="draft-confirm-close"
                aria-label="Cancel"
                onClick={() => {
                  setDraftToDelete(null)
                  setError(null)
                }}
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <p className="t-meta">
              It&apos;ll come off the feed — nobody new will be able to say yes.
            </p>
            {error && <div className="error-banner">{error}</div>}
            <div className="draft-confirm-actions">
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => {
                  setDraftToDelete(null)
                  setError(null)
                }}
                disabled={isPending}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleDelete}
                disabled={isPending}
              >
                {isPending ? 'Withdrawing...' : 'Withdraw'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
