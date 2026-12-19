import { Link } from 'react-router-dom'
import type { Product } from '../lib/types'
import { discount, dyeFor, money } from '../lib/format'
import { Swatch, WovenLabel } from './Swatch'

export function ProductCard({ product }: { product: Product }) {
  const off = discount(product.price, product.compare_at_price)
  const soldOut = product.stock <= 0
  const low = !soldOut && product.stock <= 5

  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex flex-col border border-base-300 bg-base-100 transition-[border-color,box-shadow] duration-200 hover:border-base-content focus-visible:border-base-content hover:shadow-[0_14px_30px_-18px_rgb(0_0_0/0.45)]"
    >
      {/* Card head: like the printed strip at the top of a mill card */}
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <span className="label-wide num truncate opacity-70">Art. {product.sku}</span>
        {product.category ? <span className="label-wide truncate">{product.category.name}</span> : null}
      </div>

      <Swatch
        dye={dyeFor(product.category_id)}
        image={product.image}
        alt={product.name}
        className="aspect-[4/5] transition-[filter] duration-300 group-hover:saturate-[1.15]"
      >
        {!product.image ? (
          <div className="aspect-[4/5]">
            <WovenLabel />
          </div>
        ) : null}
      </Swatch>

      <div className="flex flex-1 flex-col gap-1 px-3 pt-3 pb-4">
        <h3 className="line-clamp-2 font-semibold leading-snug">{product.name}</h3>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          <span className="num text-lg font-bold">{money(product.price)}</span>
          {off !== null ? (
            <>
              <s className="num text-sm opacity-55">{money(product.compare_at_price)}</s>
              <span className="num text-sm font-semibold text-secondary">−{off}%</span>
            </>
          ) : null}
        </div>
        {soldOut ? (
          <span className="label-wide text-error">Sold out</span>
        ) : low ? (
          <span className="label-wide text-warning">Last {product.stock} left</span>
        ) : null}
      </div>
    </Link>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col border border-base-300" aria-hidden>
      <div className="h-8" />
      <div className="skeleton aspect-[4/5] rounded-none" />
      <div className="space-y-2 p-3">
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-5 w-1/3" />
      </div>
    </div>
  )
}
