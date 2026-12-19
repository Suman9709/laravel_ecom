export type Role = 'admin' | 'customer'

export interface User {
  id: number
  name: string
  email: string
  role: Role
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string | null
  image: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Product {
  id: number
  category_id: number
  name: string
  slug: string
  sku: string
  description: string | null
  price: string
  compare_at_price: string | null
  stock: number
  image: string | null
  is_active: boolean
  category?: Category
  created_at: string
  updated_at: string
}

export interface Paginated<T> {
  data: T[]
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number | null
  to: number | null
}

export interface CartItem {
  id: number
  product_id: number
  product_name: string
  image: string | null
  price: number
  quantity: number
  subtotal: number
}

export interface Cart {
  cart_id?: number
  items: CartItem[]
  total: number
}

export type AddressType = 'home' | 'work' | 'other'

export interface Address {
  id: number
  fullname: string
  phone: string
  address_line1: string
  address_line2: string | null
  city: string
  state: string
  postal_code: string
  country: string
  address_type: AddressType
  is_default: boolean
}

export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say'

export interface Profile {
  phone: string | null
  date_of_birth: string | null
  gender: Gender | null
  profile_image: string | null
}

export interface ProductQuery {
  search?: string
  category_id?: string
  min_price?: string
  max_price?: string
  sort_by?: 'name' | 'price' | 'created_at'
  sort_order?: 'asc' | 'desc'
  page?: string
}
