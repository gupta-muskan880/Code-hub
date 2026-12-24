/**
 * The access token lives only in this module's memory, never in web storage.
 * A reload gets a new one from the HttpOnly refresh cookie.
 */
let accessToken = null
let inFlight = null

export const getAccessToken = () => accessToken
export const setAccessToken = (token) => {
  accessToken = token || null
}

/**
 * Refresh tokens are single-use: sending one twice ends the whole session.
 * So callers in this tab share one request, and tabs take turns via Web Locks.
 */
export function refreshSession(request) {
  if (!inFlight) {
    const locks = globalThis.navigator?.locks
    const run = async () => {
      const data = await request()
      setAccessToken(data?.token)
      return data
    }
    inFlight = (locks ? locks.request('nq-auth-refresh', run) : run()).finally(() => {
      inFlight = null
    })
  }
  return inFlight
}

/** Removes the token and profile that earlier versions left in localStorage. */
export function purgeLegacyStorage() {
  try {
    globalThis.localStorage?.removeItem('token')
    globalThis.localStorage?.removeItem('user')
  } catch {
    // Storage can be unavailable (private mode); nothing to clean then.
  }
}
