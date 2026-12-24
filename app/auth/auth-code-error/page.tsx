import type { Metadata } from 'next';
import Link from 'next/link';
import { LonePage } from '@/components/layout/LonePage';
import { buttonClass } from '@/components/ui/button-class';

export const metadata: Metadata = {
  title: 'El enlace no funcionó',
};

interface PageProps {
  searchParams: Promise<{ reason?: string }>;
}

const REASON_COPY: Record<string, { title: [string, string]; body: string }> = {
  expired: {
    title: ['Este enlace', 'ya venció.'],
    body: 'Por seguridad dura poco tiempo. Pedí uno nuevo y abrilo apenas te llegue.',
  },
  used: {
    title: ['Este enlace', 'ya se usó.'],
    body: 'Cada enlace sirve una sola vez. Probá entrar con tu contraseña o pedí otro.',
  },
  pkce: {
    title: ['No pudimos', 'verificar el enlace.'],
    body: 'Abrilo en el mismo navegador donde lo pediste. Si vuelve a fallar, pedí uno nuevo.',
  },
};

export default async function AuthCodeErrorPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const copy = REASON_COPY[params.reason ?? 'pkce'] ?? REASON_COPY.pkce;

  return <LonePage figure="keeping" history={false}>
    <h1>{copy.title[0]} <b>{copy.title[1]}</b></h1>
    <p>{copy.body}</p>
    <div className="acts">
      <Link href="/login" className={buttonClass()}>Entrar a mi cuenta</Link>
      <Link href="/forgot-password" className={buttonClass({ variant: 'secondary' })}>Recuperar mi contraseña</Link>
    </div>
  </LonePage>;
}
