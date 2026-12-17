import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('visitor can configure, navigate, and export the fictional demo', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /You applied/i })).toBeVisible()
  await page.getByRole('button', { name: /Reveal My Wrapped/i }).click()
  await expect(page.getByText('FICTIONAL DEMO')).toBeVisible()
  await page.getByRole('button', { name: /UNHINGED/i }).click()
  await page.getByRole('button', { name: /START THE DEMO/i }).click()
  await expect(page.getByText(/WHAT A YEAR/i)).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText(/LINKEDIN OWES YOU/i)).toBeVisible()
  await page.getByRole('button', { name: /SHARE/i }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: /DOWNLOAD PNG/i }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^jobwrapped-grind-story\.png$/)
  const png = await readFile(await download.path())
  expect(png.readUInt32BE(16)).toBe(1080)
  expect(png.readUInt32BE(20)).toBe(1920)
  await page.getByRole('button', { name: /Close sharing dialog/i }).click()
  await page.getByRole('button', { name: /Exit story/i }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: /EXIT STORY/i }).click()
  await expect(page.getByRole('heading', { name: /You applied/i })).toBeVisible()
})

test('all demo slides render a title and remain inside the viewport', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /TRY A DEMO/i }).first().click()
  for (let index = 0; index < 22; index++) {
    await page.locator('.progress-bars button').nth(index).click()
    await expect(page.locator('.story-stage h1')).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    expect(overflow).toBe(false)
  }
})

test('dense story headlines leave room for the following copy', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: /TRY A DEMO/i }).first().click()
  for (const index of [6, 10, 13, 14, 16, 20]) {
    await page.locator('.progress-bars button').nth(index).click()
    const slide = page.locator('.story-stage .slide-layout')
    await expect(slide).toBeVisible()
    const blocks = await slide.locator(':scope > h1, :scope > h2, :scope > p').evaluateAll(elements => elements.map(element => {
      const rect = element.getBoundingClientRect()
      return { top: rect.top, bottom: rect.bottom }
    }))
    for (let i = 1; i < blocks.length; i++) expect(blocks[i].top).toBeGreaterThanOrEqual(blocks[i - 1].bottom - 2)
  }
})

test('story numbering, counters, and narrow-screen labels stay consistent', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/')
  await page.getByRole('button', { name: /TRY A DEMO/i }).first().click()

  const firstLineCount = await page.locator('.intro-layout h1').evaluate(heading => {
    const range = document.createRange()
    range.selectNodeContents(heading.firstChild!)
    return range.getClientRects().length
  })
  expect(firstLineCount).toBe(1)

  for (let index = 1; index < 21; index++) {
    await page.locator('.progress-bars button').nth(index).click()
    const ordinal = String(index + 1).padStart(2, '0')
    await expect(page.locator('.story-stage .slide-kicker')).toContainText(`${ordinal} /`)
  }

  await page.locator('.progress-bars button').nth(1).click()
  await expect(page.locator('.slide-footnote')).toBeVisible()
  const overlap = await page.evaluate(() => {
    const note = document.querySelector('.slide-footnote')!.getBoundingClientRect()
    const brand = document.querySelector('.stage-brand')!.getBoundingClientRect()
    return Math.min(note.right, brand.right) > Math.max(note.left, brand.left) && Math.min(note.bottom, brand.bottom) > Math.max(note.top, brand.top)
  })
  expect(overlap).toBe(false)

  await page.locator('.progress-bars button').nth(2).click()
  const counter = page.locator('.universe-layout .count-pop')
  await expect(counter).toBeVisible()
  await expect(counter).toHaveAttribute('aria-label', '89')
  await expect(counter).toHaveText('89')
})
