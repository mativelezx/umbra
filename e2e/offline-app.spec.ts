import { pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

// The whole application in one file: node scripts/export-app.mjs Umbra.html
const file = process.env.UMBRA_APP_FILE;
test.skip(!file, 'Requires UMBRA_APP_FILE, written by scripts/export-app.mjs');

const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
const events = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  const seen: string[] = [];
  events.set(page, seen);
  page.on('pageerror', error => seen.push(error.message.slice(0, 160)));
  page.on('request', request => { if (/^https?:/.test(request.url())) seen.push(request.url()); });
  await page.goto(pathToFileURL(file ?? '').href);
  await expect(page.getByRole('switch', { name: 'Usar tu historia' })).toBeVisible();
});
test.afterEach(({ page }) => { expect(events.get(page)).toEqual([]); });

test('the landing leads to the guide, to the account of Ana and back', async ({ page }) => {
  await page.getByRole('switch', { name: 'Usar tu historia' }).click();
  await expect(page.getByRole('region', { name: 'Ejemplo con y sin tu historia' })).toContainText('Usó solo tu mensaje');
  await page.getByRole('link', { name: /Las ideas de Jung/ }).click();
  await expect(page.getByRole('navigation', { name: 'Temas de la guía' })).toBeVisible();
  const photo = page.getByAltText(/Carl Gustav Jung/);
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);
  await page.goBack();
  await expect(page.getByRole('switch', { name: 'Usar tu historia' })).toBeVisible();

  await link(page, 'Recorrer el ejemplo de Ana').click();
  await expect(page.locator('[data-daily]')).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await link(page, 'Perfil').click();
  await expect(page.getByRole('tab', { name: 'Tu entrevista', exact: true })).toBeVisible();
  await link(page, 'Informe').click();
  await expect(page.getByRole('heading', { name: 'Un informe para llevarte.' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('tab', { name: 'Tu entrevista', exact: true })).toBeVisible();
  // The page and the section survive a reload.
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Tu entrevista', exact: true })).toBeVisible();
  await link(page, 'Salir del ejemplo').click();
  await expect(page.getByRole('switch', { name: 'Usar tu historia' })).toBeVisible();
});

test('the interview, the questionnaire and the account forms open without a connection', async ({ page }) => {
  await link(page, 'Probar sin cuenta').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('describís');
  await page.goBack();
  await page.getByRole('link', { name: /La entrevista/ }).click();
  await expect(page.getByRole('heading', { name: '¿A qué te gustaría darle más lugar en tu vida?' })).toBeVisible();
  await page.goBack();
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Entrar a tu cuenta' })).toBeVisible();
  await page.getByLabel('Correo o usuario').fill('ana@example.com');
  await page.getByLabel('Contraseña').fill('una-clave-ficticia');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(/conexión/i);
  await link(page, 'Crear cuenta').click();
  await expect(page.getByRole('heading', { name: 'Crear tu cuenta' })).toBeVisible();
});
