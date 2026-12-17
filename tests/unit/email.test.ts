import { describe, expect, it } from 'vitest'
import { parseEmail } from '../../src/engine/email/preprocess'
import { classifyEmail } from '../../src/engine/email/classify'
import { extractEvent, normalizeCompany } from '../../src/engine/email/extract'
import { matchApplications } from '../../src/engine/email/match'
import type { RecruitmentEvent, RecruitmentEventType } from '../../src/types'

function eml(subject: string, body: string, from = 'Northstar Labs <jobs@northstar.example>', extras = '') {
  return `From: ${from}\nTo: person@example.com\nDate: Tue, 7 Jan 2025 10:00:00 +0000\nSubject: ${subject}\nMessage-ID: <${subject.replace(/\W/g, '')}@example.com>\n${extras}Content-Type: text/plain; charset=utf-8\n\n${body}`
}
function event(id: string, type: RecruitmentEventType, company: string, jobTitle: string, timestamp: string, requisitionId?: string): RecruitmentEvent {
  return { id, emailId: id, type, timestamp, company: { name: company, normalizedName: normalizeCompany(company), confidence: .9 },
    jobTitle, requisitionId, senderDomain: 'jobs.example.com', classificationConfidence: .9, extractionConfidence: .9, evidence: [] }
}

describe('email preprocessing and classification', () => {
  it('decodes MIME and does not include HTML scripts or quoted history', () => {
    const raw = `From: Northstar <jobs@northstar.example>\nDate: Tue, 7 Jan 2025 10:00:00 +0000\nSubject: =?UTF-8?Q?Interview_Invitation?=\nContent-Type: multipart/alternative; boundary="part1"\n\n--part1\nContent-Type: text/html; charset=utf-8\n\n<script>alert(1)</script><p>We would like to schedule an interview.</p>\n--part1\nContent-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: quoted-printable\n\nWe would like to schedule an inter=\nview.\nOn Mon, Jan 6, 2025 wrote:\nOld message\n--part1--`
    const parsed = parseEmail(raw, 'fallback')!
    expect(parsed.subject).toBe('Interview Invitation')
    expect(parsed.plainText).toContain('We would like to schedule an interview.')
    expect(parsed.plainText).not.toContain('Old message')
    expect(parsed.plainText).not.toContain('alert(1)')
  })

  it('decodes base64 and treats HTML-only email as text', () => {
    const base64 = `From: Northstar <jobs@northstar.example>\nDate: Tue, 7 Jan 2025 10:00:00 +0000\nSubject: Application received\nContent-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: base64\n\nVGhhbmsgeW91IGZvciBhcHBseWluZy4=`
    expect(parseEmail(base64, 'b')?.plainText).toBe('Thank you for applying.')
    const html = `From: Northstar <jobs@northstar.example>\nDate: Tue, 7 Jan 2025 10:00:00 +0000\nSubject: Application received\nContent-Type: text/html; charset=utf-8\n\n<script>window.steal()</script><p>Thank you for applying.</p>`
    const parsed = parseEmail(html, 'h')!
    expect(parsed.plainText).toBe('Thank you for applying.')
    expect(classifyEmail(parsed).type).toBe('application_confirmation')
  })

  it.each([
    ['Application received', 'Thank you for applying to Northstar Labs for the Software Engineer position.', 'application_confirmation'],
    ['Your application update', 'Unfortunately, we will not be moving forward with your application.', 'rejection'],
    ['Interview invitation', 'We would like to schedule an interview for the Software Engineer role.', 'interview_invitation'],
    ['Assessment', 'Please complete your online assessment for the Software Engineer role.', 'assessment_invitation'],
    ['Employment offer', 'We are pleased to offer you the position of Software Engineer.', 'offer'],
    ['Your application', 'Your application is still under review.', 'progress_update'],
  ] as const)('classifies %s', (subject, body, expected) => {
    expect(classifyEmail(parseEmail(eml(subject, body), 'x')!).type).toBe(expected)
  })

  it('rejects offer ambiguity, newsletters, and unrelated email', () => {
    expect(classifyEmail(parseEmail(eml('Special offer', 'Save 20% on your next order.'), 'x')!).type).not.toBe('offer')
    expect(classifyEmail(parseEmail(eml('Weekly job alerts', 'Recommended jobs. Unsubscribe below.'), 'x')!).type).toBe('newsletter')
    expect(classifyEmail(parseEmail(eml('Lunch', 'Meet me at noon.'), 'x')!).type).toBe('unknown')
    expect(classifyEmail(parseEmail(eml('Update', "Unfortunately, we cannot offer you the position."), 'x')!).type).toBe('rejection')
  })

  it('extracts company, role, and requisition without merging subsidiaries', () => {
    const email = parseEmail(eml('Application for Software Engineer', 'Thank you for applying to Northstar Labs for the Software Engineer position. Requisition ID: ENG-1234'), 'x')!
    const result = extractEvent(email, classifyEmail(email))
    expect(result.company?.normalizedName).toBe('northstar labs')
    expect(result.jobTitle).toBe('Software Engineer')
    expect(result.requisitionId).toBe('ENG-1234')
    expect(normalizeCompany('Amazon.com Services LLC')).not.toBe(normalizeCompany('Amazon'))
    const received = parseEmail(eml('Application received for Software Engineer', 'Thank you for applying to Northstar Labs for the Software Engineer position.'), 'y')!
    expect(extractEvent(received, classifyEmail(received)).jobTitle).toBe('Software Engineer')
    const recruiter = parseEmail(eml('Application update', 'Unfortunately, we will not be moving forward.', 'Jane Doe <jane@acme.example>'), 'z')!
    expect(extractEvent(recruiter, classifyEmail(recruiter)).company?.name).not.toBe('Jane Doe')
  })
})

describe('application matching', () => {
  it('links confirmation, assessment, interview, and rejection by requisition', () => {
    const events = [
      event('a', 'application_confirmation', 'Northstar Labs', 'Engineer', '2025-01-01T10:00:00Z', 'ENG-1'),
      event('b', 'assessment_invitation', 'Northstar Labs', 'Engineer', '2025-01-05T10:00:00Z', 'ENG-1'),
      event('c', 'interview_invitation', 'Northstar Labs', 'Engineer', '2025-01-10T10:00:00Z', 'ENG-1'),
      event('d', 'rejection', 'Northstar Labs', 'Engineer', '2025-01-20T10:00:00Z', 'ENG-1'),
    ]
    const apps = matchApplications(events)
    expect(apps).toHaveLength(1)
    expect(apps[0].timeline.events).toHaveLength(4)
    expect(apps[0].timeline.outcome).toBe('rejected')
  })

  it('keeps separate applications for different roles and repeated confirmations', () => {
    const apps = matchApplications([
      event('a', 'application_confirmation', 'Northstar Labs', 'Engineer', '2025-01-01T10:00:00Z'),
      event('b', 'application_confirmation', 'Northstar Labs', 'Designer', '2025-01-01T11:00:00Z'),
      event('c', 'application_confirmation', 'Northstar Labs', 'Engineer', '2025-03-01T10:00:00Z'),
    ])
    expect(apps).toHaveLength(3)
  })

  it('deduplicates imported messages and repeated confirmations', () => {
    const apps = matchApplications([
      event('a', 'application_confirmation', 'Northstar Labs', 'Engineer', '2025-01-01T10:00:00Z'),
      event('a', 'application_confirmation', 'Northstar Labs', 'Engineer', '2025-01-01T10:00:00Z'),
      event('b', 'application_confirmation', 'Northstar Labs', 'Engineer', '2025-01-01T10:01:00Z'),
    ])
    expect(apps).toHaveLength(1)
    expect(apps[0].timeline.events).toHaveLength(1)
  })

  it('flags ambiguous same-company follow-ups for review', () => {
    const apps = matchApplications([
      event('a', 'application_confirmation', 'Northstar Labs', 'Engineer', '2025-01-01T10:00:00Z'),
      event('b', 'application_confirmation', 'Northstar Labs', 'Engineer', '2025-01-15T10:00:00Z'),
      event('c', 'rejection', 'Northstar Labs', 'Engineer', '2025-01-20T10:00:00Z'),
    ])
    expect(apps).toHaveLength(3)
    expect(apps[2].needsReview).toBe(true)
  })

  it('does not merge different companies that reuse a requisition ID', () => {
    const apps = matchApplications([
      event('a', 'application_confirmation', 'Northstar Labs', 'Engineer', '2025-01-01T10:00:00Z', 'REQ-1'),
      event('b', 'rejection', 'Orbit Systems', 'Engineer', '2025-01-10T10:00:00Z', 'REQ-1'),
    ])
    expect(apps).toHaveLength(2)
  })

  it('matches a thousand independent applications with their follow-ups', () => {
    const events: RecruitmentEvent[] = []
    for (let i = 0; i < 1000; i++) {
      const company = `Company ${i}`
      const req = `REQ-${i}`
      events.push(event(`confirmation-${i}`, 'application_confirmation', company, 'Engineer', '2025-01-01T10:00:00Z', req))
      events.push(event(`interview-${i}`, 'interview_invitation', company, 'Engineer', '2025-01-10T10:00:00Z', req))
    }
    const apps = matchApplications(events)
    expect(apps).toHaveLength(1000)
    expect(apps.every(app => app.timeline.events.length === 2)).toBe(true)
  })
})
