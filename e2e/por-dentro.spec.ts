import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** The app beside the panel that names who does each job. The app is the real
 * one inside a frame; the panel only watches it. */
const problems = new WeakMap<Page, string[]>();
const app = (page: Page) => page.frameLocator('#app');
const panel = (page: Page) => page.frameLocator('#panel');
const title = (page: Page) => panel(page).getByRole('heading', { level: 1 });

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'It is meant for a projector: the link to it is not shown on a phone');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const seen: string[] = [];
  problems.set(page, seen);
  page.on('pageerror', error => seen.push(error.message.slice(0, 160)));
});
test.afterEach(({ page }) => { expect(problems.get(page) ?? []).toEqual([]); });

test('explains the screen that is open, fits, and stays out of search engines', async ({ page }) => {
  const response = await page.goto('/por-dentro?ver=/interior');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-robots-tag']).toContain('noindex');
  await expect(title(page)).toHaveText('El ejemplo sin cuenta');
  await expect(app(page).locator('[data-daily]')).toBeVisible();
  for (const [who, says] of [['code', 'sigue reglas'], ['database', 'no participa'], ['claude', 'no participa'], ['model', 'no participa']])
    await expect(panel(page).locator(`.actor[data-q="${who}"]`)).toContainText(says);
  expect(await panel(page).locator('main').evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).include('#panel').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map(v => [v.id, v.nodes.slice(0, 2).map(node => node.target)])).toEqual([]);
});

test('hiding the panel gives the app the whole window and does not reload it', async ({ page }) => {
  // Klarway, the browser extension that monitors exams, adds two empty boxes at the start of every page.
  await page.addInitScript(() => {
    if (window.top === window.self) document.addEventListener('DOMContentLoaded', () => document.body.prepend(document.createElement('div'), document.createElement('div')));
  });
  await page.goto('/por-dentro?ver=/recorrido');
  await expect(title(page)).toHaveText('El recorrido sin cuenta');
  for (const part of ['#slot', '#panel']) expect(await page.locator(part).evaluate(node => [node.getBoundingClientRect().top, node.clientHeight])).toEqual([0, 768]);
  await app(page).locator('body').evaluate(() => { document.body.dataset.same = 'yes'; });
  await panel(page).getByRole('button', { name: 'Ocultar este panel' }).click();
  const back = page.getByRole('button', { name: 'Ver quién hace cada trabajo' });
  await expect(back).toBeFocused();
  expect(await page.locator('#slot').evaluate(node => node.clientWidth)).toBe(1366);
  await back.click();
  await expect(title(page)).toBeVisible();
  await expect(app(page).locator('body')).toHaveAttribute('data-same', 'yes');
});

test('in a narrow window the panel waits closed, so it never covers the sign-in form', async ({ page }) => {
  const back = page.getByRole('button', { name: 'Ver quién hace cada trabajo' });
  const covered = () => page.locator('#slot').evaluate(node => window.innerHeight - node.clientHeight);
  await page.setViewportSize({ width: 800, height: 640 });
  await page.goto('/por-dentro?ver=/login');
  await expect(app(page).getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  await expect(back).toBeVisible();
  expect(await covered()).toBe(0);
  // With room for both it opens by itself, and it closes again when the window shrinks.
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(title(page)).toBeVisible();
  await expect(back).toBeHidden();
  await page.setViewportSize({ width: 800, height: 640 });
  await expect(back).toBeVisible();
  // Once someone opens it, the size of the window no longer decides.
  await back.click();
  await expect(title(page)).toBeVisible();
  await page.setViewportSize({ width: 780, height: 640 });
  await expect(back).toBeHidden();
  expect(await covered()).toBeGreaterThan(0);
});

test('opens only addresses of this app, and never itself', async ({ page }) => {
  for (const address of ['https://example.com/', '//example.com', 'javascript:alert(1)', '/por-dentro', '/api/chat']) {
    await page.goto('/por-dentro?ver=' + encodeURIComponent(address));
    await expect(page.locator('#app')).toHaveAttribute('src', new URL('/chat', page.url()).href);
  }
  // Paths that a browser would otherwise read as the address of another site.
  for (const address of ['/.//example.com', '/x/..//example.com', '/./\\example.com']) {
    await page.goto('/por-dentro?ver=' + encodeURIComponent(address));
    const { origin } = new URL(page.url());
    await expect(page.locator('#app')).toHaveAttribute('src', new RegExp('^' + origin.replaceAll('.', '\\.') + '/'));
  }
});

test('the questionnaire without an account says that nothing is sent', async ({ page }) => {
  await page.goto('/por-dentro?ver=/cuestionario');
  await expect(title(page)).toHaveText('El cuestionario sin cuenta');
  for (const who of ['database', 'claude', 'model'])
    await expect(panel(page).locator(`.actor[data-q="${who}"]`)).toContainText('no participa');
});

test('goes back to the app when a link leaves it', async ({ page }) => {
  await page.route('https://example.com/**', route => route.fulfill({
    contentType: 'text/html', headers: { 'x-frame-options': 'DENY' }, body: 'another site',
  }));
  await page.goto('/por-dentro?ver=/recorrido');
  await expect(title(page)).toHaveText('El recorrido sin cuenta');
  const left = page.waitForRequest('https://example.com/');
  await app(page).locator('body').evaluate(() => { setTimeout(() => { window.location.href = 'https://example.com/'; }, 0); });
  await left;
  await expect(page.locator('#app')).toHaveAttribute('src', new URL('/recorrido', page.url()).href);
  await expect(app(page).getByRole('heading').first()).toBeVisible();
  await expect(title(page)).toHaveText('El recorrido sin cuenta');
});

test('the workspace opens it on the same screen and a reload keeps it', async ({ page }) => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'The workspace asks for an account without the demo');
  await page.goto('/plan');
  await page.getByRole('link', { name: 'Ver quién hace cada trabajo' }).click();
  await expect(page).toHaveURL(/\/por-dentro\?ver=\/plan$/);
  await expect(title(page)).toHaveText('Las actividades');
  await expect(app(page).getByRole('navigation').first()).toBeVisible();
  await expect(app(page).getByRole('link', { name: 'Ver quién hace cada trabajo' })).toHaveCount(0);
  await app(page).getByRole('link', { name: 'Perfil', exact: true }).first().click();
  // The profile opens on its first tab, and the panel follows the tab that is open.
  const open = app(page).getByRole('tab', { selected: true });
  await expect(open).toHaveAttribute('aria-label', 'Tu cuestionario');
  await expect(title(page)).toHaveText('Tu cuestionario');
  await expect(page).toHaveURL(/\/por-dentro\?ver=\/dashboard\/perfil$/);
  await app(page).getByRole('tab', { name: 'Tu lectura' }).click();
  await expect(title(page)).toHaveText('Tu lectura');
  await page.reload();
  await expect(app(page).getByRole('tab').first()).toBeVisible();
  await expect(title(page)).toHaveText((await open.getAttribute('aria-label'))!);
});

test('the app opens even if the file that watches it never arrives', async ({ page }) => {
  await page.route('**/por-dentro/hook.js', route => route.abort());
  await page.goto('/por-dentro?ver=/recorrido');
  await expect(app(page).getByRole('heading').first()).toBeVisible();
  await expect(title(page)).toHaveText('El recorrido sin cuenta');
});

test('when the styles get lost on the way it asks for them again, and never shows the sign-in broken', async ({ page }) => {
  // The first request for each file is dropped, as when the connection cuts out for a second.
  const lost = new Set<string>();
  await page.route('**/_next/static/css/**', route => {
    const { pathname } = new URL(route.request().url());
    if (lost.has(pathname)) return route.continue();
    lost.add(pathname);
    return route.abort();
  });
  await page.goto('/por-dentro?ver=/login');
  const enter = app(page).getByRole('button', { name: 'Entrar', exact: true });
  await expect(enter).toBeInViewport();
  await expect(enter).toHaveCSS('background-color', 'rgb(11, 11, 10)');
  expect(lost.size).toBeGreaterThan(0);
});

test('in a low window the whole sign-in form is in sight', async ({ page }) => {
  await page.setViewportSize({ width: 1093, height: 500 });
  await page.goto('/por-dentro?ver=/login');
  await expect(app(page).getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
  await expect(app(page).getByRole('button', { name: 'Entrar', exact: true })).toBeInViewport({ ratio: 1 });
});

test('in a low window the app is drawn smaller, with the story still beside the chat', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 450 });
  await page.goto('/por-dentro?ver=/interior');
  await app(page).getByRole('link', { name: 'Chat', exact: true }).or(app(page).getByRole('button', { name: 'Chat', exact: true })).first().click();
  await app(page).getByRole('button', { name: 'Solo mi mensaje' }).or(app(page).getByRole('radio', { name: 'Solo mi mensaje' })).first().click();
  await expect(app(page).getByText('Hoja en blanco')).toBeVisible();
});

test('reloading the sign-in page keeps where the person was going', async ({ page }) => {
  await page.goto('/por-dentro?ver=/login');
  await expect(app(page).getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  await app(page).locator('body').evaluate(() => { window.location.href = '/recorrido'; });
  await expect(page).toHaveURL(/ver=\/recorrido$/);
  await app(page).locator('body').evaluate(() => { window.location.href = '/login'; });
  await expect(app(page).getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/ver=\/recorrido$/);
});
