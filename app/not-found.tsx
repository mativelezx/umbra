import Link from 'next/link';
import { LonePage } from '@/components/layout/LonePage';
import { buttonClass } from '@/components/ui/button-class';

export const metadata = { title: 'Esta página no existe' };

export default function NotFound() {
  return <LonePage figure="lost">
    <h1>Acá no hay nadie. <b>Esta página no existe.</b></h1>
    <p>Puede que el enlace esté mal escrito o que la página haya cambiado de lugar.</p>
    <div className="acts">
      <Link href="/dashboard" className={buttonClass()}>Ir a Hoy</Link>
      <Link href="/" className={buttonClass({ variant: 'secondary' })}>Volver al inicio</Link>
    </div>
  </LonePage>;
}
