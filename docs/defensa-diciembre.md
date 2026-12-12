# Umbra · guía de la versión de diciembre

La demo es un prototipo para ordenar una experiencia, distinguir entre respuestas e interpretaciones y elegir una acción. La ejecución técnica puede comprobarse. No se observó a usuarios ni se demostró un efecto sobre autoconocimiento o bienestar. El relevamiento fue documental. Las cuentas de prueba y los documentos personales quedan fuera del repositorio.

## Un recorrido con cuatro preguntas

1. **¿Qué me pasa?** En `/#como` elegir una situación de ejemplo. En el alta, contar una ocasión concreta, qué se hizo y cuándo podría ocurrir algo diferente. La guía se puede omitir. El texto reunido se revisa antes de avanzar.
2. **¿Qué suelo hacer?** El BFI-2-S es opcional. Responder 30 frases en cinco páginas, revisar las 30 y confirmar. En «Mi resultado» abrir un aspecto y elegir un enunciado. Su punto se destaca. «Ver el cálculo» muestra el aporte y la clave.
3. **¿Qué otras explicaciones hay?** Pedir una lectura. Separar el relato de las hipótesis de la IA y buscar un contraejemplo. En «Otras miradas» revisar las funciones de Jung como preguntas y las seis figuras tomadas del esquema de Pearson como recursos simbólicos. El módulo de aprendizaje automático (ML) explica su límite.
4. **¿Qué quiero probar?** Elegir o descartar una propuesta. Al marcar una acción y volver a abrir la página se comprueba persistencia. Positive Computing orienta esa libertad de elección. Para evaluar el efecto de realizar la actividad se necesitaría otro estudio.

## Qué viaja por cada camino

```text
Escritura libre ─────┬──► texto experimental ─► DistilBERT + Ridge
                     │                          datos insuficientes en español
                     ▼
Opciones y notas ──► contexto explícito ─────► lectura generativa a petición
Texto importado ───► con origen identificado  └► hipótesis y sugerencias

30 respuestas BFI ─► clave y media ──────────► 5 dibujos de seis puntos
                     └► contexto declarado para nuevas propuestas, si existe
```

La entrada del cuestionario no entrena el modelo ni corrige sus predicciones. La IA que propone preguntas, lectura o actividades puede equivocarse. Las estimaciones de trabajo que usa el conductor para elegir una próxima pregunta son provisionales. Las respuestas cerradas y las notas pueden influir en las preguntas siguientes. El cuidado del lenguaje y el punto medio reducen interpretaciones forzadas, sin demostrar ausencia de sesgos.

## Probar sin cuenta

La ruta pública `/cuestionario` comparte el formulario, las frases, la clave y los dibujos con `/assessment`. Exige confirmar la mayoría de edad y la participación voluntaria antes de responder. Calcula en el navegador. No guarda respuestas en una cuenta, en `localStorage` ni en `sessionStorage`. Tampoco las envía a la IA o al módulo ML. Al elegir un tema se abre una propuesta preescrita, independiente del promedio. Borrar y salir descarta el estado. No se traspasan respuestas a la versión guardada.

La página con sesión requiere consentimiento y perfil. Permite guardar el cuestionario en esa cuenta y emplear sus cinco promedios como contexto de generaciones posteriores. La página pública no altera esos requisitos ni intenta sustituir las operaciones que necesitan revisión de texto.

El 12 de diciembre la API del proveedor de IA informó un límite de uso. Se comprobó que la revisión fallida dejaba el borrador visible y la sesión sin avanzar. Se consultaron lecturas e historial existentes y se recuperó una actividad al recargar. La generación completa con una cuenta nueva debe volver a probarse con servicio disponible.

Puede configurarse `NEXT_PUBLIC_GENERATION_NOTICE_UNTIL` en la compilación con un vencimiento de aviso en UTC. Es un aviso informativo de un incidente comprobado. Al vencer, deja de mostrarse al abrir o reenfocar la página. Si el servicio se recupera antes, volver a compilar sin esta variable. El aviso no modifica los controles ni certifica disponibilidad.

## Cómo leer un dibujo

Seis puntos de igual tamaño representan seis aportes. El eje horizontal va de menor a mayor presencia declarada de la tendencia. La altura separa empates. Un rombo señala la media. Las frases con sentido opuesto se orientan mediante 6 − respuesta. La respuesta original queda disponible.

En «Describirme» se puede elegir otro valor en una frase ficticia. En el resultado del cuestionario se puede tocar una frase invertida antes de abrir «Ver el cálculo». En ambos recorridos, «¿Por qué aparece dos veces el 6?» traza una línea desde la elección hasta su aporte. Para invertir, se usa 6 porque 1 y 5 son los extremos de la escala. El 3 permanece en su lugar. Para promediar, se divide por 6 porque se respondieron seis frases de ese aspecto. La línea usa el mismo aporte que el dibujo y la cuenta. El signo ≈ señala cuándo se redondeó la media. Las opciones sin responder no reciben un valor automático.

En el ejemplo de responsabilidad se usan los ítems 4, 9, 11, 17, 23 y 25. Las respuestas 4, 4, 4, 4, 3 y 4 aportan 4, 4, 4, 2, 3 y 2. Su suma de 19 da 3,17 al dividir por 6 y redondear. Si se cambia solo el ítem 17 de 4 a 2, su aporte pasa de 2 a 4 y la media a 3,50. La dirección indica la redacción del ítem, sin valor moral ni umbrales diagnósticos. La [clave original en español](https://www.colby.edu/wp-content/uploads/2022/07/bfi2s-form-spanish.pdf) se encuentra en la página 3. La administración web de Umbra no se ha validado de forma independiente.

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
