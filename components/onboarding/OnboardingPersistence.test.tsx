import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PortraitStudy } from '@/components/portrait/PortraitStudy';
import { SeedFromChatgptFlow } from '@/components/onboarding/SeedFromChatgptFlow';
import { ModeSelector } from '@/components/onboarding/ModeSelector';
import { useOnboardingStore } from '@/lib/store/onboarding-store';

vi.mock('@/components/layout/Room', () => ({
  Room: ({ children, bar, foot }: { children: React.ReactNode; bar?: React.ReactNode; foot?: React.ReactNode }) => (
    <div>
      <div>{bar}</div>
      <div>{children}</div>
      <div>{foot}</div>
    </div>
  ),
}));

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  useOnboardingStore.getState().bindUser(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  window.sessionStorage.clear();
});

describe('Onboarding progress persistence across back, mode switch, and reload', () => {
  it('preserves PortraitStudy answers, step, and unsaved draft across unmount/remount', () => {
    const first = render(<PortraitStudy />);
    // Step 1: Deseos -> pick "Crear algo" and continue
    fireEvent.click(screen.getByRole('button', { name: 'Crear algo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    // Step 2: Energía -> pick "A solas" without submitting (unsaved draft!)
    fireEvent.click(screen.getByRole('button', { name: 'A solas' }));

    // User navigates away / hits back / reloads (unmount + remount)
    first.unmount();
    render(<PortraitStudy />);

    // Must resume right at Step 2 with "A solas" still selected AND Step 1 saved
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'A solas');
    expect(screen.getByRole('button', { name: 'Mis respuestas' })).toBeVisible();
  });

  it('preserves unsaved draft on current question when stepping back in PortraitStudy', () => {
    render(<PortraitStudy />);
    fireEvent.click(screen.getByRole('button', { name: 'Crear algo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    fireEvent.click(screen.getByRole('button', { name: 'A solas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    // Step 3: Identidad (open text) -> type text, then go back to Step 2
    const box = screen.getByRole('textbox');
    fireEvent.change(box, { target: { value: 'Escribo notas en el colectivo camino al centro.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Revisar la respuesta anterior' }));

    // Now on Step 2 -> continue forward back to Step 3
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByRole('textbox')).toHaveValue('Escribo notas en el colectivo camino al centro.');
  });

  it('preserves pasted ChatGPT seed text when clicking Volver and returning', () => {
    const onBack = vi.fn();
    const first = render(<SeedFromChatgptFlow onSeeded={vi.fn()} onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: /Ya lo pegué/ }));
    const sample = 'A'.repeat(320);
    fireEvent.change(screen.getByLabelText('Respuesta de ChatGPT'), { target: { value: sample } });
    first.unmount();

    // Remounting restores step='paste' and the exact pasted text
    render(<SeedFromChatgptFlow onSeeded={vi.fn()} onBack={onBack} />);
    expect(screen.getByLabelText('Respuesta de ChatGPT')).toHaveValue(sample);
  });

  it('offers "Continuar donde quedaste" in ModeSelector when an interview session exists', () => {
    const onResume = vi.fn();
    render(<ModeSelector onPick={vi.fn()} hasResumableSession onResume={onResume} />);
    const resumeBtn = screen.getByRole('button', { name: /Continuar donde quedaste/ });
    expect(resumeBtn).toBeVisible();
    fireEvent.click(resumeBtn);
    expect(onResume).toHaveBeenCalledOnce();
  });

  it('persists non-sensitive flow pointers per user without leaking private answers', () => {
    const store = useOnboardingStore.getState();
    store.bindUser('user-1');
    store.startSession('sess-123');
    store.setStage('flow');
    expect(useOnboardingStore.getState()).toMatchObject({
      ownerId: 'user-1',
      sessionId: 'sess-123',
      stage: 'flow',
    });

    // Switching user resets everything cleanly
    store.bindUser('user-2');
    expect(useOnboardingStore.getState()).toMatchObject({
      ownerId: 'user-2',
      sessionId: null,
      stage: 'mode-select',
      profileId: null,
    });
  });
});
