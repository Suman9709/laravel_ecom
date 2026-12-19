import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth'
import type { Role } from '../lib/types'
import { Empty, Spinner } from './ui'

/** Gate a page behind sign-in, and optionally a role. */
export function RequireRole({ role, children }: { role?: Role; children: ReactNode }) {
  const { user, checking } = useAuth()
  const location = useLocation()

  if (checking) return <Spinner label="Checking your session" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (role && user.role !== role) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Empty
          title={role === 'admin' ? 'Staff only' : 'For shoppers'}
          action={
            <Link to="/" className="btn btn-primary">
              Back to the store
            </Link>
          }
        >
          {role === 'admin'
            ? 'This area is for store staff. Your account is a shopper account.'
            : 'Admin accounts manage the catalog and have no shopping bag. Sign in with a shopper account to shop.'}
        </Empty>
      </div>
    )
  }
  return <>{children}</>
}
