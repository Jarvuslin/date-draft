import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function RootPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/feed')

  return (
    <div className="page-root">
      <div className="landing">
        <div className="landing-bg" aria-hidden="true">
          <span className="landing-blob landing-blob-tr" />
          <span className="landing-blob landing-blob-bl" />
        </div>

        <div className="landing-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/datedraft logo.png"
            alt="Date Draft"
            className="landing-logo"
            draggable="false"
          />

          <h1 className="landing-headline">
            Where intention turns into a date.
          </h1>
          <p className="landing-subhead">
            Post a date idea. Match with someone who’s into it.
          </p>

          <div className="landing-divider" aria-hidden="true">
            <span className="landing-divider-line" />
            <svg
              className="landing-divider-heart"
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 21s-7.5-4.6-9.6-9.3C1 8.5 2.6 5 6 5c2 0 3.5 1.1 4.4 2.6h.2C11.5 6.1 13 5 15 5c3.4 0 5 3.5 3.6 6.7C19.5 16.4 12 21 12 21z" />
            </svg>
            <span className="landing-divider-line" />
          </div>

          <div className="landing-cards" aria-hidden="true">
            <svg
              className="landing-cards-trail"
              viewBox="0 0 320 80"
              preserveAspectRatio="none"
            >
              <path
                d="M10 40 Q 80 10, 160 40 T 310 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="2 5"
                strokeLinecap="round"
              />
            </svg>

            <div className="landing-card landing-card-left">
              <span className="landing-card-icon">
                <svg
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="5" width="18" height="16" rx="2.5" />
                  <path d="M3 10h18" />
                  <path d="M8 3v4M16 3v4" />
                </svg>
              </span>
              <div className="landing-card-text">
                <span className="landing-card-title">Greg, 21 — sunset picnic</span>
                <span className="landing-card-meta">Friday · looking for someone playful</span>
              </div>
            </div>

            <div className="landing-card-medallion">
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 21s-7.5-4.6-9.6-9.3C1 8.5 2.6 5 6 5c2 0 3.5 1.1 4.4 2.6h.2C11.5 6.1 13 5 15 5c3.4 0 5 3.5 3.6 6.7C19.5 16.4 12 21 12 21z" />
              </svg>
            </div>

            <div className="landing-card landing-card-right">
              <span className="landing-card-icon">
                <svg
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 9h13v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9z" />
                  <path d="M17 11h2a2.5 2.5 0 0 1 0 5h-2" />
                  <path d="M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3" />
                </svg>
              </span>
              <div className="landing-card-text">
                <span className="landing-card-title">Sarah, 20 — coffee &amp; a long walk</span>
                <span className="landing-card-meta">Saturday morning · date request open</span>
              </div>
            </div>
          </div>
        </div>

        <div className="landing-actions">
          <Link href="/signup" className="btn btn-primary btn-block landing-cta">
            Create account
          </Link>

          <div className="landing-signin-row">
            <span className="landing-signin-rule" aria-hidden="true" />
            <span className="landing-signin-prompt">Already have an account?</span>
            <span className="landing-signin-rule" aria-hidden="true" />
          </div>

          <Link href="/signin" className="landing-signin">
            Sign in
          </Link>

          <p className="landing-terms">
            By continuing, you agree to our{' '}
            <Link href="/terms" className="landing-terms-link">Terms &amp; Privacy</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
