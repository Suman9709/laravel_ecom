import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { catalog } from '../lib/api'
import { DYES, dyeFor, money } from '../lib/format'
import { qk, useCategories, useProducts } from '../lib/queries'
import { Swatch } from '../components/Swatch'
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard'
import { ErrorState } from '../components/ui'
import { errorMessage } from '../lib/api'
import { useAuth } from '../context/auth'

const PRICE_BANDS = [
  { label: 'Under', amount: 999, to: '/shop?max_price=999&sort_by=price&sort_order=asc' },
  { label: 'From', amount: 1000, upTo: 2499, to: '/shop?min_price=1000&max_price=2499' },
  { label: 'From', amount: 2500, to: '/shop?min_price=2500&sort_by=price&sort_order=desc' },
]

function SwatchRail() {
  const { data: categories, isPending, error, refetch } = useCategories()
  const { isAdmin } = useAuth()
  const shown = (categories ?? []).slice(0, 6)

  // One small request per category gives the real article count on each swatch.
  const counts = useQueries({
    queries: shown.map((c) => ({
      queryKey: qk.products({ category_id: String(c.id) }),
      queryFn: () => catalog.products({ category_id: String(c.id) }),
      staleTime: 60_000,
    })),
  })

  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />

  if (isPending) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {DYES.map((d) => (
          <div key={d} className="skeleton aspect-[3/4] rounded-none" />
        ))}
      </div>
    )
  }

  if (shown.length === 0) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {DYES.map((d, i) => (
          <Swatch key={d} dye={d} className="aspect-[3/4] opacity-90">
            {i === 0 ? (
              <div className="flex aspect-[3/4] flex-col justify-end gap-2 p-4">
                <span className="label-wide">The book is blank</span>
                <span className="text-sm leading-snug opacity-90">
                  {isAdmin ? 'Add your first category to fill it.' : 'New cloth is on its way.'}
                </span>
                {isAdmin ? (
                  <Link to="/admin/categories" className="btn btn-sm mt-1 w-fit border-current bg-transparent text-current">
                    Add category
                  </Link>
                ) : null}
              </div>
            ) : null}
          </Swatch>
        ))}
      </div>
    )
  }

  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {shown.map((c, i) => {
        const total = counts[i]?.data?.total
        return (
          <li key={c.id}>
            <Link to={`/shop?category_id=${c.id}`} className="group block focus-visible:outline-offset-4">
              <Swatch
                dye={dyeFor(c.id)}
                image={c.image?.startsWith('http') ? c.image : null}
                alt=""
                className="aspect-[3/4] transition-transform duration-300 ease-out group-hover:-translate-y-1.5"
              >
                <div className="flex aspect-[3/4] flex-col justify-between p-4">
                  <span className="label-wide num opacity-85">No. {String(c.id).padStart(3, '0')}</span>
                  <div>
                    <span className="display block text-2xl sm:text-3xl">{c.name}</span>
                    <span className="label-wide num mt-2 block opacity-85">
                      {total === undefined ? '\u00a0' : `${total} ${total === 1 ? 'article' : 'articles'}`}
                    </span>
                  </div>
                </div>
              </Swatch>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function NewIn() {
  const { data, isPending, error, refetch } = useProducts({ sort_by: 'created_at', sort_order: 'desc' })
  const items = data?.data.slice(0, 8) ?? []

  return (
    <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6" aria-labelledby="new-in">
      <div className="flex items-end justify-between gap-4 border-b border-base-content pb-3">
        <h2 id="new-in" className="display text-3xl sm:text-4xl">
          New to the book
        </h2>
        <Link to="/shop" className="link link-hover flex items-center gap-1 font-semibold">
          See all <ArrowRight className="size-4" />
        </Link>
      </div>
      <div className="mt-6">
        {error ? (
          <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
        ) : isPending ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-10 opacity-70">No clothing has been added yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14">
        <div className="grid items-end gap-6 lg:grid-cols-[1.4fr_1fr]">
          <h1 className="display text-[clamp(2.75rem,8vw,6rem)]">
            Pick the cloth.
            <br />
            Then the cut.
          </h1>
          <div className="flex flex-col gap-5 lg:pb-3">
            <p className="max-w-md text-lg leading-relaxed opacity-80">
              Every WEFT piece starts as a swatch in our book. Choose a cloth below, or browse the whole collection.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/shop" className="btn btn-primary btn-lg">
                Shop the book <ArrowRight className="size-5" />
              </Link>
            </div>
          </div>
        </div>
        <div className="mt-10">
          <SwatchRail />
        </div>
      </section>

      <NewIn />

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6" aria-labelledby="by-price">
        <h2 id="by-price" className="display border-b border-base-content pb-3 text-3xl sm:text-4xl">
          Shop by price
        </h2>
        <div className="grid sm:grid-cols-3">
          {PRICE_BANDS.map((b) => (
            <Link
              key={b.to}
              to={b.to}
              className="group flex items-end justify-between gap-4 border-b border-base-300 py-6 transition-colors hover:bg-base-200 sm:border-r sm:px-5 sm:last:border-r-0"
            >
              <span>
                <span className="label-wide block opacity-70">{b.label}</span>
                <span className="display num mt-1 block text-4xl sm:text-5xl">
                  {money(b.amount)}
                  {b.upTo ? <span className="text-2xl opacity-60"> – {money(b.upTo)}</span> : null}
                </span>
              </span>
              <ArrowRight className="size-6 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
