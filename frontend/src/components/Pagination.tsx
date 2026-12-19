import { ChevronLeft, ChevronRight } from 'lucide-react'

export function Pagination({
  page,
  last,
  onPage,
}: {
  page: number
  last: number
  onPage: (p: number) => void
}) {
  if (last <= 1) return null

  // Show first, last, and two either side of the current page.
  const pages: (number | '…')[] = []
  for (let p = 1; p <= last; p++) {
    if (p === 1 || p === last || Math.abs(p - page) <= 2) pages.push(p)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Pages">
      <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
        <ChevronLeft className="size-4" />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`gap${i}`} className="px-2 opacity-50">
            …
          </span>
        ) : (
          <button
            key={p}
            className={`btn btn-sm num min-w-9 ${p === page ? 'btn-neutral' : 'btn-ghost'}`}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onPage(p)}
          >
            {p}
          </button>
        ),
      )}
      <button className="btn btn-ghost btn-sm" disabled={page >= last} onClick={() => onPage(page + 1)} aria-label="Next page">
        <ChevronRight className="size-4" />
      </button>
    </nav>
  )
}
