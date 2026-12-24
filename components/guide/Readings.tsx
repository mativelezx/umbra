import Image from 'next/image';
import Link from 'next/link';
import { aspectFigures } from '@/components/assessment/aspect-figures';
import { LampDisc } from '@/components/ui/Lamp';
import { aspectNames } from '@/lib/assessment/answer-highlights';
import { ARCHETYPE_INFO, type Archetype, type BigFiveDimension, type FigureName } from '@/types';
import { lenses } from './Situation';
import styles from './Guide.module.css';

const aspects: { key: BigFiveDimension; question: string; book: string; text: string }[] = [
  { key: 'openness', question: '¿Probás algo nuevo o volvés a lo que ya te gusta?', book: 'Apertura de mente', text: 'el interés por ideas, arte y experiencias distintas.' },
  { key: 'conscientiousness', question: '¿Armás una lista o resolvés sobre la marcha?', book: 'Responsabilidad', text: 'cómo planificás y sostenés lo que empezás.' },
  { key: 'extraversion', question: '¿Tomás la palabra o preferís una charla de a dos?', book: 'Extraversión', text: 'cuánto buscás compañía, conversación y actividad.' },
  { key: 'agreeableness', question: 'Cuando pensás distinto, ¿cómo buscás un acuerdo?', book: 'Cordialidad', text: 'la disposición a escuchar, colaborar y confiar.' },
  { key: 'neuroticism', question: '¿Le das vueltas a un contratiempo o lo soltás rápido?', book: 'Emocionalidad negativa o neuroticismo', text: 'cuánto te preocupás o cambiás de ánimo. No indica un trastorno.' },
];
const ideas = [
  { question: '¿Qué está pasando, acá y ahora?', note: 'Jung la llamó sensación.' },
  { question: '¿Qué otras posibilidades imagino?', note: 'Jung la llamó intuición.' },
  { question: '¿Qué razones tengo para elegir esto?', note: 'Jung la llamó pensamiento.' },
  { question: '¿Esto respeta lo que me importa?', note: 'Jung la llamó sentimiento: valorar, no solo emocionarse.' },
];
const characters: Archetype[] = ['explorer', 'sage', 'hero', 'caregiver', 'creator', 'rebel'];
const activities: { figure: FigureName; title: string; text: string }[] = [
  { figure: 'writing', title: 'Escribir unos minutos', text: '¿Qué te llamó la atención hoy? ¿Por qué querés recordarlo? Sirve un cuaderno: no hace falta compartirlo con Umbra.' },
  { figure: 'moving', title: 'Prestar atención al caminar', text: 'Elegí un sonido, una textura o un detalle del camino. Después, si querés, anotá qué notaste.' },
  { figure: 'helping', title: 'Pedir ayuda con una cosa chica', text: 'Pensá en una tarea y en alguien de confianza a quien podrías pedírsela.' },
];

export function BigFive() {
  return <>
    <h2 id="pilares-title" tabIndex={-1} className="voice">Big Five, <b>en palabras simples</b></h2>
    <p>Quiere decir «los cinco grandes»: una forma de estudiar cinco aspectos de la personalidad. Vos marcás cuánto te describe cada frase; Umbra suma y divide.</p>
    <ul className={styles.aspects}>{aspects.map(({ key, question, book, text }) => <li key={key}>
      <LampDisc figure={aspectFigures[key]} />
      <div><h3>{aspectNames[key]}</h3><p className={styles.asks}>{question}</p><p><b>{book}</b>: {text}</p></div>
    </li>)}</ul>
    <div className={styles.compare}>
      <div><i aria-hidden="true" /><h3>La cuenta se muestra</h3>
        <p>Cinco promedios de 1 a 5 que salen de lo que respondiste, con las preguntas y la clave originales del BFI-2-S en español. La IA no interviene.</p></div>
      <div data-soft=""><i aria-hidden="true" /><h3>El experimento, sin cifra</h3>
        <p>Un modelo de aprendizaje automático intenta estimar los mismos rasgos desde tus textos. No tiene evidencia suficiente en español, y completar el cuestionario no lo valida.</p></div>
    </div>
    <div className={styles.folds}>
      <details><summary>Cómo funciona ese experimento</summary>
        <p>Convierte tus textos en números con DistilBERT y estima cinco valores con Ridge. Aprendió con ensayos en inglés, y probar traducciones no reproduce cómo escribe la gente en español. Por eso no te mostramos esas cifras.</p>
        <p>Si no respondés el cuestionario, igual podés leer la interpretación de la IA, solo que sin estos cinco promedios.</p>
      </details>
    </div>
    <p><Link className="text-act" href="/cuestionario">Responder las 30 frases sin cuenta</Link></p>
    <p className={styles.source}>Las preguntas de esta página explican ideas; no son las del cuestionario. Fuentes: <a href="https://www.colby.edu/wp-content/uploads/2013/08/Soto_John_2012.pdf" target="_blank" rel="noreferrer">Soto y John, 2012</a> y <a href="https://www.colby.edu/wp-content/uploads/2013/08/Soto_John_2017.pdf" target="_blank" rel="noreferrer">2017</a> (PDF, en inglés).</p>
  </>;
}

export function Jung() {
  return <>
    <div className={styles.opening}>
      <div>
        <h2 id="jung-title" tabIndex={-1} className="voice">Jung: otra forma <b>de preguntarte</b></h2>
        <p>Carl Jung estudió cómo interpretamos lo que vivimos. Umbra toma cuatro de sus ideas para mirar una misma situación desde distintos lados.</p>
      </div>
      <figure>
        <Image src="/landing/jung-1909.jpg" alt="Carl Gustav Jung de pie frente a un edificio, en una fotografía histórica de alrededor de 1909." width={1854} height={2383} sizes="(max-width: 600px) 30vw, 180px" />
        <figcaption>Hacia 1909</figcaption>
      </figure>
    </div>
    <dl className={styles.ideas}>{lenses.map(({ name, Icon }, i) => <div key={name}>
      <dt><Icon size={24} aria-hidden="true" />{name}</dt><dd><span>{ideas[i].question}</span>{ideas[i].note}</dd>
    </div>)}</dl>
    <h3 className={styles.second}>La persona es la misma. <span>Cambia la sombra.</span></h3>
    <p>Umbra adapta seis figuras que propone Carol Pearson. Se las llama arquetipos y son imágenes para pensar: podés no reconocerte en ninguna.</p>
    <ul className={styles.cast}>{characters.map(key => <li key={key}><LampDisc figure={key} wide />{ARCHETYPE_INFO[key].name.replace(/^(El|La) /, '')}</li>)}</ul>
    <p className={styles.limit}>La interpretación la genera una IA y podés no estar de acuerdo. Su propósito es abrir preguntas. No tiene el mismo respaldo que Big Five.</p>
    <p className={styles.source}>Para ir a las ideas originales: <a href="https://www.jungpage.org/learn/jung-lexicon" target="_blank" rel="noreferrer">Jung Lexicon, de Daryl Sharp</a>. Sobre su vida: <a href="https://isapzurich.com/en/about/faq/" target="_blank" rel="noreferrer">ISAPZURICH</a> (en inglés). Foto: autor desconocido, Library of Congress, vía <a href="https://commons.wikimedia.org/wiki/File:Jung_1910.jpg" target="_blank" rel="noreferrer">Wikimedia Commons</a>; dominio público en EE. UU.</p>
  </>;
}

export function Activities() {
  return <>
    <h2 id="actividades-title" tabIndex={-1} className="voice">Actividades <b>para tu día</b></h2>
    <p>La app las propone a partir de lo que contaste. Elegís una, abrís sus pasos y marcás lo que hiciste. No hay una personalidad ideal que alcanzar.</p>
    <ul className={styles.aspects}>{activities.map(({ figure, title, text }) => <li key={title}>
      <LampDisc figure={figure} /><div><h3>{title}</h3><p>{text}</p></div>
    </li>)}</ul>
    <p className={styles.limit}>Son ejemplos. Las de tu cuenta pueden ser distintas y no garantizan un cambio en tu bienestar.</p>
    <p><Link className="text-act" href="/interior#plan" prefetch={false}>Ver las actividades de Ana, el caso ficticio</Link></p>
    <h3 className={styles.second}>¿Por qué fuera de la pantalla?</h3>
    <p>Por un criterio de diseño que se llama Positive Computing: hacer tecnología que tenga en cuenta el bienestar y la libertad de elegir. Es una intención, no una eficacia demostrada.</p>
    <p className={styles.source}>Fuente: <a href="https://mitpress.mit.edu/five-minutes-with-rafael-a-calvo-and-dorian-peters/" target="_blank" rel="noreferrer">Calvo y Peters, en MIT Press</a> (en inglés).</p>
  </>;
}
