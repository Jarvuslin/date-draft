import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/db'
import AppBar from '@/components/AppBar'
import { signOutAction } from '@/app/actions'

export default async function AccountPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/signin')

  return (
    <div className="page-root">
      <AppBar activeNav="account" />

      <div className="page-scroll">
        <div style={{ padding: '24px 22px' }}>
          <div className="t-micro" style={{ marginBottom: 8 }}>Account</div>
          <h1 className="t-masthead" style={{ marginBottom: 16 }}>{user.first_name}</h1>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginBottom: 24, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--r-card)' }}>
            <Row label="Name" value={user.first_name} />
            <Row label="Age" value={String(user.age)} />
            <Row label="Email" value={user.email} last />
          </div>

          <form action={signOutAction}>
            <button type="submit" className="btn btn-signout btn-block">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div style={{
      padding: '14px 16px',
      borderBottom: last ? 'none' : '1px solid var(--border)',
      display: 'flex',
      alignItems: 'baseline',
      gap: 12,
    }}>
      <span className="t-micro" style={{ width: 64, flexShrink: 0 }}>{label}</span>
      <span className="t-body">{value}</span>
    </div>
  )
}
