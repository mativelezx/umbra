import { test, expect, type Page } from '@playwright/test';
import { build } from 'esbuild';
import AxeBuilder from '@axe-core/playwright';

// The real chat route requires authentication. This harness renders the real
// ChatShell and layout with synthetic data, stubbed navigation/auth, and HTTP
// fixtures. It is test-only, and is never a production route or provider demo.
test.describe('Chat layout — isolated synthetic fixture', () => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'Requires explicit local fixture mode');
  let fixtureScript: string;
  let fixtureStyles: string;

  test.beforeAll(async () => {
    const result = await build({
      stdin: {
        contents: `import React from 'react';
          import { createRoot } from 'react-dom/client';
          import { ChatShell } from './components/chat/ChatShell';
          import { LayoutShell } from './components/layout/LayoutShell';
          import { DEMO_BIG_FIVE, DEMO_JUNG_FUNCTIONS } from './lib/demo/seed';
          import { exampleContext } from './lib/demo/context-case';
          function App() {
            const [review, changeReview] = React.useState('unreviewed');
            React.useEffect(() => {
              window.updateFixture = changeReview;
              return () => { delete window.updateFixture; };
            }, []);
            const context = window.withInterview ? exampleContext(['1', 'action', '75', 'roles'], review) : undefined;
            if (context && review === 'dismissed') context.updatedAt = '2026-12-13T05:00:00.000Z';
            return <LayoutShell><ChatShell profile={{ firstName: 'Ana (prueba sintética)', archetype: 'sage', bigFive: DEMO_BIG_FIVE, jungFunctions: DEMO_JUNG_FUNCTIONS, context }} /></LayoutShell>;
          }
          createRoot(document.getElementById('fixture-root')).render(<App/>);`,
        resolveDir: process.cwd(), loader: 'tsx',
      },
      bundle: true, write: false, outfile: 'chat.js', format: 'iife', platform: 'browser', jsx: 'automatic',
      // Artwork is served by Next, including in the isolated layout.
      external: ['/umbra/*'],
      // next/image checks optional framework flags in its standalone browser bundle.
      define: { 'process.env': '{}', 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_DEMO_MODE': '"true"' },
      plugins: [{
        name: 'isolated-chat-fixture',
        setup(builder) {
          builder.onResolve({ filter: /^(next\/navigation|next\/link|@\/lib\/providers\/auth-context)$/ }, (args) => ({ path: args.path, namespace: 'fixture' }));
          builder.onLoad({ filter: /.*/, namespace: 'fixture' }, (args) => ({
            contents: args.path === 'next/navigation'
              ? `export const usePathname = () => '/chat'; export const useRouter = () => ({ refresh() {window.updateFixture?.(window.fixtureReview);} });`
              : args.path === 'next/link'
                ? `import React from 'react'; export default function Link({children, ...props}) { return <a {...props}>{children}</a>; }`
                : `export const useAuth = () => ({user: null, signOut: async () => {}});`,
            loader: 'tsx', resolveDir: process.cwd(),
          }));
        },
      }],
    });
    fixtureScript = result.outputFiles.find(file => file.path.endsWith('.js'))!.text;
    fixtureStyles = result.outputFiles.find(file => file.path.endsWith('.css'))?.text ?? '';
  });

  async function renderFixture(page: Page, width: number, withInterview = false) {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/api/chat/conversations*', (route) => route.fulfill({
      json: { data: { conversations: [{ id: 'test-only-conversation', title: 'Conversación sintética', lastMessageAt: '2026-09-07', messageCount: 1 }] } },
    }));
    await page.goto('/dashboard/perfil');
    const styles = await page.locator('link[rel="stylesheet"]').evaluateAll((links) => links.map((link) => link.outerHTML).join(''));
    const fontClass = await page.locator('body').getAttribute('class');
    const fontVariable = await page.locator('html').getAttribute('class');
    await page.setContent(`<html lang="es" class="${fontVariable ?? ''}"><head><title>Prueba aislada de ChatShell</title>${styles}<style>${fixtureStyles}</style></head><body class="${fontClass ?? ''}"><div role="note" style="padding:12px;background:#fff;color:#242424">Prueba aislada · datos y servicios simulados · no es una sesión real</div><div id="fixture-root"></div></body></html>`);
    await page.addScriptTag({ content: 'window.withInterview = ' + JSON.stringify(withInterview) + ';' + fixtureScript });
    await page.evaluate(() => document.fonts.ready);
    expect(errors).toEqual([]);
    return errors;
  }

  for (const width of [390, 1152, 1440]) {
    test(`history and composer remain accessible at ${width}px`, async ({ page }) => {
      await renderFixture(page, width);
      const toggle = page.getByRole('button', { name: 'Tus conversaciones' });
      const newChat = page.getByRole('button', { name: 'Empezar una conversación nueva' });
      if (width < 1024) {
        await expect(toggle).toBeVisible();
        await expect(newChat).toBeHidden();
        await toggle.press('Enter');
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(page.getByRole('textbox', { name:'Tu mensaje' })).toBeHidden();
      } else {
        // Folded until somebody asks for it: the thread comes first.
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(newChat).toBeHidden();
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      }
      await expect(newChat).toBeVisible();
      await expect(page.getByRole('button', { name: /Conversación sintética/ })).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `.impeccable/review/polish-2026-09-07/${test.info().project.name}/${width}-chat-fixture-history.png`, fullPage: true });
      await newChat.click();
      if (width < 1024) await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      const input = page.getByRole('textbox', { name: 'Tu mensaje' });
      const requests: string[] = [];
      page.on('request', request => { if (request.method() === 'POST') requests.push(request.url()); });
      await page.getByRole('button', { name: 'Una decisión pendiente' }).click();
      await expect(input).toHaveValue(/Quiero pensar una decisión/);
      await expect(input).toBeFocused();
      expect(requests).toEqual([]);
      await input.fill('Mensaje sintético que no se envía.');
      await expect(page.getByRole('button', { name: 'Enviar mensaje' })).toBeEnabled();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(a11y.violations).toEqual([]);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `.impeccable/review/polish-2026-09-07/${test.info().project.name}/${width}-chat-fixture.png`, fullPage: true });
      if (width === 390) {
        // The fixture note and demo banner are absent in an authenticated session.
        // Measure that geometry after saving the explicitly labeled fixture above.
        await page.addStyleTag({ content: 'body > [role="note"], .workspace-demo { display:none; }' });
        const picker = page.getByRole('button', { name: 'Modo de conversación, Guía' });
        await picker.click();
        await expect(page.getByRole('radiogroup', { name: 'Modo de conversación' })).toBeVisible();
        await page.keyboard.press('Escape');
        for (const size of [{ width: 320, height: 568 }, { width: 360, height: 740 }, { width: 390, height: 844 }]) {
          await page.setViewportSize(size);
          await page.evaluate(() => window.scrollTo(0, 0));
          await expect(page.getByRole('note', { name: 'Aviso de seguridad permanente' })).toBeInViewport({ ratio: 1 });
          const dock = await page.getByRole('navigation', { name: 'Navegación móvil' }).boundingBox();
          const field = await input.boundingBox();
          expect(field!.y + field!.height, String(size.width)).toBeLessThan(dock!.y);
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        }
      }
    });
  }

  test('in the width left by the panel, the list, the thread and the sources never cover each other', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'The panel sits beside the app only on a computer');
    await page.route('**/api/chat', route => route.fulfill({ contentType: 'text/event-stream',
      body: [{ type: 'start', conversationId: 'a83952de-7d00-47eb-8ced-f6ca36fc0875' },
        { type: 'text', chunk: 'Una respuesta de prueba.\n\nBase de Umbra · R2, R4 · 2026-12-13T00:00:00.000Z' },
        { type: 'done' }].map(event => `data: ${JSON.stringify(event)}\n\n`).join('') }));
    await renderFixture(page, 1104, true);
    const rail = page.getByRole('complementary', { name: 'Qué puede leer el chat' });
    const sources = page.getByRole('region', { name: 'Fuentes de esta respuesta' });
    const list = page.getByRole('button', { name: 'Tus conversaciones' });
    await expect(rail).toBeVisible();
    await list.click();
    await expect(rail).toBeHidden();
    const box = async (name: RegExp) => (await page.getByRole('button', { name }).boundingBox())!;
    const about = await box(/^Qué incluye mi historia/), mode = await box(/^Modo de conversación/), send = await box(/^Enviar mensaje/);
    expect(about.x + about.width).toBeLessThanOrEqual(mode.x);
    expect(mode.x + mode.width).toBeLessThanOrEqual(send.x);
    expect(mode.height).toBeLessThan(60);
    // With the column away the sources open inside the thread, and go back to it with the list closed.
    await page.getByRole('textbox', { name: 'Tu mensaje' }).fill('Una pregunta de prueba.');
    await page.getByRole('button', { name: 'Enviar mensaje' }).click();
    await page.getByRole('button', { name: /^De dónde salió/ }).click();
    await expect(sources).toBeVisible();
    await expect(sources).toHaveAttribute('data-beside', 'false');
    await list.click();
    await expect(rail).toBeVisible();
    await expect(sources).toBeVisible();
    await expect(sources).toHaveAttribute('data-beside', 'true');
  });

  test('the active interview, cited answer, per-turn switch and correction use the same version', async ({ page }, info) => {
    const mobile = info.project.name === 'mobile';
    const received: { useContext: boolean; profileVersion?: string }[] = [];
    await page.route('**/api/chat', route => {
      const input = route.request().postDataJSON();
      received.push(input);
      const message = input.useContext
        ? '¿Quién se ocupó de comprobar el resultado?\n\nBase de Umbra · R2, R4 · 2026-12-13T00:00:00.000Z'
        : '¿Qué te gustaría explorar ahora?';
      return route.fulfill({ contentType: 'text/event-stream',
        body: [{ type: 'start', conversationId: 'a83952de-7d00-47eb-8ced-f6ca36fc0875' },
          { type: 'text', chunk: message }, { type: 'done' }].map(event => `data: ${JSON.stringify(event)}\n\n`).join('') });
    });
    await page.route('**/api/reflection', async route => {
      const input = route.request().postDataJSON();
      await page.evaluate(value => { Object.assign(window, { fixtureReview: value }); }, input.review);
      await route.fulfill({ json: { ok: true, data: { review: input.review } } });
    });
    const errors = await renderFixture(page, mobile ? 390 : 1440, true);
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await expect(page.getByRole('radio', { name: 'Con mi historia' })).toHaveAttribute('aria-checked', 'true');
    await button('Qué incluye mi historia').click();
    const dialog = page.getByRole('dialog', { name: 'Qué incluye mi historia' });
    await expect(dialog).toBeVisible();
    await dialog.getByText('La idea de tu entrevista', { exact: true }).click();
    await expect(dialog.getByText('Respuesta 4 · Una opción que elegiste').first()).toBeVisible();
    await expect(dialog.getByText('Una opción que elegiste', { exact: false }).first()).toBeVisible();
    expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    if (process.env.UMBRA_CAPTURE_DIR) await page.screenshot({ path: `${process.env.UMBRA_CAPTURE_DIR}/${info.project.name}-chat-dialog.png`, scale: 'css' });
    const audit = await new AxeBuilder({ page }).include('dialog[open]').analyze();
    expect(audit.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await button('Revisar mi entrevista').click();
    expect(received).toEqual([]);
    await button('Enviar mensaje').click();
    await page.getByRole('button', { name: /^De dónde salió/ }).click();
    await expect(page.getByRole('region', { name: 'Fuentes de esta respuesta' }).getByText(/Cómo se repartían las tareas/)).toBeVisible();
    expect(received[0]).toMatchObject({ useContext: true, profileVersion: '2026-12-13T00:00:00.000Z' });
    await button('Qué incluye mi historia').click();
    await button('No me representa').click();
    await expect(dialog.getByText('Dejamos esta idea afuera.')).toBeVisible();
    await expect(dialog.getByText(/diapositivas|Cómo se repartían/)).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await page.getByRole('radio', { name: 'Solo mi mensaje' }).click();
    await expect(page.getByText(/La versión del perfil usada/)).toBeVisible();
    await expect(page.getByRole('region', { name: 'Fuentes de esta respuesta' })).toHaveCount(0);
    await page.getByRole('textbox', { name: 'Tu mensaje' }).fill('Quiero pensar en otra cosa.');
    await button('Enviar mensaje').click();
    await expect(page.getByText('¿Qué te gustaría explorar ahora?')).toBeVisible();
    expect(received[1].useContext).toBe(false);
    expect(received[1]).not.toHaveProperty('profileVersion');
    expect(errors).toEqual([]);
  });
});
