# Cómo se conectan las respuestas de la entrevista con el chat de Umbra

**Propuesta local del 13 de diciembre de 2026.** Este documento acompaña la versión de trabajo. El relevamiento es posterior al trabajo final presentado. Queda separado del relevamiento de la tesis y de sus resultados.

## La entrevista que se puede probar

Una persona puede querer hacer algo propio y, al mirar sus últimas dos semanas, recordar que dedicó el tiempo libre a aprender. Vale la pena preguntar si lo que estudió le dio material para empezar. También podría disfrutar de estudiar algo que no tiene relación con su proyecto. El dato que falta es qué hizo con lo que aprendió. La persona puede contarlo, poner en duda la propuesta o dejarla afuera.

La [entrevista ilustrada](../components/portrait/PortraitStudy.tsx) abre ocho temas. Se puede avanzar en orden o volver a una respuesta. Cada lámina identifica un tema. En la devolución aparecen juntas las dos láminas de las respuestas utilizadas. Su tamaño y posición no expresan un puntaje.

| Tema | Qué aporta la respuesta | Cómo se responde |
|---|---|---|
| Deseos | Qué querría que ocupara más lugar hoy | Una o dos elecciones |
| Energía | Cómo suele recuperar energía | Cinco posiciones con palabras y sin respuesta predeterminada |
| Identidad | Algo que se descubre al conocerla mejor | Escritura libre o ayuda sobre historia, valores, emociones o intereses |
| Vínculos | Qué busca cuando comparte algo importante | Una elección, incluida la posibilidad de que dependa de con quién habla |
| Tiempo | Qué hizo durante las últimas dos semanas | Una o dos elecciones o indicar que no tuvo tiempo libre |
| Decisiones | Qué considera primero entre cuatro criterios | Orden editable sin arrastrar |
| Presente | Qué frase se acerca a su momento actual | Una frase ilustrada |
| Cambios | Una excepción, una decisión o una experiencia de cambio | Una pregunta abierta de cierre |

En las preguntas con opciones se puede **aclarar** una elección o **responder a mi manera**. Una aclaración conserva la elección y añade una salvedad. El texto libre reemplaza la selección completa. La guía de escritura reúne las palabras de la persona y le permite editarlas antes de seguir. Los disparadores y el tema elegido solo organizan la escritura.

### Tres preguntas que la persona puede discutir

| Respuestas | Qué puede preguntarse | Límite |
|---|---|---|
| Deseos y tiempo, 1 y 5 | ¿Qué facilita iniciar una actividad y qué queda para después? | Una quincena recordada no representa todo el año. Omitir algo de una lista corta no implica que la persona nunca lo haga. |
| Energía y vínculos, 2 y 4 | ¿Cambia lo que necesita de una charla si primero pasa un rato a solas? | Recuperar energía y buscar apoyo son necesidades distintas. La escala no mide extraversión. |
| Decisiones y presente, 6 y 7 | Si valora la libertad y está entre opciones, ¿qué parte de la decisión le gustaría poder revisar? | El orden se refiere a las opciones ofrecidas. Se usa la frase elegida. El dibujo carece de interpretación psicológica. |

Las [reglas de comparación](../lib/profile/portrait-links.ts) solo admiten elecciones completas y sin aclaraciones. Si hay dos actividades, la pregunta puede centrarse en una de ellas. La lista de fuentes conserva ambas, sin presuponer un orden de importancia. Cada propuesta ofrece otra explicación, sus fuentes y algo concreto que se puede probar.

**Sin cuenta.** Abrí `/recorrido` o el HTML autónomo. Elegí **Crear algo**, **Más a solas** y, en identidad, el tema **Intereses**. Seguí con **Que me escuche sin dar consejos**, **Aprender**, **Cuánta libertad me deja** en primer lugar y **Dos caminos**. Elegí el resto del orden y respondé o salteá la escritura. Al final se pueden recorrer los tres cruces, abrir las fuentes y apagar el contexto del chat de prueba. Solo utiliza reglas y respuestas preparadas. La escritura libre permanece para revisión de quien la escribió y se pierde al recargar.

**Con cuenta.** La versión nueva tiene dos preguntas abiertas de 10 a 200 palabras. Las primeras siete consignas están preparadas. En la octava, el modelo puede elegir una pregunta de una lista revisada. Si se parte de un texto de ChatGPT, se conserva un recorrido breve de tres turnos con dos respuestas escritas propias. El servidor comprueba el origen de las respuestas. La interpretación generativa exige fragmentos distintos de escritura propia. Una regla compatible puede aportar una alternativa cuando la propuesta opcional falta o no supera la validación. El perfil conserva una propuesta principal y muestra preguntas adicionales sobre las otras parejas de respuestas disponibles. En el chat, una reproducción literal de esas preguntas exige los dos identificadores correspondientes.

### Ejemplo anterior de Juli y el cuestionario

También se conserva **Caso de Juli con cuestionario**, accesible al principio del recorrido. Permite mostrar un caso ficticio de principio a fin, incluidos los promedios del cuestionario. Las sesiones iniciadas con el protocolo anterior mantienen sus preguntas originales.


Si Juli cuenta que repartió las diapositivas de una presentación y más tarde volvió a abrir el archivo, responderle que revisó la presentación aporta poco. El interés está en una distinción que podría ayudarle a tomar una decisión. ¿Repartió también la responsabilidad de dar por terminado el trabajo?

En el [ejemplo interactivo](../components/context/CaseStudy.tsx), elegí **Preparar una entrega**, **Algo distinto** y **Parecido**. Elegí cualquier posición para el margen de decisión y luego **Cómo se repartían las tareas**. Es un caso inventado.

| Lo que aparece | Qué significa |
|---|---|
| Juli revisó el archivo | Es parte del relato inicial. |
| Cambió lo que hizo y el resultado fue parecido | Es la combinación de dos elecciones que la persona revisa antes de enviar. |
| Le interesa cómo repartieron el trabajo | Eligió una diferencia para explorar. La elección no prueba qué causó el resultado. |
| Repartir una tarea puede dejar pendiente quién la verifica | Es una hipótesis. Una regla cruza las dos elecciones anteriores. En la versión con IA, una propuesta más específica necesita fragmentos de respuestas distintas. |
| Si todo el grupo había acordado revisar cada entrega, Juli pudo haber cumplido ese acuerdo | Es otra explicación. Para distinguirlas, conviene preguntar a quién le correspondía dar el visto bueno antes de entregar. |
| Acordar quién avisará que la tarea quedó lista | Es una prueba voluntaria. Juli puede observar si vuelve a comprobar el avance antes del aviso. Si el acuerdo no cambia nada, hay un motivo para revisar la primera explicación. |

La tarjeta permite leer el origen, abrir una prueba y decidir qué hacer con la idea. En el último paso, cambiar el contexto permite comprobar qué información deja de usarse. Las respuestas del ejemplo están escritas de antemano. No hay una llamada a un proveedor ni se recogen datos de quien lo prueba.

### Cómo mostrar el aporte de los rasgos

1. En la conversación elegí **¿Qué puedo probar?**. La propuesta de acordar quién va a avisar sale de la comparación y del interés por el reparto de tareas.
2. Elegí **¿Y con el cuestionario?**. Solo para esa pregunta, el ejemplo añade los promedios de treinta respuestas ficticias. El chat ofrece anotar el acuerdo o resolverlo en el momento. El dato de Responsabilidad puede orientar la elección de un formato. Queda por averiguar por qué Juli volvió a abrir el archivo y cuál de las dos opciones le sirve.
3. Abrí **De dónde salió** para consultar el relato, las elecciones y los promedios. En **Cómo se calculó ese rasgo** se puede seguir la cuenta.
4. Volvé al paso anterior y elegí **No me representa**. Abrí de nuevo el chat y seleccioná la pregunta con el cuestionario. Queda una fuente independiente. Desaparecen la presentación y la hipótesis sobre quién revisa. Al desactivar **Usar contexto**, tampoco se usa el cuestionario.

En la [clave española del BFI-2-S, página 3](https://www.colby.edu/wp-content/uploads/2022/07/bfi2s-form-spanish.pdf#page=3), el dominio Responsabilidad se calcula con los ítems 4, 9, 11, 17, 23 y 25. Los tres últimos están redactados en sentido inverso. En el ejemplo, el ítem 17 aporta 6 − 2 = 4. Las seis contribuciones suman 24 y el promedio es 4,00 sobre 5. Es una descripción de cómo contestó el personaje. No es una nota de desempeño ni una probabilidad de que actúe de determinada manera.

La app y el ejemplo usan la misma [función de cálculo](../lib/assessment/bfi2s.ts), la misma [selección de contexto](../lib/profile/context.ts) y el mismo [control de referencias](../lib/chat/grounding.ts). En una cuenta real el cuestionario se incorpora cuando la persona lo completa y acepta guardarlo. El botón que permite comparar el antes y el después con datos ficticios pertenece solo al ejemplo.

## Qué observé en otros productos

Revisé recorridos de interfaz y documentación publicada. Son dos clases de evidencia distintas. Una captura permite describir controles y secuencias. Una guía explica el comportamiento que declara el proveedor. Estas fuentes no revelan el algoritmo interno ni demuestran que el producto ayude a conocerse mejor.

| Producto y fuente consultada | Qué se puede observar | Decisión para Umbra |
|---|---|---|
| [TrueYou, de Truity](https://www.truity.com/page/trueyou-app) | La empresa presenta preguntas breves, actividades personalizadas y conversaciones con Sage, su asistente de IA. | La conversación y la actividad parten de la misma propuesta revisable. La información pública no permite comparar los algoritmos de las dos aplicaciones. |
| [Mindsera, Memory Profile](https://mindsera.com/help/account/memory-profile) y [Ask Your Journal](https://mindsera.com/help/insights/ask-your-journal) | Su guía describe un registro de hechos extraídos del diario que se puede consultar y corregir. Varias funciones lo usan como contexto. | Umbra mantiene separadas las respuestas, las interpretaciones y la decisión de la persona. El botón de revisión cambia el uso de la propuesta. No reescribe el relato original. |
| [Stoic, registro diario en iOS](https://mobbin.com/flows/ae285706-9698-44e8-8ad7-d8140b7059a5?tab=screens&utm_source=codex&utm_medium=ai-assistant&utm_source_platform=mcp) | El control de energía se traduce a palabras. Se puede elegir un foco y una pregunta posterior retoma lo elegido. | La escala tiene cinco posiciones con etiquetas verbales. La siguiente pregunta cambia según haya otra ocasión para comparar. |
| [How We Feel, registro en iOS](https://mobbin.com/flows/a0458ab8-faab-457a-bd65-e01ed4a47b80?tab=screens&utm_source=codex&utm_medium=ai-assistant&utm_source_platform=mcp) | Se elige una emoción con definiciones y se agregan circunstancias como la actividad, el lugar y la compañía. | Separamos la acción, el resultado y una circunstancia. Se puede aclarar o reemplazar una elección con palabras propias. |
| [Daylio, estadísticas de actividades](https://daylio.net/faq/docs/daylio-faq/about/activity-and-mood-statistics/) | Para comparar registros con y sin una actividad se necesita observar ambas situaciones. La app distingue la cantidad y variedad de datos disponibles. | Dos recuerdos permiten formular una pregunta. Sería engañoso comunicar una frecuencia, una causa o un porcentaje de confianza con esos dos recuerdos. |
| [Day One, Daily Chat](https://dayoneapp.com/guides/ai-features/daily-chat/) | En su función experimental se puede permitir o denegar la consulta de entradas previas y abrir una entrada desde el chat. | El usuario puede examinar los extractos citados y desactivar el contexto. En Umbra el interruptor se aplica a la pantalla abierta y la elección sobre la propuesta se guarda con el perfil. |
| [Reflection, AI Coach](https://www.reflection.app/) | Se puede pasar de escribir a pedir una pregunta o una perspectiva sobre ese registro. | El chat ofrece preguntas editables acerca de la misma propuesta. Elegir una sugerencia no la envía. |
| [ChatGPT, controles de memoria](https://help.openai.com/en/articles/8590148-memory-in-chatgpt) | La documentación explica cómo revisar, corregir y quitar datos de personalización. Distingue esos controles del historial. | La decisión sobre una idea afecta la próxima generación. Los mensajes escritos anteriormente siguen siendo legibles. |

### Fundamento de diseño

Para la organización visual se revisaron la [selección de temas](https://mobbin.com/screens/1c05b87a-341f-49f9-9e3a-0d08d35c40d6?utm_source=codex&utm_medium=ai-assistant&utm_source_platform=mcp) y la [definición de prioridades](https://mobbin.com/screens/51b36788-a89c-4df5-9319-251366acd803?utm_source=codex&utm_medium=ai-assistant&utm_source_platform=mcp) de Stoic en Mobbin. En Umbra se dejó una consigna por pantalla, se reúnen las respuestas por tema y se permite corregir el orden con botones. En esta rama las ilustraciones son propias, modeladas en Blender y three.js ([procedencia](../public/umbra/README.md)), y reemplazan a las ocho que se habían generado con la herramienta de imágenes de OpenAI. Los íconos de los temas son de Phosphor. La versión autónoma incluye [Bricolage Grotesque y su licencia](../scripts/assets/portrait/OFL.txt).

El modelo de [Li, Dey y Forlizzi (2010)](https://www.cs.cmu.edu/~jhm/Readings/2010-ianli-chi-stage-based-model.pdf) distingue preparación, registro, integración, reflexión y acción. En Umbra, el paso importante para la persona es poder relacionar dos registros y decidir qué observar a continuación. El esquema organiza la experiencia. Por sí solo no demuestra utilidad.

Las guías de Microsoft HAX proponen [explicar una salida concreta](https://www.microsoft.com/en-us/haxtoolkit/guideline/make-clear-why-the-system-did-what-it-did/), [facilitar correcciones](https://www.microsoft.com/en-us/haxtoolkit/guideline/support-efficient-correction/) y [pedir una valoración específica](https://www.microsoft.com/en-us/haxtoolkit/guideline/encourage-granular-feedback/). La primera advierte que una explicación también puede aumentar una confianza injustificada. Por eso se conserva el dato original, se presenta otra explicación y se permite responder «Ya lo sabía» o «No me representa». La pregunta sobre novedad es distinta de la pregunta sobre acuerdo.

## Qué hace el motor

~~~text
Relato propio ────────────────► predictor experimental de rasgos
      │                                  │
      │                        cifras insuficientes fuera del chat
      ▼
Entrevista con opciones y aclaraciones ─► registros identificados
      │                                         │
      ├─ una sola ocasión ─► pregunta para observar
      ├─ dos o más fuentes ─► interpretación candidata de IA
      │                      └─ verificación de fragmentos y alternativa
      └─ par explícito compatible ─► regla de comparación, si hace falta
                                                │
Cuestionario opcional ─► cinco promedios ───────┤
                                                ▼
                              contexto vigente de esa cuenta
                              + decisión sobre la propuesta
                                 │        │        │
                               lectura   chat    actividad
                                         │
                              respuesta y fuentes consultables
~~~

1. **Entrevista.** El recorrido ordinario admite hasta ocho respuestas. El que empieza con un texto importado admite hasta tres. Una respuesta libre propia es necesaria. La persona puede escribir en lugar de tocar opciones. Las elecciones, las notas adjuntas y el texto de otra IA se mantienen separados de la entrada al predictor. La revisión preventiva sigue activa para el texto. Las tarjetas preparadas no consumen una generación adicional de preguntas.
2. **Comparación.** En la versión nueva se aplican las tres reglas descritas arriba. En el caso de Juli se registran dos decisiones sobre qué hizo la persona y qué ocurrió. Forman una de cuatro combinaciones. En un recorrido comparable se puede elegir entre tiempo, compañía, información y reparto de tareas. También se puede indicar otra diferencia, incertidumbre o que falta una segunda ocasión. La posición del control expresa el margen percibido en ese episodio. No suma puntos a la personalidad.
3. **Propuesta.** Durante el análisis, el modelo puede proponer una relación, una alternativa, una pregunta y una acción. El servidor busca fragmentos literales en dos o tres respuestas distintas. Al menos una debe ser escritura propia. Una escena hipotética, una importación o el enunciado de una pregunta no sirven como relato. Si el modelo omite la propuesta opcional o falla su validación, una tabla local puede cruzar las elecciones confirmadas. Se abstiene de hacerlo ante una aclaración en esas elecciones. Si la persona indicó que solo tiene un caso, esa respuesta tiene prioridad. Un fallo del servicio o de la revisión de seguridad sigue bloqueando el análisis normal.
4. **Rasgos y marcos.** Los promedios del BFI-2-S proceden de 30 respuestas opcionales y se recalculan por separado. El chat puede mencionarlos como descripción de la propia persona. Las cifras del predictor experimental `ridge_v1` no pasan como indicios de rasgos. Jung y Pearson aportan imágenes para conversar. La posibilidad de elegir, disentir y retirarse concreta un criterio de Positive Computing.
5. **Respuesta.** El chat consulta el perfil actual de la cuenta y hasta diez mensajes de esa misma conversación posteriores a la última actualización del perfil. El mensaje actual tiene prioridad. Cuando existen registros citables, se valida una respuesta estructurada antes de emitir su texto. Una referencia inexistente, una interpretación retirada o un cambio detectado durante la generación interrumpen la respuesta. Las propuestas que el modelo declara como interpretaciones nuevas pasan por el mismo control de fragmentos, alternativa, pregunta y acción que la propuesta inicial. No se incorporan al perfil. Una pregunta general o una respuesta al mensaje actual pueden prescindir del perfil.
6. **Continuidad.** La lectura y las actividades reciben la misma propuesta vigente y las instrucciones correspondientes a su revisión. Las lecturas y los planes anteriores quedan fuera de la selección actual al cambiar la versión. La generación libre todavía podría interpretar mal un texto o no seguir una instrucción. Solo el chat comprueba las referencias de salida por mensaje. La verificación electrónica de procedencia no certifica la verdad, la novedad ni la calidad de la inferencia.

| Elección | Efecto en el contexto |
|---|---|
| Sin marcar | La propuesta sigue abierta. No se da por aceptada. |
| Me sirve | El chat puede retomar la prueba. La decisión no entrena ni valida el predictor. |
| Ya lo sabía | Se mantienen las respuestas. Se retira la propuesta como novedad y se pide explorar una excepción. |
| No me representa | Se retiran la propuesta y la entrevista completa de las próximas generaciones, junto con el historial anterior a la corrección. El cuestionario opcional permanece disponible. Se puede deshacer. |
| Solo mi mensaje | Se omiten perfil e historial para responder mientras esté apagado el contexto. Los mensajes sí se guardan. Al reabrir la pantalla o reactivar la opción se puede volver a consultar el historial reciente. |

### Persistencia y límites

La revisión se guarda con la propuesta en `psychological_profiles.analysis_raw.reflection` mediante `POST /api/reflection`, bajo la sesión del titular y con comparación de versión. Las conversaciones nuevas no duplican el perfil. Los extractos tienen un límite de 600 caracteres por registro de entrevista. Los mensajes enlazan sus fuentes mediante identificador y versión. Si la versión cambió no se enlaza la respuesta vieja con textos nuevos. La política existente de depuración de datos técnicos puede retirar la propuesta y su decisión. Cuando se identifica ese estado se excluye la entrevista de la personalización. No se cambió el plazo de depuración ni se ejecutó una migración.

Un perfil anterior puede aportar registros existentes y un cuestionario. No recibe de manera retroactiva una propuesta que no se generó en su entrevista. Descartar una propuesta afecta el contexto futuro. La eliminación de datos es una operación distinta en Configuración.

La clasificación de cada intervención depende en parte de lo que declara el modelo. El servidor detecta una referencia inexistente o un fragmento inventado. No puede garantizar que dos fragmentos reales justifiquen la interpretación, que dos respuestas se refieran a episodios independientes o que el modelo identifique correctamente cada hipótesis. La persona puede abrir las fuentes y señalar un error. La decisión que se guarda en el perfil es la tomada en la tarjeta de la entrevista. Una observación escrita en el chat se usa como parte de la conversación, sin convertirla automáticamente en un rasgo.

## Cómo lo defendería

> El sistema separa lo que la persona cuenta, lo que calcula un cuestionario y lo que propone una IA. La persona puede explorar distintas partes de su vida y revisar cómo se relacionaron sus respuestas. Por ejemplo, puedo mostrar qué desea hacer y en qué ocupó su tiempo libre durante dos semanas. La diferencia entre ambos datos abre una pregunta. Por sí sola no permite atribuirle una causa. En el chat puedo mostrar qué respuestas se usaron y qué otra explicación sería posible. La prueba técnica comprueba el recorrido y la procedencia. Para saber si ayudó a descubrir algo útil necesito evaluar esa pregunta con personas.

**Si la mesa pregunta qué se evaluó**, distinguí tres planos.

- **Predicción.** Se comparó el error del candidato experimental frente a una referencia que predice la media. En los [resultados locales de PersonText](../artifacts/audits/persontext-retraining-2026-09-08/results.json), el candidato DistilBERT con Ridge quedó por detrás de la media en los cinco dominios. Se evaluó con 30 personas de prueba, tras el desarrollo con 80. Es una evaluación separada del servicio desplegado. No permite afirmar que Claude adivina la personalidad ni que esta interfaz sea eficaz.
- **Funcionamiento.** Con datos sintéticos se comprueban las combinaciones, las fuentes, el retiro de contexto, los errores y la continuidad. Una prueba de interfaz con respuestas preparadas no acredita una llamada en vivo. El recorrido sin conexión es complementario para K19.
- **Utilidad y novedad.** Aún requieren participantes. Una prueba posible empezaría por preguntar qué explicación ya tenía cada persona. Compararía un resumen fiel y una hipótesis vinculada a los mismos datos, en orden alternado y sin decir cuál se espera que prefieran. Pediría que expliquen con sus palabras qué aprendieron, señalen el respaldo, identifiquen un posible error y elijan o descarten una acción. Registraría por separado novedad, pertinencia, fidelidad y posibilidad de actuar. Una revisión posterior permitiría saber qué ocurrió. El acuerdo por sí solo no acredita precisión. Esta cautela es pertinente al problema de validación personal estudiado por [Forer (1949)](https://pubmed.ncbi.nlm.nih.gov/18110193/).

**Relación con las observaciones del CAE.** K15 y K16 requieren delimitar el alcance y justificar cada marco. K18 y K29 se trabajan mostrando cómo se pasa de una experiencia a una pregunta con fuentes. K19 requiere comprobar el producto real. K21 y K23 exigen separar funcionamiento, predicción y evaluación con usuarios. Esta propuesta aporta ejemplos y pruebas técnicas. Ninguno de estos cambios equivale a una conformidad del CAE.

## Cómo reproducir la prueba local

Con Node 24 y las dependencias del proyecto instaladas, se puede ejecutar `pnpm test`. El archivo `lib/profile/context.test.ts` recorre 290 combinaciones de las dos historias, posiciones y ramas. El conteo incluye casos sin hipótesis y no representa personas. `lib/profile/context-routes.test.ts` usa almacenamiento y respuestas de proveedor simulados. `e2e/portrait.spec.ts` recorre la entrevista nueva. `e2e/context-example.spec.ts` recorre el caso de Juli. `e2e/chat-layout-fixture.spec.ts` monta el componente real de chat con transporte y sesión simulados.

Para generar el ejemplo autónomo se usa `node scripts/export-context-example.mjs /ruta/existente/Umbra.html`. En una instancia web local, el mismo ejemplo está en `/recorrido`. El archivo autónomo no requiere servicios externos. Para llevar la aplicación entera en un solo archivo, con la portada, la guía, la entrevista, el cuestionario y la cuenta de Ana, se usa `node scripts/export-app.mjs /ruta/existente/Umbra.html`.

## Registro del ensayo local del 13 de diciembre de 2026

Se trabajó con Node 24.22.3, pnpm 9.15.0 y Next.js 15.5.25. Las pruebas con perfil ficticio usaron la compilación de demostración.

| Prueba | Alcance y resultado |
|---|---|
| Vitest | Pasaron 560 pruebas en 83 archivos. En la entrevista nueva, tres pruebas recorren 462 combinaciones de actividades, 25 de energía y apoyo y 96 de prioridades y presente. Las 583 combinaciones corresponden a pares evaluados por separado. El caso de Juli conserva otras 290 combinaciones. |
| Entrevista y chat | Una prueba de integración ejecutó las rutas de análisis, cuestionario, revisión y chat en secuencia. La base de datos, el predictor y el proveedor de texto estaban simulados. El caso de Juli enlazó el relato, la comparación y el cuestionario. En una segunda prueba, una lectura surgió de las respuestas 3 y 8. El chat retomó una pregunta distinta respaldada por las respuestas 6 y 7. En ambos casos se rechazó la versión anterior al retirar la entrevista. |
| Aplicación web | Pasaron 44 ejecuciones de Playwright en ocho archivos, con Chromium de escritorio y WebKit en un iPhone 14 emulado. Incluyen la entrevista, la actividad, la descarga de un PDF y la revisión del chat con sesión simulada. |
| Entrada pública sin modo de demostración | Pasaron 24 ejecuciones sobre la portada, la entrevista pública y el ejemplo de Juli en los dos navegadores. Este segundo grupo vuelve a comprobar parte del primero con otra configuración local. No inicia una sesión real. |
| Archivo sin conexión | Pasaron diez ejecuciones. Se omitieron dos ejecuciones específicas de axe en el archivo autónomo porque su política de contenido restringe la inserción de marcos. Las comprobaciones de accesibilidad se ejecutaron sobre la interfaz en la web local. En las pantallas analizadas no se detectaron problemas graves o críticos con axe. |
| Proyecto | Pasaron la compilación, la comprobación de tipos, ESLint, la revisión de integridad del repositorio y el control de Agent OS. |

No se usaron relatos personales ni se realizaron llamadas de generación en vivo. Este ensayo no certifica la disponibilidad de Anthropic, el comportamiento de Supabase en producción, la validez predictiva ni la utilidad con participantes. Antes de presentar la nueva experiencia como una demostración conectada, corresponde repetir el circuito con una cuenta ficticia y los servicios reales.

## La plataforma por dentro

La ruta `/interior` presenta a Ana, un personaje ficticio. Usa las mismas vistas de resultado, actividades e informe que el área con sesión. El chat guiado y la cuenta de ejemplo comparten componentes con sus equivalentes conectados. En la visita pública no hay un formulario de envío al modelo ni operaciones sobre cuentas reales. Se puede probar desde la portada con **Recorrer el ejemplo de Ana**.

### Cómo se sigue una idea

1. **Tu entrevista** muestra las ocho respuestas por tema, cada una con su ícono, y la propuesta que las relaciona si hay una para revisar. Un perfil anterior que carece de propuesta abre directamente su cuestionario.
2. La idea une dos respuestas, **Deseos** y **Tiempo**, y las muestra al lado. Ana quiere crear algo y en las últimas dos semanas dedicó tiempo a aprender y a descansar. La pregunta sobre un primer intento surge de una regla. La persona puede comparar otra explicación o tomar la propuesta como punto de partida para una actividad.
3. En **Chat**, el atajo **Volver a lo que escribí** deja lista la pregunta «¿Y lo que escribí?» y recupera los dos relatos de Ana, identificados por su tema: Identidad y Cambios. Hay una amiga y una cita acordada. La pregunta sobre qué haría si su amiga no pudiera ir permite distinguir dos condiciones posibles. Esta respuesta se redactó para el ejemplo. Al abrir **De dónde salió** se consultan los fragmentos y se verifica la versión a la que pertenecen.
4. **Tu cuestionario** presenta por separado las 30 elecciones ficticias, mediante los mismos cálculos del BFI-2-S. Las seis contribuciones de «Hábitos y tareas» (responsabilidad en la clave) suman 20 y el promedio es 3,33. La cuenta se ve al pedir el detalle. Las imágenes, los avatares y los minutos dedicados a navegar no intervienen en el cálculo.
5. **Informe** descarga la lectura y las secciones disponibles. La propuesta de la entrevista y las respuestas citadas se agregan únicamente si se activa la casilla para esa versión. Los fragmentos pueden incluir aclaraciones personales. El informe excluye la transcripción del chat. La lectura y las actividades pueden contener información personal incluso sin el anexo.

### Qué cambia en una cuenta

| Acción | Recorrido de Ana | Sesión con cuenta |
|---|---|---|
| Cambiar de sección | La vista cambia mediante un fragmento de URL. Solo se aceptan rutas de una lista local. | La navegación usa rutas protegidas. La posición de lectura y las preferencias de vista duran mientras se conserva el espacio de trabajo. |
| Apagar el contexto | Cambian las opciones de preguntas y las respuestas preparadas. | El chat permite consultar al modelo sin enviarle el perfil ni el historial como contexto del nuevo mensaje. Los mensajes previos siguen guardados. |
| Retirar la entrevista | Se ocultan las fuentes, la lectura y el plan del caso. Se conserva el autoinforme. | La decisión se guarda y se vuelve a consultar el contexto vigente. Los contenidos derivados anteriores dejan de estar vigentes. No equivale a eliminar la cuenta. |
| Abrir una conversación | Solo está disponible el diálogo guiado de esta visita. | El historial y el detalle usan la sesión de la persona, el filtro de titularidad y las políticas de fila existentes. Un error de consulta se comunica por separado de una lista vacía. |
| Marcar un paso | Se mantiene durante la visita y puede desmarcarse. | Se usa el mecanismo de guardado del plan de la cuenta. |
| Cambiar el avatar | Se cambia solo en el recorrido. | El avatar se conserva en la pestaña. Es una preferencia visual. |
| Descargar los datos | JSON de Ana con las fuentes disponibles y las decisiones de la visita. | La exportación de la cuenta es independiente del PDF de lectura. |

La entrevista pública de `/recorrido` sigue siendo un ejercicio separado. Las respuestas de una persona en ese recorrido no se copian al personaje de Ana. El historial de la cuenta tampoco se carga en el chat guiado.

### Reproducción

Con las dependencias instaladas y una instancia de la aplicación en ejecución, se puede probar la visita pública con el primer comando. Los otros dos generan y comprueban el archivo autónomo. `PLAYWRIGHT_BASE_URL` evita que Playwright levante otro servidor. En el último comando, las pruebas abren directamente el archivo y rechazan solicitudes HTTP.

```sh
PLAYWRIGHT_BASE_URL=http://localhost:3000 pnpm exec playwright test e2e/interior.spec.ts --workers=1
node scripts/export-interior.mjs /tmp/Umbra-interior.html
UMBRA_INTERIOR_FILE=/tmp/Umbra-interior.html PLAYWRIGHT_BASE_URL=http://localhost:3000 pnpm exec playwright test e2e/interior.spec.ts --workers=1
```

En las pruebas de la web se aplican comprobaciones de accesibilidad automáticas con axe a las vistas principales. En el archivo local se ejercitan la navegación, el teclado, el contraste al cambiar de modo y las descargas sin inyectar el marco de axe. Las tablas de esta página conservan los resultados del 13 de diciembre; `e2e/offline-app.spec.ts` recorre el archivo con la aplicación entera.

### Verificación del área personal del 13 de diciembre de 2026

| Entorno | Resultado observado |
|---|---|
| Código | Pasaron 573 pruebas en 85 archivos, TypeScript, lint, compilación e integridad del proyecto. |
| Aplicación web en modo de demostración | Pasaron 82 ejecuciones de navegador. Cuatro pruebas de movimiento del área autenticada se omitieron porque exigen una cuenta específica de un servidor local de prueba. |
| Aplicación web con el modo de demostración desactivado | Pasaron 56 ejecuciones, entre ellas las de la entrada pública, el perfil ficticio, la accesibilidad y las redirecciones que protegen las rutas privadas. |
| Archivo HTML autónomo | Pasaron 14 ejecuciones en Chromium y WebKit. Incluyen cambio de contexto, recuperación de pestañas, privacidad del anexo, movimiento, teclado, ejercicios y descargas. |
| Sesión de la cuenta ficticia | La compilación local se conectó con Supabase a través de la sesión ordinaria. Se abrieron el resultado, una lectura, una actividad, una conversación guardada, el informe y la configuración en ambos motores. La primera prueba del historial evidenció una dependencia de la clave administrativa. Tras cambiar esas lecturas al cliente de sesión, se comprobaron el listado y el detalle sin esa clave. |

Las ejecuciones en los distintos entornos incluyen casos repetidos. WebKit usó dimensiones de teléfono y emulación táctil. No se probó un dispositivo físico. En el recorrido conectado se permitió el ingreso y la lectura de la cuenta ficticia. No se guardaron cambios de perfil, no se pidieron generaciones nuevas ni se certificó el servicio externo de IA. El informe de ejemplo descargado tiene diez páginas A4, u once al incluir el anexo de la entrevista. Esas cantidades dependen del contenido del caso.
