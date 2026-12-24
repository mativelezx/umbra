import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { sampleAreas, sampleContext } from '@/lib/demo/interior';
import { verifiedSources } from '@/lib/profile/context';
import { SourceTags } from './SourceTags';

describe('where a suggestion came from', () => {
  it('names each answer by the topic the person saw while answering', () => {
    render(<SourceTags ids={['R3', 'R8', 'BFI']} sources={sampleContext('unreviewed').sources} />);
    for (const name of ['Identidad', 'Cambios', 'Cuestionario']) expect(screen.getByText(name)).toBeInTheDocument();
    expect(screen.queryByText(/^Resp\./)).not.toBeInTheDocument();
  });

  it('keeps the number of the answer in an interview without topics', () => {
    render(<SourceTags ids={['R3', 'R8', 'BFI']} />);
    expect(screen.getByText('Resp. 3')).toBeInTheDocument();
    expect(screen.getByText('Resp. 8')).toBeInTheDocument();
    expect(screen.getByText('Cuestionario')).toBeInTheDocument();
  });

  it.each([[undefined], [[]], [['inventada', '<b>']]])('shows nothing without a recorded source (%#)', ids => {
    expect(render(<SourceTags ids={ids} />).container).toBeEmptyDOMElement();
  });

  it('keeps only answers the person can open, without repeating them', () => {
    const context = sampleContext('unreviewed');
    expect(verifiedSources(['R3', 'R3', 'R99', 'constructor', 'R8'], context)).toEqual(['R3', 'R8']);
    expect(verifiedSources(['R1', 'R3', 'R5', 'R8'], context)).toHaveLength(3);
    expect(verifiedSources(['R3', 'BFI'], sampleContext('dismissed'))).toEqual(['BFI']);
  });

  it('gives every activity area of the example a source that exists', () => {
    const context = sampleContext('unreviewed');
    for (const area of sampleAreas()) {
      expect(area.sources?.length).toBeGreaterThan(0);
      expect(verifiedSources(area.sources ?? [], context)).toEqual(area.sources);
    }
  });
});
