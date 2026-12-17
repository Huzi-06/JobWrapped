import type { HiddenStat, HumorMode, JobApplication, StoryKind, WrappedSession } from '../types'
import type { SelectedRange } from '../utils/dateRange'
import { dateRangeLabel } from '../utils/dateRange'
import { calculateStatistics } from './analytics'
import { achievements, aura, loveLanguage, personality, relationshipStatus, toxicTrait } from './personalization'
import { generateSlides } from './story'

const hiddenChapters: Record<HiddenStat, StoryKind[]> = {
  companies: ['universe', 'ranking', 'crush', 'heartbreak', 'trait'],
  unanswered: ['ghosting'],
  rejections: ['rejections', 'word', 'pileup', 'heartbreak', 'language'],
  responseTime: ['speed'],
  activity: ['month', 'hours', 'trait'],
  interviews: ['wins'],
  offers: ['crush', 'relationship', 'wins'],
}

export function createImportedSession(applications: JobApplication[], humorMode: HumorMode, range: SelectedRange, hiddenStats: HiddenStat[] = []): WrappedSession {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const stats = calculateStatistics(applications, { ...range, asOf: new Date(), timezone, waitingPeriodDays: 30, historyComplete: false })
  const unlocked = achievements(stats)
  return {
    id: `local-import-${Date.now()}`, label: dateRangeLabel(range), isDemo: false, humorMode,
    dateRange: range, timezone, sourceApplications: applications, stats,
    relationship: relationshipStatus(stats), personality: personality(stats), aura: aura(stats),
    achievements: unlocked, loveLanguage: loveLanguage(stats), toxicTrait: toxicTrait(stats),
    slides: generateSlides(stats, unlocked).filter(slide => !hiddenStats.some(stat => hiddenChapters[stat].includes(slide.kind))),
    hiddenStats,
  }
}
