import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bfi2sPoints, BFI2S_KEY, BFI2S_DOMAINS, BFI2S_CHOICES, BFI2S_ITEMS, createSelfReport } from '@/lib/assessment/bfi2s';
import { answerHighlights } from '@/lib/assessment/answer-highlights';
import { sampleReport } from '@/lib/demo/interior';
import { ResponseGroup } from './ResponseGroup';
import { SelfReportSummary } from './SelfReportSummary';
import { meanResult } from './meanText';

describe('a plain-language summary with the original evidence one click away', () => {
  it.each(BFI2S_DOMAINS)('shows each keyed answer exactly once and the optional mean for $label', ({ key, label }) => {
    const answers = Array.from({ length:30 }, (_, i) => (i % 5) + 1);
    const { container } = render(<ResponseGroup domain={key} answers={answers} />);
    const card = container.querySelector('summary')!;
    const examples = answerHighlights(answers, key);
    expect(card).toHaveTextContent(examples.text);
    expect(card.textContent).not.toMatch(/%|\/ 5|puntos/);
    fireEvent.click(card);
    expect(screen.getByRole('heading',{ name:label })).toBeVisible();
    expect(screen.queryByText(/puntos ÷/)).toBeNull();
    expect(container.querySelectorAll('[data-item]')).toHaveLength(6);
    for (const item of BFI2S_KEY[key]) {
      const response = answers[Math.abs(item) - 1];
      const row = container.querySelector<HTMLElement>('[data-item="' + Math.abs(item) + '"]')!;
      expect(row.getAttribute('data-value')).toBe(String(item < 0 ? 6 - response : response));
      expect(within(row).getByRole('button')).toHaveTextContent(BFI2S_ITEMS[Math.abs(item) - 1]);
      expect(row).toHaveTextContent(BFI2S_CHOICES[response - 1]);
      expect(row.hasAttribute('data-used')).toBe(examples.items.includes(Math.abs(item)));
    }
    fireEvent.click(screen.getByRole('button',{name:'Ver el cálculo'}));
    const total = bfi2sPoints(answers,key);
    expect(screen.getByRole('region',{ name:'Cálculo del cuestionario' })).toHaveTextContent(total + ' puntos ÷ 6 ' + meanResult(total,6));
  });

  it('distinguishes the same mean reached in different ways and never makes up an answer', () => {
    const steady = Array(30).fill(3);
    const varied = [...steady];
    BFI2S_KEY.conscientiousness.forEach((item, index) => { varied[Math.abs(item) - 1] = [1,2,5,1,2,5][index]; });
    expect(bfi2sPoints(varied,'conscientiousness')).toBe(18);
    expect(answerHighlights(steady,'conscientiousness').items).toEqual([]);
    expect(answerHighlights(varied,'conscientiousness').items).toEqual([11,25]);
    const one = [...steady];
    one[3] = 1;
    expect(answerHighlights(one,'conscientiousness').items).toEqual([4]);
    expect(answerHighlights(sampleReport.answers,'conscientiousness')).toEqual({
      text:'Solés terminar lo que empezás. A veces te cuesta empezar.', items:[11,23],
    });
  });

  it('covers both directions of every item and leaves the input unchanged', () => {
    for (const { key } of BFI2S_DOMAINS) for (const item of BFI2S_KEY[key]) for (const value of [1,2,4,5]) {
      const answers = Array<number>(30).fill(3);
      answers[Math.abs(item) - 1] = value;
      const result = answerHighlights(Object.freeze(answers),key);
      expect(result.items).toEqual([Math.abs(item)]);
      expect(result.text.length).toBeGreaterThan(10);
      expect(result.text).not.toMatch(/undefined|%|\/ 5/);
    }
  });
  it('uses five cards without displaying a numeric grade, rank or progress meter', () => {
    const { container } = render(<SelfReportSummary report={createSelfReport(Array(30).fill(3), '2026-12-12T12:00:00Z')} />);
    const cards = container.querySelectorAll('[data-aspect] > summary');
    expect(cards).toHaveLength(5);
    for (const node of cards) expect(node.textContent).not.toMatch(/%|\/ 5|puntos|promedio|\d/);
    expect(container.querySelector('[role="progressbar"], progress, meter, [data-response-plot]')).toBeNull();
  });
});
