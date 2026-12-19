export interface ImageLinkResult {
  /** The link to save, or '' when the input is empty or unusable. */
  url: string
  /** Shown under the field when the input had to be changed or can't be used. */
  note?: string
  error?: string
}

const MAX = 2048

/**
 * Turns whatever was pasted from Google (or a shop) into a direct image link.
 *  - google.com/imgres?imgurl=…  → the real image address inside it
 *  - google.com/url?…&url=…       → the target link inside it
 *  - data:image/…;base64,…        → refused: it's the picture itself, not a link
 */
export function normalizeImageLink(raw: string): ImageLinkResult {
  const input = raw.trim()
  if (!input) return { url: '' }

  if (input.startsWith('data:')) {
    return {
      url: '',
      error:
        'That’s a Google thumbnail, not a link. In Google Images, click the picture to open it large on the right, then right-click that large image and choose “Copy image address”.',
    }
  }

  let parsed: URL
  try {
    parsed = new URL(input)
  } catch {
    return { url: '', error: 'This isn’t a web link. It should start with https://' }
  }

  const host = parsed.hostname.replace(/^www\./, '')
  if (/^google\.[a-z.]+$/.test(host)) {
    const inner = parsed.searchParams.get('imgurl') ?? parsed.searchParams.get('url') ?? parsed.searchParams.get('q')
    if (inner && /^https?:\/\//.test(inner)) {
      return { ...normalizeImageLink(inner), note: 'We took the real image address out of the Google link.' }
    }
    return { url: '', error: 'This is a Google page, not an image. Open the image itself and copy its address.' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { url: '', error: 'The link must start with http:// or https://' }
  }
  if (input.length > MAX) {
    return { url: '', error: `This link is too long (${input.length} characters, the limit is ${MAX}). Try copying the image address from the website the picture comes from.` }
  }
  return { url: input }
}
