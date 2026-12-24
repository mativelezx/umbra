import type { FigureName } from '@/types';

/** One scene per chapter of the reading: what you told, a possible explanation,
 * how you decide, what grows and what to try. The panel, the index and the PDF
 * share it. */
export const chapterFigures = ['talking', 'wondering', 'deciding', 'budding', 'moving'] as const satisfies FigureName[];
