import type { HumorMode, WrappedSession } from '../types'
import { calculateStatistics } from '../engine/analytics'
import { achievements, aura, loveLanguage, personality, relationshipStatus, toxicTrait } from '../engine/personalization'
import { generateSlides } from '../engine/story'
import { createDemoApplications } from './demoApplications'

export function createDemoSession(humorMode: HumorMode, year = new Date().getFullYear() - 1): WrappedSession {
  const start = `${year}-01-01`
  const end = `${year}-12-31`
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const sourceApplications = createDemoApplications(year)
  const stats = calculateStatistics(sourceApplications, {
    start, end, timezone, asOf: new Date(year + 1, 2, 31),
    waitingPeriodDays: 30, historyComplete: true,
  })
  const unlocked = achievements(stats)
  return {
    id: `fictional-demo-${year}`,
    label: `${year}`,
    isDemo: true,
    humorMode,
    dateRange: { preset: 'previous', start, end },
    timezone,
    sourceApplications,
    stats,
    relationship: relationshipStatus(stats),
    personality: personality(stats),
    aura: aura(stats),
    achievements: unlocked,
    loveLanguage: loveLanguage(stats),
    toxicTrait: toxicTrait(stats),
    slides: generateSlides(stats, unlocked),
  }
}
