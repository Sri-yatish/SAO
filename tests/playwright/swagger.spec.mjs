import { expect, test } from '@playwright/test';

test('Swagger UI loads the OpenAPI document and executes the health endpoint', async ({ page }) => {
  await page.goto('/docs/');
  await expect(page.getByRole('heading', { name: /SAO Portal API/ })).toBeVisible();
  await expect(page.getByText('/api/services', { exact: true })).toBeVisible();

  const healthOperation = page.locator('.opblock').filter({
    has: page.getByText('/api/health', { exact: true }),
  });
  await healthOperation.locator('.opblock-summary-control').click();
  await healthOperation.getByRole('button', { name: 'Try it out' }).click();

  const healthResponse = page.waitForResponse(response => new URL(response.url()).pathname === '/api/health');
  await healthOperation.getByRole('button', { name: 'Execute' }).click();
  const response = await healthResponse;
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ ok: true, storage: true, files: true });
  await expect(healthOperation.getByText('Server response', { exact: true })).toBeVisible();
});
