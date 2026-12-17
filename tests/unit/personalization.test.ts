import { describe, expect, it } from 'vitest'
import { createDemoSession } from '../../src/data/demo'
import { calculateStatistics } from '../../src/engine/analytics'
import { achievements, aura, personality, relationshipStatus } from '../../src/engine/personalization'
import { generateSlides } from '../../src/engine/story'
import { caption } from '../../src/data/captions'
import type { JobApplication } from '../../src/types'

describe('personalization', () => {
  it('derives the demo story from events and keeps humor changes cosmetic', () => {
    const professional = createDemoSession('professional', 2032)
    const unhinged = createDemoSession('unhinged', 2032)
    expect(professional.stats).toEqual(unhinged.stats)
    expect(professional.slides).toEqual(unhinged.slides)
    expect(professional.achievements.map(item => item.id)).toEqual(['century', 'loyalty', 'escape'])
    expect(professional.stats.topCompanies.slice(0, 5).map(item => item.count)).toEqual([11, 8, 7, 6, 5])
    expect(professional.stats.rejectionPileup).toEqual({ date: 'November 14', count: 4 })
    expect(professional.stats.biggestHeartbreak?.stages).toBeGreaterThanOrEqual(3)
    expect(caption('grind', 'professional', professional.stats)).not.toBe(caption('grind', 'unhinged', unhinged.stats))
  })

  it('skips unsupported story chapters for sparse histories', () => {
    const application: JobApplication = {
      id: 'one', company: 'Orbit', normalizedCompany: 'orbit', submittedAt: '2025-01-01T12:00:00Z',
      timeline: { outcome: 'pending', events: [] },
    }
    const stats = calculateStatistics([application], { start: '2025-01-01', end: '2025-12-31', asOf: new Date('2025-01-10T00:00:00Z'), timezone: 'UTC', waitingPeriodDays: 30 })
    const unlocked = achievements(stats)
    const slides = generateSlides(stats, unlocked).map(slide => slide.kind)
    expect(slides).toContain('grind')
    expect(slides).toContain('summary')
    expect(slides).not.toContain('ghosting')
    expect(slides).not.toContain('rejections')
    expect(slides).not.toContain('speed')
    expect(slides).not.toContain('ranking')
    expect(slides).not.toContain('wins')
    expect(slides).not.toContain('achievements')
    expect(relationshipStatus(stats)).toBe('Chronically Single')
    expect(personality(stats)).toBe('The Delusional Optimist')
    expect(aura(stats).title).toBe('Delusional & Determined')
    expect(caption('twist', 'genz', stats)).toBe('This was character development, not the finale.')
  })

  it('selects labels deterministically from the same statistics', () => {
    const stats = createDemoSession('genz', 2032).stats
    expect(personality(stats)).toBe(personality(stats))
    expect(relationshipStatus(stats)).toBe('Finally Taken')
    expect(aura(stats).title).toBe('Ghosted but Glowing')
  })
})
