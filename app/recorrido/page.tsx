import type { Metadata } from 'next';
import Link from 'next/link';
import { HouseSimple } from '@phosphor-icons/react/dist/ssr';
import { PortraitStudy } from '@/components/portrait/PortraitStudy';

export const metadata: Metadata = {
  title: 'Tu recorrido',
  description: 'Explorá ocho temas a tu ritmo. Revisá cómo se conectan tus elecciones y qué puede retomar el chat.',
};

export default function CasePage() {
  return <PortraitStudy home={<Link aria-label="Volver al inicio" href="/" prefetch={false}>Inicio <HouseSimple size={16} /></Link>} />;
}
