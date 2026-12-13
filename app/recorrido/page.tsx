import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { CaseStudy } from '@/components/context/CaseStudy';

export const metadata: Metadata = {
  title: 'De la entrevista al chat · Umbra',
  description: 'Explorá un caso ficticio. Probá cómo cambian una propuesta y su contexto al elegir otra respuesta.',
};

export default function CasePage() {
  return <CaseStudy returnLink={<Link href="/#como" prefetch={false}>Volver al inicio <ArrowRight size={16} /></Link>} />;
}
