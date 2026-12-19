import { useEffect, useState } from 'react'
import { CircleAlert, CircleCheck, ImageOff, Loader2 } from 'lucide-react'
import { normalizeImageLink } from '../lib/imageLink'

type Status = 'empty' | 'loading' | 'ok' | 'broken'

/**
 * Text field for an image link with a live check: it cleans up links pasted
 * from Google and shows whether the picture actually loads.
 */
export function ImageLinkField({
  label = 'Image link',
  value,
  onChange,
  serverError,
  onStatus,
}: {
  label?: string
  value: string
  onChange: (url: string) => void
  serverError?: string
  /** Lets the form block saving while the link is broken or still checking. */
  onStatus?: (s: Status) => void
}) {
  const [text, setText] = useState(value)
  const [note, setNote] = useState<string>()
  const [error, setError] = useState<string>()
  const [status, setStatus] = useState<Status>(value ? 'loading' : 'empty')

  // Follow the value when the form loads an existing product.
  useEffect(() => {
    setText((t) => (normalizeImageLink(t).url === value ? t : value))
  }, [value])

  useEffect(() => {
    onStatus?.(status)
  }, [status, onStatus])

  const apply = (raw: string) => {
    setText(raw)
    const r = normalizeImageLink(raw)
    setNote(r.note)
    setError(r.error)
    setStatus(r.url ? 'loading' : 'empty')
    onChange(r.url)
    if (r.note && r.url) setText(r.url)
  }

  const shownError = error ?? serverError

  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex flex-col gap-1.5">
        <span className="label-wide">{label}</span>
        <input
          type="text"
          inputMode="url"
          spellCheck={false}
          placeholder="Paste the image address, e.g. https://…/photo.jpg"
          value={text}
          onChange={(e) => apply(e.target.value)}
          aria-invalid={shownError || status === 'broken' ? true : undefined}
          className={`input w-full ${shownError || status === 'broken' ? 'input-error' : status === 'ok' ? 'input-success' : ''}`}
        />
      </label>

      {shownError ? (
        <p className="flex items-start gap-1.5 text-sm text-error">
          <CircleAlert className="mt-0.5 size-4 shrink-0" /> {shownError}
        </p>
      ) : status === 'loading' ? (
        <p className="flex items-center gap-1.5 text-sm opacity-70">
          <Loader2 className="size-4 animate-spin" /> Checking the picture…
        </p>
      ) : status === 'ok' ? (
        <p className="flex items-center gap-1.5 text-sm text-success">
          <CircleCheck className="size-4" /> Picture found. {note}
        </p>
      ) : status === 'broken' ? (
        <p className="flex items-start gap-1.5 text-sm text-error">
          <ImageOff className="mt-0.5 size-4 shrink-0" />
          This link didn’t open a picture. It may be a web page rather than the image itself, or the site may block it. Open the image on its own, right-click it and choose “Copy image address”.
        </p>
      ) : (
        <p className="text-sm opacity-65">
          In Google Images: click a picture, then right-click the large preview and choose “Copy image address”.
        </p>
      )}

      {/* Hidden loader that decides whether the link really is an image */}
      {value && !error ? (
        <img
          key={value}
          src={value}
          alt=""
          referrerPolicy="no-referrer"
          className="hidden"
          onLoad={() => setStatus('ok')}
          onError={() => setStatus('broken')}
        />
      ) : null}
    </div>
  )
}
