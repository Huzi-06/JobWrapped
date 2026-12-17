import { describe, expect, it } from 'vitest'
import { applicationsInRange, dateRange, dateRangeLabel } from '../../src/utils/dateRange'
import type { JobApplication } from '../../src/types'

describe('date ranges', () => {
  const now = new Date(2028, 4, 16, 12)
  it('follows the current year without hardcoded labels', () => {
    expect(dateRange('previous', now)).toEqual({ preset: 'previous', start: '2027-01-01', end: '2027-12-31' })
    expect(dateRangeLabel(dateRange('previous', now))).toBe('2027')
    expect(dateRange('current', now)).toEqual({ preset: 'current', start: '2028-01-01', end: '2028-05-16' })
  })
  it('supports rolling and custom ranges', () => {
    expect(dateRange('six', now).start).toBe('2027-11-16')
    expect(dateRange('custom', now, { start: '2026-03-01', end: '2026-04-30' })).toEqual({ preset: 'custom', start: '2026-03-01', end: '2026-04-30' })
  })
  it('reviews only applications whose known start falls in the chosen local range', () => {
    const app = (id: string, submittedAt: string): JobApplication => ({ id, company: 'Aster', normalizedCompany: 'aster', submittedAt,
      timeline: { events: [], outcome: 'unknown' } })
    const selected = applicationsInRange([app('inside', '2025-01-01T03:00:00Z'), app('outside', '2025-01-01T07:00:00Z')],
      { preset: 'custom', start: '2024-12-31', end: '2024-12-31' }, 'America/New_York')
    expect(selected.map(item => item.id)).toEqual(['inside'])
  })
})
