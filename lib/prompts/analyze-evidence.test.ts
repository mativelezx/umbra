import { expect, it } from 'vitest';
import { buildEvidencePrompt, evidenceTraits, filterHighlights } from './analyze-evidence';
import { extractPerDimensionStatus, RIDGE_V1_STATUS } from '@/lib/profile/dimension-display';

const originalText = 'Me quedé en casa a leer un rato.\n\nMe quedé en casa a leer un rato.';
const bigFive = { openness: 49, conscientiousness: 57, extraversion: 65, agreeableness: 72, neuroticism: 34 };
const params = { originalText, bigFive, perDimensionStatus: { ...RIDGE_V1_STATUS, openness: 'ok' as const } };
const quote = 'Me quedé en casa a leer';
const phrases = [{ quote, occurrence: 2 }];

it('applies the conservative rule for ridge_v1 even if a historical response claims ok', () => {
  const perDimensionStatus = extractPerDimensionStatus({ ml: { modelVersion: 'ridge_v1', perDimensionStatus: params.perDimensionStatus } });
  expect(evidenceTraits({ ...params, perDimensionStatus })).toEqual([]);
  expect(filterHighlights({ originalText, bigFive }, [{ trait: 'openness', phrases }])).toEqual([]);
  expect(buildEvidencePrompt({ ...params, perDimensionStatus }).prompt).not.toContain('openness');
});

it('retains a literal instance attributed to a reportable dimension once and only once', () => {
  const good = { trait: 'openness', phrases };
  expect(filterHighlights(params, [
    { trait: 'Fi', phrases }, { trait: 'neuroticism', phrases }, { trait: 'other', phrases },
    { ...good, phrases: [...phrases, { quote, occurrence: 3 }, { quote, occurrence: 0 },
      { quote: 'una cosa que jamás dije aquí', occurrence: 1 },
      { quote: 'en casa', occurrence: 1 }, { quote: 'un rato.\n\nMe quedé en casa', occurrence: 1 }] },
    good,
  ])).toEqual([good]);
});
