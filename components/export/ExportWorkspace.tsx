'use client';

import { useRef, useState } from 'react';
import { ReportReader } from './ReportReader';
import type { ReportExportData } from '@/types';

/**
 * Minimal shape of the html2pdf.js chain — the library itself has no
 * bundled TypeScript types, so we declare the subset we actually use.
 * Keeps the call-site typed without pulling `any` into the codebase.
 */
interface Html2PdfChain {
  set(options: Record<string, unknown>): Html2PdfChain;
  from(element: HTMLElement): Html2PdfChain;
  toPdf(): Html2PdfChain;
  get(key: 'pdf'): Promise<PdfDocument>;
  save(): Promise<void>;
}

interface PdfDocument {
  internal: { getNumberOfPages(): number };
  setPage(page: number): void;
  setFontSize(size: number): void;
  setTextColor(value: number): void;
  text(text: string, x: number, y: number, options?: { align: 'right' }): void;
}

export function ExportWorkspace({ data }: { data: ReportExportData }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pdfRef = useRef<HTMLDivElement>(null);

  async function downloadPdf() {
    if (!pdfRef.current || downloading) return;
    setError(null);
    setDownloading(true);
    try {
      // html2pdf.js exports its factory as default in ESM and as the
      // module itself in CJS. We narrow the union to a callable without
      // leaking `any` — cast through `unknown` so TypeScript accepts
      // the dual shape. The library has no bundled types; this is the
      // minimum viable type contract (no implicit any).
      const html2pdfModule = (await import('html2pdf.js')) as unknown as
        | { default: () => Html2PdfChain }
        | (() => Html2PdfChain);
      const html2pdf =
        typeof html2pdfModule === 'function'
          ? html2pdfModule
          : html2pdfModule.default;
      await document.fonts.ready;
      // decode() waits for the load, and a lazy image in a hidden section never
      // starts one. A drawing that fails must not cost the person the report.
      const images = Array.from(pdfRef.current.querySelectorAll('img'));
      await Promise.all(images.map(image => {
        image.loading = 'eager';
        return image.decode().catch(() => undefined);
      }));
      const worker = html2pdf()
        .set({
          margin: [16, 14, 18, 14],
          filename: `umbra-perfil-${new Date().toISOString().slice(0, 10)}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            windowWidth: 1200,
            scrollY: 0,
            useCORS: true,
            backgroundColor: '#ffffff',
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'] },
        })
        .from(pdfRef.current)
        .toPdf();
      const pdf = await worker.get('pdf');
      const pageCount = pdf.internal.getNumberOfPages();
      for (let page = 1; page <= pageCount; page += 1) {
        pdf.setPage(page);
        pdf.setFontSize(8);
        pdf.setTextColor(95);
        if (page > 1) pdf.text(data.profile.id.startsWith('demo-')
          ? 'umbra / datos ficticios' : 'umbra / cuaderno de autoconocimiento', 14, 10);
        pdf.text('Lectura orientativa · No es un diagnóstico', 14, 289);
        pdf.text(`${page} / ${pageCount}`, 196, 289, { align: 'right' });
      }
      await worker.save();
    } catch {
      setError('No pudimos generar el PDF. Probá de nuevo.');
    } finally {
      setDownloading(false);
    }
  }

  return <ReportReader data={data} pdfRef={pdfRef} downloading={downloading} download={downloadPdf} error={error} />;
}
