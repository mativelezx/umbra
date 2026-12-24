import type { Metadata } from 'next';
import { PortraitStudy } from '@/components/portrait/PortraitStudy';
import { PageRoot } from '@/components/layout/PageRoot';

export const metadata: Metadata = {
  title: 'La entrevista, sin cuenta',
  description: 'Ocho preguntas para probar en tu dispositivo. Mirá cómo Umbra junta dos respuestas tuyas y qué puede retomar el chat.',
};

export default function InterviewPage() {
  return <PageRoot><PortraitStudy /></PageRoot>;
}
