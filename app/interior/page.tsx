import type { Metadata } from 'next';
import { ExampleWorkspace } from '@/components/demo/ExampleWorkspace';
import '../(workspace)/export/print.css';
import { PageRoot } from '@/components/layout/PageRoot';

export const metadata: Metadata = {
  title: 'El ejemplo de Ana',
  description: 'Probá una actividad, conversá sobre el caso de Ana y revisá sus fuentes. Ejemplo local con datos ficticios.',
  robots: { index: false, follow: false },
};

export default function InteriorPage() {
  return <PageRoot><ExampleWorkspace /></PageRoot>;
}
