import { Info } from '@phosphor-icons/react';

export function WritingSources({ demo, portrait }: { demo: boolean; portrait?: boolean }) {
  if (portrait) return <>
    {demo && <p>Este ejemplo no envía tus respuestas. El perfil final es ficticio. Así funciona la entrevista con una cuenta y el servicio de IA disponible.</p>}
    <p>Podés elegir, ordenar o escribir. Para cambiar una opción, tocala otra vez. Cuando quieras agregar un matiz, elegí «Aclarar».</p>
    <p>Las primeras preguntas están preparadas. Para la última, la IA puede elegir una pregunta de una lista a partir de tus respuestas. Hay una alternativa preparada si no puede elegir.</p>
    <p>La IA puede usar tus textos, elecciones y aclaraciones para proponer una lectura. Podés revisar las fuentes y dejar la entrevista fuera del chat.</p>
    <p>Solo las respuestas escritas libremente entran en el modelo experimental de texto. Sus resultados no se muestran como medidas personales. Los cinco promedios salen del cuestionario opcional de 30 frases.</p>
  </>;
  return <aside className="writing-sources">
    <details>
      <summary><Info size={18} aria-hidden="true" /> ¿Cómo se usa lo que respondo?</summary>
      {demo && <p>En este ejemplo local no se envían respuestas. Así funciona el recorrido con una cuenta.</p>}
      <dl>
        <div><dt>La próxima pregunta</dt><dd>La IA toma en cuenta lo que ya contaste. Podés decir «depende» y explicar en qué caso cambiaría tu respuesta.</dd></div>
        <div><dt>La lectura</dt><dd>La IA considera tus palabras, las opciones que elegís y tus aclaraciones. Si trajiste un texto de ChatGPT, se identifica como texto de otra IA. Podés disentir con la interpretación.</dd></div>
        <div><dt>El experimento con texto</dt><dd>Un modelo aparte usa solo tus respuestas libres. Todavía falta evidencia en español para mostrar sus estimaciones como resultados personales.</dd></div>
        <div><dt>Los cinco promedios</dt><dd>Salen de un cuestionario opcional de 30 frases que viene después. Lo que escribas acá no suma ni resta puntos.</dd></div>
      </dl>
    </details>
  </aside>;
}
