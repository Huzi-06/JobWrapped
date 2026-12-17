import type { Achievement, StoryKind, WrappedSlide, WrappedStatistics } from '../types'

const chapters: Array<{ kind: StoryKind; title: string; background: string; foreground: string; accent: string }> = [
  { kind: 'intro', title: 'The opening act', background: '#D6FA45', foreground: '#141414', accent: '#FF784F' },
  { kind: 'grind', title: 'The grind', background: '#FF91C8', foreground: '#141414', accent: '#D6FA45' },
  { kind: 'universe', title: 'Corporate universe', background: '#4169FF', foreground: '#F8F7F2', accent: '#D6FA45' },
  { kind: 'ghosting', title: 'The ghosting era', background: '#141414', foreground: '#F8F7F2', accent: '#FF91C8' },
  { kind: 'rejections', title: 'Emotional damage', background: '#FF784F', foreground: '#141414', accent: '#FFDF37' },
  { kind: 'word', title: 'Most played word', background: '#C4A0FF', foreground: '#141414', accent: '#FF91C8' },
  { kind: 'speed', title: 'Rejection speedrun', background: '#FFDF37', foreground: '#141414', accent: '#4169FF' },
  { kind: 'ranking', title: 'Top five companies', background: '#141414', foreground: '#F8F7F2', accent: '#D6FA45' },
  { kind: 'crush', title: 'Corporate crush', background: '#FF91C8', foreground: '#141414', accent: '#FF784F' },
  { kind: 'relationship', title: 'Relationship status', background: '#C4A0FF', foreground: '#141414', accent: '#FF91C8' },
  { kind: 'heartbreak', title: 'Biggest heartbreak', background: '#4169FF', foreground: '#F8F7F2', accent: '#FF91C8' },
  { kind: 'language', title: 'Love language', background: '#D6FA45', foreground: '#141414', accent: '#4169FF' },
  { kind: 'trait', title: 'Your toxic trait', background: '#FF784F', foreground: '#141414', accent: '#C4A0FF' },
  { kind: 'month', title: 'Locked-in era', background: '#FFDF37', foreground: '#141414', accent: '#FF91C8' },
  { kind: 'hours', title: 'Delulu hours', background: '#111F5B', foreground: '#F8F7F2', accent: '#C4A0FF' },
  { kind: 'pileup', title: 'Corporate jumped you', background: '#FF91C8', foreground: '#141414', accent: '#4169FF' },
  { kind: 'wins', title: 'Rare recruiter Ws', background: '#4169FF', foreground: '#F8F7F2', accent: '#FFDF37' },
  { kind: 'achievements', title: 'Achievements', background: '#141414', foreground: '#F8F7F2', accent: '#FFDF37' },
  { kind: 'personality', title: 'Job hunt personality', background: '#D6FA45', foreground: '#141414', accent: '#FF784F' },
  { kind: 'aura', title: 'Your aura', background: '#C4A0FF', foreground: '#141414', accent: '#4169FF' },
  { kind: 'twist', title: 'The plot twist', background: '#FF784F', foreground: '#141414', accent: '#D6FA45' },
  { kind: 'summary', title: 'The receipts', background: '#141414', foreground: '#F8F7F2', accent: '#D6FA45' },
]

export function generateSlides(stats: WrappedStatistics, achievements: Achievement[]): WrappedSlide[] {
  const include: Record<StoryKind, boolean> = {
    intro: true,
    grind: true,
    universe: stats.companies > 0,
    ghosting: stats.noDetectedFollowupEligible > 0 && stats.noDetectedFollowup > 0,
    rejections: stats.rejections > 0,
    word: (stats.commonWord?.count ?? 0) >= 2,
    speed: Boolean(stats.fastestRejection),
    ranking: stats.topCompanies.length >= 5,
    crush: (stats.topCompanies[0]?.count ?? 0) >= 3,
    relationship: stats.applications > 0,
    heartbreak: Boolean(stats.biggestHeartbreak),
    language: stats.applications > 0,
    trait: stats.applications > 0,
    month: (stats.topMonth?.count ?? 0) >= 2,
    hours: Boolean(stats.latestConfirmationTime),
    pileup: (stats.rejectionPileup?.count ?? 0) >= 2,
    wins: stats.interviews + stats.assessments + stats.offers > 0,
    achievements: achievements.length > 0,
    personality: stats.applications > 0,
    aura: stats.applications > 0,
    twist: true,
    summary: true,
  }
  return chapters.filter(chapter => include[chapter.kind]).map(chapter => ({ id: chapter.kind, ...chapter }))
}
