import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { attributedReply, basisMark, unlinkedReply } from '@/lib/chat/attribution';
import { sampleContext } from '@/lib/demo/interior';
import { ChatThread, threadRows } from './ChatThread';

const context = sampleContext('unreviewed');
const user = (id: string, content = '¿Por dónde empiezo?') => ({ id, role: 'user' as const, content });
const reply = (id: string, content: string) => ({ id, role: 'assistant' as const, content });
const cited = reply('a1', attributedReply('Con lo que contaste.', ['R3', 'R8'], context));
const alone = reply('a2', 'Solo con tu mensaje.' + basisMark('isolated'));

it('leaves out the marks a model draws around words and between paragraphs', () => {
  render(<ChatThread messages={[user('q1'), reply('a1', 'Una idea.\n\n---\n\nAlguien *retoma* algo, **sin apuro**.\n\n***\n\nY 2 * 3 * 4.' + basisMark('isolated'))]} context={context} />);
  expect(screen.getByText('Una idea.')).toBeInTheDocument();
  expect(screen.getByText('Alguien retoma algo, sin apuro.')).toBeInTheDocument();
  expect(screen.getByText('Y 2 * 3 * 4.')).toBeInTheDocument();
  expect(screen.queryByText(/^(?:---|\*+)$/)).not.toBeInTheDocument();
});

describe('the same question answered with both settings', () => {
  it('shows an honest comparison notice after reload without inventing a source or exposing metadata', () => {
    render(<ChatThread messages={[user('q1'), alone, user('q2'), reply('a3', unlinkedReply())]} context={context} />);
    const pair = screen.getByRole('region', { name: 'La misma pregunta, con y sin tu historia' });
    expect(within(pair).getByText(/No pude vincular esta respuesta/)).toBeInTheDocument();
    expect(pair).not.toHaveTextContent(/Base de Umbra|No citó tu historia|De dónde salió/);
  });
  it('reads as one comparison and names what each answer used', () => {
    render(<ChatThread messages={[user('q1'), cited, user('q2'), alone]} context={context} onRepeat={vi.fn()} />);
    const pair = screen.getByRole('region', { name: 'La misma pregunta, con y sin tu historia' });
    expect(within(pair).getAllByText('¿Por dónde empiezo?')).toHaveLength(1);
    expect(within(pair).getAllByRole('heading').map(node => node.textContent)).toEqual(['Con mi historia', 'Solo mi mensaje']);
    expect(within(pair).getByText('Identidad')).toBeInTheDocument();
    expect(within(pair).getByText('Cambios')).toBeInTheDocument();
    expect(within(pair).queryByRole('button', { name: /Probar/ })).not.toBeInTheDocument();
  });

  it('does not pair different questions, equal settings or unlabelled answers', () => {
    const kinds = (messages: Parameters<typeof threadRows>[0]) => threadRows(messages).map(row => row.kind);
    expect(kinds([user('q1'), cited, user('q2', 'Otra cosa'), alone])).not.toContain('pair');
    expect(kinds([user('q1'), alone, user('q2'), { ...alone, id: 'a3' }])).not.toContain('pair');
    expect(kinds([user('q1'), reply('a1', 'Respuesta anterior.'), user('q2'), alone])).not.toContain('pair');
  });

  it.each([[cited, 'Probar sin mi historia', false], [alone, 'Probar con mi historia', true]] as const)(
    'offers the opposite setting on the latest answer (%#)', (answer, label, withHistory) => {
      const repeat = vi.fn();
      render(<ChatThread messages={[user('q1'), answer]} context={context} onRepeat={repeat} />);
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(repeat).toHaveBeenCalledWith('¿Por dónde empiezo?', withHistory);
    });
});
