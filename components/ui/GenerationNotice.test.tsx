import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { GenerationNotice } from './GenerationNotice';

afterEach(() => vi.unstubAllEnvs());
it.each(['', 'invalid', '2020-01-01T00:00:00Z'])('omits a missing, invalid or expired advisory (%s)', value => {
  vi.stubEnv('NEXT_PUBLIC_GENERATION_NOTICE_UNTIL',value);
  render(<GenerationNotice offerQuestionnaire>En pausa</GenerationNotice>);
  expect(screen.queryByRole('status')).toBeNull();
});
it('shows a dated advisory with an independent path without hiding an existing action', () => {
  vi.stubEnv('NEXT_PUBLIC_GENERATION_NOTICE_UNTIL','2099-01-01T00:00:00Z');
  render(<><GenerationNotice offerQuestionnaire>En pausa</GenerationNotice><button>Volver a intentar</button></>);
  expect(screen.getByRole('status')).toHaveTextContent('En pausa');
  expect(screen.getByRole('link')).toHaveAttribute('href', '/cuestionario');
  expect(screen.getByRole('button')).toBeEnabled();
});

it('keeps the sample separate from a signed-in draft while live replies are unavailable', () => {
  vi.stubEnv('NEXT_PUBLIC_GENERATION_NOTICE_UNTIL','2099-01-01T00:00:00Z');
  render(<GenerationNotice offerExample>La IA está en pausa.</GenerationNotice>);
  const sample = screen.getByRole('link',{name:/chat de ejemplo.*datos ficticios/});
  expect(sample).toHaveAttribute('href','/interior#chat');
  expect(sample).toHaveAttribute('target','_blank');
  expect(sample).toHaveAttribute('rel','noopener noreferrer');
});
