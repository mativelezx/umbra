import type { BigFiveDimension, FigureName } from '@/types';

/** One scene for each of the five aspects of the questionnaire. Its size and
 * its look never depend on a result. */
export const aspectFigures: Record<BigFiveDimension, FigureName> = {
  openness: 'exploring', conscientiousness: 'arranging', extraversion: 'gathering', agreeableness: 'agreeing', neuroticism: 'weathering',
};
