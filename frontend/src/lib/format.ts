const whole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const paise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function money(value: number | string | null | undefined): string {
  const n = typeof value === 'string' ? parseFloat(value) : (value ?? 0)
  const v = Number.isFinite(n) ? n : 0
  // ₹799 for whole rupees, ₹1,038.70 when there are paise.
  return Number.isInteger(Math.round(v * 100) / 100) ? whole.format(v) : paise.format(v)
}

/** Percent saved when a compare-at price is set, or null. */
export function discount(price: string | number, compareAt: string | number | null): number | null {
  if (compareAt === null || compareAt === undefined) return null
  const p = Number(price)
  const c = Number(compareAt)
  if (!(c > p) || !(p >= 0)) return null
  return Math.round(((c - p) / c) * 100)
}

export const DYES = ['indigo', 'madder', 'weld', 'moss', 'rust', 'plum'] as const
export type Dye = (typeof DYES)[number]

/** Each category is dyed one colour of the book, picked by its id. */
export function dyeFor(categoryId: number | null | undefined): Dye {
  if (!categoryId) return 'indigo'
  return DYES[(categoryId - 1) % DYES.length]
}

export const dyeBg: Record<Dye, string> = {
  indigo: 'bg-dye-indigo text-white',
  madder: 'bg-dye-madder text-white',
  weld: 'bg-dye-weld text-neutral-900',
  moss: 'bg-dye-moss text-white',
  rust: 'bg-dye-rust text-white',
  plum: 'bg-dye-plum text-white',
}

export const dyeText: Record<Dye, string> = {
  indigo: 'text-dye-indigo',
  madder: 'text-dye-madder',
  weld: 'text-dye-weld',
  moss: 'text-dye-moss',
  rust: 'text-dye-rust',
  plum: 'text-dye-plum',
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}
