import { IMPORT_LABEL } from './sources';
import type { OnboardingTurn, OnboardingSessionState } from '@/types';
import { matchesQuestion, polarityPosition } from './answer';
import { marginLabel } from './contrast';
import { portraitPosition } from './portrait';

/** Only the person's free answers reach ML. Context notes attached to
 * selections are for the conversational reading, never for the model. */
export function writtenResponses(turns: OnboardingTurn[]): string[] {
  return turns.flatMap(turn => turn.answer?.type === 'open_text' && matchesQuestion(turn.question, turn.answer)
    ? [turn.answer.text.trim()] : []);
}

/** The conductor's private probe and inferred option meanings are guesses,
 * not user evidence. Give the interpreter only what the respondent saw
 * and explicitly answered. Number turns instead of priming a trait. */
export function serializeDynamicTranscript(turns: OnboardingTurn[]): { texts: string[]; areas: string[] } {
  const texts: string[] = [];
  const areas: string[] = [];
  for (const turn of turns) {
    const { answer, question } = turn;
    if (!answer || !matchesQuestion(question, answer)) continue;
    const scene = question.type === 'scenario' ? `\n[Escena propuesta] ${question.scene}` : '';
    const note = answer.type === 'open_text' ? '' : answer.context?.trim();
    const extra = note ? `\n[Aclaración propia]\n${note}` : '';
    areas.push(`Respuesta ${areas.length + 1}`);
    texts.push(`[Pregunta] ${question.prompt}${scene}\n${formatAnswer(turn)}${extra}`);
  }
  return { texts, areas };
}

function formatAnswer({ question: q, answer: a }: OnboardingTurn): string {
  if (!a) return '';
  if (a.type === 'open_text') return `[Respuesta libre]\n${a.text}`;
  if (q.type === 'multi_choice' && a.type === 'multi_choice') {
    const labels = q.options.filter(o => a.selectedIds.includes(o.id)).map(o => JSON.stringify(o.label));
    return `[Selección] ${labels.join(', ')}`;
  }
  if (q.type === 'scenario' && a.type === 'scenario') {
    return `[Elección hipotética] ${JSON.stringify(q.options.find(o => o.id === a.selectedId)?.label)}`;
  }
  if (q.type === 'ranking' && a.type === 'ranking') {
    const labels = a.orderedIds.map(id => JSON.stringify(q.items.find(item => item.id === id)?.label));
    return `[Orden relativo de las opciones] ${labels.join(' > ')}`;
  }
  if (q.type === 'polarity' && a.type === 'polarity') {
    const verbal = portraitPosition(q.id, a.value) ?? marginLabel(q.id, a.value);
    if (verbal) return `[Posición en la escala ${a.value}/100] ${verbal}${a.value === 50 ? ' (punto medio)' : ''}`;
    const position = polarityPosition(a.value);
    const label = position === 'middle' ? 'punto medio, sin inclinación hacia ningún extremo'
      : `más cerca de ${JSON.stringify(position === 'left' ? q.leftPole.label : q.rightPole.label)}`;
    return `[Posición en la escala ${a.value}/100] ${label}`;
  }
  if (q.type === 'metaphor' && a.type === 'metaphor') {
    const card = q.cards.find(c => c.id === a.selectedId);
    return `[Metáfora elegida] ${JSON.stringify(card?.title)} — ${card?.description}`;
  }
  return '';
}

export function transcriptCharLength(turns: OnboardingTurn[]): number {
  return turns.reduce((total, { question, answer }) =>
    total + question.prompt.length + (!answer ? 0 : answer.type === 'open_text'
      ? answer.text.length : 40 + (answer.context?.length ?? 0)), 0);
}

/** Build both model inputs from the same, completed, owner-scoped session.
 * Never trust client-provided roles, labels or pasted prose as writing. */
export function analysisSources(session: Pick<OnboardingSessionState, 'status' | 'turns' | 'flags'>) {
  if (session.status !== 'completed' || !Array.isArray(session.turns)
    || !session.turns.length || session.turns.length > 16) return null;
  const { texts, areas } = serializeDynamicTranscript(session.turns);
  const writing = writtenResponses(session.turns);
  const count = texts.length;
  if (count !== session.turns.length || !writing.length) return null;
  const { seeded, seedText } = session.flags ?? {};
  const imported = seeded === true && typeof seedText === 'string' && seedText.trim().length > 0;
  if (imported) {
    texts.unshift(IMPORT_LABEL + '\n' + seedText);
    areas.unshift('Retrato importado desde ChatGPT');
  }
  return { texts, areas, writing, counts: { answered: count, written: writing.length, imported } };
}
