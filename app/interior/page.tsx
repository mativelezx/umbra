import type { Metadata } from 'next';
import { ExampleWorkspace } from '@/components/demo/ExampleWorkspace';
import '../(workspace)/export/print.css';
import '../(workspace)/settings/settings.css';

export const metadata: Metadata = {
  title: 'Umbra por dentro',
  description: 'Probá una actividad, conversá sobre el caso de Ana y revisá sus fuentes. Ejemplo local con datos ficticios.',
  robots: { index: false, follow: false },
};

export default function InteriorPage() {
  return <ExampleWorkspace />;
}
