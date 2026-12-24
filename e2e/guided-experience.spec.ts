import { test, expect } from '@playwright/test';

test.describe('Exploring a personal experience in layers', () => {
  test.skip(process.env.E2E_DEMO_MODE !== 'true', 'Local synthetic sessions only');

  test('try an inverted item, read competing explanations and decline the exercise', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/guia');
    const guide = page.getByRole('main');
    const chapters = guide.getByRole('list', { name: 'Partes del ejemplo' });
    const chapter = async (name: string, heading: string) => {
      await chapters.getByRole('button', { name, exact: true }).click();
      await expect(chapters.locator('[aria-current="step"]')).toHaveText(name);
      await expect(guide.getByRole('heading', { level: 2, name: heading })).toBeFocused();
    };

    // The story chosen here is the one the next parts discuss.
    const story = guide.getByRole('group', { name: 'Situación del ejemplo' });
    await expect(story.getByRole('button')).toHaveCount(5);
    const told = guide.locator('blockquote');
    const first = await told.innerText();
    await story.getByRole('button').nth(1).click();
    await expect(told).not.toHaveText(first);
    await expect(guide).toContainText('Umbra pregunta antes de concluir');

    await chapter('Una cuenta', 'Marcás cómo solés ser');
    const choice = (name: string) => guide.getByRole('radio', { name, exact: true });
    await expect(choice('Algo de acuerdo')).toBeChecked();
    await expect(guide).toContainText('19 ÷ 6 ≈ 3,17');
    await expect(guide).toContainText('6 − 4 = 2');
    await guide.getByText('Ver las seis frases').click();
    await expect(guide.locator('tr[data-item]')).toHaveCount(6);
    const item = guide.locator('tr[data-item="17"]');
    await expect(item).toHaveAttribute('data-value', '2');
    await expect(item).toHaveAttribute('data-selected', 'true');
    const explanation = guide.locator('[data-scale-explanation]');
    await expect(explanation.locator('line')).toBeHidden();
    await explanation.locator('summary').click();
    const line = async (from: string, to: string) => {
      await expect(explanation.locator('line')).toHaveAttribute('x1', from);
      await expect(explanation.locator('line')).toHaveAttribute('x2', to);
    };
    await line('70%', '30%');
    await choice('Neutral, sin opinión').check();
    await line('50%', '50%');
    await choice('Algo en desacuerdo').check();
    await line('30%', '70%');
    await expect(explanation).toContainText('La frase aporta 4');
    await expect(guide).toContainText('21 ÷ 6 = 3,50');
    await expect(item).toHaveAttribute('data-value', '4');

    await chapter('Una suposición', 'La IA no sabe. Supone.');
    await expect(guide.getByRole('listitem').filter({ hasText: /\S/ })).not.toHaveCount(0);
    const lenses = guide.getByRole('group', { name: 'Maneras de mirar la situación' });
    await lenses.getByRole('button', { name: 'Valores' }).click();
    await expect(lenses.getByRole('button', { name: 'Hechos' })).toHaveAttribute('aria-pressed', 'false');
    await guide.getByText('De dónde vienen estas miradas').click();
    await expect(guide).toContainText('cuatro ideas de Jung. A la que elegiste la llamó «sentimiento»');

    await chapter('Tu decisión', 'Decidís qué hacer');
    const activity = await told.innerText();
    await guide.getByRole('button', { name: 'Ver otra' }).click();
    await expect(told).not.toHaveText(activity);
    await guide.getByRole('button', { name: 'La dejo pasar' }).click();
    await expect(guide.getByRole('status')).toContainText('Está bien terminar acá');
    await guide.getByText('Por qué la decisión es tuya').click();
    await expect(guide).toContainText('Calvo y Peters');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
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
