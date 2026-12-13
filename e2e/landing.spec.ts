import { test, expect } from '@playwright/test';

test.describe('Landing page', () => {
  test('shows the reflection headline and both entry links', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: testInfo.project.name === 'mobile' ? 390 : 1440, height: 960 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', { name: 'Tu cabeza, en palabras.', exact: true })).toBeVisible();
    await expect(page).toHaveTitle('Umbra — Tu cabeza, en palabras.');
    await expect(page.getByText('Traé al chat algo que te pasó hoy. Elegí una actividad y volvé para contar cómo te fue.', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name:'Ver por dentro' })).toHaveAttribute('href','/interior');
    await expect(page.getByRole('link', { name: /Probar una entrevista/ })).toHaveAttribute('href', '/recorrido');
    await expect(page.getByRole('link', { name: 'Explorar la entrevista' })).toHaveAttribute('href', '/recorrido');
    await expect(page.getByRole('link', { name: 'Probar sin cuenta' })).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Crear mi cuenta', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ver cómo funciona', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('approved-tagline.png') });
  });

  test('explains each source and the user data controls', async ({ page }, info) => {
    await page.goto('/#pilares');
    // Until hydration the fallback document deliberately includes every
    // section. Check the active section, then use the actual controls.
    const active = page.locator('[data-guide-page]:not([hidden])');
    await expect(active).toHaveCount(1);
    const visit = async (id: string, title: string) => {
      if (info.project.name === 'mobile') {
        await page.getByRole('combobox', { name:'Tema de la guía' }).selectOption(id);
      } else {
        await page.getByRole('navigation', { name:'Temas de la guía' }).getByRole('link', { name: new RegExp(title) }).click();
      }
      await expect(page).toHaveURL(new RegExp('#'+id+'$'));
      await expect(active.locator('#'+id)).toBeVisible();
    };
    await expect(
      page.getByRole('heading', { name: /Quién hace la cuenta/i }),
    ).toBeVisible();
    await visit('jung', 'Las ideas de Jung');
    await expect(
      page.getByRole('heading', { name: /Una imagen para pensar, no una etiqueta/i }),
    ).toBeVisible();
    await visit('actividades', 'Las actividades');
    await expect(
      page.getByRole('heading', { name: /Actividades de reflexión/i }),
    ).toBeVisible();
    await visit('preguntas', 'Preguntas frecuentes');
    await expect(
      page.getByRole('heading', { name: /Tus datos y tus decisiones/i }),
    ).toBeVisible();
    await page.goBack();
    await expect(active.locator('#actividades')).toBeVisible();
    await page.goForward();
    await expect(active.locator('#preguntas')).toBeVisible();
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
    await expect(page).toHaveURL(/\/register/);
  });
});
