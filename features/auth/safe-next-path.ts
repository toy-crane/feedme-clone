export const DEFAULT_AUTH_DESTINATION = '/'

export const safeNextPath = (path: unknown, fallback = '/', origin?: string) => {
  if (typeof path !== 'string' || !path.startsWith('/')) return fallback

  const currentOrigin = origin ?? window.location.origin

  try {
    const url = new URL(path, currentOrigin)
    return url.origin === currentOrigin ? `${url.pathname}${url.search}${url.hash}` : fallback
  } catch {
    return fallback
  }
}

// Carries a relative `next` path to another auth screen.
export const withNext = (href: string, next?: string) =>
  typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
    ? `${href}?next=${encodeURIComponent(next)}`
    : href
