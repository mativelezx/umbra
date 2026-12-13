import type { Metadata } from 'next';
import { ExampleWorkspace } from '@/components/demo/ExampleWorkspace';
import '../(workspace)/export/print.css';
import '../(workspace)/settings/settings.css';

export const metadata: Metadata = {
  title: 'Umbra por dentro',
  description: 'Explorá un perfil ficticio, su chat guiado, sus actividades y su informe.',
  robots: { index: false, follow: false },
};

export default function InteriorPage() {
  return <ExampleWorkspace />;
}
