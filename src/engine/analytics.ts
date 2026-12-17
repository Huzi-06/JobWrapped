import type { JobApplication, RankedCount, RecruitmentEvent, RecruitmentEventType, TimedApplication, WrappedStatistics } from '../types'

export interface AnalyticsOptions {
  start: string
  end: string
  asOf: Date
  timezone: string
  waitingPeriodDays?: number
  historyComplete?: boolean
}

const DAY = 86_400_000
const followupTypes = new Set<RecruitmentEventType>([
  'rejection', 'assessment_invitation', 'interview_invitation', 'interview_scheduling',
  'interview_rescheduling', 'interview_cancellation', 'progress_update',
  'final_round_invitation', 'offer', 'offer_acceptance', 'withdrawal',
])
const stageTypes = new Set<RecruitmentEventType>([
  'application_confirmation', 'assessment_invitation', 'interview_invitation',
  'final_round_invitation', 'rejection', 'offer', 'offer_acceptance', 'withdrawal',
])
const terminalTypes = new Set<RecruitmentEventType>(['rejection', 'offer_acceptance', 'withdrawal'])
const phrases = [
  ['unfortunately', 'Unfortunately'],
  ['regret to inform you', 'Regret to inform you'],
  ['other candidates', 'Other candidates'],
  ['not moving forward', 'Not moving forward'],
] as const

function validDate(value?: string): Date | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function parts(date: Date, timezone: string) {
  const values = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'long',
  }).formatToParts(date)
  return Object.fromEntries(values.map(part => [part.type, part.value]))
}

function dateKey(date: Date, timezone: string): string {
  const value = parts(date, timezone)
  return `${value.year}-${value.month}-${value.day}`
}

function formatTime(hour: number, minute: number): string {
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`
}

function rank(counts: Map<string, number>): RankedCount[] {
  return [...counts].map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

function add(counts: Map<string, number>, name: string) {
  counts.set(name, (counts.get(name) ?? 0) + 1)
}

function uniqueEvents(application: JobApplication): RecruitmentEvent[] {
  const seen = new Set<string>()
  return application.timeline.events
    .filter(event => {
      const key = `${event.emailId || event.id}|${event.type}|${event.timestamp}`
      if (seen.has(key)) return false
      seen.add(key)
      return Boolean(validDate(event.timestamp))
    })
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime() || a.id.localeCompare(b.id))
}

function applicationStart(application: JobApplication, events: RecruitmentEvent[]): Date | undefined {
  return validDate(application.submittedAt)
    ?? validDate(events.find(event => event.type === 'application_confirmation')?.timestamp)
    ?? validDate(events[0]?.timestamp)
}

export function formatDuration(durationMs: number): string {
  const seconds = Math.max(0, Math.round(durationMs / 1000))
  if (seconds < 60) return `${seconds} seconds`
  const minutes = Math.floor(seconds / 60)
  const remaining = seconds % 60
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}, ${remaining} seconds`
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return `${hours} hour${hours === 1 ? '' : 's'}, ${minutes % 60} minutes`
  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'}, ${hours % 24} hours`
}

export function calculateStatistics(applications: JobApplication[], options: AnalyticsOptions): WrappedStatistics {
  const { start, end, asOf, timezone } = options
  const waitingPeriodDays = Math.max(0, options.waitingPeriodDays ?? 30)
  const companyCounts = new Map<string, number>()
  const companyLabels = new Map<string, Map<string, number>>()
  const titleCounts = new Map<string, number>()
  const monthCounts = new Map<string, number>()
  const dayCounts = new Map<string, number>()
  const weekdayCounts = new Map<string, number>()
  const hourCounts = new Map<number, number>()
  const phraseCounts = new Map<string, number>()
  const seenApplications = new Set<string>()
  const rejectionTimes: TimedApplication[] = []
  const responseTimes: TimedApplication[] = []
  const rejectedDates: string[] = []
  const selected: { application: JobApplication; events: RecruitmentEvent[]; started: Date; companyKey: string; hasSubmissionBaseline: boolean }[] = []
  let rejections = 0, interviews = 0, assessments = 0, offers = 0, acceptedOffers = 0
  let noDetectedFollowup = 0, noDetectedFollowupEligible = 0, weekendApplications = 0
  let lateNightConfirmations = 0, latestLateNightMinutes = -1, ongoingProcesses = 0, followupCount = 0
  let mostStages: WrappedStatistics['mostStages'], biggestHeartbreak: WrappedStatistics['biggestHeartbreak']

  for (const application of applications) {
    if (seenApplications.has(application.id)) continue
    seenApplications.add(application.id)
    const events = uniqueEvents(application).filter(event => new Date(event.timestamp).getTime() <= asOf.getTime())
    const started = applicationStart(application, events)
    if (!started || started.getTime() > asOf.getTime()) continue
    const localDate = dateKey(started, timezone)
    if (localDate < start || localDate > end) continue
    const companyKey = (application.normalizedCompany || application.company).trim().toLowerCase()
    const hasSubmissionBaseline = Boolean(validDate(application.submittedAt) || events.some(event => event.type === 'application_confirmation'))
    selected.push({ application, events, started, companyKey, hasSubmissionBaseline })
    add(companyCounts, companyKey)
    const labels = companyLabels.get(companyKey) ?? new Map<string, number>()
    add(labels, application.company.trim())
    companyLabels.set(companyKey, labels)
    if (application.jobTitle?.trim()) add(titleCounts, application.jobTitle.trim())
    if (hasSubmissionBaseline) {
      add(monthCounts, localDate.slice(0, 7))
      add(dayCounts, localDate)
      const startParts = parts(started, timezone)
      add(weekdayCounts, startParts.weekday)
      const hour = Number(startParts.hour)
      hourCounts.set(hour, (hourCounts.get(hour) ?? 0) + 1)
      if (startParts.weekday === 'Saturday' || startParts.weekday === 'Sunday') weekendApplications++
    }

    const confirmation = events.find(event => event.type === 'application_confirmation')
    if (confirmation) {
      const value = parts(new Date(confirmation.timestamp), timezone)
      const confirmationHour = Number(value.hour)
      if (confirmationHour < 5) {
        lateNightConfirmations++
        latestLateNightMinutes = Math.max(latestLateNightMinutes, confirmationHour * 60 + Number(value.minute))
      }
    }

    const followups = events.filter(event => followupTypes.has(event.type))
    if (followups.length) followupCount++
    if (hasSubmissionBaseline && started.getTime() <= asOf.getTime() - waitingPeriodDays * DAY) {
      noDetectedFollowupEligible++
      if (!followups.length) noDetectedFollowup++
    }
    const hasRejection = events.some(event => event.type === 'rejection')
    const hasInterview = events.some(event => event.type === 'interview_invitation' || event.type === 'final_round_invitation')
    const hasAssessment = events.some(event => event.type === 'assessment_invitation')
    const hasOffer = events.some(event => event.type === 'offer')
    const hasAcceptance = events.some(event => event.type === 'offer_acceptance')
    if (hasRejection) rejections++
    if (hasInterview) interviews++
    if (hasAssessment) assessments++
    if (hasOffer) offers++
    if (hasAcceptance) acceptedOffers++
    if (followups.length && !events.some(event => terminalTypes.has(event.type))) ongoingProcesses++

    const firstResponse = hasSubmissionBaseline && followups.find(event => new Date(event.timestamp).getTime() >= started.getTime())
    if (firstResponse) responseTimes.push({ applicationId: application.id, company: application.company, durationMs: new Date(firstResponse.timestamp).getTime() - started.getTime() })
    const rejection = events.find(event => event.type === 'rejection' && new Date(event.timestamp).getTime() >= started.getTime())
    if (rejection) {
      if (hasSubmissionBaseline) rejectionTimes.push({ applicationId: application.id, company: application.company, durationMs: new Date(rejection.timestamp).getTime() - started.getTime() })
      rejectedDates.push(dateKey(new Date(rejection.timestamp), timezone))
      for (const [needle, label] of phrases) {
        if (rejection.evidence.some(item => item.toLowerCase().includes(needle))) add(phraseCounts, label)
      }
    }
    const stages = new Set(events.filter(event => stageTypes.has(event.type)).map(event => event.type)).size
    if (!mostStages || stages > mostStages.stages || (stages === mostStages.stages && application.id < mostStages.applicationId)) {
      mostStages = { applicationId: application.id, company: application.company, stages }
    }
    if (hasRejection && stages >= 3 && (!biggestHeartbreak || stages > biggestHeartbreak.stages || (stages === biggestHeartbreak.stages && application.id < biggestHeartbreak.applicationId))) {
      biggestHeartbreak = { applicationId: application.id, company: application.company, stages }
    }
  }

  const displayCompany = (key: string) => rank(companyLabels.get(key) ?? new Map())[0]?.name ?? key
  const topCompanies = [...companyCounts].map(([key, count]) => ({ name: displayCompany(key), count, key }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  const years = new Set([...monthCounts.keys()].map(key => key.slice(0, 4)))
  const applicationsByMonth = [...monthCounts].map(([key, count]) => {
    const date = new Date(`${key}-01T12:00:00Z`)
    const month = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(date)
    return { name: years.size > 1 ? `${month} ${key.slice(0, 4)}` : month, count, key }
  }).sort((a, b) => a.key.localeCompare(b.key))
  const topMonth = [...applicationsByMonth].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))[0]
  const topDay = [...dayCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  const phraseRanking = rank(phraseCounts)
  const rejectionDayCounts = new Map<string, number>()
  for (const date of rejectedDates) add(rejectionDayCounts, date)
  const pileup = [...rejectionDayCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  rejectionTimes.sort((a, b) => a.durationMs - b.durationMs || a.applicationId.localeCompare(b.applicationId))
  responseTimes.sort((a, b) => a.durationMs - b.durationMs || a.applicationId.localeCompare(b.applicationId))
  const responseSum = responseTimes.reduce((sum, item) => sum + item.durationMs, 0)
  const responseMiddle = Math.floor(responseTimes.length / 2)
  const medianResponseMs = responseTimes.length ? (responseTimes.length % 2
    ? responseTimes[responseMiddle].durationMs
    : (responseTimes[responseMiddle - 1].durationMs + responseTimes[responseMiddle].durationMs) / 2) : undefined
  const firstRejection = selected.flatMap(({ events }) => events.filter(event => event.type === 'rejection').map(event => new Date(event.timestamp).getTime()))
    .sort((a, b) => a - b)[0]
  const firstOffer = selected.flatMap(({ events }) => events.filter(event => event.type === 'offer').map(event => new Date(event.timestamp).getTime()))
    .sort((a, b) => a - b)[0]
  const rejectionsBeforeFirstOffer = firstOffer === undefined ? 0 : selected.filter(({ events }) =>
    events.some(event => event.type === 'rejection' && new Date(event.timestamp).getTime() < firstOffer)).length
  const applicationsAfterRejection = firstRejection === undefined ? 0 : selected.filter(({ started, hasSubmissionBaseline }) => hasSubmissionBaseline && started.getTime() > firstRejection).length
  const activeDays = [...dayCounts.keys()].sort()
  let longestActivityStreak = 0, streak = 0, previousDay: number | undefined
  for (const day of activeDays) {
    const currentDay = Date.parse(`${day}T00:00:00Z`) / DAY
    streak = previousDay === currentDay - 1 ? streak + 1 : 1
    longestActivityStreak = Math.max(longestActivityStreak, streak)
    previousDay = currentDay
  }
  const topCompanyKey = topCompanies[0]?.key
  const topCompanyOffers = selected.filter(({ companyKey, events }) => companyKey === topCompanyKey && events.some(event => event.type === 'offer')).length
  const formatShortDate = (key: string) => new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}T12:00:00Z`))

  return {
    applications: selected.length,
    companies: companyCounts.size,
    rejections, interviews, assessments, offers, acceptedOffers,
    noDetectedFollowup, noDetectedFollowupEligible,
    noDetectedFollowupRate: noDetectedFollowupEligible ? noDetectedFollowup / noDetectedFollowupEligible * 100 : 0,
    topCompanies: topCompanies.map(({ name, count }) => ({ name, count })),
    topTitles: rank(titleCounts),
    topMonth: topMonth && { name: topMonth.name, count: topMonth.count, daysInMonth: new Date(Number(topMonth.key.slice(0, 4)), Number(topMonth.key.slice(5, 7)), 0).getDate() },
    mostActiveDay: topDay && { date: formatShortDate(topDay[0]), count: topDay[1] },
    applicationsByMonth: applicationsByMonth.map(({ name, count }) => ({ name, count })),
    applicationsByWeekday: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(name => ({ name, count: weekdayCounts.get(name) ?? 0 })),
    applicationsByHour: Array.from({ length: 24 }, (_, hour) => ({ hour, count: hourCounts.get(hour) ?? 0 })),
    fastestRejection: rejectionTimes[0] && formatDuration(rejectionTimes[0].durationMs),
    fastestRejectionDetail: rejectionTimes[0],
    longestResponse: responseTimes.at(-1),
    averageResponseMs: responseTimes.length ? responseSum / responseTimes.length : undefined,
    medianResponseMs,
    interviewConversionRate: selected.length ? interviews / selected.length * 100 : 0,
    offerConversionRate: selected.length ? offers / selected.length * 100 : 0,
    commonWord: phraseRanking[0],
    rejectionPhrases: phraseRanking,
    latestConfirmationTime: latestLateNightMinutes >= 0 ? formatTime(Math.floor(latestLateNightMinutes / 60), latestLateNightMinutes % 60) : undefined,
    latestConfirmationHour: latestLateNightMinutes >= 0 ? Math.floor(latestLateNightMinutes / 60) : undefined,
    rejectionPileup: pileup && { date: formatShortDate(pileup[0]), count: pileup[1] },
    longestActivityStreak,
    mostStages,
    biggestHeartbreak,
    applicationsAfterRejection,
    rejectionsBeforeFirstOffer,
    weekendApplications,
    topCompanyOffers,
    lateNightConfirmations,
    ongoingProcesses,
    followupCount,
    historyComplete: options.historyComplete ?? false,
  }
}
