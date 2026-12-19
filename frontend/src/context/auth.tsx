import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { qk, useCart, useSession, writeSessionHint } from '../lib/queries'

/** Current user from the session query. `checking` is true while a cached session is being confirmed. */
export function useAuth() {
  const session = useSession()
  const user = session.data ?? null
  return {
    user,
    checking: session.isFetching && (session.isPlaceholderData || session.data === undefined),
    isAdmin: user?.role === 'admin',
    isCustomer: user?.role === 'customer',
  }
}

/** The shopping bag; only customers have one. */
export function useBag() {
  const { isCustomer } = useAuth()
  const q = useCart(isCustomer)
  return { ...q, enabled: isCustomer, count: isCustomer ? (q.data?.count ?? 0) : 0 }
}

/** Signs the user out locally when the API says the session can no longer be refreshed. */
export function SessionWatcher() {
  const qc = useQueryClient()
  useEffect(() => {
    const onExpired = () => {
      writeSessionHint(null)
      qc.setQueryData(qk.session, null)
      qc.removeQueries({ queryKey: qk.cart })
    }
    window.addEventListener('weft:session-expired', onExpired)
    return () => window.removeEventListener('weft:session-expired', onExpired)
  }, [qc])
  return null
}
