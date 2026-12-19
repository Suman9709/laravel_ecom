import type {
  Address,
  Cart,
  CartItem,
  Category,
  Paginated,
  Product,
  ProductQuery,
  Profile,
  User,
} from './types'

/** Error thrown for any non-2xx response. `errors` holds Laravel's per-field validation messages. */
export class ApiError extends Error {
  status: number
  errors: Record<string, string[]>

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }

  /** First message for a field, for showing under an input. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0]
  }
}

const BASE = '/api'
const NO_REFRESH = ['/login', '/register', '/refresh', '/logout']

let refreshing: Promise<boolean> | null = null

async function refreshToken(): Promise<boolean> {
  // Several requests can fail at once; share one refresh call between them.
  refreshing ??= fetch(`${BASE}/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      setTimeout(() => (refreshing = null), 0)
    })
  return refreshing
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

async function request<T>(method: Method, path: string, body?: unknown, retried = false): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  // Access token expired: try one refresh, then repeat the request.
  if (res.status === 401 && !retried && !NO_REFRESH.includes(path)) {
    if (await refreshToken()) return request<T>(method, path, body, true)
    window.dispatchEvent(new Event('weft:session-expired'))
  }

  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }

  if (!res.ok) {
    const d = (data ?? {}) as { message?: string; errors?: Record<string, string[]> }
    const fallback =
      res.status >= 500
        ? 'The server had a problem. Try again in a moment.'
        : res.status === 0 || !text
          ? `Request failed (${res.status}). Is the Laravel API running?`
          : `Request failed (${res.status}).`
    throw new ApiError(res.status, d.message || fallback, d.errors)
  }
  return data as T
}

function qs(params: object): string {
  const s = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') s.set(k, String(v))
  }
  const out = s.toString()
  return out ? `?${out}` : ''
}

/* ---------- Auth & profile ---------- */

export const auth = {
  register: (body: { name: string; email: string; password: string }) =>
    request<{ message: string; user: User }>('POST', '/register', body),
  login: (body: { email: string; password: string }) =>
    request<{ message: string; user: User }>('POST', '/login', body),
  logout: () => request<{ message: string }>('POST', '/logout'),
  profile: () =>
    request<{ user: User; profile: Profile | null; address: Address[] }>('GET', '/profile'),
  updateProfile: (body: Partial<Profile>) =>
    request<{ message: string; profile: Profile }>('PUT', '/profile', body),
}

/* ---------- Catalog (public) ---------- */

export const catalog = {
  categories: () => request<{ categories: Category[] }>('GET', '/all-categories').then((r) => r.categories),
  category: (id: number | string) =>
    request<{ category: Category }>('GET', `/categories/${id}`).then((r) => r.category),
  products: (q: ProductQuery = {}) =>
    request<{ products: Paginated<Product> }>('GET', `/all-products${qs(q)}`).then((r) => r.products),
  product: (id: number | string) =>
    request<{ product: Product }>('GET', `/products/${id}`).then((r) => r.product),
}

/* ---------- Cart (customer) ---------- */

export const cart = {
  get: () => request<Cart>('GET', '/cart'),
  add: (product_id: number, quantity: number) =>
    request<{ message: string; cart_item: CartItem }>('POST', '/cart/items', { product_id, quantity }),
  update: (itemId: number, quantity: number) =>
    request<{ message: string }>('PATCH', `/cart/items/${itemId}`, { quantity }),
  remove: (itemId: number) => request<{ message: string }>('DELETE', `/cart/items/${itemId}`),
  clear: () => request<{ message: string }>('DELETE', '/cart'),
}

/* ---------- Addresses (signed in) ---------- */

export type AddressInput = Omit<Address, 'id' | 'is_default'>

export const addresses = {
  list: () => request<{ addresses: Address[] }>('GET', '/all-addresses').then((r) => r.addresses),
  create: (body: AddressInput) =>
    request<{ address: Address }>('POST', '/addresses', body).then((r) => r.address),
  update: (id: number, body: Partial<AddressInput>) =>
    request<{ addresses: Address }>('PUT', `/addresses/${id}`, body).then((r) => r.addresses),
  remove: (id: number) => request<{ message: string }>('DELETE', `/addresses/${id}`),
  setDefault: (id: number) => request<{ address: Address }>('PATCH', `/addresses/${id}/default`),
}

/* ---------- Admin ---------- */

export interface CategoryInput {
  name: string
  description?: string | null
  image?: string | null
  is_active?: boolean
}

export interface ProductInput {
  category_id: number
  name: string
  sku: string
  description?: string | null
  price: number
  compare_at_price?: number | null
  stock: number
  image?: string | null
  is_active?: boolean
}

export const admin = {
  createCategory: (body: CategoryInput) =>
    request<{ category: Category }>('POST', '/admin/categories', body).then((r) => r.category),
  updateCategory: (id: number, body: Partial<CategoryInput>) =>
    request<{ category: Category }>('PATCH', `/admin/categories/${id}`, body).then((r) => r.category),
  deleteCategory: (id: number) => request<{ message: string }>('DELETE', `/admin/categories/${id}`),
  createProduct: (body: ProductInput) =>
    request<{ product: Product }>('POST', '/admin/products', body).then((r) => r.product),
  updateProduct: (id: number, body: Partial<ProductInput>) =>
    request<{ product: Product }>('PATCH', `/admin/products/${id}`, body).then((r) => r.product),
  deleteProduct: (id: number) => request<{ message: string }>('DELETE', `/admin/products/${id}`),
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message
  if (e instanceof TypeError) return 'Could not reach the server. Is the Laravel API running on port 8000?'
  return 'Something went wrong.'
}
