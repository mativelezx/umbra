import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { ArrowRight, DownloadSimple, Flask, Trash, UserCircle } from '@phosphor-icons/react/dist/ssr';
import { CompanionPicker } from '@/components/ui/Companion';
import { Stage } from '@/components/ui/Stage';
import { RestartAccount } from './RestartAccount';
import styles from './Account.module.css';

const pages = {
  '/settings/profile': { icon: UserCircle, figure: 'standing', title: ['Nombre', 'y email'], description: 'Cómo te llama Umbra y con qué email entrás.' },
  '/settings/export': { icon: DownloadSimple, figure: 'printing', title: ['Descargar', 'mis datos'], description: 'Todo lo que Umbra guarda sobre vos, en un archivo.' },
  '/settings/research-opt-out': { icon: Flask, figure: 'offering', title: ['Aportar', 'a la investigación'], description: 'Elegí si tus textos, sin tu nombre, ayudan a investigar.' },
  '/settings/delete': { icon: Trash, figure: 'deciding', title: ['Eliminar', 'mi cuenta'], description: 'Qué se borra y cómo se confirma.' },
} as const;
type AccountRoute = keyof typeof pages;

export function AccountOptions({ restart = false }: { restart?: boolean }) {
  return <>
    <Stage figure="keeping" priority>
      <h1>Lo que hay de vos acá <b>lo manejás vos.</b></h1>
      <p>Miralo, llevátelo o borralo cuando quieras.</p>
    </Stage>
    <div className={styles.overview}>
      <div id="avatar"><CompanionPicker /></div>
      <nav aria-labelledby="account-options" className={styles.options}>
        <h2 id="account-options">Configuración</h2>
        {restart && <RestartAccount />}
        {Object.entries(pages).map(([href, { icon: Icon, title, description }]) => <Link key={href} href={href}>
          <span aria-hidden="true"><Icon size={23} /></span>
          <span><strong>{title.join(' ')}</strong>{description}</span>
          <ArrowRight size={21} aria-hidden="true" />
        </Link>)}
      </nav>
    </div>
    <p className={styles.care}>Umbra no es terapia. Si estás en crisis, llamá al 135 (CABA y GBA), al 911 o al 0800-999-0091 (urgencias de salud mental en Argentina, las 24 horas). Para otros derechos de la Ley 25.326, contactá al responsable del tratamiento desde la <NextLink href="/privacy">página de privacidad</NextLink>.</p>
  </>;
}

/** One decision about the account per page. `history` is false when nothing of
 * the person would be used, so the light goes off. */
export function AccountPage({ route, history, children }: { route: AccountRoute; history?: boolean; children: ReactNode }) {
  const { figure, title } = pages[route];
  return <Stage figure={figure} history={history} priority className={styles.page}><h1>{title[0]} <b>{title[1]}</b></h1>{children}</Stage>;
}

export function isAccountRoute(path: string): path is AccountRoute {
  return path in pages;
}
