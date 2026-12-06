import { test, expect } from '@playwright/test'
test('discover, save, plan, reorder, budget, persist and exchange a trip', async ({ page }) => {
  await page.route('https://tiles.openfreemap.org/**', (r) => r.abort())
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('adventure')
  await page.getByRole('link', { name: 'Explore Goa', exact: true }).click()
  await page.getByRole('textbox', { name: 'Search places', exact: true }).fill('Palolem')
  await page.locator('.discover-head').getByRole('button', { name: 'Beach', exact: true }).click()
  await page
    .getByRole('button', { name: /Beach Palolem Beach/ })
    .first()
    .click()
  await page.getByRole('link', { name: 'View place details' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Palolem Beach', exact: true }),
  ).toBeVisible()
  await page
    .locator('.detail-layout')
    .getByRole('button', { name: 'Save place', exact: true })
    .click()
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Plan a trip', exact: true }).first().click()
  await page.getByLabel('Trip name').fill('Coastal notebook')
  await page.getByLabel('Days', { exact: true }).fill('3')
  await page.getByRole('button', { name: 'Generate itinerary' }).click()
  await expect(
    page.getByRole('heading', { name: 'Coastal notebook', exact: true }).first(),
  ).toBeVisible()
  const first = await page.locator('.timeline li h3').first().textContent()
  await page.getByRole('button', { name: 'Move stop down' }).first().click()
  await expect(page.locator('.timeline li h3').nth(1)).toHaveText(first!)
  await page.getByRole('button', { name: 'Complete activity', exact: true }).first().click()
  await page.getByRole('button', { name: 'Checklist', exact: true }).click()
  await page.getByLabel('New checklist item').fill('Pack a hat')
  await page.getByRole('button', { name: 'Add item' }).click()
  await page.getByRole('checkbox', { name: 'Pack a hat' }).check()
  await page.getByRole('button', { name: 'Budget', exact: true }).click()
  await page.getByLabel('Expense description').fill('Lunch')
  await page.getByLabel('Amount (₹)', { exact: true }).fill('350')
  await page.getByRole('button', { name: 'Add expense' }).click()
  await expect(page.getByText('Lunch', { exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Checklist', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Pack a hat' })).toBeChecked()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  const path = await (await download).path()
  await page.locator('.crumb').click()
  await page.getByLabel('Import trip file').setInputFiles(path!)
  await expect(
    page.getByRole('heading', { name: 'Coastal notebook', exact: true }).first(),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Budget', exact: true }).click()
  await expect(page.getByText('Lunch', { exact: true })).toBeVisible()
})
test('offline journal, location fallback, mobile layout and theme', async ({ context, page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('https://tiles.openfreemap.org/**', (r) => r.abort())
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (_: unknown, fail: (v: unknown) => void) => fail({ code: 1 }) },
    })
  })
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Explore Goa', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await page.getByRole('link', { name: 'Explore Goa', exact: true }).click()
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.getByRole('button', { name: 'Use my location' }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'permission was declined' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'List view', exact: true }).click()
  await expect(
    page.locator('.results-list').getByText('Palolem Beach', { exact: true }).first(),
  ).toBeVisible()
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Dark', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.goto('./#/planner')
  await page.getByLabel('Trip name').fill('Offline journal')
  await page.getByRole('button', { name: 'Generate itinerary' }).click()
  await expect(
    page.getByRole('heading', { name: 'Offline journal', exact: true }).first(),
  ).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBeTruthy()
  await context.setOffline(true)
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Offline journal', exact: true }).first(),
  ).toBeVisible()
  await expect(page.getByText('Offline · your journal', { exact: false })).toBeVisible()
})
