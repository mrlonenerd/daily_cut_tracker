import { expect, test } from '@playwright/test'

test('the web app reaches the API and PostgreSQL', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Daily Cut Tracker' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('API and database connected')
})
