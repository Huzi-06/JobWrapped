import { expect, it } from 'vitest'
import { createDemoApplications } from '../../src/data/demoApplications'
import { createImportedSession } from '../../src/engine/session'

it('omits selected statistic chapters while retaining the underlying reviewed data', () => {
  const session = createImportedSession(createDemoApplications(2025), 'genz',
    { preset: 'custom', start: '2025-01-01', end: '2025-12-31' }, ['companies', 'offers', 'rejections'])
  expect(session.sourceApplications.length).toBe(147)
  expect(session.stats.offers).toBe(1)
  expect(session.slides.map(slide => slide.kind)).not.toContain('ranking')
  expect(session.slides.map(slide => slide.kind)).not.toContain('rejections')
  expect(session.slides.map(slide => slide.kind)).not.toContain('relationship')
  expect(session.slides.map(slide => slide.kind)).toContain('summary')
})
