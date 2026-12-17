import type { JobApplication, RecruitmentEvent } from '../../types'

function titleSimilarity(a?: string, b?: string): number {
  if (!a || !b) return 0
  const words = (value: string) => new Set(value.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean))
  const first = words(a), second = words(b)
  const shared = [...first].filter(word => second.has(word)).length
  return shared / Math.max(first.size, second.size, 1)
}

export function outcomeOf(events: RecruitmentEvent[]): JobApplication['timeline']['outcome'] {
  const types = events.map(event => event.type)
  if (types.includes('offer_acceptance')) return 'accepted'
  if (types.includes('withdrawal')) return 'withdrawn'
  if (types.includes('offer')) return 'offer'
  if (types.includes('rejection')) return 'rejected'
  if (types.some(type => !['application_confirmation', 'unknown', 'newsletter', 'unrelated'].includes(type))) return 'pending'
  return 'unknown'
}

export function refreshApplication(application: JobApplication): JobApplication {
  const events = [...application.timeline.events].sort((a, b) => a.timestamp.localeCompare(b.timestamp) || a.id.localeCompare(b.id))
  return { ...application, submittedAt: events.find(event => event.type === 'application_confirmation')?.timestamp,
    timeline: { events, outcome: outcomeOf(events) } }
}

function scoreMatch(event: RecruitmentEvent, app: JobApplication): number {
  const events = app.timeline.events
  const company = event.company?.normalizedName
  if (company && company !== 'unknown company' && app.normalizedCompany !== 'unknown company' && company !== app.normalizedCompany) return -1
  if (event.requisitionId && app.requisitionId && event.requisitionId.toLowerCase() === app.requisitionId.toLowerCase()) return 100
  if (event.threadId && events.some(item => item.threadId === event.threadId || item.emailId === event.threadId)) return 90
  if (!company || company === 'unknown company' || company !== app.normalizedCompany) return -1
  const title = titleSimilarity(event.jobTitle, app.jobTitle)
  if (event.jobTitle && app.jobTitle && title < .55) return -1
  const first = events[0]
  const distance = Math.abs(new Date(event.timestamp).getTime() - new Date(first.timestamp).getTime()) / 86_400_000
  if (distance > 180) return -1
  return 40 + (title >= .55 ? 24 : 0) + (event.senderDomain && events.some(item => item.senderDomain === event.senderDomain) ? 8 : 0) + (distance < 60 ? 5 : 0)
}

export function matchApplications(input: RecruitmentEvent[]): JobApplication[] {
  const seen = new Set<string>()
  const events = [...input].filter(event => {
    if (seen.has(event.emailId)) return false
    seen.add(event.emailId)
    return !Number.isNaN(new Date(event.timestamp).getTime())
  }).sort((a, b) => a.timestamp.localeCompare(b.timestamp) || a.id.localeCompare(b.id))
  const applications: JobApplication[] = []
  const byCompany = new Map<string, Set<JobApplication>>()
  const byRequisition = new Map<string, Set<JobApplication>>()
  const byThread = new Map<string, Set<JobApplication>>()
  const index = (map: Map<string, Set<JobApplication>>, key: string | undefined, app: JobApplication) => {
    if (!key) return
    const bucket = map.get(key) ?? new Set<JobApplication>()
    bucket.add(app); map.set(key, bucket)
  }
  const register = (app: JobApplication, event: RecruitmentEvent) => {
    index(byCompany, app.normalizedCompany === 'unknown company' ? undefined : app.normalizedCompany, app)
    index(byRequisition, app.requisitionId?.toLowerCase(), app)
    index(byThread, event.emailId, app)
    index(byThread, event.threadId, app)
  }
  for (const event of events) {
    const candidates = new Set<JobApplication>()
    for (const bucket of [byRequisition.get(event.requisitionId?.toLowerCase() ?? ''), byThread.get(event.threadId ?? ''), byCompany.get(event.company?.normalizedName ?? '')]) {
      bucket?.forEach(app => candidates.add(app))
    }
    const ranked = [...candidates].map(app => ({ app, score: scoreMatch(event, app) })).filter(item => item.score >= 0)
      .sort((a, b) => b.score - a.score || a.app.id.localeCompare(b.app.id))
    const best = ranked[0]
    const runnerUp = ranked[1]
    const isConfirmation = event.type === 'application_confirmation'
    const sameConfirmation = best && best.app.timeline.events.some(item => item.type === 'application_confirmation')
    const withinHour = best && Math.abs(new Date(event.timestamp).getTime() - new Date(best.app.timeline.events[0].timestamp).getTime()) <= 3_600_000
    const strongSignal = best && best.score >= 90
    const unambiguous = best && (!runnerUp || best.score - runnerUp.score >= 12)
    const attach = best && unambiguous && (strongSignal || (!isConfirmation && best.score >= 45) || (isConfirmation && sameConfirmation && withinHour && best.score >= 45))
    if (attach) {
      if (isConfirmation && sameConfirmation && withinHour) continue
      best.app.timeline.events.push(event)
      if (!best.app.jobTitle && event.jobTitle) best.app.jobTitle = event.jobTitle
      if (!best.app.requisitionId && event.requisitionId) best.app.requisitionId = event.requisitionId
      if (best.app.company === 'Unknown company' && event.company?.name) {
        best.app.company = event.company.name
        best.app.normalizedCompany = event.company.normalizedName
      }
      if (best.score < 70) best.app.needsReview = true
      register(best.app, event)
    } else {
      const application: JobApplication = {
        id: `application-${applications.length + 1}`, company: event.company?.name ?? 'Unknown company',
        normalizedCompany: event.company?.normalizedName ?? 'unknown company', jobTitle: event.jobTitle,
        requisitionId: event.requisitionId, submittedAt: isConfirmation ? event.timestamp : undefined,
        needsReview: !isConfirmation || (event.company?.confidence ?? 0) < .7 || Boolean(best),
        timeline: { events: [event], outcome: 'unknown' },
      }
      applications.push(application)
      register(application, event)
    }
  }
  return applications.map(refreshApplication)
}
