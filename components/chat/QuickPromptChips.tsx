import {
  ArrowRight,
  Compass,
  Heart,
  Lightbulb,
  Wind,
} from '@phosphor-icons/react/dist/ssr';
import { activeReflection } from '@/lib/profile/context';
import type { ChatShellProfile } from './ChatShell';

interface QuickPromptChipsProps {
  profile: ChatShellProfile;
  onPick: (prompt: string) => void;
  /**
   * Compact mode: horizontal scroll strip of small chips, meant to sit
   * above the ChatInput during an active conversation. Non-compact is
   * the hero layout used when the chat is empty. PAIR Feedback + Control:
   * prompts remain accessible mid-conversation so the user never runs out
   * of entry points into the mirror.
   */
  compact?: boolean;
}

interface QuickPrompt {
  /** What the user SEES — plain spanish, zero jargon */
  label: string;
  /** Suggested draft, always editable before sending */
  prompt: string;
  icon: React.ReactNode;
}

/**
 * Plain-language entry points. The server supplies the saved personal context;
 * these buttons must not smuggle unvalidated scores into the user's message.
 */
export function QuickPromptChips({
  profile,
  onPick,
  compact = false,
}: QuickPromptChipsProps) {
  const idea = profile.context && activeReflection(profile.context);
  const prompts = buildPrompts();
  if (idea) {
    const single = idea.kind === 'observation';
    prompts.splice(0, 3,
      { icon: <Lightbulb size={16} />, label: single ? 'Elegir qué observar' : 'Revisar mi entrevista',
        prompt: single ? 'Con el único caso que conté, ayudame a elegir qué observar si se repite. ¿En qué respuesta te basás?'
          : '¿Qué dos respuestas conectaste para proponer esa idea? Mostrame qué parte conté yo y qué parte estás interpretando.' },
      { icon: <Compass size={16} />, label: single ? 'Volver a esa situación' : 'Buscar otra explicación',
        prompt: single ? 'Haceme una pregunta concreta sobre esa ocasión, sin asumir que me pasa seguido.'
          : '¿Qué otra explicación encaja con lo que conté? Ayudame a encontrar un detalle que permita distinguirlas.' },
      { icon: <Wind size={16} />, label: 'Probarlo en la práctica',
        prompt: '¿Cómo podría probar la propuesta de mi recorrido en algo cotidiano? ¿Qué debería observar para cambiar de opinión?' });
  } else if (profile.context?.reflection?.review === 'known') {
    prompts[0] = { icon: <Lightbulb size={16} />, label: 'Buscar una excepción',
      prompt: 'Esa idea ya la conocía. Ayudame a encontrar una situación en la que podría pasar algo distinto y explicame en qué te basás.' };
  } else if (profile.context && !profile.context.sources.length) {
    prompts.splice(2);
  }

  if (compact) {
    const everyday = buildPrompts();
    const shortcuts = idea ? [everyday[0], everyday[2], prompts[0]] : prompts.slice(0,3);
    return (
      <div
        className="chat-shortcuts mb-3 flex gap-2 overflow-x-auto pb-1"
        role="group" aria-label="Ideas para empezar la conversación"
      >
        {shortcuts.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onPick(p.prompt)}
            className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-violet-400/15 bg-umbra-shadow/40 px-3 py-1.5 font-body text-xs text-text-2 transition-all duration-200 hover:border-violet-400/40 hover:bg-violet-400/5 hover:text-text-1"
          >
            <span className="text-violet-300 transition-transform duration-200 group-hover:scale-110">
              {p.icon}
            </span>
            <span>{p.label}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="chat-starters mb-6 flex flex-col gap-3">
      <p className="font-body text-sm normal-case tracking-normal text-text-3">
        Elegí una idea y editá el mensaje antes de enviarlo.
      </p>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {prompts.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onPick(p.prompt)}
            className="group flex items-center justify-between gap-3 rounded-lg border border-violet-400/10 bg-umbra-shadow/40 px-4 py-3 text-left transition-all duration-200 hover:border-violet-400/40 hover:bg-violet-400/5"
          >
            <span className="flex items-center gap-3">
              <span className="text-violet-300 transition-transform duration-200 group-hover:scale-110">
                {p.icon}
              </span>
              <span className="font-body text-sm text-text-2 group-hover:text-text-1">
                {p.label}
              </span>
            </span>
            <ArrowRight
              size={14}
              weight="bold"
              className="text-text-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-violet-200"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function buildPrompts(): QuickPrompt[] {
  return [
    {
      label: 'Quiero entender una decisión',
      prompt: 'Quiero pensar una decisión que me cuesta. Haceme una pregunta para empezar por una situación concreta, sin asumir qué me pasa.',
      icon: <Lightbulb size={16} weight="duotone" />,
    },
    {
      label: 'Algo que repito y quiero cambiar',
      prompt: 'Quiero explorar algo que repito y me gustaría cambiar. Pedime un ejemplo cotidiano antes de proponer una interpretación.',
      icon: <Wind size={16} weight="duotone" />,
    },
    {
      label: 'Elegir una actividad para hoy',
      prompt: 'A partir de lo que conté, ayudame a elegir una actividad pequeña para hoy. Explicá qué respuesta mía tomás como referencia y preguntame si la propuesta me sirve.',
      icon: <Heart size={16} weight="duotone" />,
    },
    {
      label: 'Entender mi resultado',
      prompt: 'Explicame mi resultado con palabras simples. Separá lo que conté, lo que respondí en el cuestionario si lo completé y las interpretaciones de IA que puedo cuestionar.',
      icon: <Compass size={16} weight="duotone" />,
    },
  ];
}
