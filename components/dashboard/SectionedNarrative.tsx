'use client';

import { m } from 'framer-motion';
import { usePageTurn } from '@/components/motion/usePageTurn';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CaretDown, CopySimple, TextAa, Article, ListNumbers, List } from '@phosphor-icons/react';
import { InkSeal } from '@/components/ui/InkSeal';
import { chapterSeals } from '@/components/ui/ChapterPlate';
import { slugFromHeading } from '@/lib/dimensions/narrative-sections';
import { ExplainedText } from '@/components/ui/ExplainedText';
import { ReadingPosition } from './ReadingPosition';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { ReadingArt } from './ReadingArt';

interface SectionedNarrativeProps {
  content: string;
  streaming?: boolean;
  presentation?: 'reader' | 'document';
}

type Block =
  | { kind: 'paragraph'; text: string }
  | { kind: 'quote'; text: string };

interface Section {
  heading: string;
  blocks: Block[];
}

/**
 * Splits a section body into blocks: regular paragraphs and blockquote
 * "pull quotes" (lines prefixed with `> ` in the source markdown). Pull
 * quotes are rendered as large visual callouts that break the prose flow.
 */
function parseBlocks(body: string): Block[] {
  const trimmed = body.trim();
  if (trimmed.length === 0) return [];

  // Split on double newlines to get logical paragraphs; each chunk is
  // either a blockquote (every line starts with `> `) or a paragraph.
  const chunks = trimmed.split(/\n{2,}/);
  const blocks: Block[] = [];

  for (const chunk of chunks) {
    const lines = chunk.split('\n');
    const allQuote = lines.every((line) => /^>\s*/.test(line));
    if (allQuote) {
      const text = lines
        .map((line) => line.replace(/^>\s?/, ''))
        .join(' ')
        .trim();
      if (text.length > 0) {
        blocks.push({ kind: 'quote', text });
      }
      continue;
    }
    // Mixed or pure paragraph — join contiguous non-quote lines as a single
    // paragraph. Any embedded quote line within a paragraph-looking chunk
    // is unusual; for robustness, we strip the leading `> ` and keep it as
    // part of the paragraph.
    const text = lines
      .map((line) => (line.startsWith('> ') ? line.replace(/^>\s?/, '') : line))
      .join(' ')
      .trim();
    if (text.length > 0) {
      blocks.push({ kind: 'paragraph', text });
    }
  }

  return blocks;
}

/**
 * Parses narrative markdown into sections. Expects the narrative to start
 * with `## Heading` lines. If the narrative has no markdown headers (legacy
 * format or streaming partial), falls back to rendering the whole thing as
 * one section without an icon.
 */
function parseSections(content: string): Section[] {
  const lines = content.split('\n');
  const sections: Section[] = [];
  let currentHeading: string | null = null;
  let currentBody: string[] = [];

  const flush = () => {
    if (currentHeading !== null || currentBody.join('').trim()) {
      sections.push({
        heading: currentHeading ?? '',
        blocks: parseBlocks(currentBody.join('\n')),

      });
    }
    currentHeading = null;
    currentBody = [];
  };

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+?)\s*$/);
    if (headingMatch) {
      flush();
      currentHeading = headingMatch[1];
      continue;
    }
    currentBody.push(line);
  }
  flush();

  // Fallback: no sections found, treat the whole thing as one untitled section
  if (sections.length === 0 && content.trim().length > 0) {
    sections.push({
      heading: '',
      blocks: parseBlocks(content),

    });
  }

  return sections;
}

export function SectionedNarrative({
  content,
  streaming = false,
  presentation = 'reader',
}: SectionedNarrativeProps) {
  const sections = parseSections(content);
  const [selected, setSelected] = useViewPreference('chapter', 0);
  const [showAll, setShowAll] = useViewPreference('continuous', false);
  const [largeType, setLargeType] = useViewPreference('large', false);
  const [copyState, setCopyState] = useState('');
  const passageRef = useRef<HTMLDivElement>(null);
  const focusPending = useRef(false);
  const tocRef = useRef<HTMLDetailsElement>(null);
  const current = Math.min(selected, Math.max(0, sections.length - 1));
  const guided = presentation === 'reader' && sections.length > 1 && !streaming && !showAll;
  const visibleSections = guided ? [sections[current]] : sections;

  useEffect(() => {
    if (presentation !== 'reader') return;
    const closeOutside = (event: Event) => {
      const menu = tocRef.current;
      if (!menu?.open || !(event.target instanceof Node) || menu.contains(event.target)) return;
      // WebKit can put focus on the tabpanel between a menu button's
      // pointerdown and click. Closing on this ancestor would eat the click.
      if (event.type === 'focusin' && event.target.contains(menu)) return;
      menu.open = false;
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      const menu = tocRef.current;
      if (!menu?.open || event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      menu.open = false;
      menu.querySelector('summary')?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeWithEscape, true);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeWithEscape, true);
    };
  }, [presentation]);

  function goTo(index: number) {
    if (tocRef.current) tocRef.current.open = false;
    if (index === current && !showAll) {
      passageRef.current?.focus();
      return;
    }
    focusPending.current = true;
    setSelected(index);
    setCopyState('');
  }
  const turn = usePageTurn(current, guided, by => {
    const target = current + by;
    if (target >= 0 && target < sections.length) goTo(target);
  });

  useEffect(() => {
    const reading = passageRef.current;
    if (!guided || !reading) return;
    function navigate(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!reading?.closest('[data-reader-focus]') || reading.closest('[hidden]')) return;
      if (tocRef.current?.open || document.querySelector('dialog[open], [aria-modal="true"]')) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable], [role="tab"], [role="slider"]')) return;
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step || current + step < 0 || current + step >= sections.length) return;
      event.preventDefault();
      goTo(current + step);
    }
    document.addEventListener('keydown', navigate);
    return () => document.removeEventListener('keydown', navigate);
  });

  useLayoutEffect(() => {
      if (!focusPending.current) return;
      focusPending.current = false;
      const passage = passageRef.current;
      if (!passage) return;
      passage.focus({ preventScroll: true });
      const heading = passage.querySelector('h3') ?? passage;
      const bounds = heading.getBoundingClientRect();
      if (bounds.top < 90 || bounds.bottom > window.innerHeight - 96) {
        passage.scrollIntoView?.({ block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
  }, [current, showAll]);

  const renderBlock = (block: Block, index: number) => block.kind === 'quote'
    ? <blockquote key={index} className="reading-quote"><span className="not-italic"><ExplainedText text={block.text} document={presentation === 'document'} /></span></blockquote>
    : <p key={index} className={index > 0 ? 'mt-4' : ''}><ExplainedText text={block.text} document={presentation === 'document'} /></p>;

  return (
    <div className={presentation === 'document' ? 'reading-document' : 'reading-journey'} data-large-type={largeType || undefined}>
      {presentation === 'reader' && sections.length > 1 && !streaming && <div className="chapter-tools">
        <details className="chapter-index" ref={tocRef}>
          <summary>
            <List size={19} aria-hidden="true" />
            <span aria-live="polite">{showAll ? 'Lectura completa' : `Sección ${current + 1} de ${sections.length}`}</span>
            <CaretDown size={15} aria-hidden="true" />
          </summary>
          <nav aria-label="Capítulos de tu lectura">
            {sections.map((section, index) => <button key={`${section.heading}-${index}`} type="button" aria-current={index === current && !showAll ? 'step' : undefined}
              onClick={() => { setShowAll(false); goTo(index); }}>
              <InkSeal motif={chapterSeals[index % 5]} size={26} /><span>{section.heading || 'Tu lectura'}</span><ArrowRight size={18} aria-hidden="true" />
            </button>)}
          </nav>
        </details>
        <div className="reading-controls">
          <button type="button" className="quiet-button type-size" aria-label="Letra grande" title="Letra grande" aria-pressed={largeType} onClick={() => setLargeType(!largeType)}>
            <TextAa size={21} aria-hidden="true" /><span>Letra grande</span>
          </button>
          <button type="button" className="quiet-button" title={showAll ? 'Leer por secciones' : 'Ver lectura completa'}
            aria-label={showAll ? 'Leer por secciones' : 'Ver lectura completa'} onClick={() => { if (tocRef.current) tocRef.current.open = false; setShowAll(!showAll); setCopyState(''); }}>
            {showAll ? <ListNumbers size={19} aria-hidden="true" /> : <Article size={19} aria-hidden="true" />}<span>{showAll ? 'Leer por secciones' : 'Ver lectura completa'}</span>
          </button>
        </div>
      </div>}
      {presentation === 'reader' && !streaming && <ReadingPosition revision={`${guided ? current : 'all'}-${content.length}`} />}
      <m.div ref={passageRef} {...turn} tabIndex={-1} className="reading-passage" key={guided ? current : 'all'}>
      {visibleSections.map((section, i) => (
        <section
          key={`${i}-${section.heading}`}
          id={section.heading ? slugFromHeading(section.heading) : undefined}
          className="narrative-chapter scroll-mt-24"
        >
          <div className={presentation === 'document' ? 'chapter-lead' : undefined}>
          <div className="chapter-opening">{presentation === 'reader' && <InkSeal size={46} motif={chapterSeals[(guided ? current : i) % 5]} />}<div>{section.heading && <h3 className="reading-heading">{section.heading}</h3>}<p className="chapter-invitation">{['Una primera mirada, no una etiqueta.', 'Observá qué te resulta cercano.', 'Una posibilidad para mirar con curiosidad.', 'Qué vale la pena para vos.', 'De la lectura a un paso posible.'][(guided ? current : i) % 5]}</p></div>{presentation === 'document' && <ReadingArt chapter={i} />}</div>
          {presentation === 'document' && section.blocks[0] && <div className="reading-copy">{renderBlock(section.blocks[0], 0)}</div>}
          </div>
          <div
            className={`reading-copy ${
              section.heading ? 'mt-3' : ''
            }`}
          >
            {(presentation === 'document' ? section.blocks.slice(1) : section.blocks).map(renderBlock)}
          </div>
        </section>
      ))}
      </m.div>
      {presentation === 'reader' && !streaming && <div className="reading-takeaway"><p>¿Qué idea te gustaría seguir pensando?</p><button type="button" className="quiet-button" onClick={async () => {
        try { await navigator.clipboard.writeText(visibleSections.map(section => [section.heading, ...section.blocks.map(block => block.text)].join('\n\n')).join('\n\n')); setCopyState('Texto copiado. Podés pegarlo en tus notas.'); }
        catch { setCopyState('No se pudo copiar. Podés seleccionar el texto y copiarlo manualmente.'); }
      }}><CopySimple size={17} aria-hidden="true" /> Copiar esta lectura</button><p role="status" className="text-sm">{copyState}</p></div>}
      {guided && <div className="reading-navigation">
        <button type="button" className="quiet-button" disabled={current === 0} onClick={() => goTo(current - 1)} aria-label="Sección anterior"><ArrowLeft size={20} /> Anterior</button>
        {current < sections.length - 1 ? <button type="button" className="focus-button" onClick={() => goTo(current + 1)} aria-label="Siguiente sección">Seguir leyendo <ArrowRight size={20} /></button> : <p className="text-sm text-text-2">La lectura termina acá. Podés volver cuando quieras.</p>}
      </div>}
      {streaming && (
        <span className="inline-block h-5 w-0.5 animate-pulse self-start bg-violet-400" />
      )}
    </div>
  );
}
