import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import type { ProductQuery } from '../lib/types'
import { dyeBg, dyeFor, money } from '../lib/format'
import { useCategories, useProducts } from '../lib/queries'
import { errorMessage } from '../lib/api'
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard'
import { Pagination } from '../components/Pagination'
import { Empty, ErrorState } from '../components/ui'

const SORTS = [
  { value: 'created_at:desc', label: 'Newest first' },
  { value: 'price:asc', label: 'Price, low to high' },
  { value: 'price:desc', label: 'Price, high to low' },
  { value: 'name:asc', label: 'Name, A to Z' },
  { value: 'name:desc', label: 'Name, Z to A' },
]

function Filters({ params, set }: { params: URLSearchParams; set: (patch: Record<string, string | null>) => void }) {
  const { data: categories } = useCategories()
  const active = params.get('category_id')
  const [min, setMin] = useState(params.get('min_price') ?? '')
  const [max, setMax] = useState(params.get('max_price') ?? '')

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="label-wide border-b border-base-content pb-2">Cloth</h2>
        <ul className="mt-2">
          <li>
            <button
              className={`flex w-full items-center gap-3 py-2 text-left hover:underline ${!active ? 'font-bold' : ''}`}
              onClick={() => set({ category_id: null })}
              aria-pressed={!active}
            >
              <span className="flex size-4 overflow-hidden" aria-hidden>
                {(['indigo', 'madder', 'weld'] as const).map((d) => (
                  <span key={d} className={`flex-1 ${dyeBg[d]}`} />
                ))}
              </span>
              All clothing
            </button>
          </li>
          {(categories ?? []).map((c) => (
            <li key={c.id}>
              <button
                className={`flex w-full items-center gap-3 py-2 text-left hover:underline ${active === String(c.id) ? 'font-bold' : ''}`}
                onClick={() => set({ category_id: String(c.id) })}
                aria-pressed={active === String(c.id)}
              >
                <span className={`size-4 ${dyeBg[dyeFor(c.id)]} ${active === String(c.id) ? 'outline-2 outline-offset-2 outline-base-content' : ''}`} aria-hidden />
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          set({ min_price: min || null, max_price: max || null })
        }}
      >
        <h2 className="label-wide border-b border-base-content pb-2">Price (₹)</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-sm opacity-70">Min</span>
            <input className="input input-sm num" type="number" min={0} inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} placeholder="0" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm opacity-70">Max</span>
            <input className="input input-sm num" type="number" min={0} inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value)} placeholder="Any" />
          </label>
        </div>
        <button className="btn btn-outline btn-sm mt-3 w-full">Apply price</button>
      </form>
    </div>
  )
}

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const { data: categories } = useCategories()

  const query: ProductQuery = {
    search: params.get('search') ?? undefined,
    category_id: params.get('category_id') ?? undefined,
    min_price: params.get('min_price') ?? undefined,
    max_price: params.get('max_price') ?? undefined,
    sort_by: (params.get('sort_by') as ProductQuery['sort_by']) ?? undefined,
    sort_order: (params.get('sort_order') as ProductQuery['sort_order']) ?? undefined,
    page: params.get('page') ?? undefined,
  }
  const { data, isPending, isPlaceholderData, error, refetch } = useProducts(query)

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    }
    if (!('page' in patch)) next.delete('page')
    setParams(next)
    setFiltersOpen(false)
  }

  const category = categories?.find((c) => String(c.id) === query.category_id)
  const title = query.search ? `“${query.search}”` : (category?.name ?? 'All clothing')
  const sortValue = `${query.sort_by ?? 'created_at'}:${query.sort_order ?? 'desc'}`

  const chips: { key: string; label: string; clear: Record<string, null> }[] = []
  if (query.search) chips.push({ key: 's', label: `Search: ${query.search}`, clear: { search: null } })
  if (category) chips.push({ key: 'c', label: category.name, clear: { category_id: null } })
  if (query.min_price || query.max_price)
    chips.push({
      key: 'p',
      label: query.min_price && query.max_price ? `${money(query.min_price)} – ${money(query.max_price)}` : query.min_price ? `From ${money(query.min_price)}` : `Up to ${money(query.max_price!)}`,
      clear: { min_price: null, max_price: null },
    })

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-base-content pb-4">
        <div>
          <span className="label-wide num opacity-70">
            {data ? `${data.total} ${data.total === 1 ? 'article' : 'articles'}` : '\u00a0'}
          </span>
          <h1 className="display mt-1 text-4xl sm:text-6xl">{title}</h1>
          {category?.description && !query.search ? <p className="mt-3 max-w-prose opacity-75">{category.description}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-outline btn-sm lg:hidden" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
            <SlidersHorizontal className="size-4" /> Filters
          </button>
          <label className="flex items-center gap-2">
            <span className="sr-only">Sort</span>
            <select
              className="select select-sm w-48"
              value={sortValue}
              onChange={(e) => {
                const [sort_by, sort_order] = e.target.value.split(':')
                set({ sort_by, sort_order })
              }}
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {chips.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <button key={c.key} className="btn btn-xs gap-1 rounded-full border-base-content bg-base-100" onClick={() => set(c.clear)}>
              {c.label} <X className="size-3" aria-label="Remove filter" />
            </button>
          ))}
          <Link to="/shop" className="link link-hover text-sm">
            Clear all
          </Link>
        </div>
      ) : null}

      <div className="mt-8 grid gap-10 lg:grid-cols-[14rem_1fr]">
        <aside className={`${filtersOpen ? 'block' : 'hidden'} border border-base-300 p-4 lg:block lg:border-0 lg:p-0`}>
          <div className="lg:sticky lg:top-24">
            <Filters key={`${query.min_price}-${query.max_price}`} params={params} set={set} />
          </div>
        </aside>

        <section aria-label="Results" aria-busy={isPending || isPlaceholderData}>
          {error ? (
            <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
          ) : isPending ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : data.data.length === 0 ? (
            <Empty title="Nothing cut from this cloth yet" action={<Link to="/shop" className="btn btn-primary">See all clothing</Link>}>
              No pieces match these filters. Try a wider price range or another cloth.
            </Empty>
          ) : (
            <>
              <div className={`grid grid-cols-2 gap-3 transition-opacity sm:gap-5 xl:grid-cols-3 ${isPlaceholderData ? 'opacity-50' : ''}`}>
                {data.data.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <div className="mt-10 flex flex-col items-center gap-3">
                <Pagination
                  page={data.current_page}
                  last={data.last_page}
                  onPage={(p) => {
                    set({ page: String(p) })
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                />
                {data.from ? (
                  <span className="num text-sm opacity-60">
                    Showing {data.from}–{data.to} of {data.total}
                  </span>
                ) : null}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
