import { describe, expect, it } from 'vitest';
import { sampleContext } from '@/lib/demo/interior';
import { attributedReply, basisMark, replyForHistory, splitReply, unlinkedReply } from './attribution';

describe('what a reply was based on', () => {
  const context = sampleContext('unreviewed');

  it.each(['isolated', 'uncited'] as const)('keeps the %s label after a reload and hides it from the text', basis => {
    const parsed = splitReply('Una respuesta.' + basisMark(basis));
    expect(parsed).toEqual({ text: 'Una respuesta.', ids: [], version: null, basis });
  });

  it('labels a cited reply with its answers', () => {
    expect(splitReply(attributedReply('Una respuesta.', ['R3', 'R8'], context)))
      .toMatchObject({ text: 'Una respuesta.', ids: ['R3', 'R8'], basis: 'cited' });
  });

  it('never invents a label for messages saved before the labels existed', () => {
    expect(splitReply('Una respuesta anterior.')).toEqual({ text: 'Una respuesta anterior.', ids: [], version: null });
    expect(splitReply('Texto\n\nBase de Umbra · cualquier cosa').basis).toBeUndefined();
  });

  it('sends the model the text without the label', () => {
    expect(replyForHistory(unlinkedReply(), context.updatedAt)).toBeNull();
    expect(replyForHistory('Una respuesta.' + basisMark('isolated'), context.updatedAt)).toBe('Una respuesta.');
  });
});
