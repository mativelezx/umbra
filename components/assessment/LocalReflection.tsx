'use client';

import { useState } from 'react';
import { aspectNames } from '@/lib/assessment/answer-highlights';
import { BFI2S_DOMAINS } from '@/lib/assessment/bfi2s';
import type { BigFiveDimension } from '@/types';
import styles from './Scores.module.css';

const suggestions: Record<BigFiveDimension, string> = {
  openness: 'Elegí algo que te dé curiosidad y dedicá unos minutos a mirarlo desde un punto de vista nuevo.',
  conscientiousness: 'Elegí una tarea que venís postergando. Probá hacer solo la primera parte y fijate qué te facilitó empezar.',
  extraversion: 'Recordá dos momentos, uno en compañía y otro a solas. Fijate en cuál te sentiste a gusto y qué cambió entre ambos.',
  agreeableness: 'En una conversación, preguntá si entendiste bien antes de responder. Después pensá qué te gustaría aclarar de tu propio punto de vista.',
  neuroticism: 'Al final del día, recordá un momento en que cambió tu ánimo. Pensá qué ocurrió justo antes y si suele pasarte en otras situaciones.',
};

export function LocalReflection() {
  const [selected, setSelected] = useState('');
  const topic = BFI2S_DOMAINS.find(domain => domain.key === selected);
  return <details className={styles.reflection}>
    <summary>Elegí una pregunta para llevarlo a tu día</summary>
    <p>Elegí lo que te interese. Los cinco temas están disponibles para cualquier resultado. Cada propuesta está escrita de antemano y podés dejarla pasar.</p>
    <label>¿Qué querés explorar?
      <select value={selected} onChange={event => setSelected(event.target.value)}>
        <option value="">Elegir un aspecto</option>
        {BFI2S_DOMAINS.map(domain => <option key={domain.key} value={domain.key}>{aspectNames[domain.key]}</option>)}
      </select>
    </label>
    <div aria-live="polite" aria-atomic="true">
      {topic && <div key={topic.key}><h3>{topic.question}</h3><p>{suggestions[topic.key]}</p></div>}
    </div>
  </details>;
}
