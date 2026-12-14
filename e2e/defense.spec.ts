import { expect, test } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import results from '../scripts/defense/results.json';
import { BFI2S_ITEMS, bfi2sContributions, bfi2sPoints } from '../lib/assessment/bfi2s';
import { sampleReport } from '../lib/demo/interior';

const offline = process.env.UMBRA_OFFLINE_DEFENSE;
const address = offline ? pathToFileURL(offline).href : '/defensa';
const fixed = (value: number) => value.toFixed(2).replace('.', ',');

test('a jury can follow the evidence, change a worked example, and enter the fictional demo', async ({ page, context }) => {
  test.setTimeout(60_000);
  const issues: string[] = [];
  const traffic: string[] = [];
  page.on('pageerror', error => issues.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && request.resourceType() !== 'document') traffic.push(request.resourceType());
  });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (offline) await context.route(/^https?:/, route => route.abort());
  const response = await page.goto(address);
  if (!offline) {
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toContain('noindex');
  }
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  const active = page.locator('.slide.active');
  const go = async (n: number) => {
    await page.locator('#toolbar [data-act=menu]').click();
    await page.locator(`#toc [data-to="${n}"]`).click();
    await expect(active).toHaveAttribute('data-n', String(n));
  };
  await expect(page.locator('.slide')).toHaveCount(38);
  for (let n = 31; n <= 38; n++) {
    const parent = await page.locator(`.slide[data-n="${n}"] [data-to]`).first().getAttribute('data-to');
    expect(Number(parent)).toBeGreaterThan(0);
    expect(Number(parent)).toBeLessThanOrEqual(30);
  }
  await expect(page.locator('.slide[data-n="24"] .source')).toContainText('96');
  await expect(page.locator('.slide[data-n="15"] .source')).toContainText('70');

  await expect(active.locator('h1')).toContainText('Plataforma web');
  await expect(page.locator('.source')).toHaveCount(37);
  await go(2);
  await expect(active.locator('h2')).toContainText('Una sugerencia cambia cuando');
  await expect(active).toContainText('mostrar un dibujo');
  await expect(page.locator('.slide h2').filter({ hasText: '¿' })).toHaveCount(0);
  await expect(page.locator('.slide .source').filter({ hasText: /septiembre|diciembre|reentrega/i })).toHaveCount(0);
  await go(5);
  await expect(active.locator('.principles svg')).toHaveCount(4);
  await expect(active.locator('.principles img')).toHaveCount(0);
  await go(7);
  await expect(active.locator('.headbox')).toHaveCount(5);
  await expect(active).toContainText('DistilBERT');
  await expect(active).toContainText('ridge_v1');
  await expect(active).toContainText('se evaluó por separado');
  await go(8);
  await expect(active.locator('.box')).toHaveCount(5);
  await expect(active.locator('path.edge')).toHaveCount(8);
  await go(9);
  await expect(active.locator('.seqhead')).toHaveCount(5);
  await expect(active.locator('path.edge')).toHaveCount(8);
  await go(11);
  await expect(active).toContainText('las respuestas 3 y 8');
  await expect(active).toContainText('un objeto cercano');
  await expect(active).toContainText('una fachada');
  await go(28);
  await expect(active).toContainText('68 registros de dos cuentas');
  await expect(active).toContainText('El correo se limitó al titular');
  await expect(active).toContainText('El acceso posterior fue rechazado');
  await go(12);
  // The account and the thesis now share the same six answers.
  const domain = 'conscientiousness';
  await expect(active).toContainText('Ana · pág. 26');
  await expect(active.locator('#addition')).toHaveText('4 + 3 + 5 + 3 + 2 + 3 = 20');
  const checkExample = async (values: number[], exampleItem: number) => {
    const rows = bfi2sContributions(values, domain);
    await expect(active.locator('#out')).toHaveText(fixed(bfi2sPoints(values, domain) / 6));
    await expect(active.locator('#phrase')).toContainText(BFI2S_ITEMS[exampleItem - 1]);
    await expect(active.locator('[data-item] strong')).toHaveText(rows.map(row => String(row.contribution)));
    const changed = values.slice();
    changed[exampleItem - 1] = 2;
    await active.locator('[data-rate="2"]').click();
    await expect(active.locator('#out')).toHaveText(fixed(bfi2sPoints(changed, domain) / 6));
    await active.locator('#resetScale').click();
    await expect(active.locator('#out')).toHaveText(fixed(bfi2sPoints(values, domain) / 6));
  };
  await expect(active.locator('#out')).toHaveText('3,33');
  await checkExample(sampleReport.answers, 23);
  await active.locator('[data-item="0"]').click();
  await checkExample(sampleReport.answers, 4);
  await go(31);
  await expect(active).toContainText('20 ÷ 6 = 3,33');
  await go(14);
  await expect(active.locator('mark').nth(0)).toContainText('todavía me cuesta mostrárselo');
  await expect(active.locator('mark').nth(1)).toContainText('le propuse a una amiga salir el sábado');
  await go(27);
  await expect(active).toContainText('filtro previo');
  await expect(active).toContainText('86,2 %');
  await expect(active).not.toContainText('Reglas solas');
  await go(17);
  await expect(active).toContainText('transcripciones del habla');
  await go(19);
  await active.locator('[data-document="2"]').click();
  await expect(active.locator('.terms')).toContainText('miro fachadas');
  await expect(active.locator('.weight').first()).toHaveText('0,424');
  await go(20);
  await expect(active.locator('.embedmap i')).toHaveCount(2 * 768);
  await go(21);
  await active.locator('#ridge-slide').fill('0');
  await expect(active.locator('#ridge-y')).toHaveText('50,00');
  await go(23);
  await active.locator('#flip').click();
  await expect(active.locator('#dist-num')).toHaveText('10');
  await go(24);
  expect(await active.locator('.col strong').allTextContents()).toEqual(
    results.flatMap(row => row.mae.slice(0, 3).map(fixed)),
  );
  await go(26);
  await expect(active).toContainText('entre esos dos pasos');
  await expect(active).toContainText('HTTP 409');
  await expect(active).not.toContainText('Pestaña');
  await go(15);
  await active.locator('[data-demo]').click();
  const workspace = page.frameLocator('#demo iframe');
  await expect(workspace.getByText('Compartir un dibujo ese sábado', { exact: true }).first()).toBeVisible();
  await workspace.getByRole('link', { name: 'Chat', exact: true }).first().click();
  const message = workspace.getByRole('textbox', { name: 'Tu mensaje' });
  await message.fill('¿Y lo que escribí?');
  await message.press('Enter');
  await workspace.getByText('¿En qué se basó?', { exact: true }).last().click();
  await expect(workspace.locator('mark')).toHaveCount(2);
  await page.locator('#returnDemo').click();
  await expect(active).toHaveAttribute('data-n', '15');
  await go(30);
  await active.locator('[data-act=menu]').click();
  await expect(page.locator('#toc')).toBeVisible();
  await page.locator('#toc [data-to="38"]').click();
  await expect(active.locator('a[href^="https:"]')).toHaveCount(9);
  expect(traffic).toEqual([]);
  expect(issues).toEqual([]);
});
