import { expect, test } from '@playwright/test';
import { build } from 'esbuild';

test.describe('Visible controls and analysis artwork', () => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'Local fixture only');

  test('primary actions fit a short laptop or narrow mobile screen', async ({ page }, info) => {
    const mobile = info.project.name === 'mobile';
    await page.setViewportSize(mobile ? { width: 360, height: 740 } : { width: 1366, height: 768 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('link', { name: 'Crear mi cuenta' }).first()).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('link', { name: 'Probar sin cuenta' })).toBeInViewport({ ratio: 1 });
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeInViewport({ ratio: 1 });
    await page.goto('/assessment');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Empezar las 30 preguntas' }).click();
    const heading = page.getByRole('heading', { name: '¿Cuánto estás de acuerdo?' });
    await expect(heading).toBeInViewport({ ratio: 1 });
    const title = await heading.boundingBox();
    const bar = await page.getByRole('progressbar').boundingBox();
    expect(title!.y).toBeGreaterThan(bar!.y + bar!.height);
    if (!mobile) await expect(page.getByRole('button', { name: 'Siguientes 6' })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('motion preference gates the real four-second book film and its fallback', async ({ page }) => {
    const result = await build({
      stdin: { contents: `
        import { createRoot } from 'react-dom/client';
        import { AnalysisFilm } from './components/onboarding/AnalysisFilm';
        createRoot(document.querySelector('#film')).render(<AnalysisFilm />);`,
        resolveDir: process.cwd(), loader: 'tsx' },
      bundle: true, write: false, platform: 'browser', format: 'iife', jsx: 'automatic',
      define: { 'process.env.NODE_ENV': '"production"' },
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // The landing page hydrates the entire document. Inserting a second
    // React root there races hydration in WebKit, which can remove #film.
    // Isolate the component, retaining the app's real CSS and MP4 origin.
    await page.route('**/__fixture__/film', route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="es"><body><div id="film"></div></body></html>',
    }));
    await page.goto('/__fixture__/film');
    await page.addStyleTag({ path: 'app/notebook.css' });
    await page.addStyleTag({ path: 'app/art-motion.css' });
    await page.addScriptTag({ content: result.outputFiles[0].text });
    const video = page.locator('#film video');
    await expect(page.locator('#film svg')).toBeVisible();
    await expect(video).not.toHaveAttribute('src');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(video).toHaveAttribute('src', '/sierras/paginas.mp4');
    if (await video.evaluate((el: HTMLVideoElement) => !!el.canPlayType('video/mp4; codecs="avc1.64001f"'))) {
      await expect(video).toBeVisible();
      await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
      expect(await video.evaluate((el: HTMLVideoElement) => el.muted && !el.loop && el.duration <= 4.1)).toBe(true);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('#film svg')).toBeVisible();
    await expect(video).toBeHidden();
  });
});
