import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Check, MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { ApiError, errorMessage, type AddressInput } from '../lib/api'
import type { Address, AddressType, Gender } from '../lib/types'
import { initials } from '../lib/format'
import {
  useAddresses,
  useCreateAddress,
  useDeleteAddress,
  useProfile,
  useSetDefaultAddress,
  useUpdateAddress,
  useUpdateProfile,
} from '../lib/queries'
import { useAuth } from '../context/auth'
import { useToast } from '../context/toast'
import { ConfirmButton, Empty, ErrorState, Field, FormError, Select, Spinner } from '../components/ui'

export function AccountLayout() {
  const { user } = useAuth()
  const tab = ({ isActive }: { isActive: boolean }) =>
    `border-b-2 px-1 pb-3 font-semibold transition-colors ${isActive ? 'border-base-content' : 'border-transparent opacity-60 hover:opacity-100'}`
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
      <span className="label-wide opacity-70">{user?.role === 'admin' ? 'Staff account' : 'Your account'}</span>
      <h1 className="display mt-1 text-4xl sm:text-5xl">{user?.name}</h1>
      <nav className="mt-8 flex gap-6 border-b border-base-300" aria-label="Account">
        <NavLink to="/account" end className={tab}>
          Profile
        </NavLink>
        <NavLink to="/account/addresses" className={tab}>
          Addresses
        </NavLink>
      </nav>
      <div className="pt-8">
        <Outlet />
      </div>
    </div>
  )
}

/* ---------- Profile ---------- */

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
]

export function ProfilePage() {
  const { data, isPending, error, refetch } = useProfile()
  const save = useUpdateProfile()
  const notify = useToast()
  const [form, setForm] = useState({ phone: '', date_of_birth: '', gender: '', profile_image: '' })

  useEffect(() => {
    if (!data) return
    setForm({
      phone: data.profile?.phone ?? '',
      date_of_birth: data.profile?.date_of_birth?.slice(0, 10) ?? '',
      gender: data.profile?.gender ?? '',
      profile_image: data.profile?.profile_image ?? '',
    })
  }, [data])

  if (isPending) return <Spinner />
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />

  const err = save.error instanceof ApiError ? save.error : null
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div className="grid gap-10 md:grid-cols-[16rem_1fr]">
      <div className="flex flex-col items-start gap-4">
        <div className="grid size-32 place-items-center overflow-hidden bg-neutral text-4xl font-bold text-neutral-content">
          {form.profile_image ? (
            <img src={form.profile_image} alt="" referrerPolicy="no-referrer" className="size-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
          ) : (
            initials(data.user.name)
          )}
        </div>
        <dl className="w-full text-sm">
          <dt className="label-wide opacity-70">Email</dt>
          <dd className="mt-1 mb-3 break-all">{data.user.email}</dd>
          <dt className="label-wide opacity-70">Account type</dt>
          <dd className="mt-1 capitalize">{data.user.role === 'admin' ? 'Staff' : 'Shopper'}</dd>
        </dl>
      </div>

      <form
        className="flex max-w-xl flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate(
            {
              phone: form.phone || null,
              date_of_birth: form.date_of_birth || null,
              gender: (form.gender || null) as Gender | null,
              profile_image: form.profile_image || null,
            },
            { onSuccess: () => notify('Profile saved.') },
          )
        }}
      >
        <h2 className="display border-b border-base-content pb-2 text-2xl">Personal details</h2>
        <FormError message={save.error && !(err && Object.keys(err.errors).length) ? errorMessage(save.error) : null} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={set('phone')} error={err?.field('phone')} />
          <Field label="Date of birth" type="date" value={form.date_of_birth} onChange={set('date_of_birth')} error={err?.field('date_of_birth')} />
        </div>
        <Select label="Gender" value={form.gender} onChange={set('gender')} error={err?.field('gender')}>
          <option value="">Not set</option>
          {GENDERS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </Select>
        <Field label="Photo link" type="url" placeholder="https://…" maxLength={255} value={form.profile_image} onChange={set('profile_image')} error={err?.field('profile_image')} hint="A link to an image of you." />
        <button className="btn btn-primary mt-2 w-fit" disabled={save.isPending}>
          {save.isPending ? <span className="loading loading-spinner loading-sm" /> : <Check className="size-4" />}
          Save details
        </button>
      </form>
    </div>
  )
}

/* ---------- Addresses ---------- */

const BLANK: AddressInput = {
  fullname: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  postal_code: '',
  country: 'India',
  address_type: 'home',
}

function AddressForm({ initial, onDone }: { initial?: Address; onDone: () => void }) {
  const create = useCreateAddress()
  const update = useUpdateAddress()
  const notify = useToast()
  const m = initial ? update : create
  const [form, setForm] = useState<AddressInput>(() =>
    initial
      ? {
          fullname: initial.fullname,
          phone: initial.phone,
          address_line1: initial.address_line1,
          address_line2: initial.address_line2 ?? '',
          city: initial.city,
          state: initial.state,
          postal_code: initial.postal_code,
          country: initial.country,
          address_type: initial.address_type,
        }
      : BLANK,
  )
  const err = m.error instanceof ApiError ? m.error : null
  const set = (k: keyof AddressInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <form
      className="grid gap-4 border border-base-content p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        const body = { ...form, address_line2: form.address_line2 || null }
        const done = { onSuccess: () => (notify(initial ? 'Address updated.' : 'Address added.'), onDone()) }
        if (initial) update.mutate({ id: initial.id, body }, done)
        else create.mutate(body, done)
      }}
    >
      <h3 className="display text-xl sm:col-span-2">{initial ? 'Edit address' : 'New address'}</h3>
      <div className="sm:col-span-2">
        <FormError message={m.error && !(err && Object.keys(err.errors).length) ? errorMessage(m.error) : null} />
      </div>
      <Field label="Full name" required autoComplete="name" maxLength={255} value={form.fullname} onChange={set('fullname')} error={err?.field('fullname')} />
      <Field label="Phone" required type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={set('phone')} error={err?.field('phone')} />
      <Field className="sm:col-span-2" label="Address line 1" required autoComplete="address-line1" maxLength={255} value={form.address_line1} onChange={set('address_line1')} error={err?.field('address_line1')} />
      <Field className="sm:col-span-2" label="Address line 2 (optional)" autoComplete="address-line2" maxLength={255} value={form.address_line2 ?? ''} onChange={set('address_line2')} error={err?.field('address_line2')} />
      <Field label="City" required autoComplete="address-level2" maxLength={100} value={form.city} onChange={set('city')} error={err?.field('city')} />
      <Field label="State" required autoComplete="address-level1" maxLength={100} value={form.state} onChange={set('state')} error={err?.field('state')} />
      <Field
        label="PIN code"
        required
        inputMode="numeric"
        pattern="\d{6}"
        maxLength={6}
        autoComplete="postal-code"
        value={form.postal_code}
        onChange={(e) => setForm((f) => ({ ...f, postal_code: e.target.value.replace(/\D/g, '') }))}
        error={err?.field('postal_code')}
        hint="6 digits."
      />
      <Field label="Country" required autoComplete="country-name" maxLength={100} value={form.country} onChange={set('country')} error={err?.field('country')} />
      <Select label="Address type" value={form.address_type} onChange={set('address_type')} error={err?.field('address_type')}>
        <option value="home">Home</option>
        <option value="work">Work</option>
        <option value="other">Other</option>
      </Select>
      <div className="flex items-end gap-2 sm:col-span-2">
        <button className="btn btn-primary" disabled={m.isPending}>
          {m.isPending ? <span className="loading loading-spinner loading-sm" /> : null}
          {initial ? 'Save address' : 'Add address'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  )
}

const TYPE_LABEL: Record<AddressType, string> = { home: 'Home', work: 'Work', other: 'Other' }

export function AddressesPage() {
  const { data: addresses, isPending, error, refetch } = useAddresses()
  const remove = useDeleteAddress()
  const makeDefault = useSetDefaultAddress()
  const notify = useToast()
  const [editing, setEditing] = useState<number | 'new' | null>(null)

  if (isPending) return <Spinner />
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />

  const sorted = [...addresses].sort((a, b) => Number(b.is_default) - Number(a.is_default))

  return (
    <div className="flex flex-col gap-6">
      {editing === 'new' ? (
        <AddressForm onDone={() => setEditing(null)} />
      ) : (
        <button className="btn btn-outline w-fit" onClick={() => setEditing('new')}>
          <Plus className="size-4" /> Add an address
        </button>
      )}

      {sorted.length === 0 && editing !== 'new' ? (
        <Empty title="No addresses yet">Add where you'd like your pieces delivered. Your first one can be set as the default.</Empty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {sorted.map((a) =>
            editing === a.id ? (
              <li key={a.id} className="md:col-span-2">
                <AddressForm initial={a} onDone={() => setEditing(null)} />
              </li>
            ) : (
              <li key={a.id} className={`flex flex-col border p-5 ${a.is_default ? 'border-base-content' : 'border-base-300'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="label-wide flex items-center gap-2">
                    <MapPin className="size-3.5" /> {TYPE_LABEL[a.address_type]}
                  </span>
                  {a.is_default ? <span className="badge badge-neutral badge-sm">Default</span> : null}
                </div>
                <p className="mt-3 font-semibold">{a.fullname}</p>
                <p className="mt-1 text-sm leading-relaxed opacity-80">
                  {a.address_line1}
                  {a.address_line2 ? <>, {a.address_line2}</> : null}
                  <br />
                  {a.city}, {a.state} <span className="num">{a.postal_code}</span>
                  <br />
                  {a.country}
                </p>
                <p className="num mt-2 text-sm opacity-80">{a.phone}</p>
                <div className="mt-4 flex flex-wrap gap-1 border-t border-base-300 pt-3">
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(a.id)}>
                    <Pencil className="size-4" /> Edit
                  </button>
                  {!a.is_default ? (
                    <button
                      className="btn btn-ghost btn-sm"
                      disabled={makeDefault.isPending}
                      onClick={() =>
                        makeDefault.mutate(a.id, {
                          onSuccess: () => notify('Default address updated.'),
                          onError: (e) => notify(errorMessage(e), 'error'),
                        })
                      }
                    >
                      <Star className="size-4" /> Make default
                    </button>
                  ) : null}
                  <ConfirmButton
                    title="Delete this address?"
                    body={`${a.address_line1}, ${a.city} will be removed from your account.`}
                    className="btn btn-ghost btn-sm text-error"
                    onConfirm={() =>
                      remove.mutateAsync(a.id, {
                        onSuccess: () => notify('Address deleted.'),
                        onError: (e) => notify(errorMessage(e), 'error'),
                      })
                    }
                  >
                    <Trash2 className="size-4" /> Delete
                  </ConfirmButton>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  )
}
