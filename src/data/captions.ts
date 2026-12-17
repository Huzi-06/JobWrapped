import type { CorporateRelationshipStatus, HumorMode, StoryKind, WrappedStatistics } from '../types'

type CaptionTable = Partial<Record<StoryKind, Record<HumorMode, string>>>

const captions: CaptionTable = {
  grind: { professional: 'That is a remarkable amount of persistence.', genz: 'At this point, applying was your full-time job.', unhinged: 'LinkedIn owes you a salary and emotional compensation.' },
  universe: { professional: 'You explored a broad range of opportunities.', genz: 'Playing the field, professionally.', unhinged: 'Your résumé went on a world tour without you.' },
  ghosting: { professional: 'No follow-up was detected for these applications.', genz: 'Corporate communication has left the chat.', unhinged: 'Left on delivered by an entire industry.' },
  rejections: { professional: 'Every response marked another step in your search.', genz: 'Character development sponsored by HR.', unhinged: 'Your inbox became a rejection letter subscription service.' },
  word: { professional: 'A recurring phrase in your recruitment emails.', genz: "Corporate's greatest hit.", unhinged: 'The word that needs to pay you rent.' },
  speed: { professional: 'Your quickest detected response.', genz: 'Rejection speedrun any%.', unhinged: 'That response had somewhere else to be.' },
  crush: { professional: 'Your most frequent application destination.', genz: "It's giving one-sided relationship.", unhinged: 'At this point, you deserved a loyalty card.' },
  relationship: { professional: 'A playful summary of your recruitment journey.', genz: 'Relationship status: employed.', unhinged: 'You made it official with payroll.' },
  heartbreak: { professional: 'A process that advanced through several stages.', genz: 'You already imagined the LinkedIn announcement.', unhinged: 'You mentally decorated your desk. They chose chaos.' },
  month: { professional: 'Your most active application month.', genz: 'You woke up and chose employment.', unhinged: 'You entered the application factory and became the factory.' },
  wins: { professional: 'Your efforts opened doors.', genz: 'Proof your résumé was not just decorative.', unhinged: 'Rare recruiter Ws were spotted in the wild.' },
  twist: { professional: 'An offer was detected. Congratulations.', genz: 'The plot finally developed.', unhinged: 'HR finally decided to stop playing hard to get.' },
}

const relationshipCopy: Record<CorporateRelationshipStatus, Record<HumorMode, string>> = {
  'Finally Taken': { professional: 'A confirmed offer acceptance marked a new chapter.', genz: 'Relationship status: employed.', unhinged: 'You made it official with payroll.' },
  'Chronically Single': { professional: 'No accepted offer was detected in this history.', genz: 'Still waiting for someone to make it official.', unhinged: 'Corporate commitment remains elusive.' },
  "It's Complicated": { professional: 'Several recruitment processes were still active.', genz: 'Talking to several companies. Committed to none.', unhinged: 'Your inbox has more open tabs than your browser.' },
  'In a Situationship': { professional: 'Many applications had no detected follow-up.', genz: "They said they'd get back to you.", unhinged: 'The follow-up email is apparently on a very long vacation.' },
  'One-Sided Love': { professional: 'You applied repeatedly to one company.', genz: 'You kept showing up. They kept sending automated emails.', unhinged: 'Your loyalty card should be in the mail.' },
  'Heartbroken': { professional: 'A multistage process ended in rejection.', genz: 'You already imagined the LinkedIn announcement.', unhinged: 'You mentally decorated the desk. HR chose chaos.' },
  'Playing the Field': { professional: 'You explored many different employers.', genz: 'Keeping your corporate options open.', unhinged: 'Your résumé had a more active dating life than most.' },
  'Commitment Issues': { professional: 'Multiple offers were detected without an acceptance.', genz: "Suddenly, you're the one who needs time to think.", unhinged: 'The tables have turned, HR.' },
  'Delulu but Loyal': { professional: 'You repeatedly applied to a preferred company.', genz: 'Maybe the next application is the one.', unhinged: 'This loyalty arc needs a season finale.' },
}

export function caption(kind: StoryKind, mode: HumorMode, stats?: WrappedStatistics, relationship?: CorporateRelationshipStatus): string {
  if (kind === 'relationship' && relationship) return relationshipCopy[relationship][mode]
  if (stats) {
    if (kind === 'grind' && stats.applications === 0) return mode === 'professional' ? 'No applications were detected in this range.' : 'The application arc is still loading.'
    if (kind === 'grind' && stats.applications < 10) return mode === 'professional' ? 'Every application counts.' : 'Small batch. Main-character energy.'
    if (kind === 'grind' && stats.applications >= 300) return mode === 'professional' ? 'A significant amount of persistence.' : 'Applying became your second full-time job.'
    if (kind === 'ghosting' && stats.noDetectedFollowup === 0) return 'Every eligible application had a detected follow-up.'
    if (kind === 'rejections' && stats.rejections === 0) return 'No confirmed rejection was detected.'
    if (kind === 'crush' && stats.topCompanyOffers > 0) return mode === 'professional' ? 'That persistence led to a detected offer.' : 'Turns out the crush had a plot twist.'
    if (kind === 'wins' && stats.interviewConversionRate >= 25) return mode === 'professional' ? 'A strong interview conversion rate.' : 'Your résumé had excellent reception.'
    if (kind === 'twist' && stats.offers === 0) return mode === 'professional' ? 'Your search is still in progress.' : mode === 'genz' ? 'This was character development, not the finale.' : 'The plot is still cooking. HR can wait.'
    if (kind === 'twist' && stats.offers > 1) return mode === 'professional' ? 'Multiple offers were detected. Congratulations.' : 'Multiple offers. Now you get to pick the plot.'
  }
  return captions[kind]?.[mode] ?? ''
}
