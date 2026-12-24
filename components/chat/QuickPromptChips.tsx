import { ArrowsClockwise, Eye, Footprints, Lightbulb, PencilSimple, Question, type Icon } from '@phosphor-icons/react';
import { activeReflection } from '@/lib/profile/context';
import type { ChatShellProfile } from './ChatShell';

interface Shortcut { label: string; text: string; Icon: Icon }

const decision: Shortcut = { label: 'Una decisión pendiente', Icon: Lightbulb,
  text: 'Quiero pensar una decisión que me cuesta. Haceme una pregunta para empezar por una situación concreta, sin asumir qué me pasa.' };
const repeated: Shortcut = { label: 'Algo que repito', Icon: ArrowsClockwise,
  text: 'Quiero explorar algo que repito y me gustaría cambiar. Pedime un ejemplo cotidiano antes de proponer una interpretación.' };
const activity: Shortcut = { label: 'Una actividad para hoy', Icon: Footprints,
  text: 'A partir de lo que conté, ayudame a elegir una actividad pequeña para hoy. Explicá qué respuesta mía tomás como referencia y preguntame si la propuesta me sirve.' };
const review: Shortcut = { label: 'Revisar mi entrevista', Icon: PencilSimple,
  text: '¿Qué dos respuestas conectaste para proponer esa idea? Mostrame qué parte conté yo y qué parte estás interpretando.' };
const observe: Shortcut = { label: 'Elegir qué observar', Icon: Eye,
  text: 'Con el único caso que conté, ayudame a elegir qué observar si se repite. ¿En qué respuesta te basás?' };
const exception: Shortcut = { label: 'Buscar una excepción', Icon: Question,
  text: 'Esa idea ya la conocía. Ayudame a encontrar una situación en la que podría pasar algo distinto y explicame en qué te basás.' };

/** Ways to begin a chat. Each one leaves an editable draft. The server adds the
 * saved context, so a shortcut never puts scores in the person's message. */
export function QuickPromptChips({ profile: { context }, onPick }: { profile: ChatShellProfile; onPick: (text: string) => void }) {
  const idea = context && activeReflection(context);
  const shortcuts = idea ? [decision, activity, idea.kind === 'observation' ? observe : review]
    : context?.reflection?.review === 'known' ? [exception, repeated, activity]
    : context && !context.sources.length ? [decision, repeated] : [decision, repeated, activity];
  return <div className="chat-shortcuts" role="group" aria-label="Ideas para empezar la conversación">
    {shortcuts.map(({ label, text, Icon }) => <button key={label} type="button" onClick={() => onPick(text)}>
      <Icon size={18} aria-hidden="true" />{label}</button>)}
  </div>;
}
