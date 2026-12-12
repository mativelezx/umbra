import { InkPrint } from '@/components/motion/InkPrint';

export function AccessPrelude() {
  return <aside className="access-prelude" aria-label="Qué podés hacer en Umbra">
    <h2>Empezá por eso que te viene dando vueltas.</h2>
    <p>Una decisión, un vínculo o un hábito. Contalo con tus palabras y elegí qué querés explorar.</p>
    <InkPrint className="sierras-night" art="condor" priority />
    <p className="access-boundary">Prototipo académico de autoconocimiento. Las interpretaciones son de IA. No es terapia ni una evaluación psicológica.</p>
  </aside>;
}
