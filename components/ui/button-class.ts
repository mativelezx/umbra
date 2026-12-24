import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

const looks: Record<ButtonVariant, string> = { primary: 'act', secondary: 'quiet-act', ghost: 'text-act' };

/** The same look for a link that navigates: a button inside an anchor would
 * be two stops for the keyboard. The looks live in `app/system.css`. */
export function buttonClass({ variant = 'primary', className }: { variant?: ButtonVariant; className?: string } = {}) {
  return cn(looks[variant], className);
}
