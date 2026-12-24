import type { MultiChoiceOption } from '@/types';
import { PhosphorIcon } from './PhosphorIcon';

export function OptionPicks({ options, value, onPick, disabled }: {
  options: MultiChoiceOption[]; value: string[]; onPick: (id: string) => void; disabled?: boolean;
}) {
  return <div className="picks">{options.map(option => <button key={option.id} type="button" className="pick" disabled={disabled}
    aria-pressed={value.includes(option.id)} onClick={() => onPick(option.id)}>
    {option.iconHint && <PhosphorIcon name={option.iconHint} size={24} />}{option.label}
  </button>)}</div>;
}
