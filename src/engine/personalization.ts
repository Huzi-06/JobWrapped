import type { Achievement, CorporateRelationshipStatus, JobHuntAura, JobHuntPersonality, WrappedStatistics } from '../types'

export function relationshipStatus(stats: WrappedStatistics): CorporateRelationshipStatus {
  if (stats.acceptedOffers > 0) return 'Finally Taken'
  if (stats.offers > 1) return 'Commitment Issues'
  if (stats.biggestHeartbreak && stats.biggestHeartbreak.stages >= 4 && stats.offers === 0) return 'Heartbroken'
  if ((stats.topCompanies[0]?.count ?? 0) >= 7 && stats.topCompanyOffers === 0) return 'One-Sided Love'
  if ((stats.topCompanies[0]?.count ?? 0) >= 5 && stats.topCompanyOffers === 0) return 'Delulu but Loyal'
  if (stats.noDetectedFollowupEligible >= 5 && stats.noDetectedFollowupRate >= 50) return 'In a Situationship'
  if (stats.ongoingProcesses >= 3) return "It's Complicated"
  if (stats.applications >= 10 && stats.companies / stats.applications >= .8) return 'Playing the Field'
  return 'Chronically Single'
}

export function personality(stats: WrappedStatistics): JobHuntPersonality {
  const topCount = stats.topCompanies[0]?.count ?? 0
  const candidates: { name: JobHuntPersonality; score: number }[] = [
    { name: 'The Comeback Kid', score: stats.offers > 0 && stats.rejectionsBeforeFirstOffer >= 15 ? 100 + stats.rejectionsBeforeFirstOffer : -1 },
    { name: 'The Chosen One', score: stats.offers > 0 && stats.applications <= 20 ? 95 : -1 },
    { name: 'The Corporate Simp', score: topCount >= 8 ? 45 + topCount : -1 },
    { name: 'The Midnight Menace', score: stats.lateNightConfirmations >= 5 ? 45 + stats.lateNightConfirmations : -1 },
    { name: 'The Sniper', score: stats.applications > 0 && stats.applications <= 30 && stats.interviewConversionRate >= 25 ? 60 + stats.interviewConversionRate : -1 },
    { name: 'The Ghost Magnet', score: stats.noDetectedFollowupEligible >= 10 && stats.noDetectedFollowupRate >= 50 ? 50 + stats.noDetectedFollowupRate : -1 },
    { name: 'The Rejection Veteran', score: stats.rejections >= 20 && stats.applicationsAfterRejection >= 5 ? 45 + stats.rejections : -1 },
    { name: 'The Mass Applier', score: stats.applications >= 100 ? 40 + Math.floor(stats.applications / 10) : -1 },
    { name: 'The Delusional Optimist', score: stats.applicationsAfterRejection >= 10 ? 45 + stats.applicationsAfterRejection / 2 : 0 },
  ]
  return candidates.reduce((winner, candidate) => candidate.score > winner.score ? candidate : winner).name
}

export function aura(stats: WrappedStatistics): JobHuntAura {
  if (stats.offers > 0 && stats.noDetectedFollowup > 0) return {
    title: 'Ghosted but Glowing', colors: ['#FF91C8', '#4169FF', '#D6FA45'], descriptors: ['Resilient', 'Ridiculous'],
  }
  if (stats.offers > 0) return {
    title: 'Quietly Winning', colors: ['#D6FA45', '#4169FF', '#FFDF37'], descriptors: ['Focused', 'Flourishing'],
  }
  if (stats.noDetectedFollowupEligible >= 5 && stats.noDetectedFollowupRate >= 50) return {
    title: 'Left on Read, Still Radiant', colors: ['#FF91C8', '#C4A0FF', '#4169FF'], descriptors: ['Patient', 'Persistent'],
  }
  if (stats.applications >= 100) return {
    title: 'Chronically Applying', colors: ['#FF784F', '#FFDF37', '#C4A0FF'], descriptors: ['Driven', 'Determined'],
  }
  return {
    title: 'Delusional & Determined', colors: ['#C4A0FF', '#4169FF', '#D6FA45'], descriptors: ['Hopeful', 'Tenacious'],
  }
}

export function loveLanguage(stats: WrappedStatistics): { title: string; detail: string } {
  if (stats.rejections > 0 && stats.rejections >= stats.interviews * 2) return {
    title: 'Words of Rejection', detail: `${stats.rejections} love letters from HR.`,
  }
  if (stats.offers > 0) return { title: 'Receiving Offers', detail: `${stats.offers} detected offer${stats.offers === 1 ? '' : 's'}.` }
  if (stats.interviews > 0) return { title: 'Quality Time', detail: `${stats.interviews} interview invitation${stats.interviews === 1 ? '' : 's'}.` }
  if (stats.noDetectedFollowup > 0) return { title: 'Being Left on Delivered', detail: `${stats.noDetectedFollowup} applications without detected follow-ups.` }
  return { title: 'Acts of Application', detail: `${stats.applications} detected application${stats.applications === 1 ? '' : 's'}.` }
}

export function toxicTrait(stats: WrappedStatistics): { title: string; detail: string } {
  const top = stats.topCompanies[0]
  if (top && top.count >= 5) return { title: 'YOU KEPT SHOWING UP.', detail: `${top.count} applications to ${top.name}. The consistency was... impressive.` }
  if (stats.weekendApplications >= 5) return { title: 'WEEKENDS WERE FOR APPLYING.', detail: `${stats.weekendApplications} application confirmations landed on weekends.` }
  if (stats.mostActiveDay && stats.mostActiveDay.count >= 3) return { title: 'ONE DAY. MANY TABS.', detail: `${stats.mostActiveDay.count} applications on ${stats.mostActiveDay.date}.` }
  return { title: 'YOU KEPT GOING.', detail: `${stats.applications} detected applications. That takes persistence.` }
}

export function achievements(stats: WrappedStatistics): Achievement[] {
  const available: Array<Achievement | false> = [
    stats.applications >= 100 && { id: 'century', title: 'Century Club', description: '100+ detected applications', icon: '✳' },
    (stats.topCompanies[0]?.count ?? 0) >= 10 && { id: 'loyalty', title: 'Corporate Loyalty', description: `${stats.topCompanies[0].count} applications to one company`, icon: '♥' },
    stats.offers > 0 && { id: 'escape', title: 'The Escape Plan', description: 'A detected offer, at last', icon: '↗' },
    stats.interviews >= 10 && { id: 'yapper', title: 'Professional Yapper', description: '10+ interview invitations', icon: '✦' },
    stats.weekendApplications >= 20 && { id: 'weekend', title: 'Weekend Warrior', description: `${stats.weekendApplications} weekend applications`, icon: '☀' },
    stats.fastestRejectionDetail !== undefined && stats.fastestRejectionDetail.durationMs <= 10 * 60_000 && { id: 'speed', title: 'Rejection Speedrunner', description: 'A confirmed rejection within 10 minutes', icon: '↯' },
    stats.noDetectedFollowup >= 100 && { id: 'ghost', title: 'Ghosted Premium', description: '100 applications without detected follow-ups', icon: '✉' },
    stats.lateNightConfirmations >= 5 && { id: 'midnight', title: 'Midnight Menace', description: `${stats.lateNightConfirmations} late-night confirmations`, icon: '☾' },
  ]
  return available.filter((item): item is Achievement => Boolean(item)).slice(0, 3)
}
