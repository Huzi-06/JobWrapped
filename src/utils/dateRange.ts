import type { DateRangePreset } from '../types'
import type { JobApplication } from '../types'

export interface SelectedRange { preset: DateRangePreset; start: string; end: string }
const isoDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function dateRange(preset: DateRangePreset, now = new Date(), custom?: { start: string; end: string }): SelectedRange {
  const year = now.getFullYear()
  if (preset === 'current') return { preset, start: `${year}-01-01`, end: isoDay(now) }
  if (preset === 'previous') return { preset, start: `${year - 1}-01-01`, end: `${year - 1}-12-31` }
  if (preset === 'custom') return { preset, start: custom?.start ?? `${year}-01-01`, end: custom?.end ?? isoDay(now) }
  const start = new Date(now)
  start.setMonth(start.getMonth() - (preset === 'six' ? 6 : 12))
  return { preset, start: isoDay(start), end: isoDay(now) }
}

export function dateRangeLabel(range: SelectedRange): string {
  if (range.start.slice(0, 4) === range.end.slice(0, 4) && range.start.endsWith('-01-01') && range.end.endsWith('-12-31')) return range.start.slice(0, 4)
  const label = (date: string) => new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))
  return `${label(range.start)} – ${label(range.end)}`
}

export function applicationsInRange(applications: JobApplication[], range: SelectedRange, timezone: string): JobApplication[] {
  const formatter = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' })
  return applications.filter(application => {
    const first = application.submittedAt ?? application.timeline.events[0]?.timestamp
    if (!first) return false
    const date = new Date(first)
    if (Number.isNaN(date.getTime())) return false
    const parts = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]))
    const local = `${parts.year}-${parts.month}-${parts.day}`
    return local >= range.start && local <= range.end
  })
}
