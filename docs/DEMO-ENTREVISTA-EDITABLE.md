# Demostración de la entrevista en el sitio conectado

La entrada especial /matiasvelez requiere una cuenta sintética de exposición o de ensayo autorizada en el servidor. El alias solo se traduce en el acceso de presentación. Supabase verifica la contraseña y la titularidad de la sesión. UMBRA_DEFENSE_ACCOUNTS se configura exclusivamente en el servidor con un objeto JSON que contiene el correo de exposición en live y, si se necesita, el de ensayo en rehearsal. Sin configuración válida no hay precarga. Las claves se gestionan mediante Supabase Auth.

El consentimiento de uso sigue siendo manual. En esta entrada se envía la opción de investigación desmarcada. La página muestra la entrevista de ocho preguntas con sugerencias editables. El borrador de la cuenta tiene prioridad. Al confirmar cada paso se usa el recorrido conectado de la aplicación, incluidos los controles de riesgo. Tras la entrevista se ofrecen treinta respuestas del autoinforme opcional y una carta. Tanto el permiso para el cuestionario como el envío de cada formulario requieren acciones explícitas.

Al guardar la carta o saltearla, la aplicación debe llevar al inicio sin abrir una segunda sesión de entrevista. Cada prueba de ocho respuestas genera nueve llamadas a /api/onboarding/next (inicio y ocho envíos) y una sola a /api/analyze, salvo reintentos o edición de turnos.

Las sugerencias de básquet y escalada viven en lib/demo/defense-inputs.ts. No incluyen perfiles, respuestas de IA ni predicciones. La entrevista completada activa /api/analyze. Para verificar la ejecución, contrastar la hora del registro individual y su analysis_raw.ml con el POST /infer del proyecto de ML. Los cinco valores experimentales permanecen sujetos a los mismos criterios de visualización. Las respuestas generativas pueden variar.

Comprobar el flujo completo en ensayo y reservar la cuenta de exposición sin consentimiento hasta la demostración. Cerrar sesión o volver a la dirección especial conserva lo guardado en el servidor. Para deshabilitar esta entrada, retirar la configuración de las cuentas y volver a desplegar. El acceso ordinario y la presentación de /defensa siguen independientes.
