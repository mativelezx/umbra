'use client';

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Check } from '@phosphor-icons/react';
import { MotionToggle, useAmbientMotion } from '@/components/motion/AmbientMotion';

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
export function CompanionPortrait() {
  const active = useAnimal();
  const scene = useAmbientMotion();
  return <div ref={scene.ref} className="fauna-portrait" data-playback={scene.motion}>
    <Seal key={active} index={active} />
    <svg className="orbit" aria-hidden="true" viewBox="0 0 200 200" fill="none">
      <circle cx="100" cy="100" r="92" stroke="#484848" strokeWidth=".7" />
      <g>
        <circle cx="100" cy="8" r="3.5" fill="white" />
        <circle cx="8" cy="100" r="1.8" fill="white" />
        <path d="M100 192a92 92 0 0 1-73-36" stroke="white" strokeWidth="1" />
      </g>
    </svg>
    <MotionToggle scene={scene} />
  </div>;
}

export function CompanionPicker() {
  const active = useAnimal();
  const example = useContext(ExampleAvatar);
  const select = example?.set ?? choose;
  return <fieldset className="fauna-picker">
    <legend>Elegí tu avatar</legend>
    <p>{example ? 'Solo para este ejemplo. El avatar de tu cuenta queda igual.' : 'Solo en esta pestaña. No influye en la lectura ni se envía a la IA.'}</p>
    <div>{animals.map((name, index) => <label key={name}>
      <input type="radio" className="sr-only" name="ilustracion" checked={active === index} onChange={() => select(index)} />
      <Seal index={index} /><span>{name}</span>
      {active === index && <Check aria-hidden="true" weight="bold" size={18} />}
    </label>)}</div>
  </fieldset>;
}
