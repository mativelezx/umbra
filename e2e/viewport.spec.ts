import { expect, test } from '@playwright/test';

test.describe('Visible controls', () => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'Local fixture only');

  test('primary actions fit a short laptop or narrow mobile screen', async ({ page }, info) => {
    const mobile = info.project.name === 'mobile';
    await page.setViewportSize(mobile ? { width: 360, height: 740 } : { width: 1366, height: 768 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('link', { name: 'Crear mi cuenta' }).first()).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('link', { name: 'Probar sin cuenta' })).toBeInViewport({ ratio: 1 });
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeInViewport({ ratio: 1 });
    await page.goto('/assessment');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Empezar las 30 preguntas' }).click();
    const heading = page.getByRole('heading', { name: '¿Cuánto estás de acuerdo?' });
    await expect(heading).toBeInViewport({ ratio: 1 });
    const title = await heading.boundingBox();
    const bar = await page.getByRole('progressbar').boundingBox();
    expect(title!.y).toBeGreaterThan(bar!.y + bar!.height);
    if (!mobile) await expect(page.getByRole('button', { name: 'Siguientes 6' })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});
