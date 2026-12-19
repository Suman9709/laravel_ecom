import { lazy, Suspense } from 'react'
import { createBrowserRouter, Link, Navigate, RouterProvider } from 'react-router-dom'
import { StoreLayout } from './components/Layout'
import { RequireRole } from './components/RequireRole'
import { Empty, Spinner } from './components/ui'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetail from './pages/ProductDetail'
import { Login, Register } from './pages/AuthPages'
import CartPage from './pages/Cart'
import { AccountLayout, AddressesPage, ProfilePage } from './pages/Account'

// Shoppers never download the admin screens.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'))
const ProductForm = lazy(() => import('./pages/admin/ProductForm'))
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'))

function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Empty title="This page isn’t in the book" action={<Link to="/" className="btn btn-primary">Back to the store</Link>}>
        The link may be old, or the page may have moved.
      </Empty>
    </div>
  )
}

const router = createBrowserRouter([
  {
    element: <StoreLayout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/shop', element: <Shop /> },
      { path: '/products/:id', element: <ProductDetail /> },
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      {
        path: '/cart',
        element: (
          <RequireRole role="customer">
            <CartPage />
          </RequireRole>
        ),
      },
      {
        path: '/account',
        element: (
          <RequireRole>
            <AccountLayout />
          </RequireRole>
        ),
        children: [
          { index: true, element: <ProfilePage /> },
          { path: 'addresses', element: <AddressesPage /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <RequireRole role="admin">
        <Suspense fallback={<Spinner />}>
          <AdminLayout />
        </Suspense>
      </RequireRole>
    ),
    children: [
      { index: true, element: <Navigate to="/admin/products" replace /> },
      { path: 'products', element: <AdminProducts /> },
      { path: 'products/new', element: <ProductForm /> },
      { path: 'products/:id/edit', element: <ProductForm /> },
      { path: 'categories', element: <AdminCategories /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
