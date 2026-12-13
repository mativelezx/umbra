import { test, expect } from '@playwright/test';

test.describe('Umbra · navegación continua', () => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'Local synthetic user only');

  test('book supports dragging and respects a pause', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const region = page.getByRole('region', { name: 'Vista de ejemplo de Umbra' });
    const book = page.locator('[data-story-scene]');
    await book.scrollIntoViewIfNeeded();
    await expect(region).toHaveAttribute('data-motion', 'running');
    const bounds = await book.boundingBox();
    if (!bounds) throw Error('Missing book');
    const { x, y, width, height } = bounds;
    await page.mouse.move(x + width * .7, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width * .3, y + height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(book).toHaveAttribute('data-story-scene', 'reading');
    await page.getByRole('button', { name: 'Pausar movimiento' }).click();
    await expect(region).toHaveAttribute('data-motion', 'paused');
    const style = await region.getAttribute('style');
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    expect(await region.getAttribute('style')).toBe(style);
    await expect(page.locator('h1 span')).toHaveCSS('font-style', 'normal');
  });

  test('retains the frame, reader settings and compact view until leaving the workspace', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/perfil');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const menu = page.getByRole('navigation', { name: /Navegación (móvil|principal)/ });
    const go = (name: string) => menu.getByRole('link', { name, exact: true }).click();
    await expect(menu).toBeVisible();
    await menu.evaluate(element => element.setAttribute('data-original', 'yes'));
    if (await button('Contraer menú').isVisible()) {
      await button('Contraer menú').click();
      await expect(button('Expandir menú')).toBeVisible();
    }
    await page.getByRole('tab', { name: 'Tu lectura' }).click();
    await button('Modo lectura').click();
    await expect(menu).toBeHidden();
    await button('Letra grande').click();
    await button('Siguiente sección').click();
    await expect(page.getByText('Sección 2 de 5')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button('Modo lectura')).toBeFocused();
    await go('Actividades');
    await button('Lista').click();
    await button('Abrir Caminata sin destino').click();
    await button('Volver a actividades').click();
    await expect(button('Abrir Caminata sin destino')).toBeFocused();
    await go('Perfil');
    await expect(menu).toHaveAttribute('data-original', 'yes');
    await expect(page.getByText('Sección 2 de 5')).toBeVisible();
    await expect(button('Letra grande')).toHaveAttribute('aria-pressed', 'true');
    await go('Actividades');
    await expect(button('Lista')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.reload();
    await expect(button('Galería')).toHaveAttribute('aria-pressed', 'true');
  });
});
