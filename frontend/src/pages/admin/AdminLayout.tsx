import { Link, NavLink, Outlet } from 'react-router-dom'
import { ArrowLeft, Layers, Shirt } from 'lucide-react'
import { useAuth } from '../../context/auth'
import { ThemeButton } from '../../components/Layout'
import { initials } from '../../lib/format'

export default function AdminLayout() {
  const { user } = useAuth()
  const item = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2 font-medium transition-colors ${isActive ? 'bg-neutral text-neutral-content' : 'hover:bg-base-300'}`

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b border-base-content bg-base-200 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-2 px-4 py-4 lg:block">
          <Link to="/admin" className="block">
            <span className="wordmark text-3xl">Weft</span>
            <span className="label-wide mt-1 block opacity-70">Store manager</span>
          </Link>
          <div className="lg:hidden">
            <ThemeButton />
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 lg:mt-4 lg:flex-col lg:pb-0" aria-label="Admin">
          <NavLink to="/admin/products" className={item}>
            <Shirt className="size-4" /> Products
          </NavLink>
          <NavLink to="/admin/categories" className={item}>
            <Layers className="size-4" /> Categories
          </NavLink>
          <Link to="/" className="flex items-center gap-3 px-3 py-2 font-medium opacity-75 hover:bg-base-300 hover:opacity-100">
            <ArrowLeft className="size-4" /> View store
          </Link>
        </nav>
        <div className="mt-auto hidden items-center justify-between gap-2 border-t border-base-300 px-4 py-3 lg:flex">
          <Link to="/account" className="flex min-w-0 items-center gap-2 hover:underline">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral text-xs font-bold text-neutral-content">
              {user ? initials(user.name) : ''}
            </span>
            <span className="truncate text-sm">{user?.name}</span>
          </Link>
          <ThemeButton />
        </div>
      </aside>
      <main className="min-w-0 px-4 py-8 sm:px-8">
        <Outlet />
      </main>
    </div>
  )
}
