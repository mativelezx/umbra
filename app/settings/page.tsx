import { CompanionPicker } from '@/components/ui/Companion';
import Link from 'next/link';
import type { Icon } from '@phosphor-icons/react';
import {
  UserCircle,
  DownloadSimple,
  Flask,
  Trash,
  ArrowRight,
} from '@phosphor-icons/react/dist/ssr';
import { LayoutShell } from '@/components/layout/LayoutShell';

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
      'Un JSON con todo lo que Umbra tiene sobre vos. Cumple con tu derecho de acceso bajo Ley 25.326.',
  },
  {
    href: '/settings/research-opt-out',
    icon: Flask,
    title: 'Modo investigación',
    description:
      'Activar o desactivar la contribución seudonimizada al dataset de investigación académica. Es reversible.',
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
    <LayoutShell>
      <div className="flex max-w-3xl flex-col gap-6">
        <div>
          <h1 className="mt-2 text-balance font-heading font-semibold text-4xl not-italic text-text-1 md:text-5xl">
            Configuración
          </h1>
          <p className="mt-3 max-w-2xl text-pretty font-body text-base leading-relaxed text-text-2">
            Tus datos, tu participación en investigación y tu cuenta. Todo está pensado para que tengas control. Cada acción se explica antes de ejecutarse.
          </p>
        </div>

        <div id="avatar"><CompanionPicker /></div>
        <div className="overflow-hidden rounded-2xl bg-white divide-y divide-violet-400/15">
          {ENTRIES.map((entry) => {
            const Icon = entry.icon;
            const isDanger = entry.accent === 'danger';
            return (
              <Link key={entry.href} href={entry.href} className="group block p-5 transition-colors hover:bg-umbra-fog md:p-6">
                  <div className="flex items-start gap-4">
                    <div
                      className={
                        isDanger
                          ? 'mt-1 shrink-0 text-accent-rose'
                          : 'mt-1 shrink-0 text-text-1'
                      }
                    >
                      <Icon size={22} />
                    </div>
                    <div className="flex-1">
                      <h2
                        className={
                          isDanger
                            ? 'text-balance text-base font-bold text-accent-rose'
                            : 'text-balance text-base font-bold text-text-1'
                        }
                      >
                        {entry.title}
                      </h2>
                      <p className="mt-1.5 text-pretty font-body text-sm leading-relaxed text-text-2">
                        {entry.description}
                      </p>
                    </div>
                    <ArrowRight
                      size={18}
                      className="mt-2 shrink-0 text-text-3 transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </div>
              </Link>
            );
          })}
        </div>

        <p className="max-w-2xl text-pretty font-body text-xs text-text-4">
          Umbra no es terapia. Si estás en crisis, llamá al 135 (CABA y GBA), al 911 o al 0800-999-0091 (urgencias de salud mental en Argentina, las 24 horas). Para otros derechos de la Ley 25.326, contactá al responsable del tratamiento desde la página de privacidad.
        </p>
      </div>
    </LayoutShell>
  );
}
