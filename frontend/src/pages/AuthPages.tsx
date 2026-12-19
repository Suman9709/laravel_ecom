import { useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError, errorMessage } from '../lib/api'
import { useLogin, useRegister } from '../lib/queries'
import { useAuth } from '../context/auth'
import { useToast } from '../context/toast'
import { Swatch } from '../components/Swatch'
import { Field, FormError } from '../components/ui'
import type { User } from '../lib/types'

function AuthShell({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 md:py-16">
      <Swatch dye="indigo" className="hidden min-h-[32rem] md:block">
        <div className="flex min-h-[32rem] flex-col justify-between p-10">
          <span className="label-wide opacity-85">The WEFT book</span>
          <div>
            <div className="wordmark text-8xl">Weft</div>
            <p className="mt-4 max-w-xs text-lg opacity-90">Your bag, your addresses and your profile, kept in one place.</p>
          </div>
        </div>
      </Swatch>
      <div className="flex flex-col justify-center">
        <h1 className="display text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-3 opacity-75">{lead}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  )
}

function useAfterAuth() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  return (user: User) => navigate(user.role === 'admin' ? (from?.startsWith('/admin') ? from : '/admin') : (from ?? '/'), { replace: true })
}

export function Login() {
  const { user } = useAuth()
  const login = useLogin()
  const go = useAfterAuth()
  const notify = useToast()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const err = login.error

  if (user && !login.isPending && !login.isSuccess) return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />

  return (
    <AuthShell title="Sign in" lead="Welcome back. Pick up where you left off.">
      <form
        className="flex max-w-md flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          login.mutate(
            { email, password },
            {
              onSuccess: (r) => {
                notify(`Welcome back, ${r.user.name.split(' ')[0]}.`)
                go(r.user)
              },
            },
          )
        }}
      >
        <FormError message={err && !(err instanceof ApiError && Object.keys(err.errors).length) ? (err instanceof ApiError && err.status === 401 ? 'That email and password don’t match an account.' : errorMessage(err)) : null} />
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={err instanceof ApiError ? err.field('email') : undefined} />
        <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} error={err instanceof ApiError ? err.field('password') : undefined} />
        <button className="btn btn-primary mt-2" disabled={login.isPending}>
          {login.isPending ? <span className="loading loading-spinner loading-sm" /> : null}
          Sign in
        </button>
        <p className="text-sm opacity-80">
          New here?{' '}
          <Link to="/register" state={location.state} className="link font-semibold">
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

export function Register() {
  const { user } = useAuth()
  const register = useRegister()
  const go = useAfterAuth()
  const notify = useToast()
  const location = useLocation()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [mismatch, setMismatch] = useState(false)
  const err = register.error instanceof ApiError ? register.error : null

  if (user && !register.isPending && !register.isSuccess) return <Navigate to="/" replace />

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <AuthShell title="Create an account" lead="Save a bag, store your addresses, and shop faster next time.">
      <form
        className="flex max-w-md flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (form.password !== form.confirm) {
            setMismatch(true)
            return
          }
          setMismatch(false)
          register.mutate(
            { name: form.name, email: form.email, password: form.password },
            {
              onSuccess: (r) => {
                notify(`Account created. Welcome, ${r.user.name.split(' ')[0]}.`)
                go(r.user)
              },
            },
          )
        }}
      >
        <FormError message={register.error && !(err && Object.keys(err.errors).length) ? errorMessage(register.error) : null} />
        <Field label="Full name" autoComplete="name" required maxLength={255} value={form.name} onChange={set('name')} error={err?.field('name')} />
        <Field label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} error={err?.field('email')} />
        <Field label="Password" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set('password')} error={err?.field('password')} hint="At least 8 characters." />
        <Field label="Confirm password" type="password" autoComplete="new-password" required value={form.confirm} onChange={set('confirm')} error={mismatch ? 'The two passwords don’t match.' : undefined} />
        <button className="btn btn-primary mt-2" disabled={register.isPending}>
          {register.isPending ? <span className="loading loading-spinner loading-sm" /> : null}
          Create account
        </button>
        <p className="text-sm opacity-80">
          Already have one?{' '}
          <Link to="/login" state={location.state} className="link font-semibold">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
