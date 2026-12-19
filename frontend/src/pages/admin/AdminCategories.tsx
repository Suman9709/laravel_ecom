import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { ApiError, errorMessage } from '../../lib/api'
import type { Category } from '../../lib/types'
import { dyeFor } from '../../lib/format'
import { useCategories, useCreateCategory, useDeleteCategory, useUpdateCategory } from '../../lib/queries'
import { useToast } from '../../context/toast'
import { Swatch } from '../../components/Swatch'
import { ConfirmButton, Empty, ErrorState, Field, FormError, PageTitle, TextArea } from '../../components/ui'
import { ImageLinkField } from '../../components/ImageLinkField'

const BLANK = { name: '', description: '', image: '', is_active: true }

function CategoryForm({ editing, onDone }: { editing: Category | null; onDone: () => void }) {
  const create = useCreateCategory()
  const update = useUpdateCategory()
  const m = editing ? update : create
  const notify = useToast()
  const [form, setForm] = useState(() =>
    editing ? { name: editing.name, description: editing.description ?? '', image: editing.image ?? '', is_active: editing.is_active } : BLANK,
  )
  const err = m.error instanceof ApiError ? m.error : null

  return (
    <form
      className="flex flex-col gap-4 border border-base-content p-5"
      onSubmit={(e) => {
        e.preventDefault()
        const body = { name: form.name.trim(), description: form.description.trim() || null, image: form.image.trim() || null, is_active: form.is_active }
        const onSuccess = () => {
          notify(editing ? 'Category saved.' : `${body.name} added.`)
          setForm(BLANK)
          m.reset()
          onDone()
        }
        if (editing) update.mutate({ id: editing.id, body }, { onSuccess })
        else create.mutate(body, { onSuccess })
      }}
    >
      <h2 className="display text-2xl">{editing ? `Edit ${editing.name}` : 'New category'}</h2>
      <FormError message={m.error && !(err && Object.keys(err.errors).length) ? errorMessage(m.error) : null} />
      <Field label="Name" required maxLength={255} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} error={err?.field('name')} />
      <TextArea label="Description" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} error={err?.field('description')} hint="Shown at the top of the category page." />
      <ImageLinkField label="Image link (optional)" value={form.image} onChange={(url) => setForm((f) => ({ ...f, image: url }))} serverError={err?.field('image')} />
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="toggle toggle-primary" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
        <span>
          <span className="font-semibold">Visible in the store</span>
          <span className="block text-sm opacity-65">Hidden categories disappear from every list, this one included.</span>
        </span>
      </label>
      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={m.isPending}>
          {m.isPending ? <span className="loading loading-spinner loading-sm" /> : null}
          {editing ? 'Save category' : 'Add category'}
        </button>
        {editing ? (
          <button type="button" className="btn btn-ghost" onClick={onDone}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  )
}

export default function AdminCategories() {
  const { data: categories, isPending, error, refetch } = useCategories()
  const del = useDeleteCategory()
  const notify = useToast()
  const [editing, setEditing] = useState<Category | null>(null)

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Categories" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[22rem_1fr]">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <CategoryForm key={editing?.id ?? 'new'} editing={editing} onDone={() => setEditing(null)} />
        </div>

        <div>
          {error ? (
            <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
          ) : isPending ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton h-20 w-full rounded-none" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <Empty title="No categories yet">Categories are the cloths of the book. Add one with the form, then add products to it.</Empty>
          ) : (
            <ul className="border-t border-base-300">
              {categories.map((c) => (
                <li key={c.id} className={`flex items-center gap-4 border-b border-base-300 py-3 ${editing?.id === c.id ? 'bg-base-200' : ''}`}>
                  <Swatch dye={dyeFor(c.id)} image={c.image?.startsWith('http') ? c.image : null} pinked={false} className="size-14 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{c.name}</div>
                    <div className="truncate text-sm opacity-65">{c.description || <span className="num">/{c.slug}</span>}</div>
                  </div>
                  <button className="btn btn-ghost btn-sm btn-square" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}>
                    <Pencil className="size-4" />
                  </button>
                  <ConfirmButton
                    ariaLabel={`Delete ${c.name}`}
                    className="btn btn-ghost btn-sm btn-square text-error"
                    title={`Delete ${c.name}?`}
                    body="Only empty categories can be deleted. Move or delete its products first."
                    onConfirm={() =>
                      del.mutateAsync(c.id, {
                        onSuccess: () => {
                          notify(`${c.name} deleted.`)
                          if (editing?.id === c.id) setEditing(null)
                        },
                        onError: (e) => notify(errorMessage(e), 'error'),
                      })
                    }
                  >
                    <Trash2 className="size-4" />
                  </ConfirmButton>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
