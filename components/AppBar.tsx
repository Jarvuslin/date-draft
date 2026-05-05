import Link from 'next/link'

type NavTab = 'feed' | 'draft' | 'inbox' | 'account'

interface AppBarProps {
  activeNav?: NavTab
  back?: { href: string; label: string }
  right?: React.ReactNode
}

export default function AppBar({ activeNav, back, right }: AppBarProps) {
  const isNavOnly = !back && !right && Boolean(activeNav)

  return (
    <div className={`appbar${isNavOnly ? ' appbar-nav-only' : ''}`}>
      {back ? (
        <Link href={back.href} className="navlink" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span aria-hidden="true">&larr;</span> {back.label}
        </Link>
      ) : null}

      {activeNav ? (
        <nav className="navlinks">
          <Link href="/feed" className={`navlink${activeNav === 'feed' ? ' is-active' : ''}`}>
            Feed
          </Link>
          <Link href="/onboarding/draft" className={`navlink${activeNav === 'draft' ? ' is-active' : ''}`}>
            My dates
          </Link>
          <Link href="/inbox" className={`navlink${activeNav === 'inbox' ? ' is-active' : ''}`}>
            Inbox
          </Link>
          <Link href="/account" className={`navlink${activeNav === 'account' ? ' is-active' : ''}`}>
            Account
          </Link>
        </nav>
      ) : right ? (
        right
      ) : null}
    </div>
  )
}
