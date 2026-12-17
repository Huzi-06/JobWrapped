import type { ClassificationResult, ProcessedEmail, RecruitmentEvent } from '../../types'

const generic = /^(?:no.?reply|jobs?|careers?|recruit(?:ment|ing|er)?|talent|hiring|team|notifications?|apply|application|greenhouse|lever|workday|ashby|smartrecruiters|icims)$/i
const ats = /(?:greenhouse\.io|lever\.co|myworkdayjobs\.com|ashbyhq\.com|smartrecruiters\.com|icims\.com|taleo\.net)$/i

export function normalizeCompany(value: string): string {
  return value.normalize('NFKC').replace(/[®™]/g, '').replace(/\s*,?\s*(?:inc\.?|llc|ltd\.?|corp\.?|corporation)$/i, '')
    .replace(/\s+/g, ' ').trim().toLowerCase()
}

function clean(value: string): string {
  return value.replace(/^[\s"'\-–:]+|[\s"'.,;:!?-]+$/g, '').replace(/\s+/g, ' ').trim().slice(0, 100)
}

function companyOf(email: ProcessedEmail): { name: string; confidence: number } {
  const display = clean(email.from.replace(/<[^>]+>/g, '').replace(/\b(?:Recruiting|Careers|Talent Acquisition|Hiring Team|Jobs)\b/gi, ''))
  const text = `${email.subject}\n${email.plainText.slice(0, 2000)}`
  const patterns = [/(?:thank you for applying to|your application (?:to|at)|interview with|offer from)\s+([A-Z][\w&.' -]{1,70})/i, /\bat\s+([A-Z][\w&.' -]{1,60})\s+(?:for|has|team|is)/i]
  for (const pattern of patterns) {
    const candidate = clean(pattern.exec(text)?.[1] ?? '').replace(/\s+(?:for|and|has|team).*$/i, '')
    if (candidate && !generic.test(candidate)) return { name: candidate, confidence: .68 }
  }
  const personLike = /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(display) && !/(?:Labs|Systems|Group|Bank|Studio|Media|Health|Works|Tech)$/i.test(display)
  if (display && !generic.test(display) && !/@/.test(display) && display.length >= 2 && !personLike) return { name: display, confidence: .8 }
  const domain = email.senderDomain ?? ''
  if (domain && !ats.test(domain) && !/(?:gmail|yahoo|outlook|hotmail)\.com$/i.test(domain)) {
    const label = domain.split('.').at(-2) ?? ''
    if (label && !generic.test(label)) return { name: label[0].toUpperCase() + label.slice(1), confidence: .5 }
  }
  return { name: 'Unknown company', confidence: .2 }
}

function titleOf(email: ProcessedEmail): string | undefined {
  const text = `${email.subject}\n${email.plainText.slice(0, 3000)}`
  const patterns = [/(?:for the|for a|position of|role of)\s+([A-Z][\w /&+.-]{2,70}?)\s+(?:position|role|at\b|with\b|[.\n,])/i, /^application (?:received|submitted|confirmation) for\s+(.+)$/im, /^interview invitation for\s+(.+)$/im, /(?:application|applying|interview|assessment|offer)\s+(?:for|to)\s+(?:the\s+)?([A-Z][\w /&+.-]{2,70}?)(?:\s+(?:position|role|at|with)\b|[\n:|,])/i, /(?:position|role)\s+(?:of|for|:)?\s*([A-Z][\w /&+.-]{2,70}?)(?:[\n:|,]|\s+at\b)/i, /^([A-Z][\w /&+.-]{2,70}?)\s+(?:at|application|interview)\b/im]
  for (const pattern of patterns) {
    const value = clean(pattern.exec(text)?.[1] ?? '')
    if (value && !/^(?:your|the|our|this|job|application|interview)$/i.test(value)) return value
  }
  return undefined
}

export function extractEvent(email: ProcessedEmail, classification: ClassificationResult): RecruitmentEvent {
  const company = companyOf(email)
  const requisitionId = /(?:requisition|req(?:uisition)?\.?\s*id|job\s*id)\s*[:#-]?\s*([A-Z0-9][A-Z0-9_-]{3,30})/i.exec(`${email.subject}\n${email.plainText.slice(0, 3000)}`)?.[1]
  return {
    id: email.id, emailId: email.id, threadId: email.threadId, type: classification.type,
    timestamp: email.receivedAt, company: { name: company.name, normalizedName: normalizeCompany(company.name), confidence: company.confidence },
    jobTitle: titleOf(email), requisitionId, senderDomain: email.senderDomain,
    classificationConfidence: classification.confidence, extractionConfidence: company.confidence,
    evidence: classification.evidence,
  }
}
