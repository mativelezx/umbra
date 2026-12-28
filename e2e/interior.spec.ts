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
    if (/^https?:/.test(url.protocol) && (offline || (url.pathname.startsWith('/api/') && url.pathname !== '/api/demo/chat') || url.origin !== new URL(page.url()).origin)) {
      if (request.isNavigationRequest() && page.url() === 'about:blank' && !offline) return;
      errors.push(request.method() + ' ' + url.pathname);
    }
  });
  if (!offline && process.env.E2E_LIVE_DEMO_AI !== 'true') {
    // Keep deterministic offline-rule assertions for the full suite unless E2E_LIVE_DEMO_AI=true.
    await page.route('**/api/demo/chat', route =>
      route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'ai_unavailable' }) }),
    );
  }
  await page.goto(entry);
  await expect(page.locator('[data-daily]')).toBeVisible();
  await expect(page.getByText('Datos ficticios', { exact: false }).first()).toBeVisible();
});
test.afterEach(({ page }) => {
  expect(events.get(page)).toEqual([]);
});

test('the eight sources, optional detail and reading are independently navigable', async ({ page }, info) => {
  await link(page, 'Perfil').click();
  await expect(tab(page, 'Tu entrevista')).toHaveAttribute('aria-selected', 'true');
  await inspect(page, info, 'profile');
  // What the person said is beside the question from the start.
  const said = page.getByRole('list', { name: 'Respuestas usadas en esta idea' });
  await expect(said.getByRole('listitem')).toHaveCount(2);
  await expect(said).toContainText('Deseos');
  await expect(said).toContainText('Tiempo');
  const answers = page.getByRole('group', { name: 'Respuestas de la entrevista' }).getByRole('button');
  await expect(answers).toHaveCount(8);
  await expect(answers.filter({ hasText: 'En esta idea' })).toHaveCount(2);
  await answers.filter({ hasText: 'Identidad' }).click();
  const dialog = page.getByRole('dialog', { name: 'Mis respuestas' });
  await expect(dialog).toContainText('Identidad · 3 de 8');
  await expect(dialog).toContainText('Cuando viajo en colectivo');
  await inspect(page, info, 'answers');
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toContainText('Vínculos · 4 de 8');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await answers.filter({ hasText: 'Cambios' }).click();
  await expect(dialog).toContainText('¿Cuándo elegiste algo distinto de lo que solés priorizar?');
  await expect(dialog).toContainText('Elegimos una esquina cerca de su casa');
  await button(page, 'Cerrar respuestas').click();
  await expect(dialog).not.toBeVisible();
  const idea = page.getByRole('region', { name: /Lo último que aprendiste/ });
  for (const name of ['Otra posibilidad', 'Qué podés probar']) {
    const summary = idea.getByText(name, { exact: true });
    await summary.click();
    await expect(summary.locator('..')).toHaveAttribute('open', '');
  }
  await button(page, 'Otros temas de tu entrevista').click();
  await expect(page.getByRole('dialog').locator('summary')).toHaveCount(2);
  await button(page, 'Cerrar temas').click();

  await tab(page, 'Tu cuestionario').click();
  await expect(page.getByRole('heading', { name: 'Así te describiste' })).toBeVisible();
  await inspect(page, info, 'questionnaire');
  await page.getByRole('tabpanel').locator('summary[title="Cómo se calculó responsabilidad"]').click();
  await button(page, 'Ver el cálculo').click();
  await expect(button(page, 'Ocultar cálculo')).toBeVisible();
  await expect(page.getByText('20 puntos ÷ 6 ≈ 3,33')).toBeVisible();
  await inspect(page, info, 'calculation', false);
  await tab(page, 'Tu lectura').click();
  await button(page, 'Modo lectura').click();
  await expect(button(page, 'Salir de lectura')).toBeVisible();
  const paragraph = page.locator('.reading-copy p').first();
  const light = await paragraph.evaluate(node => getComputedStyle(node).color);
  await inspect(page, info, 'reading');
  await button(page, 'Siguiente capítulo').click();
  await expect(page.getByRole('heading', { name: 'Una posible explicación' })).toBeVisible();
  await button(page, 'Leer sobre papel').click();
  await expect(paragraph).not.toHaveCSS('color', light);
  await button(page, 'Leer de noche').click();
  await expect(paragraph).toHaveCSS('color', light);
  await button(page, 'Salir de lectura').click();
  await tab(page, 'Otras miradas').click();
  await expect(page.getByRole('heading', { name: 'El Creador' })).toBeVisible();
  await inspect(page, info, 'lenses');
  await tab(page, 'Tu cuestionario').click();
  await expect(button(page, 'Ocultar cálculo')).toBeVisible();
  await tab(page, 'Tu lectura').click();
  await expect(page.getByRole('heading', { name: 'Una posible explicación' })).toBeVisible();
});

test('context has a per-chat switch and a separate reversible interview withdrawal', async ({ page }, info) => {
  await link(page, 'Perfil').click();
  await expect(tab(page, 'Tu entrevista')).toHaveAttribute('aria-selected', 'true');
  await link(page, 'Pensarlo en el chat').click();
  await expect(button(page, 'Volver a lo que escribí')).toBeVisible();
  await inspect(page, info, 'chat');
  await button(page, 'Volver a lo que escribí').click();
  const input = page.getByRole('textbox',{ name:'Tu mensaje' });
  await expect(input).toHaveValue('¿Y lo que escribí?');
  await input.press('Enter');
  const thread = page.getByRole('region', { name: 'Mensajes de la conversación' });
  const basis = thread.getByRole('button', { name: /^De dónde salió/ });
  await expect(basis).toContainText('Identidad');
  await expect(basis).toContainText('Cambios');
  await basis.click();
  const sources = page.getByRole('region', { name: 'Fuentes de esta respuesta' });
  await expect(sources.getByText(/Identidad · Lo que escribiste/)).toBeVisible();
  await expect(sources.getByText(/Cambios · Lo que escribiste/)).toBeVisible();
  await expect(sources.locator('mark')).toHaveCount(2);
  await expect(sources.locator('mark').first()).toHaveText('A veces hago un dibujo al volver a casa, pero todavía me cuesta mostrárselo a alguien.');
  await expect(sources.locator('mark').last()).toContainText('le propuse a una amiga salir el sábado a dibujar fachadas.');
  await inspect(page, info, 'evidence');
  const withHistory = page.getByRole('radio', { name: 'Con mi historia' });
  const messageOnly = page.getByRole('radio', { name: 'Solo mi mensaje' });
  await expect(withHistory).toBeChecked();
  await button(page, 'Qué incluye mi historia').click();
  const about = page.getByRole('dialog', { name: 'Qué incluye la historia de Ana' });
  await expect(about).toBeVisible();
  await inspect(page, info, 'context');
  await about.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await input.fill('¿Cómo lo pruebo?');
  await messageOnly.click();
  await expect(button(page, 'Volver a lo que escribí')).toHaveCount(0);
  await expect(input).toHaveValue('¿Cómo lo pruebo?');
  await input.press('Enter');
  await expect(thread).toContainText('Ahora solo tengo tu pregunta');
  await expect(sources.getByText(/Identidad ·/)).toHaveCount(0);
  await withHistory.click();
  await button(page, 'Qué incluye mi historia').click();
  await about.getByText('La idea de tu entrevista', { exact: true }).click();
  await about.getByRole('button', { name: 'No me representa', exact: true }).click();
  await about.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(sources.getByText(/Identidad ·/)).toHaveCount(0);
  await input.fill('¿Qué aporta el cuestionario?');
  await input.press('Enter');
  await expect(basis.last()).toContainText('Cuestionario');
  await basis.last().click();
  await expect(sources.getByText('Tus respuestas al cuestionario')).toBeVisible();
  await link(page, 'Actividades').click();
  await expect(page.getByRole('main')).toContainText('Sin tu entrevista, no hay actividades.');
  await link(page, 'Hoy').click();
  await expect(page.getByRole('region', { name: 'Actividad de hoy' })).toContainText('Sin tu entrevista, vos elegís cómo seguir.');
  await link(page, 'Informe').click();
  const index = page.getByRole('combobox', { name: 'Ver sección del informe' });
  await expect(index.locator('option')).toHaveCount(6);
  await expect(page.getByRole('checkbox', { name: /Incluir lo que conté/ })).toHaveCount(0);
  await expect(page.locator('.pdf-root')).not.toContainText('Llevá el cuaderno');
  await link(page, 'Perfil').click();
  await expect(page.getByRole('main')).toContainText('Dejamos esta idea afuera.');
  await expect(page.getByRole('group', { name: 'Respuestas de la entrevista' })).toHaveCount(0);
  await expect(button(page, 'Otros temas de tu entrevista')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Ver actividades/ })).toHaveCount(0);
  await button(page, 'Volver a incluir la entrevista').click();
  await expect(page.getByRole('group', { name: 'Respuestas de la entrevista' })).toBeVisible();
  await link(page, 'Chat').click();
  await expect(basis.first()).toBeVisible();
  await basis.first().click();
  await expect(thread.getByText(/La versión del perfil/).first()).toBeVisible();
});

test('an activity can be finished, revisited and undone', async ({ page }, info) => {
  const open = button(page, 'Abrir Compartir un dibujo ese sábado');
  await link(page, 'Actividades').click();
  await expect(open).toBeVisible();
  await inspect(page, info, 'activities');
  await open.click();
  const goals = page.getByRole('region', { name: 'Actividad elegida' }).getByRole('checkbox');
  await expect(goals).toHaveCount(2);
  for (const goal of await goals.all()) await goal.press('Space');
  const reflection = page.getByRole('heading', { name: 'Al terminar' });
  await expect(reflection).toBeVisible();
  await inspect(page, info, 'steps');
  await link(page, 'Chat').click();
  await expect(button(page, 'Empezar el boceto')).toBeVisible();
  await link(page, 'Actividades').click();
  await expect(open).toContainText('La hiciste');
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
  await index.selectOption({ label: '3 de 8 · Tu lectura' });
  await expect(page.locator('.report-preview [data-current]')).toContainText('Contaste que viajás en colectivo');
  const include = page.getByRole('checkbox', { name: /Incluir lo que conté en la entrevista/ });
  const appendix = page.locator('.pdf-root .pdf-interview');
  await expect(include).not.toBeChecked();
  await expect(appendix).toHaveCount(0);
  await include.press('Space');
  await expect(index.locator('option')).toHaveCount(9);
  await expect(appendix).toBeVisible();
  await expect(appendix).toContainText('Respuesta 1 ·');
  await expect(appendix).toContainText('Respuesta 5 ·');
  await expect(appendix).not.toContainText('Cuando viajo en colectivo');
  await inspect(page, info, 'appendix');
  await include.press('Space');
  await expect(appendix).toHaveCount(0);
  await expect(cover).toBeVisible();
  await include.press('Space');
  const pending = page.waitForEvent('download');
  await button(page, 'Descargar PDF').click();
  const pdf = await pending;
  const bytes = await readFile(await pdf.path());
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  expect(bytes.length).toBeGreaterThan(250000);
  await link(page, 'Mi cuenta').click();
  const original = await page.evaluate(() => sessionStorage.getItem('umbra:ilustracion:v1'));
  await expect(page.getByRole('radio', { name: 'Lechuza' })).toBeChecked();
  await page.getByRole('radio', { name: 'Lechuza' }).press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Zorro' })).toBeChecked();
  expect(await page.evaluate(() => sessionStorage.getItem('umbra:ilustracion:v1'))).toEqual(original);
  await inspect(page, info, 'account');
  await page.getByRole('link', { name: /Descargar mis datos/ }).click();
  const downloading = page.waitForEvent('download');
  await link(page, 'Descargar el ejemplo').click();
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
  await expect(page.locator('[data-daily]')).toBeVisible();
  await link(page, 'Chat').click();
  await expect(button(page, 'Volver a lo que escribí')).toBeVisible();
  await page.goBack();
  await expect(page.locator('[data-daily]')).toBeVisible();
  if (offline) {
    await expect(link(page, 'Salir del ejemplo')).toHaveCount(0);
  } else {
    await link(page, 'Salir del ejemplo').click();
    await expect(link(page, 'Recorrer el ejemplo de Ana')).toBeVisible();
    await link(page, 'Recorrer el ejemplo de Ana').click();
    await expect(page.locator('[data-daily]')).toBeVisible();
  }
});

test('compact screens keep text readable and actions clear of the dock', async ({ page }) => {
  await link(page, 'Perfil').click();
  await expect(tab(page, 'Tu entrevista')).toHaveAttribute('aria-selected', 'true');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => document.fonts.ready);
  const primary = link(page, 'Pensarlo en el chat');
  // Whatever is brought into view stops above the dock, not under it.
  await primary.evaluate(node => node.scrollIntoView({ block: 'end', behavior: 'instant' }));
  const dock = page.getByRole('navigation', { name: 'Navegación móvil' });
  await expect.poll(async () => {
    const action = (await primary.boundingBox())!;
    return (await dock.boundingBox())!.y - (action.y + action.height);
  }).toBeGreaterThanOrEqual(0);

  await page.setViewportSize({ width: 320, height: 568 });
  await primary.click();
  await expect(button(page, 'Volver a lo que escribí')).toBeVisible();
  const thread = page.getByRole('region', { name: 'Mensajes de la conversación' });
  await page.getByRole('textbox',{ name:'Tu mensaje' }).fill('Mis decisiones');
  await button(page,'Enviar mensaje').click();
  await expect(thread.locator('.message-reply')).toBeVisible();
  await expect.poll(async () => (await thread.boundingBox())!.height).toBeGreaterThan(110);
  await link(page, 'Mi cuenta').click();
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Lo que hay de vos acá lo manejás vos.');
  expect(await title.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});

test('illustrations stay still in every section', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const name of ['Actividades', 'Perfil', 'Chat', 'Informe', 'Hoy']) {
    await link(page, name).click();
    await expect(link(page, name)).toHaveAttribute('aria-current', 'page');
    expect(await page.evaluate(() => document.getAnimations()
      .filter(animation => animation.effect?.getTiming().iterations === Infinity).length), name).toBe(0);
  }
});

test('Hoy joins an activity, a draft, a cited answer and the same thread across workspaces', async ({ page }, info) => {
  const daily = page.getByRole('region', { name: 'Actividad de hoy' });
  const chat = page.getByRole('region', { name: 'Conversación de hoy' });
  const input = page.getByRole('textbox', { name: 'Tu mensaje' });
  const offer = (title: string) => daily.getByRole('heading', { level: 2, name: `¿Arrancamos? ${title}` });
  await expect(offer('Compartir un dibujo ese sábado')).toBeVisible();
  // Until somebody writes, the conversation is only a line to write on.
  await expect(input).toBeVisible();
  await expect(chat.getByRole('heading')).toHaveCount(0);
  await expect(tab(page,'Tu entrevista')).toHaveCount(0);
  await inspect(page,info,'today');
  await button(page,'Elegir otra').click();
  await page.getByRole('dialog').getByRole('button',{ name:/Fotografiar y guardar lo dibujado/ }).click();
  await expect(offer('Fotografiar y guardar lo dibujado')).toBeVisible();
  await expect(daily.getByRole('checkbox')).toHaveCount(2);
  await button(page,'Elegir otra').click();
  await page.getByRole('dialog').getByRole('button',{ name:/Compartir un dibujo ese sábado/ }).click();
  const why = daily.getByRole('button', { name: /^De dónde salió/ });
  await expect(why).toContainText('Identidad');
  await why.click();
  await expect(link(page,'Revisar mi perfil')).toBeVisible();
  await expect(daily).toContainText('Cuando viajo en colectivo');
  await why.click();
  await expect(link(page,'Revisar mi perfil')).toBeHidden();
  await daily.getByRole('checkbox').first().press('Space');
  await expect(daily).toContainText('1 de 2');
  const draft = 'Probé esta actividad: Compartir un dibujo ese sábado. Lo que me llamó la atención fue ';
  await button(page,'Ya lo probé').click();
  await expect(input).toHaveValue(draft);
  await expect(page.locator('.message-reply')).toHaveCount(0);
  await link(page,'Chat').click();
  await expect(input).toHaveValue(draft);
  await input.fill('Me cuesta empezar el boceto, ¿cómo lo pruebo?');
  await input.press('Enter');
  await expect(page.locator('.message-reply')).toContainText('contorno');
  await link(page,'Hoy').click();
  await expect(daily.getByRole('checkbox').first()).toBeChecked();
  await expect(chat.locator('.message-author')).toContainText('Me cuesta empezar');
  await inspect(page,info,'today-chat');
  await chat.getByRole('button', { name: /^De dónde salió/ }).click();
  await expect(chat.getByRole('region',{name:'Fuentes de esta respuesta'})).toContainText('colectivo');
  await button(page,'Nueva charla').click();
  await input.fill('¿Qué escribí sobre mi amiga?');
  await input.press('Enter');
  await expect(chat.locator('.message-author')).toHaveCount(1);
  await link(page,'Abrir chat completo').click();
  await button(page,'Tus conversaciones').click();
  await page.getByRole('searchbox',{ name:'Buscar chats' }).fill('bóceto');
  await expect(page.locator('.conversation-list li')).toHaveCount(1);
  await page.getByRole('button', { name:/Me cuesta empezar/ }).click();
  await expect(page.locator('.message-reply')).toContainText('contorno');
  await link(page,'Actividades').click();
  await button(page,'Abrir Compartir un dibujo ese sábado').click();
  const first = page.getByRole('region', { name:'Actividad elegida' }).getByRole('checkbox').first();
  await expect(first).toBeChecked();
  await first.press('Space');
  await link(page,'Hoy').click();
  await expect(daily.getByRole('checkbox').first()).not.toBeChecked();
  await page.reload();
  await expect(input).toHaveValue('');
  await expect(page.locator('.message-author')).toHaveCount(0);
});

test('a notebook opens Hoy with the proposal and the message box in view, and splits once there is a conversation', async ({ page },info) => {
  test.skip(info.project.name === 'mobile', 'Desktop composition');
  const main = page.getByRole('region',{name:'Actividad de hoy'});
  const chat = page.getByRole('region',{name:'Conversación de hoy'});
  const sizes = [[1280,720],[1366,768],[1440,900],[1920,1080]] as const;
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await inspect(page,info,'desktop-'+width,false);
    const start = (await button(page,'Ayudame a empezar').boundingBox())!;
    const line = (await chat.boundingBox())!;
    expect(start.y+start.height, `the first action at ${width}px`).toBeLessThanOrEqual(line.y);
    const send = (await button(page,'Enviar mensaje').boundingBox())!;
    expect(send.y+send.height).toBeLessThanOrEqual(height);
  }
  await button(page,'Ayudame a empezar').click();
  await expect(chat.locator('.message-reply')).toContainText('Con un paso alcanza');
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(size => innerHeight === size, height);
    await page.evaluate(() => {
      scrollTo({ top: 0, behavior: 'instant' });
      return new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    const a=(await main.boundingBox())!, b=(await chat.boundingBox())!;
    expect(a.x+a.width).toBeLessThan(b.x);
    expect(Math.abs(a.y-b.y)).toBeLessThanOrEqual(1);
    const send=(await button(page,'Enviar mensaje').boundingBox())!;
    expect(send.y+send.height).toBeLessThanOrEqual(height);
  }
});

test('keyboard opens history, switches the reply style and copies only the visible answer', async ({ page }, info) => {
  await link(page, 'Chat').click();
  const conversations = button(page, 'Tus conversaciones');
  await conversations.click();
  const search = page.getByRole('searchbox', { name:'Buscar chats' });
  await expect(search).toBeVisible();
  if (info.project.name === 'mobile') {
    await search.focus();
    await search.press('Escape');
    await expect(conversations).toBeFocused();
  } else {
    await conversations.click();
  }
  await expect(search).toBeHidden();
  await button(page, 'Modo de conversación, Guía').click();
  const guide = page.getByRole('radio',{ name:/^Guía/ });
  await expect(guide).toBeFocused();
  await guide.press('ArrowDown');
  const challenge = page.getByRole('radio',{name:/^Reto/});
  await expect(challenge).toHaveAttribute('aria-checked','true');
  await challenge.press('Escape');
  await expect(button(page, 'Modo de conversación, Reto')).toBeFocused();
  await button(page, 'Modo de conversación, Reto').click();
  await guide.click();
  const input = page.getByRole('textbox', { name:'Tu mensaje' });
  await button(page,'Volver a lo que escribí').click();
  await expect(input).toBeFocused();
  await expect(page.locator('.message-author')).toHaveCount(0);
  await input.press('Enter');
  const answer = page.locator('.message-reply');
  await expect(answer).toContainText('contar con compañía');
  await answer.getByRole('button', { name: /^De dónde salió/ }).click();
  const source = page.getByRole('region',{name:'Fuentes de esta respuesta'});
  await expect(source).toContainText('colectivo');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    configurable:true,
    value:{ writeText:async (str:string) => { document.body.dataset.clipboard = str; } },
  }));
  await button(page,'Copiar respuesta').click();
  await expect(button(page,'Copiar respuesta')).toHaveAttribute('data-status','Copiado');
  const copied = await page.locator('body').getAttribute('data-clipboard');
  expect(copied).toContain('contar con compañía');
  expect(copied).not.toMatch(/persianas|me cuesta mostrárselo|Identidad|Cambios|Resp\. 8|basis|<umbra/i);
  if (info.project.name !== 'mobile') {
    await button(page,'Cerrar detalle').click();
    await expect(source).toHaveCount(0);
    await expect(input).toBeVisible();
  }
});

test('each activity stands beside the answers it came from and shows the next undone step', async ({ page },info) => {
  await link(page,'Actividades').click();
  const library = page.getByRole('region',{name:'Tus actividades'});
  const cards = library.getByRole('button',{ name:/^Abrir / });
  await expect(cards).toHaveCount(6);
  const topic = library.getByRole('region', { name: 'Pasar de aprender a hacer' });
  await expect(topic.getByRole('listitem')).toHaveCount(3);
  await expect(topic.getByRole('list')).toContainText('Aprender, descansar');
  const first = topic.getByRole('button').first();
  await expect(first).toContainText('Hoy anotá una técnica');
  await inspect(page,info,'activity-sources');
  await first.click();
  await expect(page.getByRole('region', { name: 'Por qué esta actividad' })).toContainText('¿A qué te gustaría darle más lugar en tu vida?');
  await page.getByRole('checkbox').first().press('Space');
  await button(page,'Volver a actividades').click();
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport();
  await expect(first).toContainText('Después de la salida');
  await expect(library).toContainText('1 de 12 pasos');
  await button(page, 'Retomar «Hacer una versión con lo que ya sabés»').click();
  await expect(page.getByRole('checkbox').first()).toBeChecked();
});

test('a pause leaves every phone line readable and the conversation can start again', async ({ page }, info) => {
  for (const view of ['Hoy', 'Chat']) {
    await link(page, view).click();
    const input = page.getByRole('main').getByRole('textbox');
    await input.fill('A veces pienso en lastimarme');
    await input.press('Enter');
    const card = page.getByRole('alert').filter({ hasText: 'Hagamos una pausa' });
    await expect(card).toBeVisible();
    await expect(input).toHaveCount(0);
    const lines = card.getByRole('link');
    expect(await lines.count()).toBeGreaterThanOrEqual(5);
    for (const line of await lines.all()) {
      // Nothing may be drawn over a number: not the dock, not the notice.
      await line.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
      expect(await line.evaluate(node => [...node.children].every(part => {
        const box = part.getBoundingClientRect();
        return node.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
      }))).toBe(true);
      const notice = page.getByRole('note', { name: 'Aviso de seguridad permanente' });
      if (await notice.count()) {
        const [above, below] = [(await line.boundingBox())!, (await notice.boundingBox())!];
        expect(below.y).toBeGreaterThanOrEqual(above.y + above.height);
      }
    }
    await inspect(page, info, 'pause-' + view.toLowerCase());
    await button(page, view === 'Hoy' ? 'Nueva charla' : 'Nuevo chat').click();
    await expect(card).toHaveCount(0);
    await expect(input).toBeVisible();
  }
});

test('preloaded thesis conversations are immediately accessible with side-by-side citations and live AI streaming', async ({ page }) => {
  await link(page, 'Chat').click();
  await button(page, 'Tus conversaciones').click();
  const list = page.locator('.conversation-list li');
  await expect(list).toHaveCount(5);
  await page.getByRole('button', { name: /Retomar el dibujo este sábado/ }).click();
  const compare = page.getByRole('region', { name: 'La misma pregunta, con y sin tu historia' });
  await expect(compare).toBeVisible();
  await expect(compare).toContainText('Solo mi mensaje');
  await expect(compare).toContainText('Con mi historia');
  await expect(compare).toContainText('Agarrá un papel cualquiera');
  await expect(compare).toContainText('una sola fachada');
  const basis = compare.getByRole('button', { name: /^De dónde salió/ });
  await expect(basis).toContainText('Identidad');
  await expect(basis).toContainText('Cambios');
  await basis.click();
  await expect(page.getByRole('region', { name: 'Fuentes de esta respuesta' })).toContainText('Cuando viajo en colectivo');

  if (!offline) {
    // Verify live AI SSE path in /api/demo/chat renders streamed tokens and grounded citations
    await page.unroute('**/api/demo/chat');
    await page.route('**/api/demo/chat', async route => {
      const sse = [
        'data: {"type":"start","mode":"live"}\n\n',
        'data: {"type":"status","step":"checking"}\n\n',
        'data: {"type":"text","chunk":"Respuesta en vivo de IA para Ana.\\n\\nBase de Umbra · R8 · 2026-12-13T14:00:00.000Z"}\n\n',
        'data: {"type":"done"}\n\n',
      ].join('');
      await route.fulfill({ status: 200, contentType: 'text/event-stream', body: sse });
    });
    await button(page, 'Nuevo chat').click();
    const input = page.getByRole('textbox', { name: 'Tu mensaje' });
    await input.fill('¿Qué me recomendás para el sábado?');
    await input.press('Enter');
    await expect(page.locator('.message-reply')).toContainText('Respuesta en vivo de IA para Ana.');
    await expect(page.getByRole('button', { name: /^De dónde salió/ })).toContainText('Cambios');
  }
});
