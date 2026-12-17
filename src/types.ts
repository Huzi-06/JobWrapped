export type HumorMode = 'professional' | 'genz' | 'unhinged'
export type DateRangePreset = 'current' | 'previous' | 'twelve' | 'six' | 'custom'
export type HiddenStat = 'companies' | 'unanswered' | 'rejections' | 'responseTime' | 'activity' | 'interviews' | 'offers'
export type StoryKind = 'intro' | 'grind' | 'universe' | 'ghosting' | 'rejections' | 'word' | 'speed' | 'ranking' | 'crush' | 'relationship' | 'heartbreak' | 'language' | 'trait' | 'month' | 'hours' | 'pileup' | 'wins' | 'achievements' | 'personality' | 'aura' | 'twist' | 'summary'
export type RecruitmentEventType = 'application_confirmation' | 'rejection' | 'assessment_invitation' | 'interview_invitation' | 'interview_scheduling' | 'interview_rescheduling' | 'interview_cancellation' | 'progress_update' | 'final_round_invitation' | 'offer' | 'offer_acceptance' | 'withdrawal' | 'recruiter_outreach' | 'newsletter' | 'unrelated' | 'unknown'

export interface RawEmail { id: string; threadId?: string; messageId?: string; subject: string; from: string; receivedAt: string; body: string }
export interface ProcessedEmail extends RawEmail { plainText: string; senderDomain?: string }
export interface ClassificationResult { type: RecruitmentEventType; confidence: number; evidence: string[] }
export interface ExtractedCompany { name: string; normalizedName: string; confidence: number }
export interface RecruitmentEvent { id: string; emailId: string; threadId?: string; type: RecruitmentEventType; timestamp: string; company?: ExtractedCompany; jobTitle?: string; requisitionId?: string; senderDomain?: string; classificationConfidence: number; extractionConfidence: number; evidence: string[] }
export interface ApplicationTimeline { events: RecruitmentEvent[]; outcome: 'offer' | 'accepted' | 'rejected' | 'withdrawn' | 'pending' | 'unknown' }
export interface JobApplication { id: string; company: string; normalizedCompany: string; jobTitle?: string; requisitionId?: string; submittedAt?: string; needsReview?: boolean; timeline: ApplicationTimeline }
export interface ApplicationMatchResult { applicationId?: string; confidence: number; signals: string[]; reviewRequired: boolean }
export interface RankedCount { name: string; count: number }
export interface TimedApplication { applicationId: string; company: string; durationMs: number }
export interface HeartbreakApplication { applicationId: string; company: string; stages: number }
export interface WrappedStatistics {
  applications: number
  companies: number
  rejections: number
  interviews: number
  assessments: number
  offers: number
  acceptedOffers: number
  noDetectedFollowup: number
  noDetectedFollowupEligible: number
  noDetectedFollowupRate: number
  topCompanies: RankedCount[]
  topTitles: RankedCount[]
  topMonth?: RankedCount & { daysInMonth: number }
  mostActiveDay?: { date: string; count: number }
  applicationsByMonth: RankedCount[]
  applicationsByWeekday: RankedCount[]
  applicationsByHour: { hour: number; count: number }[]
  fastestRejection?: string
  fastestRejectionDetail?: TimedApplication
  longestResponse?: TimedApplication
  averageResponseMs?: number
  medianResponseMs?: number
  interviewConversionRate: number
  offerConversionRate: number
  commonWord?: RankedCount
  rejectionPhrases: RankedCount[]
  latestConfirmationTime?: string
  latestConfirmationHour?: number
  rejectionPileup?: { date: string; count: number }
  longestActivityStreak: number
  mostStages?: { applicationId: string; company: string; stages: number }
  biggestHeartbreak?: HeartbreakApplication
  applicationsAfterRejection: number
  rejectionsBeforeFirstOffer: number
  weekendApplications: number
  topCompanyOffers: number
  lateNightConfirmations: number
  ongoingProcesses: number
  followupCount: number
  historyComplete: boolean
}
export type JobHuntPersonality = 'The Corporate Simp' | 'The Midnight Menace' | 'The Mass Applier' | 'The Ghost Magnet' | 'The Sniper' | 'The Rejection Veteran' | 'The Chosen One' | 'The Comeback Kid' | 'The Delusional Optimist'
export type CorporateRelationshipStatus = 'Chronically Single' | "It's Complicated" | 'In a Situationship' | 'One-Sided Love' | 'Heartbroken' | 'Finally Taken' | 'Playing the Field' | 'Commitment Issues' | 'Delulu but Loyal'
export interface Achievement { id: string; title: string; description: string; icon: string }
export interface JobHuntAura { title: string; colors: [string, string, string]; descriptors: [string, string] }
export interface WrappedSlide { id: string; kind: StoryKind; title: string; background: string; foreground: string; accent?: string }
export interface WrappedSession { id: string; label: string; isDemo: boolean; humorMode: HumorMode; dateRange: { preset: DateRangePreset; start: string; end: string }; timezone: string; sourceApplications: JobApplication[]; stats: WrappedStatistics; relationship: CorporateRelationshipStatus; personality: JobHuntPersonality; aura: JobHuntAura; achievements: Achievement[]; loveLanguage: { title: string; detail: string }; toxicTrait: { title: string; detail: string }; slides: WrappedSlide[]; hiddenStats?: HiddenStat[] }
export interface ProcessingProgress { stage: 'retrieving' | 'parsing' | 'classifying' | 'matching' | 'calculating' | 'generating'; completed: number; total?: number }
