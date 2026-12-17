import { useState } from 'react'
import type { HiddenStat, JobApplication, RecruitmentEvent, RecruitmentEventType } from '../../types'
import { normalizeCompany } from '../../engine/email/extract'
import { refreshApplication } from '../../engine/email/match'

const eventTypes: { value: RecruitmentEventType; label: string }[] = [
  { value: 'application_confirmation', label: 'Application confirmation' }, { value: 'assessment_invitation', label: 'Assessment invitation' },
  { value: 'interview_invitation', label: 'Interview invitation' }, { value: 'interview_scheduling', label: 'Interview scheduling' },
  { value: 'interview_rescheduling', label: 'Interview rescheduling' }, { value: 'interview_cancellation', label: 'Interview cancellation' },
  { value: 'final_round_invitation', label: 'Final-round invitation' }, { value: 'progress_update', label: 'Progress update' },
  { value: 'rejection', label: 'Rejection' }, { value: 'offer', label: 'Offer received' },
  { value: 'offer_acceptance', label: 'Offer accepted' }, { value: 'withdrawal', label: 'Withdrawn' },
  { value: 'unknown', label: 'Unknown' }, { value: 'unrelated', label: 'Unrelated' },
]
const statChoices: { value: HiddenStat; label: string }[] = [
  { value: 'companies', label: 'Company rankings' }, { value: 'unanswered', label: 'Unanswered applications' },
  { value: 'rejections', label: 'Rejection details' }, { value: 'responseTime', label: 'Response speed' },
  { value: 'activity', label: 'Application timing' }, { value: 'interviews', label: 'Interview count' },
  { value: 'offers', label: 'Offer count' },
]

interface Props {
  applications: JobApplication[]
  onChange: (apps: JobApplication[]) => void
  onBack: () => void
  onGenerate: () => void
  examined: number
  relevant: number
  duplicates: number
  skipped: number
  rangeLabel: string
  hiddenStats: HiddenStat[]
  onHiddenStatsChange: (stats: HiddenStat[]) => void
}

export function Review({ applications, onChange, onBack, onGenerate, examined, relevant, duplicates, skipped, rangeLabel, hiddenStats, onHiddenStatsChange }: Props) {
  const [mergeTargets, setMergeTargets] = useState<Record<string, string>>({})
  const update = (id: string, change: (app: JobApplication) => JobApplication) =>
    onChange(applications.map(app => app.id === id ? refreshApplication(change(app)) : app))
  const editEvent = (appId: string, eventId: string, type: RecruitmentEventType) => {
    if (type === 'unrelated') { removeEvent(appId, eventId); return }
    update(appId, app => ({ ...app,
      timeline: { ...app.timeline, events: app.timeline.events.map(event => event.id === eventId ? { ...event, type } : event) },
    }))
  }
  const removeEvent = (appId: string, eventId: string) => onChange(applications.map(app => app.id === appId ? refreshApplication({ ...app,
    timeline: { ...app.timeline, events: app.timeline.events.filter(event => event.id !== eventId) } }) : app).filter(app => app.timeline.events.length))
  const splitEvent = (appId: string, event: RecruitmentEvent) => {
    const source = applications.find(app => app.id === appId)
    if (!source || source.timeline.events.length <= 1) return
    const next = refreshApplication({ ...source, id: `manual-${crypto.randomUUID()}`, needsReview: true,
      company: event.company?.name ?? source.company, normalizedCompany: event.company?.normalizedName ?? source.normalizedCompany,
      jobTitle: event.jobTitle ?? source.jobTitle, timeline: { events: [event], outcome: 'unknown' } })
    onChange([...applications.map(app => app.id === appId ? refreshApplication({ ...app,
      timeline: { ...app.timeline, events: app.timeline.events.filter(item => item.id !== event.id) } }) : app), next])
  }
  const merge = (sourceId: string, targetId: string) => {
    if (!targetId || sourceId === targetId) return
    const source = applications.find(app => app.id === sourceId)
    if (!source) return
    onChange(applications.filter(app => app.id !== sourceId).map(app => app.id === targetId ? refreshApplication({ ...app,
      needsReview: false, timeline: { ...app.timeline, events: [...app.timeline.events, ...source.timeline.events] } }) : app))
    setMergeTargets(current => ({ ...current, [sourceId]: '' }))
  }
  const confirmAcceptance = (id: string) => update(id, app => ({ ...app, timeline: { ...app.timeline,
    events: [...app.timeline.events, { id: `manual-accept-${id}`, emailId: `manual-accept-${id}`, type: 'offer_acceptance',
      timestamp: new Date().toISOString(), classificationConfidence: 1, extractionConfidence: 1, evidence: ['Confirmed by user in review'] }],
  } }))
  return <div className="review-screen"><header className="review-header"><button onClick={onBack}>← BACK</button><strong>✳ JOBWRAPPED.</strong><span>REVIEW / YOUR RECEIPTS</span></header>
    <main className="review-main"><div className="review-intro"><span className="section-index">BEFORE THE BIG REVEAL</span><h1>CHECK THE<br/><em>RECEIPTS.</em></h1><p>We found {applications.length} possible applications for {rangeLabel} from {examined} scanned messages. Email detection can miss applications or mistake two roles for one. Fix anything that looks off.</p><div className="review-metrics"><span>{relevant} relevant messages scanned</span><span>{duplicates} duplicates skipped</span><span>{skipped} unreadable or oversized skipped</span></div></div>
      <fieldset className="review-stat-settings"><legend>YOUR STORY, YOUR CALL</legend><p>Exclude any stat chapters you would rather leave out. The underlying counts remain available while you review; excluded counts will not appear on the summary card.</p><div>{statChoices.map(choice => <label key={choice.value}><input type="checkbox" checked={hiddenStats.includes(choice.value)} onChange={e => onHiddenStatsChange(e.target.checked ? [...hiddenStats, choice.value] : hiddenStats.filter(item => item !== choice.value))}/> {choice.label}</label>)}</div></fieldset>
      <div className="review-toolbar"><span>{applications.filter(app => app.needsReview).length} NEED A CLOSER LOOK</span><button className="button button-lime" onClick={onGenerate}>GENERATE MY WRAPPED ↗</button></div>
      {applications.length === 0 && <div className="review-empty"><h2>NO APPLICATIONS DETECTED.</h2><p>Try a different email export, or check that it contains application confirmations and recruitment responses.</p></div>}
      <div className="review-list">{applications.map((app, index) => <article className="review-card" key={app.id}><div className="review-card-head"><span>APPLICATION {String(index + 1).padStart(2, '0')}</span><span className={app.needsReview ? 'review-uncertain' : 'review-confident'}>{app.needsReview ? 'CHECK MATCH' : 'DETECTED'}</span></div>
        <div className="review-fields"><label>COMPANY<input aria-label={`Company for application ${index + 1}`} value={app.company} onChange={e => update(app.id, current => ({ ...current, company: e.target.value, normalizedCompany: normalizeCompany(e.target.value) }))}/></label><label>ROLE<input aria-label={`Role for application ${index + 1}`} value={app.jobTitle ?? ''} placeholder="Role unknown" onChange={e => update(app.id, current => ({ ...current, jobTitle: e.target.value }))}/></label></div>
        <div className="review-events">{app.timeline.events.map(event => <div className="review-event" key={event.id}>
          <time>{new Date(event.timestamp).toLocaleDateString()}</time>
          <select aria-label={`Event type for ${app.company} on ${new Date(event.timestamp).toLocaleDateString()}`} value={event.type} onChange={e => editEvent(app.id, event.id, e.target.value as RecruitmentEventType)}>{eventTypes.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
          <span className="review-confidence" title="Classifier confidence">{Math.round(event.classificationConfidence * 100)}%</span>
          <button title="Separate into a new application" aria-label="Separate event" disabled={app.timeline.events.length <= 1} onClick={() => splitEvent(app.id, event)}>SPLIT</button>
          <button title="Remove this email from results" aria-label="Remove event" onClick={() => removeEvent(app.id, event.id)}>✕</button>
          {event.evidence.length > 0 && <details className="review-evidence"><summary>WHY THIS MATCH?</summary><p>{event.evidence.join(' · ')}</p></details>}
        </div>)}</div>
        <div className="review-card-actions"><span>OUTCOME / {app.timeline.outcome.toUpperCase()}</span>{app.timeline.outcome === 'offer' && <button onClick={() => confirmAcceptance(app.id)}>CONFIRM OFFER ACCEPTED</button>}<select aria-label={`Merge application ${index + 1} into`} value={mergeTargets[app.id] ?? ''} onChange={e => setMergeTargets(current => ({ ...current, [app.id]: e.target.value }))}><option value="">MERGE INTO...</option>{applications.filter(other => other.id !== app.id).map(other => <option key={other.id} value={other.id}>{other.company} · {other.jobTitle ?? 'Unknown role'}</option>)}</select><button disabled={!mergeTargets[app.id]} onClick={() => merge(app.id, mergeTargets[app.id])}>MERGE</button><button onClick={() => onChange(applications.filter(other => other.id !== app.id))}>EXCLUDE APPLICATION</button><button onClick={() => onChange(applications.filter(other => other.normalizedCompany !== app.normalizedCompany))}>EXCLUDE COMPANY</button></div>
      </article>)}</div><div className="review-finish"><button className="button button-lime" onClick={onGenerate}>GENERATE MY WRAPPED ↗</button><p>Only corrected application events are used. Raw email bodies are discarded after processing.</p></div></main></div>
}
