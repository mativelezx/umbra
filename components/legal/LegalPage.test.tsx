import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PrivacyPage from '@/app/privacy/page';
import TermsPage from '@/app/terms/page';

describe.each([
  ['privacy', PrivacyPage, 8, 'Términos de uso', '/terms'],
  ['terms', TermsPage, 6, 'Política de privacidad', '/privacy'],
] as const)('the %s page', (_name, Page, parts, other, href) => {
  it('shows the whole text at once and an index that leads to every part', () => {
    render(<Page />);
    const index = within(screen.getByRole('navigation', { name: 'Partes del texto' })).getAllByRole('link');
    expect(index).toHaveLength(parts);
    for (const link of index) {
      const section = document.getElementById(link.getAttribute('href')!.slice(1))!;
      expect(within(section).getByRole('heading', { level: 2, name: link.textContent! })).toBeVisible();
      expect(section.querySelectorAll('p').length).toBeGreaterThan(0);
    }
    expect(document.querySelector('details')).toBeNull();
    expect(screen.getByRole('link', { name: other })).toHaveAttribute('href', href);
  });
});
