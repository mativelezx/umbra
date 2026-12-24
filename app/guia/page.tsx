import type { Metadata } from 'next';
import { Guide } from '@/components/guide/Guide';
import { PageRoot } from '@/components/layout/PageRoot';

export const metadata: Metadata = {
  title: 'Guía',
  description: 'De dónde vienen las ideas de Umbra: el cuestionario Big Five, las preguntas de Jung y las actividades, con sus fuentes.',
};

export default function GuidePage() {
  return <PageRoot><Guide /></PageRoot>;
}
