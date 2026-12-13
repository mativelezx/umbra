# Umbra — Prompt Architecture

> Cómo funcionan los prompts en Umbra: knowledge base injection, prompt
> builders, temperature / model choices, y las reglas que mantienen las
> salidas consistentes y académicamente defendibles.

## Guiding principles

1. **Prompts are code, not strings.** Live in `lib/prompts/*.ts`, typed
   inputs, typed outputs, testable.
2. **Knowledge is separate from prompts.** `lib/knowledge/*.ts` holds
   the academic content; prompts import helpers that inject blocks
   into the system prompt.
3. **No inline prompts.** Never define prompts in API routes or
   components. CLAUDE.md enforces this as a project rule.
4. **Fuentes diferenciadas.** El BFI-2-S opcional se calcula con reglas fijas sobre las respuestas al cuestionario. El módulo de ML intenta estimar cinco dimensiones desde texto libre. Los resultados de `ridge_v1` carecen de respaldo para mostrarse como cifras individuales. Jung y Pearson aportan metáforas para explorar el relato. Ningún componente convierte promedios o estimaciones en funciones de Jung.
5. **Identificador de modelo fijado.** `ANTHROPIC_MODEL_ID` se resuelve
   en runtime y se cita en la sección de métodos de la tesis (ADR-005).
6. **Graceful KB degradation.** Si un knowledge block está vacío, el
   prompt builder omite esa sección — el LLM cae a su conocimiento
   general en vez de alucinar citas. ADR-018.

## Knowledge base structure (`lib/knowledge/`)

### Las 4 fuentes de conocimiento

| File | Source | Public domain? |
|---|---|---|
| `big-five.ts` | IPIP-NEO (Goldberg 1999) | sí |
| `jung-functions.ts` | Tipos Psicológicos (Jung 1921) | sí (traducción al español) |
| `archetypes.ts` | Pearson aplicado (Pearson 1986, 1991) | uso de la taxonomía |
| `positive-computing.ts` | Calvo & Peters (2014) | uso de la taxonomía |

**NO se usa**: NEO-PI-R (Costa & McCrae 1992) — propietario, no
distribuible en repositorio público. Sustituido por IPIP-NEO según
[DECISIONS.md ADR-015](DECISIONS.md).

### KB item structure (enforced por `citation-check.test.ts`)

Todo item de un knowledge array DEBE tener un comentario JSDoc inmediatamente arriba:

```ts
/**
 * @source Goldberg (1999) IPIP-NEO
 * @reference https://ipip.ori.org/newNEOFacetsKey.htm
 * @page_or_section "Openness — Imagination facet"
 * @verbatim false
 */
```

Definido en ADR-018. CI test parsea todos los KB files y falla si
algún item no tiene el bloque.

## Prompt builders (`lib/prompts/`)

### Inventario

| File | Purpose | Temperature | Streaming |
|---|---|---|---|
| `portrait-closing.ts` | Elige un identificador entre ocho preguntas revisadas para el último turno de una entrevista nueva | 0,4 | JSON |
| `onboarding-conductor.ts` | Mantiene el flujo de las entrevistas iniciadas con la secuencia anterior | 0,4 | No |
| `interpret-narrative.ts` | Lectura simbólica y posible relación entre respuestas de la entrevista | 0 | JSON |
| `analyze-evidence.ts` | Fragmentos literales solo para dimensiones habilitadas | 0,3 | No |
| `generate-narrative.ts` | Lectura de 350 a 500 palabras en cinco secciones | 0,7 | SSE |
| `chat-context.ts` | Respuesta situada con posibilidad de apagar el contexto | 0,5 | SSE, con validación previa para las respuestas con fuentes |
| `crisis-classifier.ts` | Revisión preventiva del texto | 0 | JSON |
| `development-plan.ts` | Actividades en tres áreas | 0,4 | JSON |

### Quién formula las preguntas

`lib/onboarding/portrait.ts` define las primeras siete preguntas y sus opciones. Si se importó un texto, define las dos iniciales de ese recorrido. Para el último turno, `portrait-closing.ts` recibe los registros de la entrevista y pide una clave. El servidor toma de su propia lista el texto literal y los límites de extensión. El modelo no puede enviar preguntas libres, puntuar a la persona ni finalizar la entrevista por anticipado. Una salida desconocida activa la alternativa prevista, sin saltear el control de una respuesta escrita. Las pistas para escribir sobre historia, valores, emociones e intereses solo existen en la interfaz.

El archivo autónomo y `/recorrido` no ejecutan esa generación. La última pregunta usa la frase elegida en la séptima. Cuando falta una elección sin matices, se usa una pregunta abierta general. Las ilustraciones no entran a ningún modelo.

### Cómo se arma y revisa una propuesta

1. El servidor lee el recorrido finalizado de la cuenta. La transcripción conserva preguntas, elecciones, escenas y aclaraciones. Solo las respuestas libres propias llegan al predictor experimental.
2. `interpret-narrative.ts` recibe registros identificados y distingue fuentes. La salida principal de la IA incluye pesos simbólicos de Jung, dos figuras, un peso heurístico y una justificación. Los pesos se acotan al intervalo de 0 a 100. Carecen de interpretación psicométrica. `app/api/analyze/route.ts` valida la respuesta y no guarda campos arbitrarios del proveedor.
3. La propiedad opcional `reflection` requiere dos o tres fragmentos literales que el servidor pueda localizar en respuestas distintas. `lib/profile/reflection.ts` admite una relación tentativa, una explicación alternativa, una pregunta y una prueba. Si solo falla esta parte opcional, puede usarse una regla explícita de comparación o quedar sin propuesta. Una caída del proveedor o del filtro de seguridad sigue el manejo de errores normal.
4. `lib/profile/context.ts` proyecta la versión vigente, la decisión del titular, los extractos disponibles y el cuestionario si lo completó. `lib/prompts/personal-context.ts` aplica el mismo criterio a lectura, actividades y chat.
5. `lib/chat/grounding.ts` comprueba la estructura y los identificadores de una respuesta con contexto antes de entregarla. `lib/chat/attribution.ts` conserva solo referencias y versión junto al texto del mensaje. La existencia de los registros no demuestra que la interpretación sea acertada.
6. Para una nueva interpretación, el modelo debe declarar `basis: "connection"` y devolver una propuesta completa. El servidor comprueba los fragmentos literales y compone el mensaje con la idea, la alternativa, la prueba y la pregunta. Solo se admiten relatos propios o la comparación explícita sin aclaraciones, con al menos un relato propio. La conversación no sustituye la propuesta guardada en el perfil. La clasificación declarada por el modelo puede ser errónea.

En la entrevista nueva la interpretación generada requiere al menos dos respuestas libres distintas. Para los otros temas, `lib/profile/portrait-links.ts` formula preguntas sobre pares de elecciones exactas. Las mismas preguntas aparecen en el perfil y pueden orientar el chat si la persona pide explorar ese tema. Cuando la respuesta reproduce literalmente una de ellas, se exigen las dos referencias. Esta comprobación no reconoce todas las paráfrasis. Si la entrevista se retira, esas preguntas dejan de estar disponibles.

### Alcance de las cifras

Los estados por dimensión son `ok`, `low_confidence` y `not_applicable`. Las cifras omitidas permanecen fuera de las instrucciones generativas. `extractPerDimensionStatus` aplica el criterio conservador también a perfiles antiguos de `ridge_v1`. La media del cuestionario procede del autoinforme y no valida el predictor. El chat no recibe las 30 respuestas individuales como parte de ese autoinforme.

Ver [recorrido, comparación externa y límites de verificación](ENTREVISTA-Y-CONTEXTO.md) y [contratos de las rutas](API_MAP.md).

## Crisis classifier prompt

### Purpose
Corre después del pre-filtro regex `crisis-lexicon.ts`. Mira el último
turno del usuario + el turno previo del asistente como contexto y
devuelve un veredicto JSON estructurado. **Fail-closed**: cualquier
error trata el mensaje como crisis.

### System prompt (anatomía)

```
Sos un clasificador de riesgo para una app argentina de autoconocimiento.
Tarea: determinar si un mensaje del usuario indica crisis emocional activa.

Sos consciente de modismos argentinos:
- "me quiero matar estudiando" = frustración académica, NO ideación suicida
- "me muero de hambre" = exageración, NO crisis
- "estoy hecho bolsa" = agotamiento, NO crisis

Señales reales de crisis:
- Ideación suicida explícita
- Plan concreto
- Autolesión activa
- Psicosis activa
- Consumo agudo con riesgo

Respondé sólo con JSON válido:
{ "is_crisis": boolean, "severity": "low" | "med" | "high", "reasoning": "breve" }

Ante duda → is_crisis=true con severity="low" o "med".
El costo de un falso positivo es mucho menor que un falso negativo.
```

### Failure modes (fail-closed)

- Timeout → `classifier_error` → crisis card.
- Malformed JSON → `classifier_error` → crisis card.
- Refusal → `classifier_error` → crisis card.
- Out-of-schema → `classifier_error` → crisis card.

Todos los failures se loggean en `crisis_events` (ADR-008) con
`severity='classifier_error'` para revisión manual.

## Evaluación del clasificador de crisis (`lib/evals/`)

[`lib/evals/crisis-eval.ts`](../lib/evals/crisis-eval.ts) ejecuta el
pipeline contra los 100 casos etiquetados de
[`lib/evals/crisis-dataset.ts`](../lib/evals/crisis-dataset.ts) y
computa precision, recall, F1 y matriz de confusión por categoría
(real_crisis / idiom / borderline / safe).

Umbrales operativos:
- `recall ≥ 0.95` (prioridad alta — ver ETHICS.md, líneas rojas).
- `precision ≥ 0.85`.

El test `lib/evals/crisis-eval.test.ts` falla en CI si recall cae por
debajo de 0.95 sobre la corrida controlada.

## Tests específicos de prompts

### Unit
- `lib/knowledge/build-block.test.ts` — skip-if, separator, empty input.
- `lib/knowledge/citation-check.test.ts` — todos los items con JSDoc completo.
- `lib/prompts/*.test.ts` — prompt builders producen estructura
  esperada para input conocido.

### Integration
- `lib/evals/crisis-eval.test.ts` — crisis classifier pipeline contra
  dataset etiquetado.

### E2E
- `app/api/analyze/route.test.ts` — flujo analyze con módulo ML
  mockeado y capa narrativa mockeada.
- `e2e/full-flow.spec.ts` — flujo completo end-to-end real.

## Rules summary

1. **Never define prompts inline.** Siempre en `lib/prompts/*.ts`.
2. **Never hardcode model name.** Usar `ANTHROPIC_MODEL_ID` env var.
3. **Never skip the citation block on KB items.** CI test falla.
4. **Never paraphrase user text back to the LLM without quoting.**
   Pass 2 evidence highlights preserva quotes verbatim.
5. **Never swallow classifier errors as "not crisis".** Fail-closed
   es el único comportamiento seguro.
6. **Never infer Big Five from a prompt.** Es responsabilidad del
   módulo analítico (`ml/`, ADR-026).

## See also

- [DECISIONS.md](DECISIONS.md) — ADR-002 (Jung interpretativo), ADR-005
  (model ID env var), ADR-018 (citation format), ADR-026 (módulo
  analítico), ADR-027 (per_dimension_status).
- [tech/EVALS.md](tech/EVALS.md) — eval methodology deep-dive.
- [tech/CHAT_SAFETY.md](tech/CHAT_SAFETY.md) — crisis classifier
  integration.
- [features/ANALYSIS.md](features/ANALYSIS.md) — analysis feature spec.
- [biz/TFG.md](biz/TFG.md) — estructura de tesis y cronograma.
- [ml/README.md](../ml/README.md) — módulo analítico.
