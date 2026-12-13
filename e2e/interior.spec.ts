import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const offline = process.env.UMBRA_INTERIOR_FILE;
const entry = offline ? pathToFileURL(offline).href : '/interior';
const capture = process.env.UMBRA_CAPTURE_DIR;
const events = new WeakMap<Page, string[]>();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

async function inspect(page: Page, info: TestInfo, view: string, check = true) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(img => img.complete).map(img => img.decode().catch(() => undefined)));
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  if (capture) await page.screenshot({ path: `${capture}/${info.project.name}-inside-${view}.png`, scale: 'css' });
  if (check && !offline) {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect.soft(violations.map(v => [v.id, ...v.nodes.slice(0, 2).map(n => [n.target, n.failureSummary])]), view).toEqual([]);
  }
}

test.beforeEach(async ({ page }, info) => {
  await page.setViewportSize(info.project.name === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  events.set(page, errors);
  page.on('pageerror', error => errors.push(error.message.slice(0, 100)));
  page.on('request', request => {
    const url = new URL(request.url());
    if (/^https?:/.test(url.protocol) && (offline || url.pathname.startsWith('/api/') || url.origin !== new URL(page.url()).origin)) {
      if (request.isNavigationRequest() && page.url() === 'about:blank' && !offline) return;
      errors.push(request.method() + ' ' + url.pathname);
    }
  });
  await page.goto(entry);
  await expect(tab(page, 'Tu entrevista')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Datos ficticios', { exact: false }).first()).toBeVisible();
});
test.afterEach(({ page }) => {
  expect(events.get(page)).toEqual([]);
});

test('the eight sources, optional detail and reading are independently navigable', async ({ page }, info) => {
  const mobile = info.project.name === 'mobile';
  await inspect(page, info, 'profile');
  if (mobile) {
    const action = (await link(page, 'Pensarlo en el chat').boundingBox())!;
    const dock = (await page.getByRole('navigation', { name: 'Navegación móvil' }).boundingBox())!;
    expect(action.y + action.height).toBeLessThanOrEqual(dock.y);
    await button(page, 'Explorar mis 8 respuestas').click();
    await button(page, 'Ver Identidad, respuesta 3').click();
  } else {
    const pins = page.getByRole('group', { name: 'Respuestas de la entrevista' });
    await expect(pins.getByRole('button')).toHaveCount(8);
    await expect(pins.getByRole('button', { name: /usada en esta idea/ })).toHaveCount(2);
    await button(page, 'Respuesta 3, Identidad').click();
  }
  const dialog = page.getByRole('dialog', { name: 'Mis respuestas' });
  await expect(dialog).toContainText('En los viajes en colectivo');
  await inspect(page, info, 'answers');
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toContainText('Vínculos · 4 de 8');
  await button(page, 'Ver Cambios, respuesta 8').click();
  await expect(dialog).toContainText('Ya elegimos la esquina.');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await page.getByText('¿De dónde sale?', { exact: true }).first().click();
  await expect(page.getByRole('tabpanel').getByText(/Respuesta 1 ·/)).toBeVisible();
  await expect(page.getByRole('tabpanel').getByText(/Respuesta 5 ·/)).toBeVisible();
  await inspect(page, info, 'comparison', false);
  for (const name of ['Otra posibilidad', 'Qué podés probar']) {
    const summary = page.getByText(name, { exact: true }).first();
    await summary.click();
    await expect(summary.locator('..')).toHaveAttribute('open', '');
  }
  await button(page, 'Otros temas de tu entrevista').click();
  await expect(page.getByRole('dialog').locator('summary')).toHaveCount(2);
  await button(page, 'Cerrar temas').click();

  await tab(page, 'Tu cuestionario').click();
  await expect(page.getByRole('heading', { name: 'Así te describiste' })).toBeVisible();
  await inspect(page, info, 'questionnaire');
  await page.getByRole('tabpanel').locator('summary[title]').first().click();
  await button(page, 'Ver el cálculo').click();
  await expect(button(page, 'Ocultar cálculo')).toBeVisible();
  await inspect(page, info, 'calculation', false);
  await tab(page, 'Tu lectura').click();
  await button(page, 'Modo lectura').click();
  await expect(button(page, 'Salir de lectura')).toBeVisible();
  const paragraph = page.locator('.reading-copy p').first();
  await expect(paragraph).toHaveCSS('color', 'rgb(238, 238, 238)');
  await inspect(page, info, 'reading');
  await button(page, 'Siguiente sección').click();
  await expect(page.getByRole('heading', { name: 'Cómo te movés por el mundo' })).toBeVisible();
  await button(page, 'Leer sobre papel').click();
  await expect(paragraph).not.toHaveCSS('color', 'rgb(238, 238, 238)');
  await button(page, 'Leer de noche').click();
  await expect(paragraph).toHaveCSS('color', 'rgb(238, 238, 238)');
  await button(page, 'Salir de lectura').click();
  await tab(page, 'Otras miradas').click();
  await expect(page.getByRole('heading', { name: 'Una mirada simbólica' })).toHaveCSS('color', 'rgb(23, 23, 22)');
  await inspect(page, info, 'lenses');
  await tab(page, 'Tu cuestionario').click();
  await expect(button(page, 'Ocultar cálculo')).toBeVisible();
  await tab(page, 'Tu lectura').click();
  await expect(page.getByRole('heading', { name: 'Cómo te movés por el mundo' })).toBeVisible();
});

test('context has a per-chat switch and a separate reversible interview withdrawal', async ({ page }, info) => {
  await link(page, 'Pensarlo en el chat').click();
  await expect(button(page, '¿Y lo que escribí?')).toBeVisible();
  await inspect(page, info, 'chat');
  await button(page, '¿Y lo que escribí?').click();
  await page.getByText('¿En qué se basó?', { exact: true }).click();
  const thread = page.getByRole('region', { name: 'Mensajes de la conversación' });
  await expect(thread.getByText(/Respuesta 3 · Lo que escribiste/)).toBeVisible();
  await expect(thread.getByText(/Respuesta 8 · Lo que escribiste/)).toBeVisible();
  await inspect(page, info, 'evidence');
  await button(page, 'Qué usa el chat').click();
  const toggle = page.getByRole('checkbox', { name: 'Usar el perfil de Ana' });
  await inspect(page, info, 'context');
  await toggle.uncheck();
  await button(page, 'Cerrar contexto').click();
  await expect(button(page, '¿Y lo que escribí?')).toHaveCount(0);
  await button(page, '¿Cómo lo pruebo?').click();
  await expect(thread).toContainText('Ahora solo tengo tu pregunta');
  await expect(thread.getByText(/Respuesta 3 ·/)).toHaveCount(0);
  await button(page, 'Solo mi mensaje').click();
  await toggle.check();
  await button(page, 'No me representa').click();
  await button(page, 'Cerrar contexto').click();
  await expect(thread.getByText(/Respuesta 3 ·/)).toHaveCount(0);
  await expect(button(page, '¿Qué relacionaste?')).toHaveCount(0);
  await button(page, '¿Qué aporta el cuestionario?').click();
  await thread.getByText('¿En qué se basó?', { exact: true }).last().click();
  await expect(thread.getByText(/BFI-2-S · Tus respuestas/)).toBeVisible();
  await link(page, 'Actividades').click();
  await expect(page.getByRole('main')).toContainText('Al retirar la entrevista');
  await link(page, 'Informe').click();
  const index = page.getByRole('combobox', { name: 'Ver sección del informe' });
  await expect(index.locator('option')).toHaveCount(6);
  await expect(page.getByRole('checkbox', { name: /Incluir la propuesta/ })).toHaveCount(0);
  await expect(page.locator('.pdf-root')).not.toContainText('cuaderno abierto');
  await link(page, 'Mi resultado').click();
  await expect(page.getByRole('main')).toContainText('Dejamos esta idea afuera.');
  await expect(button(page, 'Explorar mis 8 respuestas')).toHaveCount(0);
  await expect(button(page, 'Otros temas de tu entrevista')).toHaveCount(0);
  await button(page, 'Volver a incluir la entrevista').click();
  await expect(button(page, 'Explorar mis 8 respuestas')).toBeVisible();
  await link(page, 'Chat').click();
  await expect(button(page, '¿Y lo que escribí?')).toBeVisible();
  await thread.getByText('¿En qué se basó?', { exact: true }).first().click();
  await expect(thread.getByText(/La versión del perfil/).first()).toBeVisible();
});

test('an activity can be finished, revisited and undone', async ({ page }, info) => {
  const open = button(page, 'Abrir Un boceto de diez minutos');
  await link(page, 'Actividades').click();
  await expect(open).toBeVisible();
  await inspect(page, info, 'activities');
  await open.click();
  const goals = page.getByRole('region', { name: 'Actividad elegida' }).getByRole('checkbox');
  await expect(goals).toHaveCount(3);
  for (const goal of await goals.all()) await goal.press('Space');
  const reflection = page.getByRole('heading', { name: 'Al terminar' });
  await expect(reflection).toBeVisible();
  await inspect(page, info, 'steps');
  await link(page, 'Chat').click();
  await expect(button(page, '¿Cómo lo pruebo?')).toBeVisible();
  await link(page, 'Actividades').click();
  await open.click();
  await expect(reflection).toBeVisible();
  await goals.nth(1).press('Space');
  await expect(reflection).not.toBeVisible();
  await expect(goals.nth(0)).toBeChecked();
  await button(page, 'Volver a actividades').click();
  await expect(open).toBeVisible();
});

test('the page preview is legible and the report and data downloads are real', async ({ page }, info) => {
  await link(page, 'Informe').click();
  const index = page.locator('select[aria-label="Ver sección del informe"]');
  await expect(index.locator('option')).toHaveCount(8);
  const cover = page.locator('.report-preview .pdf-cover');
  await expect(cover).toContainText('datos ficticios');
  await expect.poll(async () => (await cover.boundingBox())?.width).toBeGreaterThan(200);
  await expect.poll(async () => (await cover.boundingBox())?.width).toBeLessThan(page.viewportSize()!.width);
  await inspect(page, info, 'report');
  await index.selectOption({ label: '3 / 8 · Tu lectura' });
  await expect(page.locator('.report-preview [data-current]')).toContainText('Desde el colectivo');
  const include = page.getByRole('checkbox', { name: /Incluir la propuesta de la entrevista/ });
  const appendix = page.locator('.pdf-root .pdf-interview');
  await expect(include).not.toBeChecked();
  await expect(appendix).toHaveCount(0);
  await include.check();
  await expect(index.locator('option')).toHaveCount(9);
  await expect(appendix).toBeVisible();
  await expect(appendix).toContainText('Respuesta 1 ·');
  await expect(appendix).toContainText('Respuesta 5 ·');
  await expect(appendix).not.toContainText('En los viajes en colectivo');
  await inspect(page, info, 'appendix');
  await include.uncheck();
  await expect(appendix).toHaveCount(0);
  await expect(cover).toBeVisible();
  await include.check();
  const pending = page.waitForEvent('download');
  await button(page, 'Descargar PDF').click();
  const pdf = await pending;
  const bytes = await readFile(await pdf.path());
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  expect(bytes.length).toBeGreaterThan(250000);
  await link(page, 'Mi cuenta').click();
  const original = await page.evaluate(() => sessionStorage.getItem('umbra:ilustracion:v1'));
  await expect(page.getByRole('radio', { name: 'Lechuza' })).toBeChecked();
  await page.locator('.fauna-picker label').filter({ hasText: 'Zorro' }).click();
  await expect(page.getByRole('radio', { name: 'Zorro' })).toBeChecked();
  expect(await page.evaluate(() => sessionStorage.getItem('umbra:ilustracion:v1'))).toEqual(original);
  await inspect(page, info, 'account');
  await page.getByRole('link', { name: /Bajar todos mis datos/ }).click();
  const downloading = page.waitForEvent('download');
  await link(page, 'Descargar ejemplo en JSON').click();
  const data = JSON.parse(await readFile(await (await downloading).path(), 'utf8'));
  expect(data.example).toBe(true);
  expect(data.sources).toHaveLength(9);
  expect(data.report.answers).toHaveLength(30);
  expect(data.activities).toHaveLength(3);
  expect(data).not.toHaveProperty('email');
  await link(page, 'Volver a mi cuenta').click();
  await expect(page.getByRole('radio', { name: 'Zorro' })).toBeChecked();
});

test('the public tour does not open a private route or accept data via a fragment', async ({ page }) => {
  await page.evaluate(() => { location.hash = 'settings/delete?profile=123'; });
  await expect(tab(page, 'Tu entrevista')).toHaveAttribute('aria-selected', 'true');
  await link(page, 'Chat').click();
  await expect(button(page, '¿Y lo que escribí?')).toBeVisible();
  await page.goBack();
  await expect(tab(page, 'Tu entrevista')).toHaveAttribute('aria-selected', 'true');
  if (offline) {
    await expect(link(page, 'Salir del ejemplo')).toHaveCount(0);
  } else {
    await link(page, 'Salir del ejemplo').click();
    await expect(link(page, 'Ver por dentro')).toBeVisible();
    await link(page, 'Ver por dentro').click();
    await expect(tab(page, 'Tu entrevista')).toBeVisible();
  }
});

test('compact screens keep text readable and actions clear of the dock', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => document.fonts.ready);
  const primary = link(page, 'Pensarlo en el chat');
  const dock = page.getByRole('navigation', { name: 'Navegación móvil' });
  await expect.poll(async () => {
    const action = (await primary.boundingBox())!;
    return (await dock.boundingBox())!.y - (action.y + action.height);
  }).toBeGreaterThanOrEqual(0);

  await page.setViewportSize({ width: 320, height: 568 });
  await primary.click();
  await expect(button(page, '¿Y lo que escribí?')).toBeVisible();
  const thread = page.getByRole('region', { name: 'Mensajes de la conversación' });
  expect((await thread.boundingBox())!.height).toBeGreaterThan(110);
  await link(page, 'Mi cuenta').click();
  const title = page.getByRole('heading', { name: 'Configuración' });
  await expect(title).toBeVisible();
  expect(await title.evaluate(node => node.getBoundingClientRect().height / parseFloat(getComputedStyle(node).lineHeight))).toBeLessThan(1.1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});

test('the illustration pause persists between sections and respects reduced motion', async ({ page }) => {
  const shell = page.locator('.workspace-transition');
  const portrait = page.locator('[data-scene-motion]:visible').first();
  await expect(portrait).toHaveAttribute('data-scene-motion', 'reduced');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(portrait).toHaveAttribute('data-scene-motion', 'running');
  await button(page, 'Pausar ilustración').first().click();
  await expect(portrait).toHaveAttribute('data-scene-motion', 'paused');
  await link(page, 'Actividades').click();
  await expect(button(page, 'Abrir Un boceto de diez minutos')).toBeVisible();
  await expect(portrait).toHaveAttribute('data-scene-motion', 'paused');
  await expect(shell).toHaveAttribute('data-workspace-motion', 'quiet');
  await button(page, 'Reproducir ilustración').first().click();
  await expect(portrait).toHaveAttribute('data-scene-motion', 'running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(portrait).toHaveAttribute('data-scene-motion', 'reduced');
});
