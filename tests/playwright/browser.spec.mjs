import { expect, test } from '@playwright/test';

test('portal user can navigate from the homepage to the Library service', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /level up your campus experience/i })).toBeVisible();

  await page.getByRole('link', { name: 'Explore Services', exact: true }).click();
  await expect(page).toHaveURL(/\/services\/$/);

  const libraryCard = page.locator('.service-card').filter({
    has: page.getByRole('heading', { name: 'Library', exact: true }),
  });
  await libraryCard.click();
  await expect(page).toHaveURL(/\/services\/library\/$/);
  await expect(page.getByRole('heading', { name: 'Library', exact: true, level: 1 })).toBeVisible();
});
