import { test, expect } from '@playwright/test';

test.describe('Protected routes redirect unauthenticated users', () => {
  test.skip(process.env.E2E_DEMO_MODE === 'true', 'The local demo opens these routes without an account');
  const protectedPaths = [
    '/dashboard',
    '/dashboard/perfil',
    '/assessment',
    '/chat',
    '/plan',
    '/export',
    '/onboarding',
    '/settings/profile',
  ];

  for (const path of protectedPaths) {
    test(`${path} redirects to /login`, async ({ page }) => {
      const response = await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
      expect(response?.ok()).toBeTruthy();
    });
  }
});
