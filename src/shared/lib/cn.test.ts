import { describe, expect, it } from 'vitest'
import { cn } from './cn'

describe('cn', () => {
  it('la clase del llamador gana sobre la base', () => {
    expect(cn('bg-surface p-5', 'bg-kipu-dark')).toBe('p-5 bg-kipu-dark')
    expect(cn('text-muted text-sm', 'text-danger')).toBe('text-sm text-danger')
    expect(cn('rounded-card', 'rounded-2xl')).toBe('rounded-2xl')
  })
})
