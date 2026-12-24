'use client';

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Check } from '@phosphor-icons/react';
import styles from './Companion.module.css';

const animals = ['Lechuza', 'Zorro', 'Carpincho', 'Cóndor', 'Yaguareté', 'Guanaco', 'Tero', 'Tortuga'] as const;
const key = 'umbra:ilustracion:v1';
const change = 'umbra:ilustracion';
const ExampleAvatar = createContext<{ index: number; set: (value: number) => void } | null>(null);

// The fictional profile must never inherit or overwrite the owner's choice.
export function ExampleAvatarProvider({ children }: { children: ReactNode }) {
  const [index, set] = useState(0);
  return <ExampleAvatar.Provider value={{ index, set }}>{children}</ExampleAvatar.Provider>;
}

const defaultAvatar = () => '0';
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
  const example = useContext(ExampleAvatar);
  const chosen = useSyncExternalStore(subscribe, example ? defaultAvatar : read, defaultAvatar);
  return example?.index ?? (animals[Number(chosen)] ? Number(chosen) : 0);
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
  const example = useContext(ExampleAvatar);
  const select = example?.set ?? choose;
  return <fieldset className={`fauna-picker ${styles.picker}`}>
    <legend>Elegí tu avatar</legend>
    <p>{example ? 'Solo para este ejemplo. El de tu cuenta queda igual.' : 'Solo en esta pestaña. No cambia la lectura ni se manda a la IA.'}</p>
    <div>{animals.map((name, index) => <label key={name}>
      <input type="radio" className="hit" name="ilustracion" checked={active === index} onChange={() => select(index)} />
      <Seal index={index} /><span>{name}</span>
      {active === index && <Check aria-hidden="true" weight="bold" size={20} />}
    </label>)}</div>
  </fieldset>;
}
