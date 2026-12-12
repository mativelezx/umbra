import Link from 'next/link';
import type { Icon } from '@phosphor-icons/react';
import {
  UserCircle,
  DownloadSimple,
  Flask,
  Trash,
  ArrowRight,
} from '@phosphor-icons/react/dist/ssr';

export const metadata = {
  title: 'Configuración',
};

interface SettingsEntry {
  href: string;
  icon: Icon;
  title: string;
  description: string;
  accent?: 'danger';
}

const ENTRIES: SettingsEntry[] = [
  {
    href: '/settings/profile',
    icon: UserCircle,
    title: 'Tu perfil',
    description: 'Tu nombre visible y tu email.',
  },
  {
    href: '/settings/export',
    icon: DownloadSimple,
    title: 'Bajar todos mis datos',
    description:
      'Descargá una copia de la información de tu cuenta en formato JSON.',
  },
  {
    href: '/settings/research-opt-out',
    icon: Flask,
    title: 'Modo investigación',
    description:
      'Elegí si querés aportar datos seudonimizados para investigación académica. Podés retirarte cuando quieras.',
  },
  {
    href: '/settings/delete',
    icon: Trash,
    title: 'Eliminar mi cuenta',
    description:
      'Consultá qué se elimina y cómo confirmar la solicitud por correo.',
    accent: 'danger',
  },
];

export default function SettingsPage() {
  return (
    <div className="account-options">
      <h2>Tu cuenta</h2>
      <p>Revisá tus datos y elegí cómo usarlos.</p>
      <nav aria-label="Opciones de la cuenta">
        {ENTRIES.map(({ icon: Icon, title, description, href, accent }) => (
          <Link key={href} href={href} data-intent={accent}>
            <Icon size={23} aria-hidden="true" />
            <div><h3>{title}</h3><p>{description}</p></div>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        ))}
      </nav>
        <p className="max-w-2xl text-pretty font-body text-xs text-text-4">
          Umbra no es terapia. Si estás en crisis, llamá al 135 (CABA y GBA), al 911 o al 0800-999-0091 (urgencias de salud mental en Argentina, las 24 horas). Para otros derechos de la Ley 25.326, contactá al responsable del tratamiento desde la página de privacidad.
        </p>
    </div>
  );
}
