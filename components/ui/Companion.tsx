'use client';

import { useSyncExternalStore } from 'react';
import { Check } from '@phosphor-icons/react';

const animals = ['Lechuza', 'Zorro', 'Carpincho', 'Cóndor'] as const;
const key = 'umbra:ilustracion:v1';
const change = 'umbra:ilustracion';
let memory: string | null = null;
function subscribe(listener: () => void) {
  window.addEventListener(change, listener);
  return () => window.removeEventListener(change, listener);
}
function read() {
  try { return sessionStorage.getItem(key) ?? memory ?? '0'; }
  catch { return memory ?? '0'; }
}
function useAnimal() {
  const chosen = useSyncExternalStore(subscribe, read, () => '0');
  return ['0', '1', '2', '3'].includes(chosen) ? Number(chosen) : 0;
}
function choose(index: number) {
  memory = String(index);
  try { sessionStorage.setItem(key, memory); } catch { /* Tab-only fallback. */ }
  window.dispatchEvent(new Event(change));
}
function Seal({ index }: { index: number }) {
  return <span aria-hidden="true" className="fauna-seal" data-animal={index} />;
}
export function Companion() {
  return <Seal index={useAnimal()} />;
}
export function CompanionPicker() {
  const active = useAnimal();
  return <fieldset className="fauna-picker">
    <legend>Elegí tu avatar</legend>
    <p>Solo decora esta pestaña. No influye en la lectura ni se envía a la IA.</p>
    <div>{animals.map((name, index) => <label key={name}>
      <input type="radio" className="sr-only" name="ilustracion" checked={active === index} onChange={() => choose(index)} />
      <Seal index={index} /><span>{name}</span>
      {active === index && <Check aria-hidden="true" weight="bold" size={18} />}
    </label>)}</div>
  </fieldset>;
}
