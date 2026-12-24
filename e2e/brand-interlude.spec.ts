import { test, expect } from '@playwright/test';

test('brand interlude covers the viewport and the report has no olive frame', async ({ page }, info) => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'Synthetic fixture only');
  test.setTimeout(120_000);
  const width = info.project.name === 'mobile' ? 390 : 1440;
  await page.setViewportSize({ width, height: 960 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // Hold the light on the first lamp for an honest storyboard capture.
  // Native, uninterrupted playback is tested separately in workspace-motion.
  await page.addInitScript(() => {
    const nativeAnimate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = nativeAnimate.call(this, frames, options);
      if (this.classList.contains('workspace')) { animation.pause(); animation.currentTime = 500; }
      return animation;
    };
  });
  // An address that is opened is not covered: there is nothing to come from.
  await page.goto('/interior');
  const overlay = page.locator('.workspace-brand-transition');
  await expect(overlay).toHaveAttribute('data-transition-state', 'quiet');
  await page.goto('/');
  await page.getByRole('link', { name: 'Recorrer el ejemplo de Ana' }).click();
  await expect(overlay).toHaveAttribute('data-transition-state', 'active');
  await overlay.locator('svg').evaluateAll(async nodes => { await Promise.all(nodes.flatMap(node => node.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => undefined)))); });
  expect(await overlay.evaluate(node => { const b = node.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; })).toEqual([0, 0, width, 960]);
  // Only the scene is lit. The rest of the page waits, and the brand is not cut.
  const lit = await page.evaluate(() => {
    const at = (x: number, y: number) => !!document.elementFromPoint(x, y)?.closest('.workspace');
    const box = document.querySelector('[data-lamp] > div')!.getBoundingClientRect();
    const mark = document.querySelector('.workspace-transition-brand')!.getBoundingClientRect();
    return { scene: at(box.left + box.width * .515, box.top + box.width * .57), corner: at(4, 4), mark: at(mark.left, mark.top + 8) || at(mark.right, mark.top + 8) };
  });
  expect(lit).toEqual({ scene: true, corner: false, mark: false });
  await page.screenshot({ path: info.outputPath(`${width}-brand.png`) });
  await page.keyboard.press('Escape');
  await expect(overlay).toHaveAttribute('data-transition-state', 'quiet');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/export');
  await expect(page.locator('.pdf-root')).toContainText('Ana,');
  const preview = page.locator('.report-preview');
  const surface = await preview.evaluate(node => { const style = getComputedStyle(node); return { background: style.backgroundColor, border: style.borderWidth, padding: style.padding }; });
  expect(surface).toEqual({ background: 'rgb(255, 255, 255)', border: '0px', padding: '0px' });
  await page.screenshot({ path: info.outputPath(`${width}-report-preview.png`) });
});
