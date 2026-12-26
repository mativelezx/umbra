import { expect, test } from '@playwright/test';

/** The presentation at /defensa. It has two versions with the same keys: the 3D
 * one and a light one, with an image per key, for computers without a graphics
 * card. The browser of these tests has none, so the first must hand over. */
type Deck = { n: number; k: number; MAIN: number; TOTAL: number; pasos: (n: number) => number };
declare global { interface Window { UMBRA?: Deck } }
const ready = (page: import('@playwright/test').Page) => page.waitForFunction(() => window.UMBRA, null, { timeout: 40_000 });

test('opens on a computer without 3D, on the same screen, and stays out of search engines', async ({ page }) => {
  test.setTimeout(70_000);
  const response = await page.goto('/defensa#5.1');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-robots-tag']).toContain('noindex');
  await ready(page);
  expect(await page.evaluate(() => [window.UMBRA?.n, window.UMBRA?.k])).toEqual([4, 1]);
});

test('every key has its picture and nothing else is asked for', async ({ page }) => {
  test.setTimeout(90_000);
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(error.message));
  page.on('response', response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
  page.on('request', request => { if (new URL(request.url()).origin !== new URL(page.url()).origin && page.url() !== 'about:blank' && /^http/.test(request.url())) problems.push(request.url()); });
  await page.goto('/defensa/liviana');
  await ready(page);
  const keys = await page.evaluate(() => { const deck = window.UMBRA as Deck; return Array.from({ length: deck.MAIN }, (_, n) => Array.from({ length: deck.pasos(n) + 1 }, (_, k) => `${n + 1}-${k}`)).flat(); });
  expect(keys.length).toBeGreaterThan(70);
  for (const key of keys) {
    await expect(page.locator(`#fotos img.ya[src$="/${key}.webp"]`)).toBeVisible();
    await page.keyboard.press('ArrowRight');
  }
  // The reserve sheets, opened as in the room: a zero, the number and Enter.
  const reserve = await page.evaluate(() => { const deck = window.UMBRA as Deck; return deck.TOTAL - deck.MAIN; });
  expect(reserve).toBeGreaterThan(20);
  for (let n = 1; n <= reserve; n++) {
    for (const digit of `0${n}`) await page.keyboard.press(digit);
    await page.keyboard.press('Enter');
    await expect(page.locator(`#r${n}`)).toBeVisible();
    await expect.poll(() => page.locator(`#r${n} img`).evaluateAll(nodes => nodes.filter(node => !(node as HTMLImageElement).naturalWidth).length)).toBe(0);
  }
  expect(problems).toEqual([]);
});

test('once it says everything is saved, it goes on without a connection', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'The room has Chrome; WebKit here does not play this video');
  test.setTimeout(70_000);
  await page.goto('/defensa/liviana');
  await ready(page);
  await expect(page.locator('#estado')).toHaveText('Todo guardado: ya no necesita internet', { timeout: 40_000 });
  await context.setOffline(true);
  // The other version is out of reach: it says so and stays, instead of leaving the room without a presentation.
  await page.keyboard.press('l');
  await expect(page.locator('#aviso')).toBeVisible();
  await expect(page).toHaveURL(/\/defensa\/liviana/);
  await page.keyboard.press('v');
  await expect(page.locator('#cine video')).toHaveAttribute('src', /^blob:/);
  await page.keyboard.press('v');
  for (const key of ['3', '7', 'Enter']) await page.keyboard.press(key);
  await expect(page.locator('#fotos img.ya[src$="/37-0.webp"]')).toBeVisible();
  // With the menu open, an arrow closes it and does not move the screen behind it.
  await page.keyboard.press('r');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#menu')).toBeHidden();
  expect(await page.evaluate(() => window.UMBRA?.n)).toBe(36);
  await context.setOffline(false);
});

test('the addresses that came with the submitted version still lead somewhere', async ({ request }) => {
  for (const [old, now] of [['/defensa.pdf', '/defensa/Umbra-presentacion.pdf'], ['/defensa.html', '/defensa'], ['/defensa-recorrido.mp4', '/defensa/material/demo-respaldo.mp4']]) {
    const response = await request.get(old);
    expect(response.status()).toBe(200);
    expect(new URL(response.url()).pathname).toBe(now);
  }
});

test('the presenter notes are not in the public version', async ({ page, request }) => {
  for (const address of ['/defensa/index.html', '/defensa/liviana.html']) {
    const html = await (await request.get(address)).text();
    for (const private_ of ['SI PREGUNTAN', 'SI NO APARECE', 'Buenas tardes. Soy', '/Users/', 'Contraseña']) expect(html).not.toContain(private_);
  }
  await page.goto('/defensa/liviana');
  await ready(page);
  await page.keyboard.press('p');
  await page.waitForTimeout(400);
  expect(page.context().pages()).toHaveLength(1);
});
