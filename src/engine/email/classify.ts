import type { ClassificationResult, ProcessedEmail, RecruitmentEventType } from '../../types'

type Rule = { type: RecruitmentEventType; phrases: RegExp[]; subject?: RegExp[]; weight: number }
const rules: Rule[] = [
  { type: 'offer_acceptance', weight: 7, phrases: [/you(?:r| have)? accepted (?:the|our|your) (?:job |employment )?offer/i, /we have received your acceptance/i, /offer acceptance confirmed/i] },
  { type: 'offer', weight: 7, phrases: [/we are (?:pleased|delighted|excited) to offer you (?:the|a) (?:position|role|job)/i, /congratulations on your (?:job|employment) offer/i, /your (?:formal )?employment offer/i, /offer of employment/i], subject: [/(?:job|employment) offer/i] },
  { type: 'rejection', weight: 6, phrases: [/unfortunately.{0,90}(?:not|unable|won't|cannot|other candidates|moving forward)/i, /(?:will not|won't|unable to|not be) (?:be )?moving forward/i, /(?:decided|chosen) to (?:pursue|move forward with) other candidates/i, /we regret to inform you/i, /your application was not selected/i, /position has been filled/i], subject: [/application (?:status|update).*not selected/i] },
  { type: 'withdrawal', weight: 6, phrases: [/your application (?:has been|was) withdrawn/i, /you have withdrawn your application/i] },
  { type: 'interview_cancellation', weight: 7, phrases: [/interview (?:has been|was|is) cancel(?:led|ed)/i, /cancel(?:led|ed) (?:your|the) interview/i] },
  { type: 'interview_rescheduling', weight: 7, phrases: [/reschedul(?:e|ing) (?:your|the|our) interview/i, /interview (?:has been|was) rescheduled/i] },
  { type: 'final_round_invitation', weight: 6, phrases: [/final[- ]round interview/i, /invite you to (?:the|a) final (?:round|interview)/i] },
  { type: 'interview_invitation', weight: 5, phrases: [/would like to (?:schedule|invite you to) (?:an? )?interview/i, /selected for an interview/i, /invite you to interview/i, /interview invitation/i, /schedule (?:an? |your )?interview/i], subject: [/interview invitation/i] },
  { type: 'interview_scheduling', weight: 4, phrases: [/select your interview availability/i, /choose (?:a|your) time (?:for|to) interview/i, /interview availability/i] },
  { type: 'assessment_invitation', weight: 5, phrases: [/complete (?:your|the|an?) (?:online|technical|coding) assessment/i, /(?:technical|online|coding) assessment invitation/i, /coding challenge/i, /hackerrank assessment/i, /codesignal assessment/i, /complete (?:the|your) assessment/i], subject: [/(?:assessment|coding challenge) invitation/i] },
  { type: 'application_confirmation', weight: 5, phrases: [/thank you for applying/i, /we (?:have )?received your application/i, /your application has been (?:submitted|received)/i, /thank you for your interest in (?:this|the|our) (?:position|role)/i, /application (?:submission|receipt) confirm(?:ation|ed)/i], subject: [/application (?:received|submitted|confirmation)/i] },
  { type: 'progress_update', weight: 3, phrases: [/your application is (?:still )?under review/i, /update on your application/i, /next steps in (?:the|our) hiring process/i] },
  { type: 'recruiter_outreach', weight: 3, phrases: [/i (?:came across|reviewed) your (?:profile|resume|résumé)/i, /would you be interested in (?:a|the) (?:role|position|opportunity)/i] },
]
const ats = /(?:greenhouse\.io|lever\.co|myworkdayjobs\.com|ashbyhq\.com|smartrecruiters\.com|icims\.com|taleo\.net)/i
const newsletter = /(?:unsubscribe|view (?:this email|in browser)|job alerts?|weekly jobs?|recommended jobs?)/i

export function classifyEmail(email: ProcessedEmail): ClassificationResult {
  const subject = email.subject.slice(0, 400)
  const text = email.plainText.slice(0, 20_000)
  const combined = `${subject}\n${text}`
  if (newsletter.test(subject) && !/application (?:received|submitted|status|update)/i.test(subject)) return { type: 'newsletter', confidence: .95, evidence: [subject] }
  const scored = rules.map(rule => {
    const evidence = rule.phrases.map(pattern => pattern.exec(combined)?.[0]).filter((value): value is string => Boolean(value))
    const subjectEvidence = rule.subject?.map(pattern => pattern.exec(subject)?.[0]).filter((value): value is string => Boolean(value)) ?? []
    let score = evidence.length * rule.weight + subjectEvidence.length * 2
    if (score && ats.test(email.senderDomain ?? '')) score += 1
    return { type: rule.type, score, evidence: [...evidence, ...subjectEvidence].slice(0, 5) }
  }).sort((a, b) => b.score - a.score)
  const winner = scored[0]
  if (!winner || winner.score < 3) {
    if (newsletter.test(combined)) return { type: 'newsletter', confidence: .85, evidence: ['Newsletter markers'] }
    return { type: 'unknown', confidence: .25, evidence: [] }
  }
  if (winner.type === 'offer' && /(?:cannot|can't|unable to|not) offer you (?:the|a) (?:position|role|job)/i.test(combined)) {
    return { type: 'rejection', confidence: .8, evidence: ['Unable to offer position'] }
  }
  if (winner.type === 'application_confirmation' && /(?:if you|when you) apply/i.test(combined) && !/we (?:have )?received your application|thank you for applying/i.test(combined)) {
    return { type: 'unknown', confidence: .3, evidence: [] }
  }
  return { type: winner.type, confidence: Math.min(.99, .5 + winner.score / 25), evidence: winner.evidence }
}

export function isApplicationEvent(type: RecruitmentEventType): boolean {
  return !['unknown', 'unrelated', 'newsletter', 'recruiter_outreach'].includes(type)
}
