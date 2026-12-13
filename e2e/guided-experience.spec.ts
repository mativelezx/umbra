import { test, expect } from '@playwright/test';

test.describe('Exploring a personal experience in layers', () => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'Local synthetic sessions only');

  test('try an inverted item, read competing explanations and decline the exercise', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name:'Ver cómo funciona' }).first().click();
    const guide = page.getByRole('group', { name:'Cómo funciona Umbra paso a paso' });
    const chapters = guide.getByRole('group', { name:'Partes del ejemplo' });
    await expect(guide.getByLabel('Tema del ejemplo').locator('option')).toHaveCount(5);
    await guide.getByLabel('Tema del ejemplo').selectOption('1');
    await chapters.getByRole('button', { name:'Describirme' }).click();
    await expect(guide.locator('[data-item]')).toHaveCount(6);
    const item = guide.getByLabel('Respuesta de ejemplo a la frase 17');
    await expect(item).toBeHidden();
    await guide.getByText('Probá cambiar una respuesta').click();
    await expect(item).toHaveValue('4');
    await expect(guide).toContainText('3,17');
    await expect(guide.locator('[data-item="17"]')).toHaveAttribute('data-value','2');
    const explanation = guide.locator('[data-scale-explanation]');
    await expect(explanation.locator('line')).toBeHidden();
    await explanation.locator('summary').click();
    await expect(explanation.locator('line')).toHaveAttribute('x1', '70%');
    await expect(explanation.locator('line')).toHaveAttribute('x2', '30%');
    await expect(guide.locator('[data-item="17"]')).toHaveAttribute('data-selected','true');
    await item.selectOption('3');
    await expect(explanation.locator('line')).toHaveAttribute('x1', '50%');
    await expect(explanation.locator('line')).toHaveAttribute('x2', '50%');
    await item.selectOption('2');
    await expect(explanation.locator('line')).toHaveAttribute('x1', '30%');
    await expect(explanation.locator('line')).toHaveAttribute('x2', '70%');
    await expect(explanation).toContainText('La frase aporta 4');
    await expect(guide).toContainText('3,50');
    await expect(guide.locator('[data-item="17"]')).toHaveAttribute('data-value','4');
    await chapters.getByRole('button', { name:'Explorar' }).click();
    await guide.getByText('Valores', { exact:true }).click();
    await guide.getByText('De dónde vienen estas ideas').click();
    await expect(guide).toContainText('Jung');
    await expect(guide).toContainText('Pearson');
    await chapters.getByRole('button', { name:'Elegir' }).click();
    await guide.getByRole('button', { name:'Dejarla pasar' }).click();
    await expect(guide.getByText(/Está bien terminar acá/)).toBeVisible();
    await guide.getByText('Por qué la decisión es tuya').click();
    await expect(guide).toContainText('Calvo y Peters');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
  });

  test('illustration moves, freezes on request and respects reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion:'no-preference' });
    await page.goto('/');
    const layer = page.locator('canvas.living-ink:visible').first();
    const pixels = () => layer.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL().length);
    await expect(layer).toBeVisible();
    await expect.poll(() => layer.evaluate((canvas: HTMLCanvasElement) => canvas.width)).toBeGreaterThan(300);
    const start = await pixels();
    await expect.poll(pixels).not.toBe(start);
    await page.getByRole('button',{ name:'Pausar movimiento' }).first().click();
    await expect(page.getByRole('button',{ name:'Reanudar movimiento' }).first()).toBeVisible();
    const frozen = await pixels();
    await page.waitForTimeout(320);
    expect(await pixels()).toBe(frozen);
    await page.emulateMedia({ reducedMotion:'reduce' });
    await expect(layer).toHaveCount(0);
  });

  test('the guide preserves the person’s wording and revisiting a midpoint recovers the note', async ({ page }) => {
    await page.goto('/onboarding');
    await page.getByRole('button',{ name:/Responder preguntas/ }).click();
    const action = (name:string) => page.getByRole('button',{ name, exact:true }).click();
    await action('Responder a mi manera');
    await action('Guiame paso a paso');
    const parts = [
      'El martes coincidieron dos entregas.',
      'Elegí terminar el informe antes de mirar los correos.',
      'Si alguien depende de mí, a veces lo hago al revés.',
    ];
    for (let i=0;i<parts.length;i++) {
      await page.getByRole('textbox').fill(parts[i]);
      await action(i===2?'Revisar mi respuesta':'Siguiente paso');
    }
    const box = page.getByRole('textbox');
    expect((await box.inputValue()).replace(/\s+/g,' ')).toBe(parts.join(' '));
    await action('Continuar');
    await action('Ambas');
    await action('Aclarar');
    const note = 'Depende de las reuniones que tuve ese día.';
    await box.fill(note);
    await action('Continuar');
    await page.getByRole('heading',{name:/al conocerte mejor/}).waitFor();
    await action('Revisar la respuesta anterior');
    await expect(box).toHaveValue(note);
    await action('Revisar la respuesta anterior');
    expect((await box.inputValue()).replace(/\s+/g,' ')).toBe(parts.join(' '));
  });
});
