import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bfi2sPoints, BFI2S_KEY, BFI2S_DOMAINS, createSelfReport } from '@/lib/assessment/bfi2s';
import { ResponsePlot } from './ResponsePlot';
import { SelfReportSummary } from './SelfReportSummary';

describe('item distributions, not grades', () => {
  it.each(BFI2S_DOMAINS)('shows each keyed response exactly once for $label', ({ key, label }) => {
    const answers = Array.from({ length:30 }, (_, i) => (i % 5) + 1);
    const view = render(<ResponsePlot domain={key} answers={answers} />);
    const plot = screen.getByRole('img');
    expect(plot).toHaveAccessibleName(new RegExp(label));
    expect(plot.querySelectorAll('[data-item]')).toHaveLength(6);
    for (const item of BFI2S_KEY[key]) {
      const response = answers[Math.abs(item) - 1];
      const mark = plot.querySelector('[data-item="' + Math.abs(item) + '"]');
      expect(mark?.getAttribute('data-value')).toBe(String(item < 0 ? 6 - response : response));
    }
    const mean = bfi2sPoints(answers, key) / 6;
    const expected = (mean - 1) * 25;
    expect(parseFloat((plot.lastElementChild as HTMLElement).style.left)).toBeCloseTo(expected, 3);
    view.rerender(<ResponsePlot domain={key} answers={answers} print />);
    expect(screen.getByRole('img')).toHaveAttribute('data-print', 'true');
    expect(screen.getByRole('img').querySelectorAll('[data-item]')).toHaveLength(6);
  });
  it('distinguishes identical averages when one person gave varied responses', () => {
    const steady = Array(30).fill(3);
    const varied = [...steady];
    BFI2S_KEY.conscientiousness.forEach((item, index) => { varied[Math.abs(item) - 1] = [1,2,5,1,2,5][index]; });
    const countAt = (node: HTMLElement, n: number) => node.querySelectorAll('[data-value="' + n + '"]').length;
    const view = render(<ResponsePlot domain="conscientiousness" answers={steady} />);
    expect(countAt(screen.getByRole('img'), 3)).toBe(6);
    view.rerender(<ResponsePlot domain="conscientiousness" answers={varied} />);
    expect(screen.getByRole('img')).toHaveAccessibleName(/promedio de 3,00 en la escala de 1 a 5/);
    expect(countAt(screen.getByRole('img'), 3)).toBe(0);
    expect(countAt(screen.getByRole('img'), 5)).toBe(2);
  });
  it('contains five equal visual plots and no grade or progress meter in a collapsed summary', () => {
    const report = createSelfReport(Array(30).fill(3), '2026-12-12T12:00:00Z');
    const { container } = render(<SelfReportSummary report={report} />);
    const summaries = container.querySelectorAll('summary[title]');
    expect(summaries).toHaveLength(5);
    for (const node of summaries) {
      expect(node.textContent).not.toMatch(/%|\/ 5|puntos/);
      expect(node.querySelectorAll('[data-item]')).toHaveLength(6);
    }
    expect(container.querySelector('[role="progressbar"],progress,meter')).toBeNull();
  });
});
