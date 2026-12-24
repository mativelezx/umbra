import { test, expect } from '@playwright/test';

test.describe('Umbra · navegación continua', () => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'Local synthetic user only');

  test('retains the frame and the way each person reads until leaving the workspace', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/dashboard/perfil');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const menu = page.getByRole('navigation', { name: /Navegación (móvil|principal)/ });
    const go = (name: string) => menu.getByRole('link', { name, exact: true }).click();
    await expect(menu).toBeVisible();
    await menu.evaluate(element => element.setAttribute('data-original', 'yes'));
    await page.getByRole('tab', { name: 'Tu lectura' }).click();
    await button('Modo lectura').click();
    await expect(menu).toBeHidden();
    await button('Leer sobre papel').click();
    await expect(button('Leer de noche')).toBeVisible();
    await button('Letra grande').click();
    await button('Siguiente capítulo').click();
    await expect(page.getByText('Capítulo 2 de 5')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button('Modo lectura')).toBeFocused();
    await go('Actividades');
    await button('Abrir Caminata sin destino').click();
    await button('Volver a actividades').click();
    await expect(button('Abrir Caminata sin destino')).toBeFocused();
    await go('Perfil');
    await expect(menu).toHaveAttribute('data-original', 'yes');
    await expect(page.getByText('Capítulo 2 de 5')).toBeVisible();
    await expect(button('Letra grande')).toHaveAttribute('aria-pressed', 'true');
    await button('Modo lectura').click();
    await expect(button('Leer de noche')).toBeVisible();
    await button('Salir de lectura').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.reload();
    await page.getByRole('tab', { name: 'Tu lectura' }).click();
    await expect(button('Letra grande')).toHaveAttribute('aria-pressed', 'false');
  });
});
