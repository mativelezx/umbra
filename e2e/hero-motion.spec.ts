import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('The central decision on the landing', () => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'Requires the isolated synthetic demo');

  for (const width of [390, 1440]) {
    test(`the same question with and without history at ${width}px`, async ({ page }) => {
      const errors: string[] = [];
      const writes: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => { if (request.method() !== 'GET') writes.push(request.url()); });
      await page.setViewportSize({ width, height: 960 });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const history = page.getByRole('switch', { name: 'Usar tu historia' });
      const example = page.getByRole('region', { name: 'Ejemplo con y sin tu historia' });
      await expect(history).toBeChecked();
      await expect(page.locator('[data-lamp="history"]')).toHaveCount(1);
      await expect(example).toContainText('¿Por dónde empiezo?');
      await expect(example).toContainText('De dónde salió:');
      await expect(example).toContainText('Identidad');
      await expect(example).toContainText('Cambios');

      // The question stays. Only what the answer rests on changes.
      await history.focus();
      await page.keyboard.press('Space');
      await expect(history).toBeFocused();
      await expect(history).not.toBeChecked();
      await expect(example).toContainText('¿Por dónde empiezo?');
      await expect(example).toContainText('Usó solo tu mensaje');
      await expect(example).not.toContainText('Identidad');
      await history.click();
      await expect(example).toContainText('Identidad');

      // The illustrations stay still. Only short transitions are allowed.
      expect(await page.evaluate(() => document.getAnimations()
        .filter(animation => animation.effect?.getTiming().iterations === Infinity).length)).toBe(0);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await history.click();
      await expect(example).toContainText('Usó solo tu mensaje');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
      expect(writes).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
});
