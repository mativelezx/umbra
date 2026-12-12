import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('personal decoration survives navigation without personal data', async ({ page }) => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'isolated fixture');
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.goto('/settings');
  await page.getByText('Carpincho',{exact:true}).click();
  await expect(page.getByRole('radio',{name:'Carpincho'})).toBeChecked();
  await page.reload();
  await expect(page.getByRole('radio',{name:'Carpincho'})).toBeChecked();
  expect(await page.evaluate(()=> document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
  await page.goto('/dashboard');
  await expect(page.locator('.edition-label .fauna-seal')).toHaveAttribute('data-animal','2');
});
