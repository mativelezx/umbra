import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CartaFuturaCard } from './CartaFuturaCard';

const letter = { id: 'letter', content: 'Primer párrafo ficticio.\n\nSegundo párrafo ficticio.', written_at: '2026-09-01T12:00:00Z', unlock_at: '2026-12-23T12:00:00Z' };
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  // jsdom draws the window but cannot open it.
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
});

describe('The example letter does not imply a saved user action', () => {
  it('labels the example without promising a saved letter or future delivery', () => {
    render(<CartaFuturaCard example letter={{ id: 'example', content: 'Una nota ficticia.', written_at: '2026-09-01', unlock_at: '2099-03-01' }} />);
    expect(screen.getByRole('heading', { name: 'Ejemplo de carta al futuro' })).toBeVisible();
    expect(screen.getByText(/no se guardó una carta tuya/)).toBeVisible();
    expect(screen.queryByText(/Tu carta se abre|ya se puede abrir|La escribiste|Faltan? \d/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('A saved letter', () => {
  it('says when it opens and keeps its text out of the page until then', () => {
    vi.setSystemTime('2026-12-20T12:00:00Z');
    const view = render(<CartaFuturaCard letter={letter} />);
    expect(screen.getByRole('heading', { name: 'Tu carta se abre el 23 de diciembre de 2026.' })).toBeVisible();
    expect(screen.getByText('Faltan 3 días. Hasta entonces queda cerrada.')).toBeVisible();
    expect(view.container).not.toHaveTextContent('párrafo ficticio');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    view.unmount();
    vi.setSystemTime('2026-12-22T13:00:00Z');
    render(<CartaFuturaCard letter={letter} />);
    expect(screen.getByText('Falta 1 día. Hasta entonces queda cerrada.')).toBeVisible();
  });

  it('opens on its day in a window that can be closed', () => {
    vi.setSystemTime('2026-12-23T12:00:00Z');
    render(<CartaFuturaCard letter={letter} />);
    expect(screen.getByText('La escribiste el 1 de septiembre de 2026.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Leer mi carta' }));
    const window = within(screen.getByRole('dialog', { name: 'Tu carta del 1 de septiembre de 2026' }));
    expect(window.getByText('Primer párrafo ficticio.')).toBeVisible();
    expect(window.getByText('Segundo párrafo ficticio.')).toBeVisible();
    fireEvent.click(window.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
