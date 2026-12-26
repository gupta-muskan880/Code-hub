/**
 * Returns the trimmed URL string only when its protocol is https: or http:.
 * Blocks javascript:, data:, vbscript:, and malformed URLs.
 */
export function safeExternalUrl(raw) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href
    }
    return null
  } catch {
    return null
  }
}
