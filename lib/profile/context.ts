import { aspectNames } from '@/lib/assessment/answer-highlights';
import { BFI2S_DOMAINS, extractSelfReport } from '@/lib/assessment/bfi2s';
import { personalSources } from '@/lib/onboarding/sources';
import { readReflection } from './reflection';
import type { PersonalContext, PersonalSource, PsychologicalProfile, SourceKind } from '@/types';

export const sourceNames: Record<SourceKind, string> = {
  writing: 'Lo que escribiste', choice: 'Una opción que elegiste', scale: 'Tu posición en la escala',
  scenario: 'Una escena imaginada', ranking: 'Tus prioridades en ese ejercicio',
  metaphor: 'Una imagen que elegiste', import: 'Texto de otra IA', legacy: 'Registro anterior',
  report: 'Tus respuestas al cuestionario',
};

/** The short name of an answer, as printed on every source tag. */
export function sourceTag(id: string) {
  return id === 'BFI' ? 'Cuestionario' : 'Resp. ' + Number(id.slice(1));
}

/** A choice is stored with quotation marks and separators for the prompt, and
 * the questionnaire with the names of its published key. On screen a choice
 * reads as a sentence and each aspect goes by the name it has everywhere
 * else; what the person wrote stays untouched. */
export function readableAnswer({ kind, answer }: PersonalSource) {
  if (kind === 'report') return BFI2S_DOMAINS.reduce((text, { key, label }) => text.replace(label, aspectNames[key]), answer);
  if (kind === 'writing' || kind === 'import' || kind === 'legacy') return answer;
  const join = (mark: string) => (_: string, first: string) => mark + first.toLocaleLowerCase('es');
  const text = answer.replaceAll('"', '').replace(/ > (.)/g, join(', después ')).replace(/ — (.)/g, join(': '));
  return kind === 'choice' ? text.replace(/, (.)/g, join(', ')) : text;
}

/** The same projection feeds the owner's UI and every generative task.
 * Only bounded excerpts and validated fields cross the client boundary. */
export function personalContext(profile: Pick<PsychologicalProfile, 'id' | 'updatedAt' | 'inputTexts' | 'analysisRaw'>): PersonalContext {
  const records = personalSources(profile.inputTexts);
  const raw = profile.analysisRaw;
  const reflection = readReflection(raw, records);
  const report = extractSelfReport(profile.analysisRaw);
  // Opting out also removes follow-up questions that could reveal the
  // original story. The independently completed BFI-2-S remains available.
  // The retention job keeps only selfReport and ml. The absence of
  // reasoning on a current-format analysis must never undo an opt-out.
  const expired = (raw?.ml as { inputSource?: unknown } | undefined)?.inputSource === 'user_open_answers'
    && typeof raw?.reasoning !== 'string';
  const interview = expired || (raw?.reflection !== undefined && !reflection) ? 'unavailable' as const
    : reflection?.review === 'dismissed' ? 'dismissed' as const : 'available' as const;
  const sources = interview !== 'available' ? [] : records;
  if (report) sources.push({
    id: 'BFI', kind: 'report', question: 'Cuestionario BFI-2-S · promedios de tus respuestas',
    answer: BFI2S_DOMAINS.map(({ key, label }) => `${label} · ${report.scores[key].toFixed(2).replace('.', ',')} de 5`).join('\n'),
  });
  return { profileId: profile.id, updatedAt: profile.updatedAt, interview, sources,
    reflection: interview === 'unavailable' ? null : reflection };
}

export function contextForOwner(row: { id: string; updated_at: string; input_texts?: unknown; analysis_raw?: unknown }) {
  const { input_texts, analysis_raw } = row;
  return personalContext({
    id: row.id, updatedAt: row.updated_at,
    inputTexts: Array.isArray(input_texts) && input_texts.every(item => typeof item === 'string') ? input_texts : [],
    analysisRaw: analysis_raw && typeof analysis_raw === 'object' && !Array.isArray(analysis_raw)
      ? analysis_raw as Record<string, unknown> : undefined,
  });
}

export function activeReflection(context: PersonalContext) {
  const r = context.reflection;
  return r && (r.review === 'explore' || r.review === 'unreviewed') ? r : null;
}

/** The model proposes references. Only answers this person can open survive. */
export function verifiedSources(ids: readonly string[], context: PersonalContext): string[] {
  const known = new Set(citeableSources(context).map(source => source.id));
  return [...new Set(ids)].filter(id => known.has(id)).slice(0, 3);
}

export function citeableSources(context: PersonalContext): PersonalSource[] {
  return context.sources.filter(source => source.kind !== 'import' && source.kind !== 'legacy' && !!source.answer);
}
