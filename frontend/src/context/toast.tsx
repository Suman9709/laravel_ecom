import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CircleAlert, CircleCheck, X } from 'lucide-react'

type Tone = 'success' | 'error'
interface Toast {
  id: number
  tone: Tone
  text: string
}

const ToastCtx = createContext<(text: string, tone?: Tone) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const notify = useCallback(
    (text: string, tone: Tone = 'success') => {
      const id = Date.now() + Math.random()
      setToasts((t) => [...t.slice(-2), { id, tone, text }])
      setTimeout(() => dismiss(id), tone === 'error' ? 6000 : 3500)
    },
    [dismiss],
  )

  return (
    <ToastCtx.Provider value={notify}>
      {children}
      <div className="toast toast-end toast-bottom z-[60] p-4" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex max-w-sm items-start gap-3 rounded-box border px-4 py-3 text-sm shadow-[0_8px_24px_-8px_rgb(0_0_0/0.35)] ${
              t.tone === 'error'
                ? 'border-error/40 bg-base-100 text-base-content'
                : 'border-base-content bg-neutral text-neutral-content'
            }`}
          >
            {t.tone === 'error' ? (
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-error" aria-hidden />
            ) : (
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
            )}
            <span className="flex-1 leading-snug">{t.text}</span>
            <button className="opacity-60 hover:opacity-100" onClick={() => dismiss(t.id)} aria-label="Dismiss">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)
