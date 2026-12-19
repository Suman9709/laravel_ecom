import type { ReactNode } from 'react'
import { dyeBg, type Dye } from '../lib/format'

/** The sewn-in brand label, shown on cloth that has no photo yet. */
export function WovenLabel({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <div className="grid h-full place-items-center" aria-hidden>
      <div
        className={`bg-base-100 text-base-content outline-1 outline-offset-[-5px] outline-dashed outline-base-content/40 shadow-[0_6px_14px_-6px_rgb(0_0_0/0.5)] ${
          size === 'lg' ? 'px-10 py-5' : 'px-5 py-2.5'
        }`}
      >
        <span className={`wordmark block ${size === 'lg' ? 'text-5xl' : 'text-xl'}`}>Weft</span>
      </div>
    </div>
  )
}

/** A cut of dyed cloth: the book's basic unit. Optional photo sits on the dye field. */
export function Swatch({
  dye,
  image,
  alt = '',
  pinked = true,
  className = '',
  children,
}: {
  dye: Dye
  image?: string | null
  alt?: string
  pinked?: boolean
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={`relative overflow-hidden ${dyeBg[dye]} ${pinked ? 'pinked' : ''} ${className}`}>
      <div className="weave absolute inset-0" aria-hidden />
      {image ? (
        <img
          src={image}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover"
          onError={(e) => {
            // A broken link falls back to plain cloth instead of a broken-image icon.
            e.currentTarget.style.display = 'none'
          }}
        />
      ) : null}
      {children ? <div className="relative">{children}</div> : null}
    </div>
  )
}
