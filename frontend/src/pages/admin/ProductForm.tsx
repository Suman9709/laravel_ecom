import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { ApiError, errorMessage, type ProductInput } from '../../lib/api'
import { dyeFor, money } from '../../lib/format'
import { useCategories, useCreateProduct, useProduct, useUpdateProduct } from '../../lib/queries'
import { useToast } from '../../context/toast'
import { Swatch, WovenLabel } from '../../components/Swatch'
import { ErrorState, Field, FormError, Select, Spinner, TextArea } from '../../components/ui'
import { ImageLinkField } from '../../components/ImageLinkField'

interface FormState {
  category_id: string
  name: string
  sku: string
  description: string
  price: string
  compare_at_price: string
  stock: string
  image: string
  is_active: boolean
}

const BLANK: FormState = {
  category_id: '',
  name: '',
  sku: '',
  description: '',
  price: '',
  compare_at_price: '',
  stock: '0',
  image: '',
  is_active: true,
}

export default function ProductForm() {
  const { id } = useParams()
  const editing = !!id
  const { data: product, isPending: loadingProduct, error: loadError, refetch } = useProduct(id)
  const { data: categories } = useCategories()
  const create = useCreateProduct()
  const update = useUpdateProduct()
  const m = editing ? update : create
  const notify = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState<FormState>(BLANK)
  const [localError, setLocalError] = useState<string | null>(null)
  const [imageStatus, setImageStatus] = useState<string>('empty')

  useEffect(() => {
    if (!product) return
    setForm({
      category_id: String(product.category_id),
      name: product.name,
      sku: product.sku,
      description: product.description ?? '',
      price: product.price,
      compare_at_price: product.compare_at_price ?? '',
      stock: String(product.stock),
      image: product.image ?? '',
      is_active: product.is_active,
    })
  }, [product])

  if (editing && loadingProduct) return <Spinner label="Loading product" />
  if (editing && loadError) {
    return (
      <div className="mx-auto max-w-4xl">
        <ErrorState
          message={loadError instanceof ApiError && loadError.status === 404 ? 'This product was not found. Inactive products cannot be opened from the API.' : errorMessage(loadError)}
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  const err = m.error instanceof ApiError ? m.error : null
  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    if (imageStatus === 'broken') {
      setLocalError('The image link doesn’t open a picture. Fix it or clear it before saving.')
      return
    }
    if (form.compare_at_price && Number(form.compare_at_price) <= Number(form.price)) {
      setLocalError('The compare-at price must be higher than the price.')
      return
    }
    const body: ProductInput = {
      category_id: Number(form.category_id),
      name: form.name.trim(),
      sku: form.sku.trim(),
      description: form.description.trim() || null,
      price: Number(form.price),
      compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null,
      stock: Number(form.stock),
      image: form.image.trim() || null,
      is_active: form.is_active,
    }
    const onSuccess = () => {
      notify(editing ? 'Product saved.' : `${body.name} added to the book.`)
      navigate('/admin/products')
    }
    if (editing) update.mutate({ id: Number(id), body }, { onSuccess })
    else create.mutate(body, { onSuccess })
  }

  const noCategories = categories !== undefined && categories.length === 0

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/admin/products" className="inline-flex items-center gap-1 text-sm opacity-75 hover:underline">
        <ArrowLeft className="size-4" /> All products
      </Link>
      <h1 className="display mt-3 border-b border-base-content pb-4 text-4xl">{editing ? `Edit ${product?.name ?? 'product'}` : 'New product'}</h1>

      {noCategories ? (
        <div className="mt-6">
          <FormError message="Create a category before adding products." />
          <Link to="/admin/categories" className="btn btn-primary mt-3">
            Go to categories
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-[1fr_16rem]">
          <div className="flex flex-col gap-5">
            <FormError message={localError ?? (m.error && !(err && Object.keys(err.errors).length) ? errorMessage(m.error) : null)} />
            <Field label="Name" required maxLength={255} value={form.name} onChange={set('name')} error={err?.field('name')} />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="SKU" required maxLength={100} value={form.sku} onChange={set('sku')} error={err?.field('sku')} hint="Shown on the card as the article number." className="[&_input]:num" />
              <Select label="Category" required value={form.category_id} onChange={set('category_id')} error={err?.field('category_id')}>
                <option value="" disabled>
                  Choose a category
                </option>
                {(categories ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <TextArea label="Description" rows={5} value={form.description} onChange={set('description')} error={err?.field('description')} />
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Price (₹)" required type="number" min={0} step="0.01" value={form.price} onChange={set('price')} error={err?.field('price')} />
              <Field label="Compare-at (₹)" type="number" min={0} step="0.01" value={form.compare_at_price} onChange={set('compare_at_price')} error={err?.field('compare_at_price')} hint="Optional. The old price, shown struck through." />
              <Field label="Stock" required type="number" min={0} step="1" value={form.stock} onChange={set('stock')} error={err?.field('stock')} />
            </div>
            <ImageLinkField
              label="Product photo link"
              value={form.image}
              onChange={(url) => setForm((f) => ({ ...f, image: url }))}
              onStatus={setImageStatus}
              serverError={err?.field('image')}
            />
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" className="toggle toggle-primary" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
              <span>
                <span className="font-semibold">On sale</span>
                <span className="block text-sm opacity-65">Turned off, the product is hidden from the store and from admin lists.</span>
              </span>
            </label>
            <div className="flex gap-2 border-t border-base-300 pt-5">
              <button className="btn btn-primary" disabled={m.isPending}>
                {m.isPending ? <span className="loading loading-spinner loading-sm" /> : <Check className="size-4" />}
                {editing ? 'Save changes' : 'Add product'}
              </button>
              <Link to="/admin/products" className="btn btn-ghost">
                Cancel
              </Link>
            </div>
          </div>

          {/* Live preview of the card as shoppers will see it */}
          <div className="lg:sticky lg:top-8 lg:self-start">
            <span className="label-wide opacity-70">Card preview</span>
            <div className="mt-2 border border-base-300">
              <div className="flex justify-between gap-2 px-3 py-2">
                <span className="label-wide num truncate opacity-70">Art. {form.sku || '—'}</span>
                <span className="label-wide truncate">{categories?.find((c) => String(c.id) === form.category_id)?.name}</span>
              </div>
              <Swatch dye={dyeFor(Number(form.category_id) || null)} image={form.image || null} className="aspect-[4/5]">
                {!form.image ? (
                  <div className="aspect-[4/5]">
                    <WovenLabel />
                  </div>
                ) : null}
              </Swatch>
              <div className="px-3 pt-3 pb-4">
                <div className="font-semibold">{form.name || 'Product name'}</div>
                <div className="num mt-1 flex gap-2">
                  <span className="font-bold">{money(form.price || 0)}</span>
                  {form.compare_at_price ? <s className="opacity-55">{money(form.compare_at_price)}</s> : null}
                </div>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
