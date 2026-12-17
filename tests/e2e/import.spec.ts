import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

test('imports EML and MBOX locally, reviews events, and generates a story', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /REVEAL MY WRAPPED/i }).click()
  await page.getByRole('button', { name: /IMPORT EMAILS/i }).click()
  await page.locator('input[type=file]').setInputFiles([
    fileURLToPath(new URL('../fixtures/sample.mbox', import.meta.url)),
    fileURLToPath(new URL('../fixtures/offer.eml', import.meta.url)),
    fileURLToPath(new URL('../fixtures/offer.eml', import.meta.url)),
  ])
  await page.getByRole('button', { name: /ANALYZE MY EMAILS/i }).click()
  await expect(page.getByRole('heading', { name: /CHECK THE RECEIPTS/i })).toBeVisible()
  await expect(page.locator('.review-card')).toHaveCount(2)
  await expect(page.getByText('4 relevant messages')).toBeVisible()
  await expect(page.getByText('1 duplicates skipped')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Role for application 1' })).toHaveValue('Software Engineer')
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  await page.getByRole('button', { name: /CONFIRM OFFER ACCEPTED/i }).click()
  await page.getByRole('checkbox', { name: 'Offer count' }).check()
  await page.getByRole('button', { name: /GENERATE MY WRAPPED/i }).first().click()
  await expect(page.getByText(/WHAT A YEAR/i)).toBeVisible()
  await page.locator('.progress-bars button').nth(1).click()
  await expect(page.locator('.grind-layout .count-pop')).toHaveAttribute('aria-label', '2')
  await page.locator('.progress-bars button').last().click()
  await expect(page.locator('.summary-layout')).toContainText('OFFERS HIDDEN')
  await page.getByRole('button', { name: /Exit story/i }).click()
  await expect(page.getByText(/Exiting erases this imported session/i)).toBeVisible()
})

test('review can split, merge, edit, and remove detected events', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /REVEAL MY WRAPPED/i }).click()
  await page.getByRole('button', { name: /IMPORT EMAILS/i }).click()
  await page.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../fixtures/sample.mbox', import.meta.url)))
  await page.getByRole('button', { name: /ANALYZE MY EMAILS/i }).click()
  await expect(page.locator('.review-card')).toHaveCount(1)
  await page.getByRole('textbox', { name: 'Company for application 1' }).fill('Northstar Studio')
  await page.getByRole('textbox', { name: 'Role for application 1' }).fill('Frontend Engineer')
  await page.locator('.review-card').first().getByRole('button', { name: 'Separate event' }).nth(1).click()
  await expect(page.locator('.review-card')).toHaveCount(2)
  await page.getByRole('combobox', { name: 'Merge application 2 into' }).selectOption('application-1')
  await page.locator('.review-card').nth(1).getByRole('button', { name: 'MERGE', exact: true }).click()
  await expect(page.locator('.review-card')).toHaveCount(1)
  await expect(page.getByRole('textbox', { name: 'Company for application 1' })).toHaveValue('Northstar Studio')
  await page.locator('.review-card').getByRole('button', { name: 'Remove event' }).last().click()
  await expect(page.locator('.review-event')).toHaveCount(2)
  await page.getByRole('button', { name: /GENERATE MY WRAPPED/i }).first().click()
  await page.locator('.progress-bars button').nth(1).click()
  await expect(page.locator('.grind-layout .count-pop')).toHaveAttribute('aria-label', '1')
})
