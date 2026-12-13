import { polarityPosition } from './answer';
import type { PersonalSource, SourceKind } from '@/types';

export const IMPORT_LABEL = 'Retrato importado desde ChatGPT (texto de otra IA, no autoinforme verificado):';
const gap = ' […] ';
const maxLength = 600;
const marker = /\n\[(Respuesta libre|Selección|Elección(?: hipotética)?|Ranking|Orden relativo de las opciones|(?:Polaridad|Posición en la escala) \d+(?:\.\d+)?\/100|Metáfora(?: elegida)?)\][ \n]?/;
const note = '\n[Aclaración propia]\n';

/** Stay inside the old context budget without cutting away the ending
 * (where a qualification often appears) or half of a Unicode code point. */
function excerpt(value: string, limit: number) {
  const points = Array.from(value);
  if (points.length <= limit) return value;
  const side = Math.floor((limit - gap.length) / 2);
  return points.slice(0, side).join('') + gap + points.slice(-side).join('');
}

function parseEntry(value: string) {
  const match = value.startsWith('[Pregunta] ') ? value.match(marker) : null;
  if (!match || match.index === undefined) return null;
  const question = value.slice(0, match.index);
  const tag = match[1];
  const payload = value.slice(match.index + match[0].length);
  const index = tag === 'Respuesta libre' ? -1 : payload.indexOf(note);
  const choice = index < 0 ? payload : payload.slice(0, index);
  const clarification = index < 0 ? '' : payload.slice(index + note.length);
  return { question, tag, choice, clarification };
}

/** Legacy option labels were sometimes followed by a generated "meaning".
 * Reuse only unambiguous labels. Never edit originals in storage, free
 * answers, or a respondent's own parentheses. */
function answerText(tag: string, choice: string) {
  if (tag.startsWith('Polaridad ')) {
    const position = Number(tag.slice('Polaridad '.length).split('/')[0]);
    const label = polarityPosition(position) === 'middle'
      ? 'punto medio, sin inclinación hacia ningún extremo' : choice.split(' (')[0];
    return '[Posición en la escala ' + position + '/100] ' + label;
  }
  if (tag === 'Elección' || tag === 'Ranking' || (tag === 'Selección' && /" \(/.test(choice))) {
    const labels = Array.from(choice.matchAll(/(?:^|, | > )"([^"]+)" \(/g), m => JSON.stringify(m[1]));
    const title = tag === 'Elección' ? 'Elección hipotética' : tag === 'Ranking' ? 'Orden relativo de las opciones' : tag;
    return '[' + title + '] ' + (labels.join(tag === 'Ranking' ? ' > ' : ', ') || 'opción anterior sin detalle verificable');
  }
  if (tag === 'Metáfora') return '[Metáfora elegida] ' + (choice.match(/^"[^"]+"/)?.[0] ?? 'sin título verificable');
  return '[' + tag + ']' + (tag === 'Respuesta libre' ? '\n' : ' ') + choice;
}

export function personalExcerpt(value: string) {
  const entry = parseEntry(value);
  if (!entry) return excerpt(value, maxLength);
  const { question, tag, choice, clarification } = entry;
  const answer = answerText(tag, choice);
  // Keep preferential space for the person's words, including short answers
  // that follow a long system-authored scene or list of options.
  const joined = answer + (clarification ? note + clarification : '');
  const header = excerpt(question, Math.max(96, maxLength - 1 - Array.from(joined).length));
  const available = maxLength - Array.from(header).length - 1;
  if (!clarification) return header + '\n' + excerpt(answer, available);
  const room = available - note.length;
  const label = excerpt(answer, Math.max(106, room - Array.from(clarification).length));
  return header + '\n' + label + note + excerpt(clarification, room - Array.from(label).length);
}

export function describeSources(values: string[]) {
  const result = { written: 0, selected: 0, notes: 0, imported: false, unknown: 0 };
  for (const value of values) {
    if (value.startsWith(IMPORT_LABEL)) { result.imported = true; continue; }
    const entry = parseEntry(value);
    if (!entry) { result.unknown++; continue; }
    if (entry.tag === 'Respuesta libre') result.written++;
    else result.selected++;
    if (entry.clarification) result.notes++;
  }
  return result;
}

/** IDs follow stored order, even when a record is ineligible for citation.
 * Never split an answer into extra records on user-supplied markers. */
export function personalSources(values: string[]): PersonalSource[] {
  return values.slice(0, 16).map((value, index) => {
    const id = `R${index + 1}`;
    const line = personalExcerpt(value);
    if (value.startsWith(IMPORT_LABEL)) return {
      id, kind: 'import', question: 'Importación desde ChatGPT', answer: line.slice(IMPORT_LABEL.length).trim(),
    };
    const entry = parseEntry(line);
    if (!entry) return { id, kind: 'legacy', question: 'Registro anterior sin formato verificable', answer: line };
    const { tag, question, choice, clarification } = entry;
    const kind: SourceKind = tag === 'Respuesta libre' ? 'writing' : tag === 'Selección' ? 'choice'
      : tag.startsWith('Posición') ? 'scale' : tag.startsWith('Orden') ? 'ranking'
        : tag.startsWith('Elección') ? 'scenario' : 'metaphor';
    return { id, kind, question: question.slice('[Pregunta] '.length).replace('\n[Escena propuesta] ', '\n'),
      answer: choice.trim(), ...(clarification ? { note: clarification } : {}) };
  });
}
