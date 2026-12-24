import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const accessible = ['wcag2a', 'wcag2aa', 'wcag21aa'];

test.describe('Guide and frequent questions', () => {
  for (const width of [390, 1440]) {
    test(`portrait, readable layout and history at ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 960 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/guia');
      const subjects = page.getByRole('navigation', { name: 'Temas de la guía' });
      const open = page.locator('[data-guide-page]:not([hidden])');
      const select = async (name: string, id: string) => {
        await subjects.getByRole('link', { name, exact: true }).click();
        await expect(open).toHaveAttribute('id', id);
        await expect(open.getByRole('heading', { level: 2 })).toBeFocused();
        await expect(subjects.locator('[aria-current]')).toHaveText(name);
        await expect(subjects.locator('[aria-current]')).toBeInViewport({ ratio: 1 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        expect((await new AxeBuilder({ page }).withTags(accessible).analyze()).violations).toEqual([]);
      };
      await expect(open).toHaveCount(1);
      await select('El cuestionario', 'pilares');
      await page.evaluate(() => document.fonts.ready);
      const dimensions = page.getByRole('region', { name: 'Big Five, en palabras simples' });
      await expect(dimensions.getByRole('list').first().getByRole('listitem')).toHaveCount(5);
      await dimensions.screenshot({ path: testInfo.outputPath(`big-five-${width}.png`) });
      await select('Las ideas de Jung', 'jung');
      const jung = page.getByRole('region', { name: 'Jung: otra forma de preguntarte' });
      const portrait = jung.getByRole('img', { name: /Carl Gustav Jung/ });
      await portrait.scrollIntoViewIfNeeded();
      await expect.poll(() => portrait.evaluate(element => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      const credit = await page.request.get('/landing/source-note.md');
      expect(credit.status()).toBe(200);
      expect(await credit.text()).toContain('PD-US');
      await jung.screenshot({ path: testInfo.outputPath(`jung-${width}.png`) });
      await select('Las actividades', 'actividades');
      await page.goBack();
      await expect(jung).toBeVisible();
      await page.goForward();
      await expect(open).toHaveAttribute('id', 'actividades');
    });

    test(`the questions open with the keyboard at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 960 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/#preguntas');
      const questions = page.getByRole('region', { name: 'Antes de empezar' });
      await expect(questions.locator('details')).toHaveCount(5);
      const question = page.locator('summary').filter({ hasText: '¿Dónde interviene la inteligencia artificial?' });
      await question.focus();
      await question.press('Enter');
      const answer = questions.locator('details').filter({ has: question });
      await expect(answer).toHaveAttribute('open', '');
      await expect(answer).toContainText('Claude, de Anthropic');
      await question.press('Space');
      await expect(answer).not.toHaveAttribute('open');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      expect((await new AxeBuilder({ page }).withTags(accessible).analyze()).violations).toEqual([]);
    });
  }

  test('without scripts every reading is there', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto('/guia');
    await expect(page.locator('[data-guide-page]:not([hidden])')).toHaveCount(4);
    await expect(page.getByRole('heading', { level: 2, name: 'Actividades para tu día' })).toBeAttached();
    await context.close();
  });
});
