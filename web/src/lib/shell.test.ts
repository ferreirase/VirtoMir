import { describe, expect, it } from 'vitest'
import { navMode } from './shell'

describe('navMode', () => {
  it('drawer on phones whatever the preference', () => {
    expect(navMode(true, false)).toBe('drawer')
    expect(navMode(true, true)).toBe('drawer')
  })
  it('rail when collapsed, full otherwise', () => {
    expect(navMode(false, true)).toBe('rail')
    expect(navMode(false, false)).toBe('full')
  })
})
