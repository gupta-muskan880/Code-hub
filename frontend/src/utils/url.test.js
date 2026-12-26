import { describe, it, expect } from 'vitest'
import { safeExternalUrl } from './url'

describe('safeExternalUrl', () => {
  it('allows https and http URLs', () => {
    expect(safeExternalUrl('https://github.com/user')).toBe('https://github.com/user')
    expect(safeExternalUrl('http://localhost:3000/page')).toBe('http://localhost:3000/page')
  })

  it('blocks javascript:, data:, vbscript:, and malformed URLs', () => {
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(safeExternalUrl('JAVASCRIPT:alert(1)')).toBeNull()
    expect(safeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(safeExternalUrl('vbscript:msgbox(1)')).toBeNull()
    expect(safeExternalUrl('not-a-url')).toBeNull()
    expect(safeExternalUrl('')).toBeNull()
    expect(safeExternalUrl(null)).toBeNull()
  })
})
