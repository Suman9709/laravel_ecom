import { useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { CircleAlert, RotateCw } from 'lucide-react'

/* ---------- Form fields ---------- */

interface FieldShell {
  label: string
  error?: string
  hint?: ReactNode
  className?: string
}

export function Field({ label, error, hint, className = '', ...input }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="label-wide">{label}</span>
      <input
        {...input}
        aria-invalid={error ? true : undefined}
        className={`input w-full ${error ? 'input-error' : ''}`}
      />
      {error ? <span className="text-sm text-error">{error}</span> : hint ? <span className="text-sm opacity-65">{hint}</span> : null}
    </label>
  )
}

export function TextArea({ label, error, hint, className = '', ...input }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="label-wide">{label}</span>
      <textarea {...input} aria-invalid={error ? true : undefined} className={`textarea w-full ${error ? 'textarea-error' : ''}`} />
      {error ? <span className="text-sm text-error">{error}</span> : hint ? <span className="text-sm opacity-65">{hint}</span> : null}
    </label>
  )
}

export function Select({
  label,
  error,
  hint,
  className = '',
  children,
  ...input
}: FieldShell & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="label-wide">{label}</span>
      <select {...input} aria-invalid={error ? true : undefined} className={`select w-full ${error ? 'select-error' : ''}`}>
        {children}
      </select>
      {error ? <span className="text-sm text-error">{error}</span> : hint ? <span className="text-sm opacity-65">{hint}</span> : null}
    </label>
  )
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 border border-error/50 bg-error/8 px-3 py-2.5 text-sm">
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-error" aria-hidden />
      <span>{message}</span>
    </div>
  )
}

/* ---------- Page states ---------- */

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-base-content pb-4">
      <h1 className="display text-4xl sm:text-5xl">{title}</h1>
      {children}
    </div>
  )
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 border border-dashed border-base-content/40 px-6 py-10">
      <h2 className="display text-2xl">{title}</h2>
      {children ? <div className="max-w-prose opacity-75">{children}</div> : null}
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 border border-error/50 px-6 py-8">
      <div className="flex items-center gap-2 font-semibold">
        <CircleAlert className="size-5 text-error" aria-hidden /> Couldn't load this
      </div>
      <p className="opacity-80">{message}</p>
      {onRetry ? (
        <button className="btn btn-sm btn-outline" onClick={onRetry}>
          <RotateCw className="size-4" /> Try again
        </button>
      ) : null}
    </div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-16 opacity-70" role="status">
      <span className="loading loading-spinner loading-sm" /> {label}
    </div>
  )
}

/* ---------- Confirm before destroying something ---------- */

export function ConfirmButton({
  children,
  title,
  body,
  confirmLabel = 'Delete',
  onConfirm,
  className = 'btn btn-ghost btn-sm',
  ariaLabel,
}: {
  children: ReactNode
  title: string
  body?: ReactNode
  confirmLabel?: string
  onConfirm: () => Promise<unknown> | void
  className?: string
  ariaLabel?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)

  return (
    <>
      <button type="button" className={className} aria-label={ariaLabel} onClick={() => ref.current?.showModal()}>
        {children}
      </button>
      <dialog ref={ref} className="modal">
        <div className="modal-box max-w-md rounded-box border border-base-content">
          <h3 className="display text-2xl">{title}</h3>
          {body ? <div className="mt-3 opacity-80">{body}</div> : null}
          <div className="modal-action">
            <form method="dialog">
              <button className="btn btn-ghost">Keep it</button>
            </form>
            <button
              className="btn btn-error"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  await onConfirm()
                  ref.current?.close()
                } catch {
                  // The caller already reported the error; keep the dialog open to retry.
                } finally {
                  setBusy(false)
                }
              }}
            >
              {busy ? <span className="loading loading-spinner loading-xs" /> : null}
              {confirmLabel}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Close">close</button>
        </form>
      </dialog>
    </>
  )
}
