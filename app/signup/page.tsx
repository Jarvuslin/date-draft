'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signUpAction } from '@/app/actions'
import AppBar from '@/components/AppBar'

type SignupSearchParams = {
  email?: string
  first_name?: string
  age?: string
}

export default function SignupPage({ searchParams }: { searchParams?: SignupSearchParams }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)
    const data = new FormData(e.currentTarget)
    const result = await signUpAction(data)
    if (result?.error) {
      setError(result.error)
      setPending(false)
      return
    }
    if (result?.success) {
      const params = new URLSearchParams({
        email: result.email,
        first_name: result.firstName,
        age: String(result.age),
      })
      router.push(`/verify-email?${params.toString()}`)
    }
  }

  return (
    <div className="page-root">
      <div style={{ paddingTop: 16 }}>
        <AppBar back={{ href: '/', label: 'Back' }} />
      </div>
      <div className="page-scroll">
        <div style={{ padding: '40px 24px 40px' }}>
          <div className="t-micro" style={{ marginBottom: 12 }}>Create account</div>
          <h1 className="t-onboard-h" style={{ marginBottom: 8, maxWidth: '14ch' }}>
            Start with who you are.
          </h1>
          <p className="t-body" style={{ color: 'var(--ink-muted)', marginBottom: 36, maxWidth: '36ch' }}>
            No bio, no photos. Your name, your age, and the date you&apos;d take her on.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="first_name">First name</label>
              <input
                id="first_name"
                name="first_name"
                className="field"
                type="text"
                placeholder="e.g. Maya"
                required
                autoComplete="given-name"
                defaultValue={searchParams?.first_name ?? ''}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="age">Age</label>
              <input
                id="age"
                name="age"
                className="field"
                type="number"
                placeholder="e.g. 27"
                min={18}
                max={99}
                required
                defaultValue={searchParams?.age ?? ''}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                className="field"
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
                defaultValue={searchParams?.email ?? ''}
              />
            </div>

            {error && <div className="error-banner">{error}</div>}

            <button
              type="submit"
              className="btn btn-primary btn-block"
              style={{ fontSize: 16, padding: '16px', marginTop: 8 }}
              disabled={pending}
            >
              {pending ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="t-meta" style={{ textAlign: 'center', marginTop: 24 }}>
            Already have an account?{' '}
            <Link href="/signin" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 500 }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
