import { describe, it, expect, vi } from 'vitest'
import { getAccessToken, setAccessToken, refreshSession } from './session'

describe('in-memory session', () => {
  it('shares one refresh between concurrent callers and keeps the token', async () => {
    setAccessToken(null)
    const request = vi.fn(async () => ({ token: 'abc' }))
    await Promise.all([refreshSession(request), refreshSession(request), refreshSession(request)])
    expect(request).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBe('abc')
  })

  it('allows a new attempt after a failure', async () => {
    await expect(refreshSession(async () => { throw new Error('401') })).rejects.toThrow('401')
    await expect(refreshSession(async () => ({ token: 'def' }))).resolves.toEqual({ token: 'def' })
  })
})
