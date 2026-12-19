import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { errorMessage } from '../../lib/api'
import { dyeBg, dyeFor, money } from '../../lib/format'
import { useCategories, useDeleteProduct, useProducts } from '../../lib/queries'
import type { ProductQuery } from '../../lib/types'
import { useToast } from '../../context/toast'
import { Swatch } from '../../components/Swatch'
import { Pagination } from '../../components/Pagination'
import { ConfirmButton, Empty, ErrorState, PageTitle } from '../../components/ui'

export default function AdminProducts() {
  const [params, setParams] = useSearchParams()
  const [term, setTerm] = useState(params.get('search') ?? '')
  const { data: categories } = useCategories()
  const del = useDeleteProduct()
  const notify = useToast()

  const query: ProductQuery = {
    search: params.get('search') ?? undefined,
    category_id: params.get('category_id') ?? undefined,
    sort_by: (params.get('sort_by') as ProductQuery['sort_by']) ?? 'created_at',
    sort_order: (params.get('sort_order') as ProductQuery['sort_order']) ?? 'desc',
    page: params.get('page') ?? undefined,
  }
  const { data, isPending, isPlaceholderData, error, refetch } = useProducts(query)

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!('page' in patch)) next.delete('page')
    setParams(next)
  }

  const sortHeader = (col: 'name' | 'price' | 'created_at', label: string, className = '') => {
    const active = query.sort_by === col
    const nextOrder = active && query.sort_order === 'asc' ? 'desc' : 'asc'
    return (
      <th className={className} aria-sort={active ? (query.sort_order === 'asc' ? 'ascending' : 'descending') : 'none'}>
        <button className="label-wide hover:underline" onClick={() => set({ sort_by: col, sort_order: nextOrder })}>
          {label} {active ? (query.sort_order === 'asc' ? '↑' : '↓') : ''}
        </button>
      </th>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Products">
        <Link to="/admin/products/new" className="btn btn-primary">
          <Plus className="size-4" /> New product
        </Link>
      </PageTitle>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            set({ search: term.trim() || null })
          }}
        >
          <label className="input w-72 max-w-full">
            <Search className="size-4 opacity-60" aria-hidden />
            <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search name or description" aria-label="Search products" />
          </label>
        </form>
        <select className="select w-52" value={query.category_id ?? ''} onChange={(e) => set({ category_id: e.target.value || null })} aria-label="Filter by category">
          <option value="">All categories</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {data ? <span className="num ml-auto text-sm opacity-70">{data.total} active products</span> : null}
      </div>
      <p className="mt-2 text-sm opacity-60">Only active products are listed: the API hides inactive ones from every list.</p>

      <div className="mt-6">
        {error ? (
          <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
        ) : isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="skeleton h-14 w-full rounded-none" />
            ))}
          </div>
        ) : data.data.length === 0 ? (
          <Empty title={query.search || query.category_id ? 'No matches' : 'No products yet'} action={<Link to="/admin/products/new" className="btn btn-primary">Add a product</Link>}>
            {query.search || query.category_id ? 'Try a different search or category.' : 'Add your first piece to the book.'}
          </Empty>
        ) : (
          <>
            <div className={`overflow-x-auto border border-base-300 transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}>
              <table className="table">
                <thead>
                  <tr className="border-b border-base-content">
                    <th className="w-16"><span className="sr-only">Image</span></th>
                    {sortHeader('name', 'Product')}
                    <th className="label-wide">Category</th>
                    {sortHeader('price', 'Price', 'text-right')}
                    <th className="label-wide text-right">Stock</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((p) => (
                    <tr key={p.id} className="hover:bg-base-200">
                      <td>
                        <Swatch dye={dyeFor(p.category_id)} image={p.image} pinked={false} className="size-11" />
                      </td>
                      <td>
                        <Link to={`/products/${p.id}`} className="font-semibold hover:underline">
                          {p.name}
                        </Link>
                        <div className="num text-xs opacity-65">{p.sku}</div>
                      </td>
                      <td>
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <span className={`size-2.5 ${dyeBg[dyeFor(p.category_id)]}`} aria-hidden />
                          {p.category?.name ?? '—'}
                        </span>
                      </td>
                      <td className="num text-right whitespace-nowrap">
                        {money(p.price)}
                        {p.compare_at_price ? <div className="text-xs line-through opacity-55">{money(p.compare_at_price)}</div> : null}
                      </td>
                      <td className="num text-right">
                        <span className={p.stock === 0 ? 'font-semibold text-error' : p.stock <= 5 ? 'font-semibold text-warning' : ''}>{p.stock}</span>
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <Link to={`/admin/products/${p.id}/edit`} className="btn btn-ghost btn-sm btn-square" aria-label={`Edit ${p.name}`}>
                            <Pencil className="size-4" />
                          </Link>
                          <ConfirmButton
                            ariaLabel={`Delete ${p.name}`}
                            className="btn btn-ghost btn-sm btn-square text-error"
                            title={`Delete ${p.name}?`}
                            body="It will be removed from the store and from every shopper's bag. This can't be undone."
                            onConfirm={() =>
                              del.mutateAsync(p.id, {
                                onSuccess: () => notify(`${p.name} deleted.`),
                                onError: (e) => notify(errorMessage(e), 'error'),
                              })
                            }
                          >
                            <Trash2 className="size-4" />
                          </ConfirmButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6">
              <Pagination page={data.current_page} last={data.last_page} onPage={(p) => set({ page: String(p) })} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
