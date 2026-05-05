'use client'

import { useState } from 'react'
import Link from 'next/link'
import { resendVerificationAction } from '@/app/actions'
import AppBar from '@/components/AppBar'

type VerifyEmailSearchParams = {
  email?: string
  first_name?: string
  age?: string
}

function signupHref(params?: VerifyEmailSearchParams) {
  const search = new URLSearchParams()
  if (params?.email) search.set('email', params.email)
  if (params?.first_name) search.set('first_name', params.first_name)
  if (params?.age) search.set('age', params.age)
  const query = search.toString()
  return query ? `/signup?${query}` : '/signup'
}

export default function VerifyEmailPage({ searchParams }: { searchParams?: VerifyEmailSearchParams }) {
  const email = searchParams?.email ?? ''
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const backHref = signupHref(searchParams)

  async function handleResend() {
    if (!email) {
      setError('Email is required.')
      return
    }

    setPending(true)
    setError(null)
    setMessage(null)
    const data = new FormData()
    data.set('email', email)
    const result = await resendVerificationAction(data)
    setPending(false)

    if (result?.error) {
      setError(result.error)
      return
    }

    setMessage(`Verification link sent to ${email}.`)
  }

  return (
    <div className="page-root">
      <div style={{ paddingTop: 16 }}>
        <AppBar back={{ href: backHref, label: 'Back' }} />
      </div>

      <div className="page-scroll">
        <div style={{ padding: '46px 24px 40px' }}>
          <div className="t-micro" style={{ marginBottom: 12 }}>Verify email</div>
          <h1 className="t-onboard-h" style={{ marginBottom: 12, maxWidth: '12ch' }}>
            Check your email.
          </h1>
          <p className="t-body" style={{ color: 'var(--ink-muted)', marginBottom: 22, maxWidth: '35ch' }}>
            Verification link sent to{' '}
            <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{email || 'your email address'}</span>.
          </p>

          <div
            className="card"
            style={{
              padding: 18,
              marginBottom: 24,
              background: 'rgba(251, 248, 243, 0.74)',
            }}
          >
            <p className="t-meta" style={{ margin: 0 }}>
              Open the verification link in your inbox to finish setting up — then post your first date idea.
            </p>
          </div>

          {message && (
            <div className="card" style={{ padding: 14, marginBottom: 12, color: 'var(--ink-muted)' }}>
              {message}
            </div>
          )}
          {error && <div className="error-banner" style={{ marginBottom: 12 }}>{error}</div>}

          <button
            type="button"
            className="btn btn-primary btn-block"
            style={{ fontSize: 16, padding: '16px', marginBottom: 12 }}
            onClick={handleResend}
            disabled={pending || !email}
          >
            {pending ? 'Sending...' : 'Resend verification link'}
          </button>

          <Link href={backHref} className="btn btn-quiet btn-block" style={{ fontSize: 15, padding: '14px' }}>
            Back to create account
          </Link>
        </div>
      </div>
    </div>
  )
}
