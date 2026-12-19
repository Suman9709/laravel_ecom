import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addresses as addressApi,
  admin as adminApi,
  ApiError,
  auth as authApi,
  cart as cartApi,
  catalog,
  type AddressInput,
  type CategoryInput,
  type ProductInput,
} from './api'
import type { Cart, ProductQuery, Profile, User } from './types'

/* ---------- Query keys ---------- */

export const qk = {
  session: ['session'] as const,
  profile: ['profile'] as const,
  categories: ['categories'] as const,
  category: (id: string | number) => ['categories', String(id)] as const,
  products: (q: ProductQuery) => ['products', 'list', q] as const,
  productsAll: ['products'] as const,
  product: (id: string | number) => ['products', 'one', String(id)] as const,
  cart: ['cart'] as const,
  addresses: ['addresses'] as const,
}

/* ---------- Session ----------
 * The JWT is an httpOnly cookie that scripts cannot read. We keep the public
 * user fields in localStorage only as a hint that a session check is worth
 * making; the API stays the source of truth. */

const HINT = 'weft.user'

export function readSessionHint(): User | null {
  try {
    const raw = localStorage.getItem(HINT)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export function writeSessionHint(user: User | null) {
  try {
    if (user) localStorage.setItem(HINT, JSON.stringify(user))
    else localStorage.removeItem(HINT)
  } catch {
    /* storage blocked: the session still works for this tab */
  }
}

export function useSession() {
  const hint = readSessionHint()
  return useQuery({
    queryKey: qk.session,
    queryFn: async (): Promise<User | null> => {
      try {
        const r = await authApi.profile()
        writeSessionHint(r.user)
        return r.user
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          writeSessionHint(null)
          return null
        }
        throw e
      }
    },
    // Guests with no hint skip the network call entirely.
    enabled: hint !== null,
    initialData: hint === null ? null : undefined,
    placeholderData: hint ?? undefined,
    staleTime: 5 * 60_000,
    retry: false,
  })
}

function useResetUserData() {
  const qc = useQueryClient()
  return (user: User | null) => {
    writeSessionHint(user)
    qc.setQueryData(qk.session, user)
    qc.removeQueries({ queryKey: qk.cart })
    qc.removeQueries({ queryKey: qk.profile })
    qc.removeQueries({ queryKey: qk.addresses })
  }
}

export function useLogin() {
  const reset = useResetUserData()
  return useMutation({
    mutationFn: (body: { email: string; password: string }) => authApi.login(body),
    onSuccess: (r) => reset(r.user),
  })
}

export function useRegister() {
  const reset = useResetUserData()
  return useMutation({
    mutationFn: async (body: { name: string; email: string; password: string }) => {
      await authApi.register(body)
      // Registering does not sign in, so sign in straight after.
      return authApi.login({ email: body.email, password: body.password })
    },
    onSuccess: (r) => reset(r.user),
  })
}

export function useLogout() {
  const reset = useResetUserData()
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => reset(null),
  })
}

/* ---------- Profile ---------- */

export function useProfile() {
  return useQuery({ queryKey: qk.profile, queryFn: authApi.profile })
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<Profile>) => authApi.updateProfile(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.profile }),
  })
}

/* ---------- Catalog ---------- */

export function useCategories() {
  return useQuery({ queryKey: qk.categories, queryFn: catalog.categories, staleTime: 5 * 60_000 })
}

export function useCategory(id: string | number | undefined) {
  return useQuery({
    queryKey: qk.category(id ?? ''),
    queryFn: () => catalog.category(id!),
    enabled: !!id,
  })
}

export function useProducts(q: ProductQuery) {
  return useQuery({
    queryKey: qk.products(q),
    queryFn: () => catalog.products(q),
    placeholderData: keepPreviousData,
  })
}

export function useProduct(id: string | number | undefined) {
  return useQuery({
    queryKey: qk.product(id ?? ''),
    queryFn: () => catalog.product(id!),
    enabled: !!id,
    retry: (n, e) => !(e instanceof ApiError && e.status === 404) && n < 2,
  })
}

/* ---------- Cart (customers only) ---------- */

export function useCart(enabled: boolean) {
  return useQuery({
    queryKey: qk.cart,
    queryFn: cartApi.get,
    enabled,
    select: (c: Cart) => ({ ...c, count: c.items.reduce((s, i) => s + i.quantity, 0) }),
  })
}

export function useAddToCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: number; quantity: number }) => cartApi.add(productId, quantity),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.cart }),
  })
}

export function useUpdateCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) => cartApi.update(itemId, quantity),
    // Show the new quantity at once; roll back if the API refuses (e.g. not enough stock).
    onMutate: async ({ itemId, quantity }) => {
      await qc.cancelQueries({ queryKey: qk.cart })
      const prev = qc.getQueryData<Cart>(qk.cart)
      if (prev) {
        const items = prev.items.map((i) =>
          i.id === itemId ? { ...i, quantity, subtotal: Math.round(i.price * quantity * 100) / 100 } : i,
        )
        qc.setQueryData<Cart>(qk.cart, { ...prev, items, total: items.reduce((s, i) => s + i.subtotal, 0) })
      }
      return { prev }
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(qk.cart, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.cart }),
  })
}

export function useRemoveCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (itemId: number) => cartApi.remove(itemId),
    onMutate: async (itemId) => {
      await qc.cancelQueries({ queryKey: qk.cart })
      const prev = qc.getQueryData<Cart>(qk.cart)
      if (prev) {
        const items = prev.items.filter((i) => i.id !== itemId)
        qc.setQueryData<Cart>(qk.cart, { ...prev, items, total: items.reduce((s, i) => s + i.subtotal, 0) })
      }
      return { prev }
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(qk.cart, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.cart }),
  })
}

export function useClearCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: cartApi.clear,
    onSettled: () => qc.invalidateQueries({ queryKey: qk.cart }),
  })
}

/* ---------- Addresses ---------- */

export function useAddresses() {
  return useQuery({ queryKey: qk.addresses, queryFn: addressApi.list })
}

function useAddressMutation<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.addresses })
      qc.invalidateQueries({ queryKey: qk.profile })
    },
  })
}

export const useCreateAddress = () => useAddressMutation((body: AddressInput) => addressApi.create(body))
export const useUpdateAddress = () =>
  useAddressMutation(({ id, body }: { id: number; body: Partial<AddressInput> }) => addressApi.update(id, body))
export const useDeleteAddress = () => useAddressMutation((id: number) => addressApi.remove(id))
export const useSetDefaultAddress = () => useAddressMutation((id: number) => addressApi.setDefault(id))

/* ---------- Admin ---------- */

function useCatalogMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.categories })
      qc.invalidateQueries({ queryKey: qk.productsAll })
      qc.invalidateQueries({ queryKey: qk.cart })
    },
  })
}

export const useCreateCategory = () => useCatalogMutation((body: CategoryInput) => adminApi.createCategory(body))
export const useUpdateCategory = () =>
  useCatalogMutation(({ id, body }: { id: number; body: Partial<CategoryInput> }) => adminApi.updateCategory(id, body))
export const useDeleteCategory = () => useCatalogMutation((id: number) => adminApi.deleteCategory(id))
export const useCreateProduct = () => useCatalogMutation((body: ProductInput) => adminApi.createProduct(body))
export const useUpdateProduct = () =>
  useCatalogMutation(({ id, body }: { id: number; body: Partial<ProductInput> }) => adminApi.updateProduct(id, body))
export const useDeleteProduct = () => useCatalogMutation((id: number) => adminApi.deleteProduct(id))
