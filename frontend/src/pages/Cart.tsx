import { Link } from 'react-router-dom'
import { MapPin, Minus, Plus, Trash2 } from 'lucide-react'
import { ApiError, errorMessage } from '../lib/api'
import { dyeFor, money } from '../lib/format'
import { useAddresses, useClearCart, useRemoveCartItem, useUpdateCartItem } from '../lib/queries'
import { useBag } from '../context/auth'
import { useToast } from '../context/toast'
import { Swatch } from '../components/Swatch'
import { ConfirmButton, Empty, ErrorState, PageTitle } from '../components/ui'

function DeliverTo() {
  const { data: addresses, isPending } = useAddresses()
  if (isPending) return <div className="skeleton h-16 w-full" />
  const address = addresses?.find((a) => a.is_default) ?? addresses?.[0]
  if (!address) {
    return (
      <Link to="/account/addresses" className="flex items-center gap-2 text-sm font-semibold hover:underline">
        <MapPin className="size-4" /> Add a delivery address
      </Link>
    )
  }
  return (
    <div className="text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">{address.fullname}</span>
        <Link to="/account/addresses" className="link link-hover opacity-75">
          Change
        </Link>
      </div>
      <p className="mt-1 opacity-75">
        {address.address_line1}
        {address.address_line2 ? `, ${address.address_line2}` : ''}, {address.city}, {address.state} {address.postal_code}
      </p>
    </div>
  )
}

export default function CartPage() {
  const { data: cart, isPending, error, refetch } = useBag()
  const update = useUpdateCartItem()
  const remove = useRemoveCartItem()
  const clear = useClearCart()
  const notify = useToast()

  const onError = (e: unknown) =>
    notify(e instanceof ApiError && e.status === 422 ? 'There isn’t enough stock for that quantity.' : errorMessage(e), 'error')

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <PageTitle title="Your bag">
        {cart?.items.length ? (
          <ConfirmButton
            title="Empty your bag?"
            body="Every piece will be taken out. This can’t be undone."
            confirmLabel="Empty bag"
            className="btn btn-ghost btn-sm"
            onConfirm={() => clear.mutateAsync(undefined, { onSuccess: () => notify('Bag emptied.'), onError })}
          >
            <Trash2 className="size-4" /> Empty bag
          </ConfirmButton>
        ) : null}
      </PageTitle>

      {error ? (
        <div className="mt-8">
          <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
        </div>
      ) : isPending ? (
        <div className="mt-8 space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="skeleton h-32 w-full rounded-none" />
          ))}
        </div>
      ) : cart.items.length === 0 ? (
        <div className="mt-8">
          <Empty title="Your bag is empty" action={<Link to="/shop" className="btn btn-primary">Shop the book</Link>}>
            Pieces you add will wait here, saved to your account.
          </Empty>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
          <ul className="border-t border-base-300">
            {cart.items.map((item) => (
              <li key={item.id} className="grid grid-cols-[5.5rem_1fr] gap-4 border-b border-base-300 py-5 sm:grid-cols-[7rem_1fr_auto]">
                <Link to={`/products/${item.product_id}`} aria-label={item.product_name}>
                  <Swatch dye={dyeFor(item.product_id)} image={item.image} alt="" className="aspect-[4/5]" />
                </Link>
                <div className="flex min-w-0 flex-col gap-1">
                  <Link to={`/products/${item.product_id}`} className="font-semibold leading-snug hover:underline">
                    {item.product_name}
                  </Link>
                  <span className="num text-sm opacity-70">{money(item.price)} each</span>
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                    <div className="join border border-base-300" aria-label={`Quantity of ${item.product_name}`}>
                      <button
                        className="btn btn-ghost btn-sm join-item"
                        disabled={item.quantity <= 1 || update.isPending}
                        onClick={() => update.mutate({ itemId: item.id, quantity: item.quantity - 1 }, { onError })}
                        aria-label="One fewer"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="num join-item grid w-10 place-items-center text-sm font-semibold">{item.quantity}</span>
                      <button
                        className="btn btn-ghost btn-sm join-item"
                        disabled={update.isPending}
                        onClick={() => update.mutate({ itemId: item.id, quantity: item.quantity + 1 }, { onError })}
                        aria-label="One more"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm text-error"
                      onClick={() => remove.mutate(item.id, { onSuccess: () => notify(`${item.product_name} removed.`), onError })}
                    >
                      <Trash2 className="size-4" /> Remove
                    </button>
                  </div>
                </div>
                <div className="num col-start-2 text-lg font-bold sm:col-start-3 sm:text-right">{money(item.subtotal)}</div>
              </li>
            ))}
          </ul>

          <aside className="h-fit border border-base-content lg:sticky lg:top-24">
            <h2 className="label-wide border-b border-base-content px-5 py-3">Summary</h2>
            <dl className="space-y-2 px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="opacity-75">Pieces</dt>
                <dd className="num">{cart.count}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="opacity-75">Subtotal</dt>
                <dd className="num">{money(cart.total)}</dd>
              </div>
            </dl>
            <div className="flex items-baseline justify-between border-t border-base-content px-5 py-4">
              <span className="font-semibold">Total</span>
              <span className="num text-2xl font-bold">{money(cart.total)}</span>
            </div>
            <div className="border-t border-base-300 px-5 py-4">
              <h3 className="label-wide mb-2 opacity-70">Deliver to</h3>
              <DeliverTo />
            </div>
            <div className="px-5 pb-5">
              <button className="btn btn-primary w-full" disabled>
                Checkout opens soon
              </button>
              <p className="mt-2 text-xs opacity-65">Online payment isn’t available yet. Your bag stays saved to your account.</p>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
