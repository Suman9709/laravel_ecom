import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, Minus, Pencil, Plus, ShoppingBag } from 'lucide-react'
import { ApiError, errorMessage } from '../lib/api'
import { discount, dyeBg, dyeFor, money } from '../lib/format'
import { useAddToCart, useProduct, useProducts } from '../lib/queries'
import { useAuth } from '../context/auth'
import { useToast } from '../context/toast'
import { Swatch, WovenLabel } from '../components/Swatch'
import { ProductCard } from '../components/ProductCard'
import { Empty, ErrorState, Spinner } from '../components/ui'

function Related({ categoryId, excludeId }: { categoryId: number; excludeId: number }) {
  const { data } = useProducts({ category_id: String(categoryId) })
  const items = (data?.data ?? []).filter((p) => p.id !== excludeId).slice(0, 4)
  if (!items.length) return null
  return (
    <section className="mt-24" aria-labelledby="related">
      <h2 id="related" className="display border-b border-base-content pb-3 text-3xl">
        From the same cloth
      </h2>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}

export default function ProductDetail() {
  const { id } = useParams()
  const { data: product, isPending, error, refetch } = useProduct(id)
  const { user, isAdmin } = useAuth()
  const addToCart = useAddToCart()
  const notify = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [qty, setQty] = useState(1)

  if (isPending) return <div className="mx-auto max-w-7xl px-4 sm:px-6"><Spinner label="Fetching the card" /></div>
  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        {error instanceof ApiError && error.status === 404 ? (
          <Empty title="This card is missing from the book" action={<Link to="/shop" className="btn btn-primary">Back to the shop</Link>}>
            The product may have been removed or is no longer on sale.
          </Empty>
        ) : (
          <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
        )}
      </div>
    )
  }

  const dye = dyeFor(product.category_id)
  const off = discount(product.price, product.compare_at_price)
  const soldOut = product.stock <= 0
  const maxQty = Math.max(1, product.stock)

  const add = () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    addToCart.mutate(
      { productId: product.id, quantity: qty },
      {
        onSuccess: () => notify(`${qty} × ${product.name} added to your bag.`),
        onError: (e) => notify(e instanceof ApiError && e.status === 422 ? 'Not enough stock for that many, counting what is already in your bag.' : errorMessage(e), 'error'),
      },
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <nav className="flex flex-wrap items-center gap-1 text-sm opacity-75" aria-label="Breadcrumb">
        <Link to="/shop" className="hover:underline">
          Shop
        </Link>
        {product.category ? (
          <>
            <ChevronRight className="size-3.5" aria-hidden />
            <Link to={`/shop?category_id=${product.category_id}`} className="hover:underline">
              {product.category.name}
            </Link>
          </>
        ) : null}
        <ChevronRight className="size-3.5" aria-hidden />
        <span aria-current="page" className="truncate">
          {product.name}
        </span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Swatch dye={dye} image={product.image} alt={product.name} className="aspect-[4/5]">
            {!product.image ? (
              <div className="aspect-[4/5]">
                <WovenLabel size="lg" />
              </div>
            ) : null}
          </Swatch>
        </div>

        {/* The mill card: every fact the book keeps about this piece */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-base-content pb-3">
            <span className="label-wide num">Art. {product.sku}</span>
            {product.category ? (
              <Link to={`/shop?category_id=${product.category_id}`} className="label-wide flex items-center gap-2 hover:underline">
                <span className={`size-3 ${dyeBg[dye]}`} aria-hidden />
                {product.category.name}
              </Link>
            ) : null}
          </div>

          <h1 className="display mt-6 text-4xl sm:text-5xl">{product.name}</h1>

          <div className="mt-5 flex flex-wrap items-baseline gap-x-3">
            <span className="num text-3xl font-bold">{money(product.price)}</span>
            {off !== null ? (
              <>
                <s className="num text-lg opacity-55">{money(product.compare_at_price)}</s>
                <span className="badge badge-secondary num font-semibold">Save {off}%</span>
              </>
            ) : null}
          </div>
          <p className="mt-1 text-sm opacity-65">Prices include taxes.</p>

          <div className="mt-8">
            {soldOut ? (
              <p className="label-wide text-error">Sold out</p>
            ) : product.stock <= 5 ? (
              <p className="label-wide text-warning">Only {product.stock} left</p>
            ) : (
              <p className="label-wide text-success">In stock</p>
            )}
          </div>

          {isAdmin ? (
            <div className="mt-4 flex flex-col gap-3 border border-dashed border-base-content/40 p-4">
              <p className="text-sm opacity-75">You're signed in as staff. Staff accounts don't have a bag.</p>
              <Link to={`/admin/products/${product.id}/edit`} className="btn btn-outline w-fit">
                <Pencil className="size-4" /> Edit this product
              </Link>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-3">
              <div className="join border border-base-content" aria-label="Quantity">
                <button className="btn join-item btn-ghost" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1 || soldOut} aria-label="One fewer">
                  <Minus className="size-4" />
                </button>
                <span className="num join-item grid w-12 place-items-center font-semibold" aria-live="polite">
                  {qty}
                </span>
                <button className="btn join-item btn-ghost" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty || soldOut} aria-label="One more">
                  <Plus className="size-4" />
                </button>
              </div>
              <button className="btn btn-primary flex-1 sm:flex-none sm:px-10" onClick={add} disabled={soldOut || addToCart.isPending}>
                {addToCart.isPending ? <span className="loading loading-spinner loading-sm" /> : <ShoppingBag className="size-5" />}
                {soldOut ? 'Sold out' : user ? 'Add to bag' : 'Sign in to add to bag'}
              </button>
            </div>
          )}

          {product.description ? (
            <div className="mt-10">
              <h2 className="label-wide border-b border-base-content pb-2">About this piece</h2>
              <p className="mt-3 max-w-prose leading-relaxed whitespace-pre-line opacity-90">{product.description}</p>
            </div>
          ) : null}

          <dl className="mt-10 text-sm">
            {(
              [
                ['Article', <span className="num">{product.sku}</span>],
                ['Cloth', product.category?.name ?? '—'],
                [
                  'Dye',
                  <span className="flex items-center gap-2 capitalize">
                    <span className={`size-3 ${dyeBg[dye]}`} aria-hidden /> {dye}
                  </span>,
                ],
                ['Stock', <span className="num">{product.stock}</span>],
              ] as const
            ).map(([term, value]) => (
              <div key={term} className="grid grid-cols-[7rem_1fr] items-center border-b border-base-300 py-2.5">
                <dt className="label-wide opacity-70">{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <Related categoryId={product.category_id} excludeId={product.id} />
    </div>
  )
}
