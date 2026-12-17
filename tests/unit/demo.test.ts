import { describe, expect, it } from 'vitest'
import { createDemoSession } from '../../src/data/demo'
import { caption } from '../../src/data/captions'

describe('fictional demo', () => {
  it('uses a derived year and labels the data as fictional', () => {
    const session = createDemoSession('genz', 2032)
    expect(session.label).toBe('2032')
    expect(session.dateRange.start).toBe('2032-01-01')
    expect(session.isDemo).toBe(true)
    expect(session.sourceApplications).toHaveLength(147)
    expect(session.stats.applications).toBe(147)
    expect(session.stats.companies).toBe(89)
    expect(session.stats.rejections).toBe(36)
    expect(session.stats.interviews).toBe(12)
    expect(session.stats.assessments).toBe(17)
    expect(session.stats.offers).toBe(1)
    expect(session.stats.acceptedOffers).toBe(1)
    expect(session.stats.noDetectedFollowup).toBe(61)
    expect(session.stats.topMonth).toEqual({ name: 'October', count: 28, daysInMonth: 31 })
    expect(session.stats.fastestRejection).toBe('6 minutes, 42 seconds')
    expect(session.stats.commonWord).toEqual({ name: 'Unfortunately', count: 31 })
    expect(session.stats.latestConfirmationTime).toBe('2:43 AM')
    expect(session.relationship).toBe('Finally Taken')
    expect(session.personality).toBe('The Comeback Kid')
    expect(session.slides).toHaveLength(22)
  })

  it('changes copy without changing the underlying statistics', () => {
    const professional = createDemoSession('professional', 2032)
    const unhinged = createDemoSession('unhinged', 2032)
    expect(professional.stats).toEqual(unhinged.stats)
    expect(caption('grind', professional.humorMode)).not.toBe(caption('grind', unhinged.humorMode))
  })
})
