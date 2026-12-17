import type { JobApplication, RecruitmentEvent, RecruitmentEventType } from '../types'

const monthCounts = [8, 9, 11, 10, 12, 13, 11, 10, 11, 28, 12, 12]
const featuredCompanies = [
  ['Northstar Labs', 11], ['Aperture', 8], ['Monarch', 7], ['Daybreak', 6], ['Orbit', 5],
] as const
const roots = ['Aster', 'Lumen', 'Mosaic', 'Verge', 'Juniper', 'Sundial', 'Arbor', 'Pilot', 'Clover', 'Signal', 'Cobalt', 'Rivet', 'Pioneer', 'Harbor']
const suffixes = ['Labs', 'Systems', 'Health', 'Works', 'Studio', 'Data']
const titles = ['Product Designer', 'Software Engineer', 'Data Analyst', 'Product Manager', 'UX Researcher', 'Frontend Engineer', 'Operations Associate', 'Growth Strategist']

function shuffled<T>(items: T[], seed: number): T[] {
  const result = [...items]
  let state = seed >>> 0
  for (let i = result.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0
    const j = state % (i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function event(applicationId: string, type: RecruitmentEventType, when: Date, evidence: string[] = []): RecruitmentEvent {
  return {
    id: `${applicationId}-${type}`,
    emailId: `fictional-${applicationId}-${type}`,
    type, timestamp: when.toISOString(), classificationConfidence: 1, extractionConfidence: 1,
    evidence,
  }
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000)
}

export function createDemoApplications(year: number): JobApplication[] {
  const roster = featuredCompanies.flatMap(([name, count]) => Array<string>(count).fill(name))
  const otherCompanies = roots.flatMap(root => suffixes.map(suffix => `${root} ${suffix}`))
  otherCompanies.forEach((name, index) => roster.push(...Array<string>(index < 26 ? 2 : 1).fill(name)))
  const companies = shuffled(roster, year * 97 + 7)
  const rejectionIndices = Array.from({ length: 36 }, (_, index) => index * 4)
  const rejected = new Set(rejectionIndices)
  const offerIndex = Array.from({ length: 12 }, (_, offset) => 135 + offset)
    .find(index => !rejected.has(index) && companies[index] !== 'Northstar Labs')!
  const interviewIndices = new Set([...rejectionIndices.slice(5, 16), offerIndex])
  const nonRejected = companies.map((_, index) => index).filter(index => !rejected.has(index) && index !== offerIndex)
  const assessmentIndices = new Set([...rejectionIndices.slice(4, 14), ...nonRejected.slice(0, 7)])
  const noFollowupIndices = new Set(shuffled(nonRejected.filter(index => !assessmentIndices.has(index)), year + 19).slice(0, 61))
  const forcedPileup = new Set([96, 100, 104, 108])
  let applicationIndex = 0
  const applications: JobApplication[] = []

  monthCounts.forEach((count, month) => {
    for (let position = 0; position < count; position++) {
      const index = applicationIndex++
      const company = companies[index]
      const day = 1 + Math.floor(position * 26 / count)
      const hour = index === 33 ? 2 : 9 + index % 9
      const minute = index === 33 ? 42 : (index * 13) % 55
      const submitted = new Date(year, month, day, hour, minute)
      const confirmation = new Date(submitted.getTime() + 60_000)
      const id = `demo-${year}-${String(index + 1).padStart(3, '0')}`
      const events = [event(id, 'application_confirmation', confirmation, ['We received your application'])]
      if (assessmentIndices.has(index)) events.push(event(id, 'assessment_invitation', addDays(submitted, 1), ['Complete your online assessment']))
      if (interviewIndices.has(index)) events.push(event(id, 'interview_invitation', addDays(submitted, 2), ['We would like to schedule an interview']))
      if (index === offerIndex) {
        events.push(event(id, 'final_round_invitation', addDays(submitted, 6), ['Final-round interview invitation']))
        events.push(event(id, 'offer', addDays(submitted, 12), ['We are pleased to offer you the role']))
        events.push(event(id, 'offer_acceptance', addDays(submitted, 13), ['Offer accepted']))
      } else if (rejected.has(index)) {
        const rejectionOrder = rejectionIndices.indexOf(index)
        const evidence = rejectionOrder < 31
          ? ['Unfortunately, we will not be moving forward']
          : ['We decided to pursue other candidates']
        const proposedWhen = index === 4
          ? new Date(submitted.getTime() + 6 * 60_000 + 42_000)
          : forcedPileup.has(index)
            ? new Date(year, 10, 14, 9 + [...forcedPileup].indexOf(index), 0)
            : addDays(submitted, 4 + index % 9)
        const when = !forcedPileup.has(index) && proposedWhen.getMonth() === 10 && proposedWhen.getDate() === 14
          ? addDays(proposedWhen, 1) : proposedWhen
        events.push(event(id, 'rejection', when, evidence))
      } else if (!noFollowupIndices.has(index) && !assessmentIndices.has(index)) {
        events.push(event(id, 'progress_update', addDays(submitted, 3), ['Your application is under review']))
      }
      events.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
      applications.push({
        id, company, normalizedCompany: company.toLowerCase(),
        jobTitle: titles[index % titles.length], submittedAt: submitted.toISOString(),
        timeline: { events, outcome: index === offerIndex ? 'accepted' : rejected.has(index) ? 'rejected' : 'pending' },
      })
    }
  })
  return applications
}
