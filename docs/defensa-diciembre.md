# Umbra · guía de la versión de diciembre

La demo es un prototipo para ordenar una experiencia, distinguir entre respuestas e interpretaciones y elegir una acción. La ejecución técnica puede comprobarse. No se observó a usuarios ni se demostró un efecto sobre autoconocimiento o bienestar. El relevamiento fue documental. Las cuentas de prueba y los documentos personales quedan fuera del repositorio.

## Un recorrido con cuatro preguntas

La ruta `/interior` abre el caso ficticio de Ana. En la versión con sesión el inicio es `/dashboard`. Conviene mostrar primero la operación cotidiana y abrir el perfil cuando surja una duda sobre el origen de la idea.

1. **¿Qué quiero hacer hoy?** Ana quiere dibujar. En «Hoy» puede empezar un boceto, marcar un paso o elegir una actividad diferente. «Actividades» permite ver el conjunto por tema y volver al paso que dejó abierto.
2. **¿Qué puedo conversar?** «Hablar de esta actividad» prepara un mensaje editable. También se puede escribir una pregunta libremente. Abrir el chat completo permite continuar la misma charla y buscar conversaciones recientes. En el ejemplo, preguntar «¿Y lo que escribí?» y abrir «¿En qué se basó?».
3. **¿Por qué aparece esa idea?** Ana contó que ya observaba negocios desde el colectivo y que acordó una salida con su amiga. Fijar fecha y lugar podría ayudarla a comenzar. Otra posibilidad es que lo que cambió haya sido la compañía. Comparar una salida a solas y otra acompañada, con un horario acordado en ambas, permite pensar qué facilitó el primer trazo. Son hipótesis abiertas.
4. **¿Qué registró el sistema?** En «Perfil» abrir las respuestas, la explicación alternativa y la prueba propuesta. Descartar una idea con «No me representa» la aparta del contexto de la entrevista. El cuestionario opcional tiene su propio cálculo. En «Informe» revisar las secciones y decidir si se incluye la propuesta de la entrevista con sus fuentes.

«Tu lectura» presenta una interpretación que admite objeciones. «Otras miradas» distingue las funciones de Jung, las figuras adaptadas de Pearson y el experimento de aprendizaje automático. Positive Computing orienta la libertad de elección y la posibilidad de retirar una idea. La utilidad percibida y el efecto de las actividades requieren otro estudio.

El documento [Patrones de escritorio](patrones-escritorio.md) vincula las decisiones de diseño con sus referencias y con las pruebas que las cubren.

## Qué viaja por cada camino

```text
Escritura libre ─────┬──► texto experimental ─► DistilBERT + Ridge
                     │                          datos insuficientes en español
                     ▼
Opciones y notas ──► contexto explícito ─────► lectura generativa a petición
Texto importado ───► con origen identificado  └► hipótesis y sugerencias

30 respuestas BFI ─► clave y media ──────────► 5 aspectos de seis frases
                     └► contexto declarado para nuevas propuestas, si existe
```

La entrada del cuestionario no entrena el modelo ni corrige sus predicciones. La IA que propone preguntas, lectura o actividades puede equivocarse. Las estimaciones de trabajo que usa el conductor para elegir una próxima pregunta son provisionales. Las respuestas cerradas y las notas pueden influir en las preguntas siguientes. El cuidado del lenguaje y el punto medio reducen interpretaciones forzadas, sin demostrar ausencia de sesgos.

## Probar sin cuenta

- `/interior` reúne Hoy, Actividades, Chat, Perfil, Informe y Cuenta. Las marcas, el historial y la elección de avatar se mantienen en la memoria del ejemplo mientras se navega. Recargar reinicia el caso. Las referencias se limitan a los datos preparados de Ana. El chat de esta ruta elige respuestas con reglas locales.
- `/recorrido` permite explorar ocho temas con formatos de respuesta distintos. Las asociaciones de la prueba local comparan elecciones estructuradas. La escritura libre de la entrevista se deja fuera de esas reglas.
- `/guia` reúne de dónde salen las ideas de Umbra, con sus fuentes: el cuestionario Big Five, las preguntas de Jung y las actividades.


La ruta pública `/cuestionario` comparte el formulario, las frases, la clave y las tarjetas con `/assessment`. Exige confirmar la mayoría de edad y la participación voluntaria antes de responder. Calcula en el navegador. No guarda respuestas en una cuenta, en `localStorage` ni en `sessionStorage`. Tampoco las envía a la IA o al módulo ML. Al elegir un tema se abre una propuesta preescrita, independiente del promedio. Borrar y salir descarta el estado. No se traspasan respuestas a la versión guardada.

La página con sesión requiere consentimiento y perfil. Permite guardar el cuestionario en esa cuenta y emplear sus cinco promedios como contexto de generaciones posteriores. La página pública no altera esos requisitos ni intenta sustituir las operaciones que necesitan revisión de texto.

El 12 de diciembre de 2026 y durante parte del día 13, Anthropic rechazó solicitudes por un límite de uso. El 13 a las 16:22 de Córdoba, una nueva prueba devolvió texto. Con una cuenta ficticia se completaron la entrevista, el cuestionario, el chat con y sin contexto, la lectura y el plan de actividades. En el primer pedido de plan, la respuesta del proveedor no pasó la validación. El siguiente produjo tres temas. La aplicación conserva el plan anterior si el nuevo llega incompleto. Es necesario comprobar la disponibilidad el día de la exposición.

Para demostrar generación en vivo hay que enviar una pregunta nueva. Una conversación anterior demuestra que se puede recuperar el historial. El ejemplo local usa reglas y respuestas preparadas. No se presenta como una ejecución del proveedor.

## Cómo discutir una respuesta del chat

En la entrevista de ensayo, la persona observa carteles cuando viaja y dibuja en casa. Además acordó salir a dibujar con una amiga. Una versión del chat ubicó el dibujo en el viaje aun cuando había citado las dos respuestas correctas. Este caso permite mostrar la diferencia entre la procedencia de una cita y la validez de lo que se concluye.

Para una comparación nueva, el servidor comprueba los fragmentos literales de dos registros distintos y requiere al menos uno de escritura personal. El chat numera los pasajes de cada respuesta y verifica que existan antes de mostrarlos. La IA selecciona dos condiciones de una lista de la aplicación y redacta una prueba y una pregunta. Es una decisión de diseño para contrastar posibilidades. La lista carece de valor psicométrico. Se puede abrir «¿En qué se basó?» y leer cada fragmento subrayado dentro de su respuesta. El historial conserva, junto con el mensaje, la versión, los identificadores y los intervalos de texto. El verificador comprueba que los fragmentos existen. La persona puede rechazar ambas explicaciones. La inferencia sigue sujeta a error.

«Solo mi mensaje» excluye el perfil y la conversación anterior de la generación de ese turno. El intercambio sigue en el historial de la cuenta. Las sugerencias de la versión sin conexión usan el caso ficticio de Ana.

## Aviso de disponibilidad

Puede configurarse `NEXT_PUBLIC_GENERATION_NOTICE_UNTIL` en la compilación con un vencimiento de aviso en UTC. Es un aviso informativo de un incidente comprobado. Al vencer, deja de mostrarse al abrir o reenfocar la página. Si el servicio se recupera antes, volver a compilar sin esta variable. El aviso no modifica los controles ni certifica disponibilidad.

## Cómo leer una tarjeta del cuestionario

La primera vista describe hasta dos respuestas por aspecto, según las reglas de selección de `lib/assessment/answer-highlights.ts`. Una ilustración identifica el tema. El tamaño y el color carecen de significado numérico. Las seis respuestas se ven al abrir la tarjeta. Cada una conserva su frase, su valor y su contribución al promedio. «Ver el cálculo» muestra la operación.

En «Hábitos y tareas» del ejemplo de Ana se puede reconstruir responsabilidad.

| Ítem | 4 | 9 | 11 | 17 | 23 | 25 |
| --- | --- | --- | --- | --- | --- | --- |
| Respuesta | 4 | 3 | 5 | 3 | 4 | 3 |
| Aporte | 4 | 3 | 5 | 3 | 2 | 3 |

El ítem 23 se formula en sentido inverso. El acuerdo con la dificultad para empezar aporta 6 − 4 = 2. Se usa 6 porque los extremos de la escala son 1 y 5. Los seis aportes suman 20. Se divide por 6 porque hay seis frases. El resultado redondeado es 3,33 sobre una escala de 1 a 5. Expresa cómo se describió Ana. Para evaluar si el modelo de texto estima ese rasgo harían falta datos de referencia y una evaluación independiente.

El recorrido didáctico de la portada y el caso de Juli usan otras respuestas ficticias. Los resultados pueden diferir aun cuando la regla es la misma.

## Contratos del prototipo

- `POST /api/onboarding/next` recibe la sesión y, al avanzar, la respuesta de la pregunta actual. Admite texto en lugar de una opción y una aclaración de hasta 600 caracteres. La revisión de entrada incluye las aclaraciones. Se omiten interpretaciones internas de las opciones, señales y perfiles provisionales en la respuesta de la API. Máximo habitual de ocho preguntas o tres al importar, con al menos una respuesta libre.
- `POST /api/onboarding/undo` verifica propiedad, estado y pregunta. Recupera la selección anterior para editar, descarta el turno posterior y reinicia las estimaciones de trabajo. La actualización condicional por fecha y estado evita que una petición atrasada restaure la respuesta descartada. Una pregunta que ya cambió devuelve 409.
- `POST /api/analyze` recibe `{"mode":"dynamic","sessionId":"<UUID>"}`. Reconstruye los insumos desde la sesión completa del titular con consentimiento. El cliente no decide qué fragmentos se consideran escritura. Una entrada importada se identifica como tal. La ruta devuelve el identificador del perfil y recuentos. La exportación personal de datos sigue siendo distinta de la vista de resultados.
- `lib/onboarding/serialize.ts` separa la escritura libre para ML de las opciones y aclaraciones para la generación de texto. Los nuevos registros voluntarios de investigación usan esa escritura como entrada y conservan el perfil generado. No se reescribe el historial.
- `lib/profile/dimension-display.ts` mantiene las cinco dimensiones del paquete ridge_v1 con evidencia insuficiente. Antes de generar contenido se aplica el mismo criterio de presentación. No se solicitan citas de respaldo cuando no hay dimensiones reportables. Si las hubiera, se filtran por dimensión, texto literal y aparición. No se extraen citas como prueba de símbolos.
- `lib/assessment/bfi2s.ts` aplica la clave común a la demostración, las vistas y el informe. `POST /api/self-report` guarda el autoinforme confirmado. La lectura disponible puede ser anterior al cuestionario. Las generaciones posteriores pueden recibirlo como contexto identificado.
- Las ilustraciones son independientes del perfil. Los avatares se conservan en la pestaña. El informe de la cuenta se descarga en páginas A4 rasterizadas. La aplicación principal es web y se prueba en Chromium y WebKit, sin distribución como aplicación iOS nativa.

## Límites de la entrega

El servicio desplegado conserva sus pesos. El ensayo separado con transcripciones de PersonText no los sustituyó. En las cinco dimensiones, el candidato obtuvo mayor error absoluto medio que predecir la media del grupo de desarrollo. No corresponde emplear ese resultado como una validación individual.

Ante un fallo del servicio de revisión, el sistema interrumpe el procesamiento y conserva la pregunta en curso. El borrador se mantiene en la pantalla y la persona puede volver a enviarlo para una nueva revisión. El chat ofrece recuperarlo sin enviarlo automáticamente. Una alerta interrumpe el recorrido y muestra los recursos de apoyo. Una interrupción por sí sola no permite evaluar el estado de una persona.

Las pruebas sintéticas comprueban reglas y recorridos reproducibles. Hace falta evidencia adicional de comprensión con usuarios, evaluación de seguridad independiente, operación del correo hacia terceros y restauración remota. El informe de defensa distingue el simulacro de restauración local y el correo de prueba en entorno restringido de la operación plena. No hay certificación de aptitud clínica.

## Verificación

El README explica la configuración del entorno. Ejecutar `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm build`. Con un servidor local compilado en modo demo y sin credenciales reales, definir `PLAYWRIGHT_BASE_URL`, `E2E_DEMO_MODE=true` y, cuando corresponda, `E2E_COMPONENT_FIXTURES=true`. Ejecutar `pnpm exec playwright test e2e/guided-experience.spec.ts e2e/self-report.spec.ts`. La persistencia remota necesita una cuenta sintética independiente. Los ensayos locales no constituyen evidencia de un despliegue.

Los controles de redirección de visitante se ejecutan contra la web con autenticación. El servidor de demostración simula una sesión y omite el control del middleware. Para reproducir las dos ejecuciones, definir primero la URL del servidor local de demostración, sin usar secretos de producción.

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:38927 E2E_DEMO_MODE=true E2E_COMPONENT_FIXTURES=true pnpm exec playwright test --workers=2 --grep-invert 'redirects to /login'
PLAYWRIGHT_BASE_URL=https://umbra-sigma.vercel.app pnpm exec playwright test --workers=2 e2e/landing.spec.ts e2e/phase7.spec.ts e2e/on-device.spec.ts e2e/protected-routes.spec.ts
```

El segundo comando usa datos de prueba en el cuestionario local del navegador y verifica la redirección sin iniciar sesión. No crea cuentas ni envía respuestas al servidor. Ejecutar sin variables de modo demo en la terminal de la segunda prueba.

## Publicación del 23 de diciembre

A pedido del autor, la interfaz de los ADR-029 a 033 reemplazó a la que acompañó la entrega en https://umbra-sigma.vercel.app. La versión entregada sigue disponible en https://umbra-entrega.vercel.app.

| Punto | Registro |
|---|---|
| Qué cambia | Pantallas, textos, ilustraciones, comparación de dos respuestas, etiquetas de origen, `/por-dentro` y la presentación de `/defensa`. |
| Qué no cambia | Base de datos, permisos por cuenta, consentimiento, revisión de riesgo, módulo de aprendizaje automático, modelos de Claude y límites diarios. |
| Qué recibe Claude de otra forma | En el chat y la lectura, la «propuesta del motor» pasa a llamarse «propuesta de la entrevista». En las actividades, el pedido suma los identificadores de las respuestas que las sostienen. |
| Política de privacidad | Se corrigió un dato: decía que no se había verificado la recuperación de una copia, y se probó con dos cuentas ficticias. No cambian los compromisos ni el texto de consentimiento. |
| Modo de datos | Producción, con dos cuentas ficticias. Sin datos de otras personas y sin migraciones. |
| Pruebas | Vitest, tipos, lint y Playwright en computadora y celular, con la demostración y sin ella. En una dirección previa, con las dos cuentas: doce pantallas en tres recorridos sin errores, la demostración completa con dos mensajes y una entrevista de ocho respuestas con los dos modelos. Ya publicada: el mismo recorrido y, en la cuenta de ensayo, una consulta con y sin historia, el cuestionario, las actividades, la lectura y un mensaje ficticio de riesgo, que se frenó y no quedó guardado. El ingreso y la salida se probaron en Chrome, Safari y Firefox contra un servidor simulado; no se escribió ninguna contraseña real. |
| Vuelta atrás | Promover en Vercel el despliegue de la versión entregada. No toca la base. La interfaz anterior mostraría como texto la marca «Base de Umbra · solo mensaje» de los mensajes nuevos que no citaron. |
| Riesgo que queda | La interfaz nueva no se probó con personas ajenas al proyecto. La base gratuita se pausa después de siete días sin uso, el alojamiento se detiene si se llega al tope de gasto y el servicio del modelo demora más en el primer pedido. |
