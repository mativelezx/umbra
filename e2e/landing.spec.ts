import { test, expect } from '@playwright/test';

test.describe('Landing page', () => {
  test('shows the central question and both entry links', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: testInfo.project.name === 'mobile' ? 390 : 1440, height: 960 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveTitle('Umbra — Tu cabeza, en palabras.');
    await expect(page.getByRole('heading', { level: 1, name: 'La misma pregunta, con o sin tu historia.', exact: true })).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Usar tu historia' })).toBeInViewport();
    const example = page.getByRole('link', { name: 'Recorrer el ejemplo de Ana' });
    await expect(example).toHaveAttribute('href', '/interior');
    await expect(example).toBeInViewport();
    const trial = page.getByRole('link', { name: 'Probar sin cuenta' });
    await expect(trial).toHaveAttribute('href', '/cuestionario');
    await expect(trial).toBeInViewport();
    await expect(page.getByText('Ana y sus respuestas son ficticias.', { exact: false })).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Crear mi cuenta', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Entrar a su cuenta' })).toHaveAttribute('href', '/interior');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('landing.png') });
  });

  test('says how far each thing is from the person’s own words', async ({ page }) => {
    await page.goto('/');
    const levels = page.getByRole('region', { name: /lo que dijiste\..* lo que se supone\./ });
    await expect(levels.getByRole('heading', { level: 3 })).toHaveText(['Lo dijiste vos', 'Lo da una cuenta', 'Lo propone la IA', 'No tiene respaldo']);
    await expect(levels).toContainText('20 ÷ 6 ≈ 3,33');
    // The experimental model has no figure to show, not even a sample one.
    await expect(levels.getByRole('listitem').nth(3)).not.toContainText(/\d,\d/);
    await expect(levels).toContainText('Sin respaldo, sin cifra.');
  });

  test('the last word is the visitor’s, and what it changes is explained', async ({ page }) => {
    await page.goto('/');
    const verdict = page.getByRole('group', { name: '¿Qué te parece la idea?' });
    const effect = page.getByRole('status').filter({ hasText: /Tocá una|El chat|La entrevista/ });
    await expect(effect).toHaveText('Tocá una y mirá qué cambia.');
    await verdict.getByRole('button', { name: 'No me representa' }).click();
    await expect(effect).toHaveText('La entrevista sale del chat y de las próximas propuestas.');
    await verdict.getByRole('button', { name: 'Me sirve' }).click();
    await expect(verdict.getByRole('button', { name: 'No me representa' })).toHaveAttribute('aria-pressed', 'false');
    await expect(effect).toHaveText('El chat puede retomarla y ayudarte a probarla.');
  });

  test('each reading opens its own page of the guide', async ({ page }) => {
    for (const [link, id, heading] of [
      [/^El cuestionario/, 'pilares', 'Big Five, en palabras simples'],
      [/^Las ideas de Jung/, 'jung', 'Jung: otra forma de preguntarte'],
      [/^Las actividades/, 'actividades', 'Actividades para tu día'],
    ] as const) {
      await page.goto('/');
      await page.getByRole('region', { name: 'Para leer con calma' }).getByRole('link', { name: link }).click();
      // The development server compiles the page on the first visit.
      await expect(page).toHaveURL(new RegExp(`/guia#${id}$`), { timeout: 15_000 });
      await expect(page.getByRole('heading', { level: 2, name: heading })).toBeFocused();
      await expect(page.locator('[data-guide-page]:not([hidden])')).toHaveCount(1);
    }
  });

  test('footer includes not-therapy disclaimer', async ({ page }) => {
    await page.goto('/');
    // The "no es terapia / 135" copy appears in both the hero and the footer;
    // this test only cares that the footer landmark contains it.
    const footer = page.locator('footer');
    await expect(footer.getByText(/Umbra no es terapia/i)).toBeVisible();
    await expect(footer.getByText(/135/)).toBeVisible();
  });

  test('Crear mi cuenta link goes to /register', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Crear mi cuenta', exact: true }).first().click();
    // The development server compiles the page on the first visit.
    await expect(page).toHaveURL(/\/register/, { timeout: 15_000 });
  });
});
