'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signInPasswordAction } from '@/app/actions'
import AppBar from '@/components/AppBar'

export default function SigninPage() {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)
    const result = await signInPasswordAction(new FormData(e.currentTarget))
    if (result?.error) {
      setError(result.error)
      setPending(false)
    }
  }

  return (
    <div className="page-root">
      <div style={{ paddingTop: 16 }}>
        <AppBar back={{ href: '/', label: 'Back' }} />
      </div>
      <div className="page-scroll">
        <div style={{ padding: '40px 24px' }}>
          <div className="t-micro" style={{ marginBottom: 12 }}>Sign in</div>
          <h1 className="t-onboard-h" style={{ marginBottom: 32, maxWidth: '14ch' }}>
            Welcome back.
          </h1>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                className="field"
                type="email"
                defaultValue="seed.mark@datedraft.local"
                required
                autoComplete="email"
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                className="field"
                type="password"
                defaultValue="demo1234"
                required
                autoComplete="current-password"
              />
            </div>

            {error && <div className="error-banner">{error}</div>}

            <p className="t-meta" style={{ fontSize: 11, marginTop: -4 }}>
              Demo: seed.mark@datedraft.local / demo1234
            </p>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              style={{ fontSize: 16, padding: 16 }}
              disabled={pending}
            >
              {pending ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="t-meta" style={{ textAlign: 'center', marginTop: 28 }}>
            New here?{' '}
            <Link href="/signup" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 500 }}>
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
