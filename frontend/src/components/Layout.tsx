import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, MapPin, Menu, Moon, Search, Settings2, ShoppingBag, Sun, User as UserIcon, X } from 'lucide-react'
import { useAuth, useBag } from '../context/auth'
import { useToast } from '../context/toast'
import { useCategories, useLogout } from '../lib/queries'
import { dyeBg, dyeFor, initials } from '../lib/format'

const THEME_KEY = 'weft.theme'

function useTheme() {
  const [theme, setTheme] = useState<'weft' | 'weft-night'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY)
      if (saved === 'weft' || saved === 'weft-night') return saved
    } catch {
      /* ignore */
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'weft-night' : 'weft'
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      /* ignore */
    }
  }, [theme])
  return [theme, () => setTheme((t) => (t === 'weft' ? 'weft-night' : 'weft'))] as const
}

export function ThemeButton() {
  const [theme, toggle] = useTheme()
  return (
    <button className="btn btn-ghost btn-square btn-sm" onClick={toggle} aria-label="Switch light or dark">
      {theme === 'weft' ? <Moon className="size-[18px]" /> : <Sun className="size-[18px]" />}
    </button>
  )
}

function AccountMenu() {
  const { user, isAdmin } = useAuth()
  const logout = useLogout()
  const notify = useToast()
  const navigate = useNavigate()
  if (!user) {
    return (
      <Link to="/login" className="btn btn-ghost btn-sm">
        <UserIcon className="size-[18px]" />
        <span className="hidden sm:inline">Sign in</span>
      </Link>
    )
  }
  return (
    <div className="dropdown dropdown-end">
      <button tabIndex={0} className="btn btn-ghost btn-sm gap-2" aria-label="Account menu">
        <span className="grid size-7 place-items-center rounded-full bg-neutral text-[0.7rem] font-bold text-neutral-content">
          {initials(user.name)}
        </span>
        <span className="hidden max-w-28 truncate md:inline">{user.name.split(' ')[0]}</span>
      </button>
      <ul tabIndex={0} className="menu dropdown-content z-50 mt-2 w-56 rounded-box border border-base-content bg-base-100 p-2 shadow-[0_14px_30px_-12px_rgb(0_0_0/0.35)]">
        <li className="menu-title">
          <span className="truncate normal-case">{user.email}</span>
        </li>
        <li>
          <Link to="/account">
            <UserIcon className="size-4" /> Profile
          </Link>
        </li>
        <li>
          <Link to="/account/addresses">
            <MapPin className="size-4" /> Addresses
          </Link>
        </li>
        {isAdmin ? (
          <li>
            <Link to="/admin">
              <Settings2 className="size-4" /> Manage store
            </Link>
          </li>
        ) : null}
        <li>
          <button
            onClick={() =>
              logout.mutate(undefined, {
                onSettled: () => {
                  notify('Signed out.')
                  navigate('/')
                },
              })
            }
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </li>
      </ul>
    </div>
  )
}

function BagButton() {
  const { user, isAdmin } = useAuth()
  const { count } = useBag()
  if (isAdmin) return null
  return (
    <Link to={user ? '/cart' : '/login'} state={user ? undefined : { from: '/cart' }} className="btn btn-ghost btn-sm relative" aria-label={`Bag, ${count} items`}>
      <ShoppingBag className="size-[18px]" />
      <span className="hidden sm:inline">Bag</span>
      {count > 0 ? (
        <span className="num absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[0.7rem] font-bold text-accent-content">
          {count}
        </span>
      ) : null}
    </Link>
  )
}

function Header() {
  const { data: categories } = useCategories()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname, location.search])

  const navCats = (categories ?? []).slice(0, 5)

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/shop?search=${encodeURIComponent(q.trim())}` : '/shop')
    setQ('')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-base-content bg-base-100/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <button className="btn btn-ghost btn-square btn-sm lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <Link to="/" className="wordmark text-[1.75rem]" aria-label="WEFT home">
          Weft
        </Link>

        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Main">
          <Link to="/shop" className={`btn btn-ghost btn-sm ${location.pathname === '/shop' && !location.search ? 'underline decoration-2 underline-offset-4' : ''}`}>
            All clothing
          </Link>
          {navCats.map((c) => (
            <Link key={c.id} to={`/shop?category_id=${c.id}`} className="btn btn-ghost btn-sm gap-2">
              <span className={`size-2.5 ${dyeBg[dyeFor(c.id)]}`} aria-hidden />
              {c.name}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <form onSubmit={submitSearch} className="hidden md:block" role="search">
            <label className="input input-sm w-52">
              <Search className="size-4 opacity-60" aria-hidden />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clothing" aria-label="Search clothing" />
            </label>
          </form>
          <ThemeButton />
          <AccountMenu />
          <BagButton />
        </div>
      </div>

      {open ? (
        <div className="border-t border-base-300 bg-base-100 px-4 pb-4 lg:hidden">
          <form onSubmit={submitSearch} className="pt-4" role="search">
            <label className="input w-full">
              <Search className="size-4 opacity-60" aria-hidden />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clothing" aria-label="Search clothing" />
            </label>
          </form>
          <nav className="mt-3 flex flex-col" aria-label="Mobile">
            <Link to="/shop" className="border-b border-base-300 py-3 font-semibold">
              All clothing
            </Link>
            {(categories ?? []).map((c) => (
              <Link key={c.id} to={`/shop?category_id=${c.id}`} className="flex items-center gap-3 border-b border-base-300 py-3">
                <span className={`size-3 ${dyeBg[dyeFor(c.id)]}`} aria-hidden />
                {c.name}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  )
}

function Footer() {
  const { data: categories } = useCategories()
  return (
    <footer className="mt-24 bg-neutral text-neutral-content">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <div className="wordmark text-6xl sm:text-7xl">Weft</div>
          <p className="mt-4 max-w-sm opacity-75">Clothing cut from the swatch book. Every piece has its own card, its own cloth and its own article number.</p>
        </div>
        <div>
          <h2 className="label-wide opacity-70">Shop</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <Link to="/shop" className="hover:underline">
                All clothing
              </Link>
            </li>
            {(categories ?? []).slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link to={`/shop?category_id=${c.id}`} className="hover:underline">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="label-wide opacity-70">Account</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <Link to="/account" className="hover:underline">
                Profile
              </Link>
            </li>
            <li>
              <Link to="/account/addresses" className="hover:underline">
                Addresses
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:underline">
                Bag
              </Link>
            </li>
          </ul>
        </div>
      </div>
      {/* The six dyes of the book, as a selvedge strip */}
      <div className="flex h-3" aria-hidden>
        {(['indigo', 'madder', 'weld', 'moss', 'rust', 'plum'] as const).map((d) => (
          <div key={d} className={`flex-1 ${dyeBg[d]}`} />
        ))}
      </div>
    </footer>
  )
}

export function StoreLayout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
