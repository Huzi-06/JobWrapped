import { describe, expect, it } from 'vitest'
import { calculateStatistics, formatDuration } from '../../src/engine/analytics'
import type { JobApplication, RecruitmentEvent, RecruitmentEventType } from '../../src/types'

function makeEvent(id: string, type: RecruitmentEventType, timestamp: string, evidence: string[] = [], emailId = id): RecruitmentEvent {
  return { id, emailId, type, timestamp, classificationConfidence: 1, extractionConfidence: 1, evidence }
}

function makeApplication(id: string, company: string, submittedAt: string | undefined, events: RecruitmentEvent[], normalizedCompany = company.toLowerCase()): JobApplication {
  return { id, company, normalizedCompany, jobTitle: 'Software Engineer', submittedAt, timeline: { events, outcome: 'unknown' } }
}

const options = { start: '2025-01-01', end: '2025-12-31', timezone: 'UTC', asOf: new Date('2025-02-02T00:00:00Z'), waitingPeriodDays: 30, historyComplete: true }

describe('analytics', () => {
  it('returns honest zero values and no invented response times', () => {
    const stats = calculateStatistics([], options)
    expect(stats.applications).toBe(0)
    expect(stats.noDetectedFollowupRate).toBe(0)
    expect(stats.interviewConversionRate).toBe(0)
    expect(stats.offerConversionRate).toBe(0)
    expect(stats.fastestRejection).toBeUndefined()
    expect(stats.averageResponseMs).toBeUndefined()
    expect(stats.medianResponseMs).toBeUndefined()
    expect(stats.topMonth).toBeUndefined()
  })

  it('counts outcomes per application, deduplicates events, and excludes recent ghosting candidates', () => {
    const applications = [
      makeApplication('a', 'Northstar Labs', '2025-01-01T12:00:00Z', [
        makeEvent('a-confirm', 'application_confirmation', '2025-01-01T12:01:00Z'),
        makeEvent('a-reject', 'rejection', '2025-01-03T12:00:00Z', ['Unfortunately, we cannot proceed']),
        makeEvent('a-duplicate', 'rejection', '2025-01-03T12:00:00Z', ['Unfortunately, we cannot proceed'], 'a-reject'),
      ], 'northstar'),
      makeApplication('b', 'Orbit', '2025-01-02T12:00:00Z', [makeEvent('b-confirm', 'application_confirmation', '2025-01-02T12:01:00Z')]),
      makeApplication('c', 'Daybreak', '2025-01-25T12:00:00Z', [makeEvent('c-confirm', 'application_confirmation', '2025-01-25T12:01:00Z')]),
      makeApplication('d', 'Northstar', '2025-01-03T12:00:00Z', [
        makeEvent('d-confirm', 'application_confirmation', '2025-01-03T12:01:00Z'),
        makeEvent('d-offer', 'offer', '2025-01-05T12:00:00Z'),
        makeEvent('d-accepted', 'offer_acceptance', '2025-01-06T12:00:00Z'),
      ], 'northstar'),
    ]
    const stats = calculateStatistics([...applications, applications[0]], options)
    expect(stats.applications).toBe(4)
    expect(stats.companies).toBe(3)
    expect(stats.rejections).toBe(1)
    expect(stats.offers).toBe(1)
    expect(stats.acceptedOffers).toBe(1)
    expect(stats.noDetectedFollowupEligible).toBe(2)
    expect(stats.noDetectedFollowup).toBe(1)
    expect(stats.noDetectedFollowupRate).toBe(50)
    expect(stats.topCompanies[0]).toEqual({ name: 'Northstar', count: 2 })
    expect(stats.commonWord).toEqual({ name: 'Unfortunately', count: 1 })
    expect(stats.averageResponseMs).toBe(2 * 86_400_000)
    expect(stats.medianResponseMs).toBe(2 * 86_400_000)
    expect(stats.rejectionsBeforeFirstOffer).toBe(1)
  })

  it('uses the selected timezone, activity dates, and only events known by asOf', () => {
    const applications = [
      makeApplication('dec31-la', 'Aster', '2025-01-01T02:00:00Z', [makeEvent('old-confirm', 'application_confirmation', '2025-01-01T02:01:00Z')]),
      makeApplication('jan1', 'Aster', '2025-01-01T20:00:00Z', [
        makeEvent('jan1-confirm', 'application_confirmation', '2025-01-01T20:01:00Z'),
        makeEvent('future-offer', 'offer', '2025-03-01T20:00:00Z'),
      ]),
      makeApplication('jan2', 'Orbit', '2025-01-02T20:00:00Z', [makeEvent('jan2-confirm', 'application_confirmation', '2025-01-02T20:01:00Z')]),
      makeApplication('jan3', 'Monarch', '2025-01-03T20:00:00Z', [makeEvent('jan3-confirm', 'application_confirmation', '2025-01-03T20:01:00Z')]),
    ]
    const stats = calculateStatistics(applications, { ...options, timezone: 'America/Los_Angeles', asOf: new Date('2025-01-20T00:00:00Z') })
    expect(stats.applications).toBe(3)
    expect(stats.offers).toBe(0)
    expect(stats.longestActivityStreak).toBe(3)
    expect(stats.mostActiveDay).toEqual({ date: 'January 1', count: 1 })
    expect(stats.noDetectedFollowupEligible).toBe(0)
    expect(stats.noDetectedFollowup).toBe(0)
  })

  it('calculates durations, conversion rates, and weekend activity', () => {
    const applications = [
      makeApplication('fast', 'Aster', '2025-01-04T10:00:00Z', [
        makeEvent('fast-confirm', 'application_confirmation', '2025-01-04T10:01:00Z'),
        makeEvent('fast-reject', 'rejection', '2025-01-04T10:06:42Z', ['Unfortunately']),
      ]),
      makeApplication('interview', 'Orbit', '2025-01-05T10:00:00Z', [
        makeEvent('interview-confirm', 'application_confirmation', '2025-01-05T10:01:00Z'),
        makeEvent('interview-invite', 'interview_invitation', '2025-01-06T10:00:00Z'),
      ]),
    ]
    const stats = calculateStatistics(applications, options)
    expect(stats.fastestRejection).toBe('6 minutes, 42 seconds')
    expect(stats.interviewConversionRate).toBe(50)
    expect(stats.offerConversionRate).toBe(0)
    expect(stats.weekendApplications).toBe(2)
    expect(stats.applicationsAfterRejection).toBe(1)
    expect(formatDuration(2 * 86_400_000)).toBe('2 days, 0 hours')
  })

  it('distinguishes received and accepted offers and handles missing timestamps', () => {
    const applications = [
      makeApplication('first', 'Aster', '2025-01-01T12:00:00Z', [
        makeEvent('first-offer', 'offer', '2025-01-03T12:00:00Z'),
      ]),
      makeApplication('second', 'Orbit', '2025-01-02T12:00:00Z', [
        makeEvent('second-offer', 'offer', '2025-01-04T12:00:00Z'),
        makeEvent('second-accept', 'offer_acceptance', '2025-01-05T12:00:00Z'),
      ]),
      makeApplication('no-date', 'Monarch', undefined, [makeEvent('bad-confirm', 'application_confirmation', 'invalid')]),
      makeApplication('fallback-date', 'Daybreak', undefined, [makeEvent('fallback-confirm', 'application_confirmation', '2025-01-04T12:00:00Z')]),
    ]
    const stats = calculateStatistics(applications, options)
    expect(stats.applications).toBe(3)
    expect(stats.offers).toBe(2)
    expect(stats.acceptedOffers).toBe(1)
    expect(stats.offerConversionRate).toBeCloseTo(66.6667, 3)
    expect(stats.averageResponseMs).toBe(2 * 86_400_000)
    expect(stats.medianResponseMs).toBe(2 * 86_400_000)
    expect(stats.longestResponse?.durationMs).toBe(2 * 86_400_000)
  })

  it('includes a response-only application without inventing a submission or response duration', () => {
    const stats = calculateStatistics([makeApplication('offer-only', 'Orbit', undefined, [
      makeEvent('offer', 'offer', '2025-01-07T12:00:00Z'),
    ])], options)
    expect(stats.applications).toBe(1)
    expect(stats.offers).toBe(1)
    expect(stats.noDetectedFollowupEligible).toBe(0)
    expect(stats.averageResponseMs).toBeUndefined()
    expect(stats.fastestRejection).toBeUndefined()
    expect(stats.topMonth).toBeUndefined()
  })
})
