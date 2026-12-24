import { test, expect } from '@playwright/test';

// Phase 7 smoke tests: the hardening layer that doesn't need auth.
// - SEO files (robots.txt, sitemap.xml, metadata)
// - Public error boundaries (404, global error)
// - OG metadata presence

test.describe('Phase 7 — SEO + error boundaries + metadata', () => {
  test('robots.txt is served with disallow rules for protected routes', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain('User-Agent: *');
    expect(body).toMatch(/Disallow:\s*\/api\//);
    expect(body).toMatch(/Disallow:\s*\/dashboard/);
    expect(body).toContain('Sitemap:');
  });

  test('every page says its own name in the browser tab', async ({ page }) => {
    for (const [path, name] of [['/guia', 'Guía'], ['/recorrido', 'La entrevista, sin cuenta'], ['/cuestionario', 'Cuestionario sin cuenta'],
      ['/interior', 'El ejemplo de Ana'], ['/login', 'Entrar a tu cuenta'], ['/register', 'Crear tu cuenta'], ['/forgot-password', 'Recuperar el acceso'],
      ['/privacy', 'Política de privacidad'], ['/terms', 'Términos de uso'], ['/no-existe', 'Esta página no existe'],
      ['/auth/auth-code-error', 'El enlace no funcionó']]) {
      await page.goto(path);
      await expect(page).toHaveTitle(`${name} · Umbra`);
    }
  });

  test('sitemap.xml advertises only public pages (no auth routes)', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain('<urlset');
    expect(body).toMatch(/<loc>[^<]*\/guia<\/loc>/);
    expect(body).toMatch(/<loc>[^<]*\/privacy<\/loc>/);
    expect(body).toMatch(/<loc>[^<]*\/terms<\/loc>/);
    // Auth endpoints are Disallowed in robots; must not be advertised.
    expect(body).not.toMatch(/<loc>[^<]*\/login<\/loc>/);
    expect(body).not.toMatch(/<loc>[^<]*\/register<\/loc>/);
  });

  test('landing page has OG + Twitter metadata', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      /Umbra/,
    );
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      'content',
      /la misma pregunta a la IA con tu historia o sin ella.*No es terapia\./,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    );
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
      'content',
      'es_AR',
    );
  });

  test('theme-color meta is set to umbra-void', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
      'content',
      '#f7f7f4',
    );
  });

  test('404 page renders the custom not-found boundary', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');
    await expect(
      page.getByRole('heading', { name: /Esta página no existe/i }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Volver al inicio/i })).toBeVisible();
    // Crisis disclaimer still visible on 404
    await expect(page.getByText(/Umbra no es terapia/i)).toBeVisible();
  });
});

test.describe('Phase 7 — /settings root landing (unauth)', () => {
  test.skip(process.env.E2E_DEMO_MODE === 'true', 'The local demo opens these routes without an account');
  test('/settings redirects to /login for unauthenticated users', async ({ page }) => {
    const res = await page.goto('/settings');
    await expect(page).toHaveURL(/\/login/);
    expect(res?.ok()).toBeTruthy();
  });
});
