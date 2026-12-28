import { test, expect, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pathToFileURL } from 'node:url';

const offline = process.env.UMBRA_OFFLINE_EXAMPLE;
const location = offline ? pathToFileURL(offline).href : '/recorrido';

async function capture(page: Page, info: TestInfo, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  if (process.env.UMBRA_CAPTURE_DIR) {
    await page.screenshot({ path: `${process.env.UMBRA_CAPTURE_DIR}/${info.project.name}-portrait-${name}.png`, fullPage: true, scale: 'css' });
  }
}
async function scan(page: Page) {
  if (offline) return; // axe injects a frame, forbidden by the offline CSP
  const result = await new AxeBuilder({ page }).include('main').analyze();
  expect(result.violations.filter(v => ['critical', 'serious'].includes(v.impact ?? ''))
    .map(v => ({ id: v.id, nodes: v.nodes.map(n => [n.target, n.failureSummary]) }))).toEqual([]);
}

test('explore eight topics, trace three distinct readings and control the chat', async ({ page }, info) => {
  const errors: string[] = [];
  const remote: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    if (r.method() !== 'GET' || (offline && r.url().startsWith('http'))) remote.push(r.url().slice(0,120));
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(location);
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  const next = () => button('Continuar').click();
  await expect(button('Crear algo')).toBeVisible();
  await capture(page, info, 'start');
  await scan(page);
  await expect(button('Continuar')).toBeDisabled();
  await button('Crear algo').click();
  await button('Aprender').click();
  await button('Moverme').click();
  await expect(page.getByText(/Ya elegiste dos/)).toBeVisible();
  await button('Aprender').click();
  await capture(page, info, 'choice');
  await next();
  await expect(button('Continuar')).toBeDisabled();
  await button('A solas').click();
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext','A solas');
  await capture(page,info,'energy');
  await scan(page);
  await next();
  await page.getByRole('textbox').fill('En confianza me gusta escribir historias para mis sobrinos sobre el mar.');
  await capture(page,info,'writing');
  await next();
  await button(/Que me escuche/).click();
  await capture(page,info,'bonds');
  await next();
  await button('No tuve tiempo libre').click();
  await button('Aprender').click();
  await expect(button('No tuve tiempo libre')).toHaveAttribute('aria-pressed','false');
  await capture(page,info,'time');
  await next();
  for (const title of ['Lo que me entusiasma','Cuánta libertad me deja','Cómo afecta a otras personas','Lo que voy a poder sostener']) {
    await page.locator('ol button[aria-pressed=false]').filter({hasText: title}).click();
  }
  await button('Subir Cuánta libertad me deja').click();
  await expect(page.getByRole('listitem').first()).toContainText('Cuánta libertad');
  await capture(page,info,'ranking');
  await scan(page);
  await next();
  await button(/Dos caminos/).click();
  await capture(page,info,'pictures');
  await next();
  await expect(page.getByRole('heading',{name:/forma en que elegís/})).toBeVisible();
  await page.getByRole('textbox').fill('Ahora me doy más tiempo para decidir y escucho otras opiniones.');
  await button('Ver mi recorrido').click();
  // The two answers behind each idea stand beside it, under the same light.
  const said = page.getByRole('list', { name: 'Respuestas usadas en esta idea' }).getByRole('listitem');
  await expect(button('Deseos y tiempo')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByText(/Aprender puede acercarte/)).toBeVisible();
  await expect(said).toHaveText(['Deseos: Crear algo', 'Tiempo: Aprender']);
  await capture(page,info,'reading');
  await scan(page);
  await button('Decidir hoy').click();
  await expect(page.getByText(/Entre dos opciones/)).toBeVisible();
  await expect(said.first()).toContainText('Cuánta libertad me deja');
  await expect(said.last()).toContainText('Presente: Dos caminos');
  await capture(page,info,'decision');
  await button('Seguir en el chat').click();
  const reply = page.locator('[aria-live="polite"]').filter({ hasText: 'De dónde salió:' });
  await expect(reply).toContainText(/cuánta libertad me deja/);
  await page.getByText('Leer lo que contestaste', { exact:true }).click();
  await expect(page.locator('details[open]')).toContainText('Decisiones');
  await expect(page.locator('details[open]')).toContainText('Presente');
  await button('Volver').first().click();
  await button('Energía y vínculos').click();
  await expect(page.getByText(/el orden te importe/)).toBeVisible();
  await button('Seguir en el chat').click();
  await page.getByText('Leer lo que contestaste', { exact:true }).click();
  await expect(page.locator('details[open]')).toContainText('Energía');
  await expect(page.locator('details[open]')).toContainText('Vínculos');
  await expect(page.getByText(/mis sobrinos/)).not.toBeVisible();
  await capture(page,info,'chat');
  await scan(page);
  const query = page.getByRole('textbox', { name:'Tu pregunta' });
  await query.fill('¿Me das otra explicación?');
  await query.press('Enter');
  await expect(page.getByText(/Pregunta relacionada · ¿Y si fuera otra cosa/)).toBeVisible();
  await query.fill('¿Cuándo juega la selección?');
  await button('Hacer pregunta').click();
  await expect(page.getByText(/Este ejemplo no tiene una respuesta/)).toBeVisible();
  await expect(page.getByText('Leer lo que contestaste', { exact:true })).toHaveCount(0);
  await query.fill('¿Cómo lo pruebo?');
  await query.press('Enter');
  await expect(page.getByText(/Pregunta relacionada · ¿Cómo lo pruebo/)).toBeVisible();
  await page.getByRole('radio',{name:'Solo mi mensaje'}).click();
  await expect(query).toHaveCount(0);
  await expect(page.getByText('Leer lo que contestaste', { exact:true })).toHaveCount(0);
  await button('Volver').first().click();
  await button('No me representa').click();
  await button('Seguir en el chat').click();
  await expect(page.getByText('Leer lo que contestaste', { exact:true })).toHaveCount(0);
  await button('Volver').first().click();
  await button('Mis respuestas').click();
  const book = page.getByRole('dialog',{name:'Mis respuestas'});
  await expect(book).toContainText('mis sobrinos');
  await capture(page,info,'overview');
  await book.getByRole('button',{name:/Vínculos/}).click();
  await button(/Que pensemos/).click();
  await button('Guardar cambio').click();
  await button('Volver a incluir la entrevista').click();
  await expect(button('Energía y vínculos')).toBeVisible();
  await button('Mis respuestas').click();
  await button('Empezar de nuevo').click();
  await expect(book).toContainText('Se borran estas 8 respuestas. No hay otra copia.');
  await button('Borrar y empezar').click();
  await expect(button('Continuar')).toBeDisabled();
  await expect(button('Mis respuestas')).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(remote).toEqual([]);
});

test('mid-interview reload and stepping back preserve answers and unsaved drafts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(location);
  const button = (name: string | RegExp) => page.getByRole('button', { name });
  await button('Crear algo').click();
  await button('Continuar').click();
  await button('A solas').click();
  await button('Continuar').click();
  const draftText = 'Me gusta anotar ideas en el cuaderno cuando viajo en colectivo.';
  await page.getByRole('textbox').fill(draftText);

  // Step back to question 2 and then forward again: unsaved draft on question 3 must stay intact
  await button('Revisar la respuesta anterior').click();
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', 'A solas');
  await button('Continuar').click();
  await expect(page.getByRole('textbox')).toHaveValue(draftText);

  // Reload mid-interview: step, previous answers, and unsaved draft must all survive
  await page.reload();
  await expect(page.getByRole('textbox')).toHaveValue(draftText);
  await expect(button('Mis respuestas')).toBeVisible();
});

test('at small widths, guided writing, qualifications and an edited picture stay under the author’s control', async ({ page }, info) => {
  await page.setViewportSize({width: 360, height: 740});
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.goto(location);
  const action = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' }).click();
  const next = () => action('Continuar');
  const field = page.getByRole('textbox');
  await expect(page.getByRole('button',{ name:'Crear algo' })).toBeVisible();
  await capture(page, info, 'narrow');
  await action('Descansar');
  await action('Aclarar');
  await field.fill('En vacaciones prefiero salir.');
  await next();
  await action('Responder a mi manera');
  await field.fill('Depende de la semana.');
  await next();
  await action('Valores');
  await expect(page.getByRole('heading',{name:/Qué te importa cuidar/})).toBeVisible();
  await capture(page, info, 'guided');
  await action('Mi historia');
  await expect(page.getByRole('heading',{name:/Qué aprendiste de alguien/})).toBeVisible();
  await action('Emociones');
  await expect(page.getByRole('heading',{name:/más difícil mostrar/})).toBeVisible();
  await action('Intereses');
  const lines = ['Disfruto muchísimo los acertijos.', 'Me gusta pensar varias respuestas.', 'También cuando armo un viaje.'];
  for (let i = 0; i < lines.length; i++) {
    await field.fill(lines[i]);
    await action(i === 2 ? 'Revisar mi respuesta' : 'Siguiente paso');
  }
  await expect(field).toHaveValue(lines.join('\n\n'));
  await next();
  await action(/Depende de con quién hable/);
  await next();
  await action('Estar a solas');
  await next();
  for (let i = 0; i < 4; i++) await page.locator('ol button[aria-pressed=false]').first().click();
  await next();
  await action(/Un brote/);
  await next();
  await field.fill('Ahora disfruto mucho más que antes de empezar cosas por mi cuenta.');
  await action('Ver mi recorrido');
  await expect(page.getByRole('group',{ name:'Relaciones para explorar' })).toHaveCount(0);
  await expect(page.getByText('Decidir hoy',{exact:true})).toBeVisible();
  await action('Mis respuestas');
  await page.getByRole('dialog').getByRole('button',{name:/Presente/}).click();
  // The scene repeats the picture they choose and goes blank without one.
  const scene = page.locator('main [data-lamp]').first();
  const lit = page.locator('main [data-history]').first();
  await expect(scene).toHaveAttribute('data-lamp','budding');
  await expect(lit).toHaveAttribute('data-history','true');
  await action(/Un brote/);
  await expect(scene).toHaveAttribute('data-lamp','placing');
  await expect(lit).toHaveAttribute('data-history','false');
  await action(/Dos caminos/);
  await expect(scene).toHaveAttribute('data-lamp','forking');
  await expect(lit).toHaveAttribute('data-history','true');
  await action('Aclarar');
  await field.fill('Los dos me interesan por igual, podrían combinarse.');
  await action('Guardar cambio');
  await expect(page.getByRole('heading',{name:/otra forma que hace un año/})).toBeVisible();
  await expect(field).toHaveValue('');
  await action('Terminar sin escribir');
  await expect(page.getByRole('heading',{name:/Hay matices/})).toBeVisible();
  await expect(page.getByRole('button',{name:'Seguir en el chat'})).toHaveCount(0);
  await action('Revisar lo que contesté');
  await expect(page.getByRole('dialog')).not.toContainText('Ahora disfruto mucho más');
  await expect(page.getByRole('dialog')).toContainText(lines[2]);
  await expect(page.getByRole('dialog')).toContainText('En vacaciones');
  await action('Cerrar respuestas');
  await page.reload();
  await expect(page.getByRole('button',{ name:'Mis respuestas' })).toBeVisible();
  await action('Mis respuestas');
  await action('Empezar de nuevo');
  await action('Borrar y empezar');
  await expect(page.getByRole('button',{ name:'Crear algo' })).toHaveAttribute('aria-pressed','false');
  await expect(page.getByRole('button',{name:'Mis respuestas'})).toHaveCount(0);
});

test('illustrations stay still and transitions follow the system preference', async ({ page },info) => {
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await page.goto(location);
  const button = (name: string) => page.getByRole('button',{name,exact:true});
  const endless = () => page.evaluate(() => document.getAnimations()
    .filter(animation => animation.effect?.getTiming().iterations === Infinity).length);
  await expect(button('Crear algo')).toBeVisible();
  expect(await endless()).toBe(0);
  await button('Cómo funciona').click();
  await expect(page.getByRole('dialog', { name:'Cómo funciona' })).toBeVisible();
  await page.getByRole('dialog', { name:'Cómo funciona' }).getByRole('button', { name:'Cerrar' }).click();
  await button('Crear algo').click();
  await button('Continuar').click();
  await expect(page.getByRole('slider')).toBeVisible();
  expect(await endless()).toBe(0);
  await page.emulateMedia({ reducedMotion:'reduce' });
  await expect.poll(() => page.locator('main').evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
  await page.setViewportSize({width: info.project.name === 'mobile'? 390:1440, height: info.project.name === 'mobile'? 844:900});
  await button('Revisar la respuesta anterior').click();
  await capture(page,info,'opening');
});
