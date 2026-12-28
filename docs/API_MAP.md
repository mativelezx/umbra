# Umbra — mapa de APIs

Este mapa describe la versión de trabajo local de Umbra. Los contratos detallados y sus validadores están en las rutas de `app/api`; las respuestas no comparten un formato único en todos los casos. En particular, narrativa y chat transmiten eventos, y la exportación devuelve un archivo JSON, no un ZIP.

## Recorrido y cálculo

El recorrido público `/recorrido` guarda respuestas solo en memoria y calcula preguntas con reglas locales. El ejemplo de Juli usa datos ficticios separados. Ninguno llama a estas rutas para generar un perfil.

En `/onboarding` las respuestas se asocian a la sesión autenticada. La versión `umbra-portrait-v1` presenta siete preguntas preparadas y una de cierre. Al importar un texto se presentan dos y una de cierre. El servidor comprueba las selecciones, el orden y la extensión del texto antes de avanzar. Conserva la revisión preventiva del texto libre y de cada aclaración. El selector del cierre solo puede devolver el identificador de una pregunta prevista. Si la forma de la respuesta es inválida, existe un cierre local. Los límites de consumo y las revisiones de seguridad siguen vigentes.

Los detalles de las tres relaciones, las fuentes y las pruebas están en [Entrevista y contexto](ENTREVISTA-Y-CONTEXTO.md).

| Ruta | Método | Runtime | Propósito |
|---|---|---|---|
| /api/consent | POST | Node | Verifica sesión, versión y hash; guarda aceptación y preferencia de investigación en una operación atómica del servidor. |
| /api/onboarding/next | POST | Node | Inicia o retoma la entrevista de la cuenta. Las preguntas iniciales están fijadas y la última se elige de una lista. Mantiene la versión de las entrevistas que ya estaban en curso. |
| /api/onboarding/undo | POST | Edge | Retrocede el último paso permitido en la sesión propia. |
| /api/onboarding/seed | POST | Node | Recibe un retrato importado como contexto; no equivale a texto libre válido para entrenar o validar el ML. |
| /api/analyze | POST | Node | Envía texto elegible al ML, solicita interpretación y guarda el perfil experimental. |
| /api/reflection | POST | Edge | Guarda la decisión del titular sobre la propuesta vigente. |
| /api/self-report | POST | Edge | Calcula y guarda el BFI-2-S opcional a partir de exactamente 30 respuestas. |
| /api/narrative | POST | Node | Genera la lectura del perfil propio mediante un flujo de eventos. |
| /api/plan | POST | Node | Genera actividades orientativas vinculadas al perfil propio. |
| /api/chat | POST | Node | Revisa seguridad y conversa sobre el contexto propio mediante eventos. |
| /api/demo/chat | POST | Node | Conversación en vivo con IA sobre el caso ficticio de Ana (`/interior`), con revisión de crisis y verificación de fuentes. |
| /api/chat/conversations | GET | Edge | Lista las conversaciones de la cuenta. |
| /api/chat/conversations/[id] | GET | Edge | Recupera una conversación propia y sus mensajes. |
| /api/carta | POST | Node | Guarda una carta de la cuenta con su fecha de apertura. |
| /api/research/usability | POST | Edge | Recibe respuestas voluntarias a instrumentos de usabilidad; su existencia no demuestra un estudio realizado. |

Las operaciones que generan contenido requieren identidad y consentimiento. El ML no se reemplaza por cifras generadas por Claude si falla. El chat puede usar hasta diez mensajes recientes de esa conversación en orden cronológico a partir de la última actualización del perfil.

### Revisión de una propuesta

`POST /api/reflection` recibe únicamente `profileId`, `updatedAt` (versión exacta del perfil) y `review`. Los valores posibles son `explore`, `known`, `dismissed` y `unreviewed`. El servidor usa la sesión y sus políticas de acceso, comprueba el consentimiento y exige que la versión leída siga vigente al guardar. Una decisión sin cambios conserva la versión. Una modificación actualiza la fecha y retira del uso las lecturas y planes anteriores. La respuesta contiene `review` y `updatedAt`. Una versión vencida, una propuesta ausente o una edición simultánea devuelven 409. La ruta no recibe texto nuevo ni cambia las respuestas al cuestionario.

### Contexto del chat

En `POST /api/chat`, `useContext` es opcional y su valor inicial es verdadero. Cuando está activo, `profileVersion` permite detectar una pestaña desactualizada. El servidor decide qué registros tiene la cuenta. Con `useContext: false` omite el perfil y el historial para esa respuesta y mantiene la revisión del mensaje actual. La conversación sigue guardada. Las conversaciones nuevas dejan `profile_snapshot` vacío.

Cuando existen fuentes citables, el servidor reúne la respuesta completa y comprueba el formato y las referencias antes de emitir texto. Si el control rechaza el primer borrador, el servidor reserva cupo otra vez, avisa con `status: rewriting`, agrega a las instrucciones qué regla falló y pide uno nuevo, una sola vez y con el mismo control. El borrador rechazado no se muestra ni se guarda, y el registro del servidor anota solo la regla (`quote`, `source`, `format`…). Los errores `invalid_attribution` y `profile_changed` dentro del flujo no entregan un fragmento sin verificar. El mensaje conserva una línea final con los identificadores y la versión cuando se usó el perfil. El cliente solo despliega los extractos si coincide la versión. Ver [límites](ENTREVISTA-Y-CONTEXTO.md).

### Cuestionario: /api/self-report

Entrada JSON estricta: `profileId` UUID, `instrument: "bfi-2-s-es-30-v1"`, `accepted: true` y `answers`, un arreglo de 30 enteros entre 1 y 5. No acepta puntajes del cliente.

El servidor verifica origen, tamaño, sesión, consentimiento y pertenencia del perfil. Calcula cinco promedios con las respuestas inversas y actualiza sólo si el perfil no cambió durante la operación. Responde `{ok:true,data:{selfReport}}`. Errores relevantes: 400 entrada inválida; 401 sesión; 403 origen o consentimiento; 404 perfil no encontrado; 409 perfil modificado; 413 tamaño; 415 tipo de contenido; 503 almacenamiento indisponible. No inserta esas respuestas en el conjunto de investigación.

### Eventos de narrativa y conversación

Un fragmento de texto no equivale a una respuesta completa. El cliente espera la finalización del flujo; ante error o corte conserva el estado recuperable y explica el fallo. Los tokens reportados se contabilizan aunque la generación no termine correctamente. No se registran como cero los contadores que el proveedor no informó.

## Cuenta y datos

| Ruta | Método | Runtime | Propósito |
|---|---|---|---|
| /api/account/export | GET | Node | Descarga JSON de las colecciones propias, incluidas contribuciones previas aunque la investigación esté desactivada. |
| /api/account/profile | PATCH | Node | Rectifica los campos permitidos del perfil del titular. |
| /api/account/research-opt-out | POST | Node | Cambia la participación opcional y, si se solicita, elimina contribuciones anteriores del titular. |
| /api/account/delete/request | POST | Node | Solicita un correo de confirmación temporal para eliminar la cuenta. |
| /api/account/delete/confirm | POST | Node | Comprueba sesión y token de un solo uso; ejecuta el borrado y la purga opcional indicada. |
| /api/account/welcome | POST | Node | Envía bienvenida a la cuenta recién creada; no permite elegir otro destinatario. |
| /api/account/restart | POST | Node | Deja la cuenta de demostración como recién registrada. Solo responde a la cuenta de `UMBRA_RESTART_EMAIL`; cualquier otra recibe 403. |
| /api/auth/alias | POST | Node | Inicia sesión con un nombre corto de `UMBRA_LOGIN_ALIASES` y su contraseña. Deja las mismas cookies que el ingreso con correo. |
| /api/auth/register | POST | Node | Crea una cuenta en el servidor, inicia sesión de inmediato y envía la bienvenida de Umbra vía Resend en segundo plano sin depender del límite SMTP por defecto de Supabase. |
| /api/auth/recovery | POST | Node | Genera un enlace temporal de recuperación en Supabase Auth y lo envía con la plantilla de Umbra vía Resend (con respaldo en Supabase Auth). |

La exportación no contiene contraseñas ni tokens de autenticación o borrado. Lee las colecciones durante la solicitud: no promete una instantánea transaccional. Si una colección falla o cambia de manera que invalida la paginación, devuelve error en vez de presentar una descarga parcial como completa.

La oposición cambia primero la preferencia. Si la purga posterior falla, la respuesta indica que la participación ya está desactivada y permite reintentar la eliminación. El borrado total tampoco es una transacción única entre la base, Auth y proveedores externos. La aplicación no afirma que se borraron datos cuando un paso obligatorio falla.

### Bienvenida: /api/account/welcome

Sin cuerpo de entrada. Requiere sesión con email, origen válido y una cuenta de no más de una hora. Fuera de esa ventana responde `{ok:true,sent:false}`. Resend recibe una clave de idempotencia por cuenta para deduplicar reintentos.

Respuestas: 200 enviado o no aplicable; 401 sin sesión; 403 origen rechazado; 503 correo no disponible. La bienvenida es opcional y su fallo no anula el registro.

### Empezar de nuevo: /api/account/restart

Sin cuerpo de entrada: la cuenta sale de la sesión verificada. Borra lecturas, actividades, carta, conversaciones, perfiles, entrevistas, evaluación de la app, aportes a la investigación y, al final, el consentimiento. Cada borrado se filtra por el titular. Quedan la cuenta de acceso, la sesión, el nombre, el consumo diario (`rate_limits`) y el registro de seguridad (`crisis_events`). Si falla a mitad se puede repetir.

Respuestas: 200 `{ok:true,data:{restarted:true}}`; 401 sin sesión; 403 origen o cuenta no habilitada; 500 `restart_failed`.

### Nombre corto: /api/auth/alias

Recibe nombre y contraseña. El correo no vuelve al navegador ni queda en los registros. Un nombre inexistente, una contraseña equivocada y una variable ausente o mal formada dan el mismo 401. Los otros casos son 403 por origen, 429 por el límite de intentos de Supabase y 503 si Supabase no responde.

## Controles y límites

- La identidad se obtiene de la sesión, no de un identificador de usuario libre enviado en el cuerpo.
- Las tablas de usuario tienen RLS. Las operaciones privilegiadas se realizan en el servidor y se acotan al titular.
- Las rutas con Claude reservan consumo por usuario y reconcilian los tokens disponibles. El corte automático global de factura todavía no está implementado.
- La confirmación de cuenta y la recuperación dependen de Supabase Auth y de su SMTP, no de una ruta de registro propia en Next.js.
- Tener una plantilla HTML no prueba su instalación ni un envío externo. Ver [EMAILS.md](EMAILS.md).
- Las pruebas locales, las remotas con cuentas sintéticas y las simulaciones de fallos son niveles de evidencia distintos. Ninguno equivale a validación psicológica o aprobación del CAE.

## Servicio ML independiente

`GET /health` indica si el proceso y los pesos están disponibles. `GET /version` muestra versión y estados. `POST /infer` acepta texto no vacío de hasta 15.000 caracteres y devuelve las cinco salidas, su estado, versión y tiempo.

El servidor Next.js envía `X-ML-API-Key`; esa clave no llega al navegador. La inferencia pública falla cerrada si falta configuración y rechaza una clave inválida. `POST /admin/reload-status` también exige la clave. Estos controles de acceso no transforman `low_confidence` en evidencia suficiente.
