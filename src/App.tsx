import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { toPng } from 'html-to-image'
import { caption } from './data/captions'
import { createDemoSession } from './data/demo'
import { createImportedSession } from './engine/session'
import { Review } from './components/review/Review'
import { applicationsInRange, dateRange, dateRangeLabel } from './utils/dateRange'
import type { DateRangePreset, HiddenStat, HumorMode, JobApplication, WrappedSession, WrappedSlide } from './types'

type Screen = 'landing' | 'setup' | 'processing' | 'review' | 'story'
type ExportFormat = 'story' | 'square' | 'landscape'
const formats: Record<ExportFormat, { label: string; width: number; height: number; scale: number }> = {
  story: { label: 'Story · 1080 × 1920', width: 360, height: 640, scale: 3 },
  square: { label: 'Post · 1080 × 1080', width: 360, height: 360, scale: 3 },
  landscape: { label: 'Landscape · 1200 × 630', width: 600, height: 315, scale: 2 },
}

function Arrow({ direction = 'right' }: { direction?: 'right' | 'left' }) {
  return <span aria-hidden="true" className={direction === 'left' ? 'flip' : ''}>↗</span>
}

function Brand({ light = false }: { light?: boolean }) {
  return <span className={`brand ${light ? 'brand-light' : ''}`}><span className="brand-mark">✳</span> JOBWRAPPED<span className="brand-dot">.</span></span>
}

function OrbitalArt({ small = false }: { small?: boolean }) {
  return <div className={`orbital-art ${small ? 'orbital-small' : ''}`} aria-hidden="true">
    <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
    <div className="orbit-core">♥<span>↗</span></div>
    <span className="orbit-label orbit-label-one">THANK YOU FOR APPLYING</span>
    <span className="orbit-label orbit-label-two">WE REGRET TO INFORM YOU</span>
    <span className="orbit-star">✳</span>
  </div>
}

function Landing({ onStart, onDemo }: { onStart: () => void; onDemo: () => void }) {
  return <div className="landing">
    <header className="site-header wrap"><Brand /><nav aria-label="Main navigation"><a href="#how">HOW IT WORKS</a><a href="#privacy">PRIVACY</a><button onClick={onDemo}>TRY A DEMO <Arrow /></button></nav></header>
    <main>
      <section className="hero wrap">
        <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> THE RECAP YOUR INBOX OWES YOU</div>
          <h1><span>You applied.</span><span>They ghosted.</span><span>Let's unpack that.</span></h1>
          <p>Your entire job hunt. One painfully relatable recap.</p>
          <div className="hero-actions"><button className="button button-lime" onClick={onStart}>REVEAL MY WRAPPED <Arrow /></button><button className="button button-outline" onClick={onDemo}>TRY A DEMO <span>↗</span></button></div>
          <p className="privacy-note"><span>✳</span> Your inbox stays yours. Everything is processed on your device.</p>
        </div>
        <div className="hero-visual"><OrbitalArt /><div className="visual-sticker">YOUR YEAR IN<br/>CORPORATE<br/>EMOTIONAL DAMAGE <span>✳</span></div><span className="hero-side-label">SWIPE THROUGH YOUR EMPLOYMENT ARC ✳</span></div>
      </section>
      <div className="ticker" aria-hidden="true"><div>APPLICATIONS ✳ GHOSTS ✳ PLOT TWISTS ✳ APPLICATIONS ✳ GHOSTS ✳ PLOT TWISTS ✳ </div></div>
      <section className="preview-section" id="preview"><div className="wrap"><div className="section-heading"><span className="section-index">01 / THE REVEAL</span><h2>THE RECEIPTS<br/><em>LOOK GOOD.</em></h2><p>Every application has a story. Yours deserves an absurdly good one.</p></div><div className="preview-grid">
        <div className="preview-card preview-pink"><span>01 / THE GRIND</span><strong>147<span>applications.</span></strong><div className="preview-squiggle">↗↗↗</div><p>Applying became a personality trait.</p></div>
        <div className="preview-card preview-blue"><span>02 / YOUR STATUS</span><div className="preview-heart">♥</div><strong>FINALLY<br/>TAKEN.</strong><p>Relationship status: employed.</p></div>
        <div className="preview-card preview-lime"><span>03 / YOUR AURA</span><div className="preview-aura"><i /><i /><i /></div><strong>GHOSTED<br/>BUT GLOWING.</strong><p>The plot finally developed.</p></div>
      </div></div></section>
      <section className="how-section wrap" id="how"><div><span className="section-index">02 / HOW IT WORKS</span><h2>FROM INBOX<br/>TO <em>ICONIC.</em></h2></div><div className="steps"><div><b>01</b><h3>BRING YOUR HISTORY</h3><p>Import recruitment emails locally, or start with our fictional demo.</p></div><div><b>02</b><h3>WE CONNECT THE DOTS</h3><p>JobWrapped turns recruitment events into a timeline and stats.</p></div><div><b>03</b><h3>RELIVE THE PLOT</h3><p>Watch your story, find your corporate status, and share your favorite slides.</p></div></div></section>
      <section className="status-section"><div className="wrap status-inner"><span className="section-index">03 / THE CORPORATE DATING POOL</span><h2>WHAT'S YOUR<br/><em>STATUS?</em></h2><div className="status-pills"><span>CHRONICALLY SINGLE ↗</span><span>IN A SITUATIONSHIP ♥</span><span>PLAYING THE FIELD ✳</span><span>FINALLY TAKEN ↗</span></div><p>It's just a joke about recruiting. We don't know your love life.</p></div></section>
      <section className="privacy-section wrap" id="privacy"><div className="privacy-symbol">✳</div><div><span className="section-index">04 / THE IMPORTANT PART</span><h2>YOUR INBOX.<br/><em>YOUR BUSINESS.</em></h2><p>Imported EML and MBOX files are read in your browser. Raw messages are discarded after analysis, and corrections remain in memory for this session. The demo uses fictional data and needs no account.</p><button className="text-button" onClick={onDemo}>SEE THE DEMO <Arrow /></button></div></section>
      <section className="faq-section wrap"><span className="section-index">05 / GOOD QUESTIONS</span><h2>FAQ<span>✳</span></h2><details><summary>Do I need to connect my email?</summary><p>No. Import EML or MBOX files locally, or use the fictional demo. Gmail connection is a later phase.</p></details><details><summary>Is the demo based on a real person?</summary><p>No. Every demo company and statistic is fictional.</p></details><details><summary>Can I share my Wrapped?</summary><p>Yes. Export story, square, or landscape graphics. You can hide company names and statistics before sharing.</p></details></section>
    </main>
    <footer className="site-footer"><div className="wrap"><Brand light /><p>YOUR APPLICATIONS. YOUR HEARTBREAKS. YOUR EMPLOYMENT ARC.</p><div><a href="mailto:hello@jobwrapped.app">CONTACT</a><a href="/privacy.html">PRIVACY POLICY</a><span>© {new Date().getFullYear()} JOBWRAPPED</span></div></div></footer>
  </div>
}

function Setup({ onBack, onBegin, onImport, error }: { onBack: () => void; onBegin: (mode: HumorMode) => void; onImport: (files: File[], mode: HumorMode, range: ReturnType<typeof dateRange>) => void; error: string }) {
  const [mode, setMode] = useState<HumorMode>('genz')
  const [source, setSource] = useState<'demo' | 'import'>('demo')
  const [preset, setPreset] = useState<DateRangePreset>('previous')
  const [custom, setCustom] = useState({ start: `${new Date().getFullYear()}-01-01`, end: new Date().toISOString().slice(0, 10) })
  const [files, setFiles] = useState<File[]>([])
  const range = dateRange(preset, new Date(), custom)
  return <div className="setup-screen"><header className="setup-header"><button onClick={onBack} aria-label="Back to home">← BACK</button><Brand light /><span>01 / 02</span></header><main className="setup-main"><div className="setup-intro"><span className="section-index">YOUR STORY STARTS HERE</span><h1>SET THE<br/><em>MOOD.</em></h1><p>Bring your recruitment history or explore a fictional one. Pick your preferred level of corporate roasting.</p></div><div className="setup-panel">
    <div className="setup-field"><span>01 / SOURCE</span><button className={`source-choice source-button ${source === 'demo' ? 'active' : ''}`} onClick={() => setSource('demo')} aria-pressed={source === 'demo'}><span className="source-icon">✳</span><span><strong>FICTIONAL DEMO</strong><small>A complete story, zero inbox access</small></span><span className="selected-dot">{source === 'demo' ? '✓' : ''}</span></button><button className={`source-choice source-button ${source === 'import' ? 'active' : ''}`} onClick={() => setSource('import')} aria-pressed={source === 'import'}><span className="source-icon">↗</span><span><strong>IMPORT EMAILS</strong><small>EML or MBOX files · processed here</small></span><span className="selected-dot">{source === 'import' ? '✓' : ''}</span></button></div>
    {source === 'import' && <div className="setup-field import-fields"><span>02 / YOUR EMAIL FILES</span><label className="file-picker">CHOOSE .EML OR .MBOX FILES<input type="file" accept=".eml,.mbox,message/rfc822" multiple onChange={e => setFiles(Array.from(e.target.files ?? []))}/></label><small>{files.length ? `${files.length} file${files.length === 1 ? '' : 's'} selected` : 'Export an MBOX from Google Takeout → Mail, or save individual emails as EML files. Nothing is uploaded.'}</small><label>DATE RANGE<select aria-label="Date range" value={preset} onChange={e => setPreset(e.target.value as DateRangePreset)}><option value="previous">Previous calendar year</option><option value="current">Current calendar year</option><option value="twelve">Last 12 months</option><option value="six">Last six months</option><option value="custom">Custom range</option></select></label>{preset === 'custom' && <div className="date-inputs"><label>FROM<input type="date" value={custom.start} onChange={e => setCustom(current => ({ ...current, start: e.target.value }))}/></label><label>TO<input type="date" value={custom.end} onChange={e => setCustom(current => ({ ...current, end: e.target.value }))}/></label></div>}</div>}
    <div className="setup-field"><span>{source === 'import' ? '03' : '02'} / HUMOR LEVEL</span><div className="mode-list">{(['professional','genz','unhinged'] as const).map(item => <button key={item} className={mode === item ? 'active' : ''} onClick={() => setMode(item)} aria-pressed={mode === item}><span className="radio"/><strong>{item === 'genz' ? 'GEN Z' : item.toUpperCase()}</strong><small>{item === 'professional' ? 'Ready for LinkedIn' : item === 'genz' ? 'Playfully unwell' : 'HR could never'}</small></button>)}</div></div>
    {error && <p role="alert" className="setup-error">{error}</p>}
    <button className="button button-lime setup-submit" onClick={() => source === 'demo' ? onBegin(mode) : onImport(files, mode, range)}>{source === 'demo' ? 'START THE DEMO' : 'ANALYZE MY EMAILS'} <Arrow /></button><p className="demo-disclaimer">✳ {source === 'demo' ? 'Fictional data. Real entertainment.' : 'Local processing. No email account connection.'}</p>
  </div></main><div className="setup-deco" aria-hidden="true">♥</div></div>
}

function NumberPop({ value }: { value: number }) {
  const reduced = useReducedMotion()
  const [count, setCount] = useState(reduced ? value : 0)
  useEffect(() => {
    if (reduced) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => { const t = Math.min(1, (now - start) / 1050); setCount(Math.round(value * (1 - Math.pow(1 - t, 3)))); if (t < 1) frame = requestAnimationFrame(tick) }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, reduced])
  return <span className="count-pop" role="text" aria-label={value.toLocaleString()}><span aria-hidden="true">{count.toLocaleString()}</span></span>
}

function SlideContent({ session, slide, hideCompanies = false, hideStats = false }: { session: WrappedSession; slide: WrappedSlide; hideCompanies?: boolean; hideStats?: boolean }) {
  const s = session.stats
  const mode = session.humorMode
  const hidden = (stat: HiddenStat) => session.hiddenStats?.includes(stat) ?? false
  const ordinal = String(session.slides.findIndex(item => item.id === slide.id) + 1).padStart(2, '0')
  const company = hideCompanies ? 'A certain company' : s.topCompanies[0]?.name ?? 'Your top company'
  const stat = (value: number | string) => hideStats ? '✳' : value
  const count = (value: number) => hideStats ? '✳' : <NumberPop value={value} />
  const languageWords = session.loveLanguage.title.toUpperCase().split(' ')
  const languageLastWord = languageWords.pop() ?? ''
  const languageFirstLine = languageWords.join(' ')
  const winCount = s.interviews || s.assessments || s.offers
  const winLabel = s.interviews ? 'INTERVIEW' : s.assessments ? 'ASSESSMENT' : s.offers === 1 ? 'OFFER' : 'OFFERS'
  switch (slide.kind) {
    case 'intro': return <div className="slide-layout intro-layout"><div className="slide-kicker">JOBWRAPPED PRESENTS / {session.label}</div><div className="intro-wheel" aria-hidden="true"><span>✳</span><span>{session.label}</span></div><h1>WHAT A YEAR<br/>TO BE LOOKING<br/><em>FOR A JOB.</em></h1><p>Your employment arc starts now. ↗</p></div>
    case 'grind': return <div className="slide-layout grind-layout"><div className="slide-kicker">{ordinal} / THE GRIND</div><div className="grind-stripes" aria-hidden="true">APPLY APPLY APPLY APPLY</div><div className="grind-main"><div className="giant-number">{count(s.applications)}</div><h1>APPLICATIONS<span>.</span></h1><p>{caption('grind', mode, s)}</p></div><span className="slide-footnote">{session.isDemo ? 'DETECTED APPLICATIONS IN THE FICTIONAL DEMO' : 'DETECTED APPLICATIONS IN THIS DATE RANGE'}</span></div>
    case 'universe': return <div className="slide-layout universe-layout"><div className="slide-kicker">{ordinal} / YOUR CORPORATE UNIVERSE</div><div className="universe-orbit" aria-hidden="true"><div className="universe-ring"/><div className="universe-ring second"/>{s.topCompanies.slice(0, 3).map(item => <span key={item.name}>{hideCompanies ? 'COMPANY' : item.name.toUpperCase()}</span>)}</div><h1>{count(s.companies)}<small>COMPANIES.</small></h1><p>{caption('universe', mode, s)}</p></div>
    case 'ghosting': return <div className="slide-layout ghost-layout"><div className="slide-kicker">{ordinal} / THE GHOSTING ERA</div><div className="ghost-mails" aria-hidden="true"><span>✉</span><span>✉</span><span>✉</span><span>✉</span></div><div><h1>{hideStats ? '✳' : `${Math.round(s.noDetectedFollowupRate)}%`}</h1><h2>LEFT ON<br/><em>DELIVERED.</em></h2><p>{caption('ghosting', mode, s)}</p><small>ELIGIBLE APPLICATIONS WITHOUT DETECTED FOLLOW-UPS, NOT CONFIRMED REJECTIONS</small></div></div>
    case 'rejections': return <div className="slide-layout rejection-layout"><div className="slide-kicker">{ordinal} / EMOTIONAL DAMAGE</div><div className="rejection-repeat" aria-hidden="true">{Array(3).fill(s.commonWord?.name.toUpperCase() ?? 'REJECTION').join(' ')}</div><div className="rejection-center"><span className="burst">✳</span><h1>{count(s.rejections)}</h1><h2>CONFIRMED<br/>REJECTIONS.</h2><p>{caption('rejections', mode, s)}</p></div></div>
    case 'word': return <div className="slide-layout word-layout"><div className="slide-kicker">{ordinal} / YOUR MOST PLAYED WORD</div><div className="word-background" aria-hidden="true">{Array.from({ length: 3 }, (_, i) => <span key={i}>{s.commonWord?.name.toUpperCase()}<br/></span>)}</div><h1>{s.commonWord?.name.toUpperCase()}<span>.</span></h1><div className="word-bottom"><p>You encountered it <strong>{stat(s.commonWord?.count ?? 0)} times.</strong></p><p>{caption('word', mode, s)}</p></div></div>
    case 'speed': return <div className="slide-layout speed-layout"><div className="slide-kicker">{ordinal} / REJECTION SPEEDRUN</div><div className="speed-lines" aria-hidden="true"><i/><i/><i/><i/><i/></div><span className="speed-symbol" aria-hidden="true">⏱</span><h1>{stat(s.fastestRejection ?? '—')}</h1><h2>YOUR FASTEST CONFIRMED REJECTION.</h2><p>{caption('speed', mode)}</p></div>
    case 'ranking': return <div className="slide-layout ranking-layout"><div className="slide-kicker">{ordinal} / YOUR TOP CORPORATE OBSESSIONS</div><h1>THE TOP<br/><em>FIVE.</em></h1><ol>{s.topCompanies.slice(0, 5).map((item, i) => <li key={item.name}><span>0{i + 1}</span><strong>{hideCompanies ? `Company ${i+1}` : item.name}</strong><b>{stat(item.count)}</b></li>)}</ol></div>
    case 'crush': return <div className="slide-layout crush-layout"><div className="slide-kicker">{ordinal} / YOUR CORPORATE CRUSH</div><div className="crush-hearts" aria-hidden="true">♥ ♥ ♥</div><h1>{company.toUpperCase()}<span>.</span></h1><div className="crush-bottom"><strong>{stat(s.topCompanies[0]?.count ?? 0)} APPLICATIONS.<br/>{stat(s.topCompanyOffers)} DETECTED OFFER{s.topCompanyOffers === 1 ? '' : 'S'}.</strong><p>{caption('crush', mode, s)}</p></div></div>
    case 'relationship': return <div className="slide-layout relationship-layout"><div className="slide-kicker">{ordinal} / CORPORATE RELATIONSHIP STATUS</div><div className="relationship-heart" aria-hidden="true">♥</div><span className="relationship-label">THE CORPORATE VERDICT...</span><h1>{session.relationship.toUpperCase()}<span>.</span></h1><p>{caption('relationship', mode, s, session.relationship)}</p><small>THIS IS A JOKE ABOUT RECRUITING, NOT YOUR PERSONAL LIFE.</small></div>
    case 'heartbreak': return <div className="slide-layout heartbreak-layout"><div className="slide-kicker">{ordinal} / YOUR BIGGEST HEARTBREAK</div><div className="broken-heart" aria-hidden="true"><span>♥</span><i>╱</i></div><h1>{hideCompanies ? 'A CERTAIN COMPANY' : s.biggestHeartbreak?.company.toUpperCase()}<span>.</span></h1><h2>{stat(s.biggestHeartbreak?.stages ?? 0)} STAGES.<br/>ONE REJECTION.</h2><p>{caption('heartbreak', mode, s)}</p></div>
    case 'language': return <div className="slide-layout language-layout"><div className="slide-kicker">{ordinal} / YOUR CORPORATE LOVE LANGUAGE</div><span className="language-quote" aria-hidden="true">“</span><h1>{languageFirstLine}<br/><em>{languageLastWord}.</em></h1><p>{hideStats ? 'A pattern in the detected events.' : session.loveLanguage.detail}</p><div className="language-stamp"><span>LOVE<br/>LANGUAGE<br/>NO. 01</span></div></div>
    case 'trait': return <div className="slide-layout trait-layout"><div className="slide-kicker">{ordinal} / YOUR TOXIC TRAIT</div><div className="trait-arrow" aria-hidden="true">↗</div><h1>{session.toxicTrait.title}</h1><p>{hideStats || hideCompanies ? 'A measurable pattern in this job hunt.' : session.toxicTrait.detail}</p><small>BASED ON DETECTED APPLICATIONS</small></div>
    case 'month': return <div className="slide-layout month-layout"><div className="slide-kicker">{ordinal} / YOUR LOCKED-IN ERA</div><div className="calendar-grid" aria-hidden="true">{Array.from({length: s.topMonth?.daysInMonth ?? 0}, (_,i) => <span key={i} className={i % 5 === 1 || i % 7 === 0 ? 'marked' : ''}>✳</span>)}</div><h1>{s.topMonth?.name.toUpperCase()}<span>.</span></h1><h2>{stat(s.topMonth?.count ?? 0)} APPLICATIONS.</h2><p>{caption('month', mode, s)}</p></div>
    case 'hours': return <div className="slide-layout hours-layout"><div className="slide-kicker">{ordinal} / THE DELULU HOURS</div><div className="night-sky" aria-hidden="true">✳ · ✦ · ✳ · ✦<span>☾</span>✦ · ✳ · ✦ · ✳</div><h1>{stat(s.latestConfirmationTime ?? '—')}</h1><h2>YOUR LATEST APPLICATION CONFIRMATION EMAIL.</h2><p>Sleep is temporary. Employment is forever. Allegedly.</p><small>EMAIL TIMESTAMP IN YOUR LOCAL TIMEZONE; SUBMISSION TIME MAY DIFFER.</small></div>
    case 'pileup': return <div className="slide-layout pileup-layout"><div className="slide-kicker">{ordinal} / CORPORATE JUMPED YOU</div><div className="pileup-number">{stat(s.rejectionPileup?.count ?? 0)}<span aria-hidden="true">✳</span></div><h1>REJECTIONS.<br/>ONE DAY.</h1><p>{s.rejectionPileup?.date}. Corporate jumped you.</p></div>
    case 'wins': return <div className="slide-layout wins-layout"><div className="slide-kicker">{ordinal} / RARE RECRUITER Ws</div><div className="confetti-field" aria-hidden="true">✳ ✦ ★ ✳ ✦ ★ ✳ ✦ ★</div><h1>{count(winCount)}<span>{winLabel}<br/>{winLabel.startsWith('OFFER') ? 'RECEIVED.' : 'INVITATIONS.'}</span></h1><p>{caption('wins', mode, s)}</p><div className="wins-extra">{s.assessments > 0 && winLabel !== 'ASSESSMENT' && <>+ {stat(s.assessments)} ASSESSMENT INVITATIONS<br/></>}{s.offers > 0 && !winLabel.startsWith('OFFER') && <>+ {stat(s.offers)} DETECTED OFFER{s.offers === 1 ? '' : 'S'}</>}</div></div>
    case 'achievements': return <div className="slide-layout achievements-layout"><div className="slide-kicker">{ordinal} / ACHIEVEMENTS UNLOCKED</div><h1>YOU DID<br/><em>THAT.</em></h1><div className="achievement-list">{session.achievements.map((item, i) => <div key={item.id}><span aria-hidden="true">{item.icon}</span><div><b>0{i + 1} / {item.title.toUpperCase()}</b><small>{item.description}</small></div></div>)}</div></div>
    case 'personality': return <div className="slide-layout personality-layout"><div className="slide-kicker">{ordinal} / YOUR JOB HUNT PERSONALITY</div><div className="personality-sun" aria-hidden="true">✳</div><span>THE</span><h1>{session.personality.replace('The ', '').toUpperCase()}<span>.</span></h1><p>{stat(s.applications)} applications. {hidden('rejections') ? 'A winding path.' : `${stat(s.rejections)} rejections.`}{hidden('offers') ? '' : s.offers > 0 ? ' A detected offer, too.' : ' Still writing the next chapter.'}</p><small>A PLAYFUL LABEL BASED ON DETECTED EVENTS.</small></div>
    case 'aura': return <div className="slide-layout aura-layout"><div className="slide-kicker">{ordinal} / YOUR JOB HUNT AURA</div><div className="aura-shape" aria-hidden="true" style={{ ['--aura-one' as string]: session.aura.colors[0], ['--aura-two' as string]: session.aura.colors[1], ['--aura-three' as string]: session.aura.colors[2] }}><i/><i/><i/></div><h1>{session.aura.title.toUpperCase()}<span>.</span></h1><div className="aura-tags"><span>{session.aura.descriptors[0]}</span><span>{session.aura.descriptors[1]}</span></div></div>
    case 'twist': return <div className={`slide-layout twist-layout ${s.offers && !hidden('offers') ? '' : 'twist-no-offer'}`}><div className="slide-kicker">{ordinal} / THE PLOT TWIST</div><div className="twist-star" aria-hidden="true">✳</div><h1>{hidden('offers') ? <>THE STORY<br/><em>GOES ON.</em></> : s.offers ? <>YOU FINALLY<br/>GOT THE <em>W.</em></> : <>YOUR STORY<br/><em>ISN'T FINISHED.</em></>}</h1><p>{hidden('offers') ? 'Your next chapter is yours to tell.' : caption('twist', mode, s)}</p><small>{hidden('offers') ? 'OFFER STAT EXCLUDED FROM WRAPPED' : s.offers ? <>{stat(s.offers)} OFFER{s.offers === 1 ? '' : 'S'} DETECTED · {stat(s.acceptedOffers)} CONFIRMED ACCEPTED</> : 'NO OFFER DETECTED IN THIS HISTORY'}</small></div>
    case 'summary': return <div className="slide-layout summary-layout"><div className="slide-kicker">YOUR {session.label} JOBWRAPPED / THE RECEIPTS</div><h1>STILL DELUSIONAL.<br/><em>STILL APPLYING.</em></h1><div className="summary-grid"><div><strong>{stat(s.applications)}</strong><span>APPLICATIONS</span></div><div><strong>{hidden('companies') ? '✳' : stat(s.companies)}</strong><span>{hidden('companies') ? 'COMPANIES HIDDEN' : 'COMPANIES'}</span></div><div><strong>{hidden('interviews') ? '✳' : stat(s.interviews)}</strong><span>{hidden('interviews') ? 'INTERVIEWS HIDDEN' : 'INTERVIEWS'}</span></div><div><strong>{hidden('offers') ? '✳' : stat(s.offers)}</strong><span>{hidden('offers') ? 'OFFERS HIDDEN' : 'OFFERS'}</span></div></div><div className="summary-footer"><span>STATUS / {hidden('offers') ? 'EXCLUDED' : session.relationship.toUpperCase()}</span><span>PERSONALITY / {session.personality.toUpperCase()}</span><span>AURA / {session.aura.title.toUpperCase()}</span></div></div>
  }
}

function ShareDialog({ session, slide, onClose }: { session: WrappedSession; slide: WrappedSlide; onClose: () => void }) {
  const [format, setFormat] = useState<ExportFormat>('story')
  const [hideCompanies, setHideCompanies] = useState(false)
  const [hideStats, setHideStats] = useState(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const cardRef = useRef<HTMLDivElement>(null)
  const selected = formats[format]
  async function makeFile() {
    if (!cardRef.current) throw new Error('Card preview is not ready.')
    await document.fonts.ready
    const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: selected.scale, backgroundColor: slide.background })
    const blob = await (await fetch(dataUrl)).blob()
    return new File([blob], `jobwrapped-${slide.id}-${format}.png`, { type: 'image/png' })
  }
  async function exportCard(share: boolean) {
    setWorking(true); setError('')
    try {
      const file = await makeFile()
      if (share && navigator.share && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'My JobWrapped' })
      else { const url = URL.createObjectURL(file); const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000) }
    } catch (e) { if ((e as Error).name !== 'AbortError') setError('Could not make the image. Please try another format or browser.') }
    finally { setWorking(false) }
  }
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [onClose])
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><div className="share-dialog" role="dialog" aria-modal="true" aria-labelledby="share-title"><div className="share-header"><div><span className="section-index">MAKE IT OFFICIAL</span><h2 id="share-title">SHARE YOUR<br/>RECEIPTS.</h2></div><button onClick={onClose} aria-label="Close sharing dialog">✕</button></div><div className="share-body"><div className="export-preview"><div className={`export-card export-${format}`} ref={cardRef} style={{ width: selected.width, height: selected.height, background: slide.background, color: slide.foreground, ['--accent' as string]: slide.accent }}><SlideContent session={session} slide={slide} hideCompanies={hideCompanies} hideStats={hideStats}/><div className="export-brand">✳ JOBWRAPPED.</div></div></div><div className="share-controls"><label htmlFor="export-format">FORMAT</label><select id="export-format" value={format} onChange={e => setFormat(e.target.value as ExportFormat)}>{Object.entries(formats).map(([value, config]) => <option key={value} value={value}>{config.label}</option>)}</select><label className="check-row"><input type="checkbox" checked={hideCompanies} onChange={e => setHideCompanies(e.target.checked)}/> Hide company names</label><label className="check-row"><input type="checkbox" checked={hideStats} onChange={e => setHideStats(e.target.checked)}/> Hide statistics</label><p>No email addresses or email bodies are included in this graphic.</p><button className="button button-lime" disabled={working} onClick={() => exportCard(false)}>{working ? 'MAKING IMAGE...' : 'DOWNLOAD PNG ↗'}</button><button className="button button-outline" disabled={working} onClick={() => exportCard(true)}>SHARE OR DOWNLOAD ↗</button>{error && <p role="alert" className="share-error">{error}</p>}</div></div></div></div>
}

function Story({ session, onExit, onModeChange }: { session: WrappedSession; onExit: () => void; onModeChange: (mode: HumorMode) => void }) {
  const [index, setIndex] = useState(0)
  const [autoplay, setAutoplay] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [showExit, setShowExit] = useState(false)
  const [isHidden, setIsHidden] = useState(document.hidden)
  const [elapsed, setElapsed] = useState(0)
  const reduced = useReducedMotion()
  const startX = useRef<number | null>(null)
  const slide = session.slides[index]
  const duration = 6500
  const next = () => { setElapsed(0); setIndex(i => Math.min(session.slides.length - 1, i + 1)) }
  const previous = () => { setElapsed(0); setIndex(i => Math.max(0, i - 1)) }
  useEffect(() => { const onVisibility = () => setIsHidden(document.hidden); document.addEventListener('visibilitychange', onVisibility); return () => document.removeEventListener('visibilitychange', onVisibility) }, [])
  useEffect(() => { if (!autoplay || shareOpen || showExit || isHidden || index === session.slides.length - 1) return; const id = window.setInterval(() => setElapsed(v => v + 100), 100); return () => clearInterval(id) }, [autoplay, shareOpen, showExit, isHidden, index, session.slides.length])
  useEffect(() => { if (elapsed >= duration) next() }, [elapsed])
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (shareOpen || showExit) return; if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') previous(); if (e.key === 'Escape') setShowExit(true); if (e.key === ' ') { e.preventDefault(); setAutoplay(v => !v) } }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [shareOpen, showExit])
  return <div className="story-shell" style={{ background: slide.background, color: slide.foreground }}>
    <header className="story-header"><button onClick={() => setShowExit(true)} aria-label="Exit story">✕</button><Brand /><span className="story-count">{String(index+1).padStart(2,'0')} / {String(session.slides.length).padStart(2,'0')}</span></header>
    <div className="progress-bars" aria-label={`Slide ${index + 1} of ${session.slides.length}`}>{session.slides.map((item,i) => <button key={item.id} aria-label={`Go to ${item.title}`} onClick={() => {setIndex(i); setElapsed(0)}}><span style={{ width: i < index ? '100%' : i === index ? `${autoplay ? elapsed / duration * 100 : 100}%` : '0%' }}/></button>)}</div>
    <div className="story-viewport" onTouchStart={e => { startX.current = e.touches[0].clientX }} onTouchEnd={e => { if (startX.current === null) return; const dx = e.changedTouches[0].clientX - startX.current; if (Math.abs(dx) > 45) dx < 0 ? next() : previous(); startX.current = null }}>
      <AnimatePresence mode="wait"><motion.div key={slide.id} className="story-stage" style={{ background: slide.background, color: slide.foreground, ['--accent' as string]: slide.accent }} initial={reduced ? false : { opacity: 0, scale: 1.035, y: 22 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, scale: .98, y: -18 }} transition={{ duration: reduced ? 0 : .42, ease: [0.22, 1, 0.36, 1] }}><SlideContent session={session} slide={slide}/><div className="stage-brand">✳ JOBWRAPPED.</div></motion.div></AnimatePresence>
      <button className="tap-zone tap-left" onClick={previous} aria-label="Previous slide"/><button className="tap-zone tap-right" onClick={next} aria-label="Next slide"/>
    </div>
    <footer className="story-footer"><div className="story-chapter"><span>CHAPTER {String(index+1).padStart(2,'0')}</span><strong>{slide.title.toUpperCase()}</strong></div><div className="story-actions"><select aria-label="Humor mode" value={session.humorMode} onChange={e => onModeChange(e.target.value as HumorMode)}><option value="professional">PROFESSIONAL</option><option value="genz">GEN Z</option><option value="unhinged">UNHINGED</option></select><button onClick={() => {setAutoplay(v => !v); setElapsed(0)}} aria-label={autoplay ? 'Pause autoplay' : 'Start autoplay'}>{autoplay ? '❚❚ PAUSE' : '▶ AUTO'}</button><button onClick={() => setShareOpen(true)}>↗ SHARE</button><button className="footer-next" onClick={index === session.slides.length - 1 ? () => {setIndex(0);setElapsed(0)} : next}>{index === session.slides.length - 1 ? '↺ REPLAY' : 'NEXT →'}</button></div></footer>
    {shareOpen && <ShareDialog session={session} slide={slide} onClose={() => setShareOpen(false)}/>}
    {showExit && <div className="modal-backdrop" role="presentation"><div className="exit-dialog" role="alertdialog" aria-modal="true" aria-labelledby="exit-title"><span>✳</span><h2 id="exit-title">LEAVING THE PLOT?</h2><p>{session.isDemo ? 'You can replay the fictional demo any time.' : 'Exiting erases this imported session from memory. You can import the files again later.'}</p><button className="button button-lime" onClick={onExit}>EXIT STORY ↗</button><button className="button button-outline" onClick={() => setShowExit(false)}>KEEP WATCHING</button></div></div>}
  </div>
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing')
  const [session, setSession] = useState<WrappedSession>(() => createDemoSession('genz'))
  const [reviewApps, setReviewApps] = useState<JobApplication[]>([])
  const [importMode, setImportMode] = useState<HumorMode>('genz')
  const [importRange, setImportRange] = useState(dateRange('previous'))
  const [importError, setImportError] = useState('')
  const [importProgress, setImportProgress] = useState<{ stage: string; completed: number; total?: number }>({ stage: 'parsing', completed: 0 })
  const [importSummary, setImportSummary] = useState({ examined: 0, relevant: 0, duplicates: 0, skipped: 0 })
  const [hiddenStats, setHiddenStats] = useState<HiddenStat[]>([])
  const workerRef = useRef<Worker | null>(null)
  const begin = (mode: HumorMode) => { setSession(createDemoSession(mode)); setScreen('story') }
  const importFiles = (files: File[], mode: HumorMode, range: ReturnType<typeof dateRange>) => {
    if (!files.length) { setImportError('Choose one or more .eml or .mbox files.'); return }
    if (!range.start || !range.end || range.start > range.end) { setImportError('Choose a valid date range.'); return }
    setImportError(''); setImportMode(mode); setImportRange(range); setHiddenStats([]); setImportProgress({ stage: 'parsing', completed: 0 }); setScreen('processing')
    const worker = new Worker(new URL('./workers/import.worker.ts', import.meta.url), { type: 'module' })
    workerRef.current = worker
    worker.onmessage = (event: MessageEvent<{ type: string; stage?: string; completed?: number; total?: number; applications?: JobApplication[]; examined?: number; relevant?: number; duplicates?: number; skipped?: number; message?: string }>) => {
      const data = event.data
      if (data.type === 'progress') setImportProgress({ stage: data.stage ?? 'parsing', completed: data.completed ?? 0, total: data.total })
      if (data.type === 'complete') {
        setReviewApps(applicationsInRange(data.applications ?? [], range, Intl.DateTimeFormat().resolvedOptions().timeZone))
        setImportSummary({ examined: data.examined ?? 0, relevant: data.relevant ?? 0, duplicates: data.duplicates ?? 0, skipped: data.skipped ?? 0 })
        worker.terminate(); workerRef.current = null; setScreen('review')
      }
      if (data.type === 'error') { setImportError(data.message ?? 'Could not import these files.'); worker.terminate(); workerRef.current = null; setScreen('setup') }
    }
    worker.onerror = () => { setImportError('The email processor stopped unexpectedly. Try a smaller file.'); worker.terminate(); workerRef.current = null; setScreen('setup') }
    worker.postMessage({ type: 'start', files })
  }
  const erase = () => { workerRef.current?.terminate(); workerRef.current = null; setReviewApps([]); setSession(createDemoSession('genz')); setScreen('landing') }
  if (screen === 'landing') return <Landing onStart={() => setScreen('setup')} onDemo={() => begin('genz')}/>
  if (screen === 'setup') return <Setup onBack={erase} onBegin={begin} onImport={importFiles} error={importError}/>
  if (screen === 'processing') return <div className="processing-screen"><div className="processing-orbit" aria-hidden="true">✳</div><span className="section-index">LOCAL EMAIL INVESTIGATION</span><h1>RECONSTRUCTING<br/><em>YOUR LORE.</em></h1><p>{importProgress.stage === 'matching' ? 'Matching messages into applications...' : importProgress.stage === 'classifying' ? 'Checking for recruiter plot twists...' : 'Reading your email files on this device...'}</p><div className="processing-meter" role="progressbar" aria-label="Import progress" aria-valuenow={importProgress.total ? Math.round(importProgress.completed / importProgress.total * 100) : undefined} aria-valuemin={0} aria-valuemax={100}><span style={{ width: importProgress.total ? `${Math.min(100, importProgress.completed / importProgress.total * 100)}%` : '0%' }}/></div><small>{importProgress.total ? `${Math.round(importProgress.completed / 1024 / 1024)} of ${Math.round(importProgress.total / 1024 / 1024)} MB read` : `${importProgress.completed} messages checked`}</small><button onClick={() => { workerRef.current?.terminate(); workerRef.current = null; setScreen('setup') }}>CANCEL IMPORT</button></div>
  if (screen === 'review') return <Review applications={reviewApps} onChange={setReviewApps} onBack={() => setScreen('setup')} onGenerate={() => { setSession(createImportedSession(reviewApps, importMode, importRange, hiddenStats)); setReviewApps([]); setScreen('story') }} rangeLabel={dateRangeLabel(importRange)} hiddenStats={hiddenStats} onHiddenStatsChange={setHiddenStats} {...importSummary}/>
  return <Story session={session} onExit={erase} onModeChange={mode => setSession(s => ({...s, humorMode: mode}))}/>
}
