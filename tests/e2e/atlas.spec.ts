import { test, expect } from '@playwright/test'
test('the offline outline supports marker selection and curated routes are editable', async ({
  page,
}) => {
  await page.route('https://tiles.openfreemap.org/**', (r) => r.abort())
  await page.goto('./#/explore/goa?q=Palolem%20Beach&category=beach')
  await expect(page.getByText('Offline outline · street detail unavailable')).toBeVisible()
  await page.getByRole('button', { name: 'Fit places', exact: true }).click()
  await page
    .getByRole('button', { name: /Beach Palolem Beach/ })
    .first()
    .click()
  await expect(page.locator('.map-drawer h3')).toHaveText('Palolem Beach')
  await page.waitForTimeout(850)
  await page.getByRole('button', { name: 'Close place' }).click()
  const canvas = page.locator('.maplibregl-canvas'),
    box = await canvas.boundingBox()
  if (!box) throw Error('Map canvas missing')
  await canvas.click({ position: { x: box.width / 2, y: box.height / 2 } })
  await expect(page.locator('.map-drawer h3')).toHaveText('Palolem Beach')
  await page.goto('./#/explore/goa?collection=coast')
  await expect(page.locator('.results-heading strong')).toHaveText('6 places')
  await page.getByRole('button', { name: 'Hidden gems', exact: true }).click()
  await expect(page.locator('.gem-reason').first()).toBeVisible()
  await page.goto('./#/itineraries')
  await page.getByRole('button', { name: 'Copy route to my trips' }).first().click()
  await expect(page.getByRole('heading', { name: 'One day in North Goa', level: 1 })).toBeVisible()
  await expect(page.locator('.timeline li').first()).toBeVisible()
})
