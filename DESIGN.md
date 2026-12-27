---
name: umbra
description: "Negro donde está tu historia, blanco donde no. Nítido lo que dijiste, borroso lo que se supone. Sin respaldo, sin cifra."
colors:
  umbra: "#0b0b0a"
  luz: "#f4f4ef"
  paper: "#f7f7f4"
  sheet: "#ffffff"
  ink: "#0b0b0a"
  soft-ink: "#45453f"
  muted-ink: "#5a5a53"
  stone: "#d6d6cf"
  wash: "#ecece6"
  soft-on-umbra: "#c9c9c2"
typography:
  voice:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontWeight: 330
    fontVariation: "'opsz' 96"
    lineHeight: 1.03
    letterSpacing: "-0.045em"
  yours:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontWeight: 640
    fontVariation: "'opsz' 96"
    letterSpacing: "-0.045em"
  hero:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(50px, min(6.6vw, 12.6svh), 126px)"
    fontWeight: 330
    lineHeight: 1.02
    letterSpacing: "-0.05em"
  screen-title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(34px, 3.7vw, 58px)"
    fontWeight: 330
    lineHeight: 1.02
    letterSpacing: "-0.045em"
  reading:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(18px, 1.4vw, 20.5px)"
    fontWeight: 400
    lineHeight: 1.62
  body:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.48
  action:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "16.5px"
    fontWeight: 560
rounded:
  field: "22px"
  notice: "24px"
  pick: "26px"
  tick: "28px"
  window: "34px"
  card: "clamp(26px, 2.6vw, 40px)"
  action: "60px"
components:
  act:
    backgroundColor: "{colors.umbra}"
    textColor: "{colors.sheet}"
    typography: "{typography.action}"
    rounded: "{rounded.action}"
    padding: "10px 24px"
  act-on-umbra:
    backgroundColor: "{colors.luz}"
    textColor: "{colors.umbra}"
    typography: "{typography.action}"
    rounded: "{rounded.action}"
    padding: "10px 24px"
  quiet-act:
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.action}"
    padding: "10px 24px"
  field:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "14px 20px"
  pick:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pick}"
    padding: "11px 20px"
  pick-taken:
    backgroundColor: "{colors.umbra}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.pick}"
    padding: "11px 20px"
  notice:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.notice}"
    padding: "15px 20px"
  window:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.window}"
---

# Umbra · diseño de la experiencia

Revisión del 23 de diciembre de 2026. Es el diseño de la aplicación publicada desde esa fecha. La versión que acompañó la entrega del escrito corresponde a la revisión `8b02d22`. Los motivos del cambio están en las [decisiones 029 a 033](docs/DECISIONS.md) y las referencias, en [Patrones y referencias](docs/patrones-escritorio.md).

## La regla que ordena todo

La misma pregunta, con o sin tu historia. La persona decide qué sabe el asistente y puede ver de dónde salió lo que le dice. Una sola regla visual lo muestra en cualquier pantalla:

| Se ve | Significa | Por ejemplo |
| --- | --- | --- |
| **Negro** | Acá está tu historia: tus palabras o una decisión tuya. | Tu mensaje, «Porque contaste», una opción elegida |
| **Blanco o papel** | Todavía no hay nada tuyo, o lo propone Umbra. | «Solo mi mensaje», una opción sin tomar, la respuesta del asistente |
| **Nítido** | Lo dijiste vos o lo da una cuenta que podés rehacer. | Entrevista, cuestionario |
| **Borroso** | Lo supone alguien más. | La sombra del arquetipo, «lo que se supone» |
| **Sin cifra** | Nada lo respalda. | El modelo experimental |

La regla se lee también en la tipografía: la voz de Umbra es fina y lo que es de la persona va en negrita. «Buenas noches, **Ana**.» «Actividades que salen de **lo que contaste**.»

El color nunca es la única señal. Cada estado tiene su palabra al lado («Con mi historia», «Lo propone la IA»), así que la regla se entiende sin verla.

## Un gesto en la portada

El titular es el producto: «La misma pregunta, **con** tu historia». «Con» es un interruptor. Al tocarlo, la luz deja de caer en un punto y llena todo; la sombra desaparece, porque sin historia no hay nada que proyectar, y la respuesta cambia. La persona entiende la idea antes de leer una explicación.

Debajo van cuatro partes cortas: qué se ve nítido y qué borroso, cómo se usa en tres pasos («Contás. Umbra propone. Decidís.»), la cuenta de Ana para tocar todo, y lo que Umbra no hace. Hay tres maneras de probar sin cuenta: el ejemplo de Ana, el cuestionario y la entrevista. «Tu cabeza, en palabras.» queda en el título de la pestaña y en el cierre.

## Qué resuelve cada pantalla

| Pantalla | La pregunta que contesta | Qué se hace primero | Qué se abre si se pide |
| --- | --- | --- | --- |
| Guía | ¿Cómo pasa de lo que cuento a una propuesta? | Seguir una situación en cuatro pasos: tus palabras, una cuenta, una suposición, tu decisión | Las teorías y sus fuentes |
| Entrevista | ¿Qué me importa? | Responder un tema por vez, con su ícono | Volver a una respuesta y corregirla |
| Hoy | ¿Qué hago con esto hoy? | Aceptar la actividad, contar cómo fue o elegir otra cosa | De qué respuestas salió |
| Actividades | ¿Por qué me proponen esto? | Leer a la izquierda lo que contaste y a la derecha lo que sale de ahí | Los pasos de cada una |
| Chat | ¿Qué sabe de mí el que me contesta? | Escribir, con o sin historia | Las respuestas que usó, o la misma pregunta sin historia |
| Perfil | ¿Esto lo dije yo o lo supone alguien? | Recorrer cuatro capas, de la más nítida a la más borrosa | La cuenta, la otra explicación, las figuras |
| Informe | ¿Qué me llevo? | Elegir si entra la entrevista y descargar | Cada sección, página por página |
| Mi cuenta | ¿Qué hay de mí acá? | Mirarlo, llevárselo o borrarlo | Investigación |

Al abrir Hoy, el asistente empieza por la actividad que la persona ya eligió. Ofrece tres salidas y no manda avisos ni insiste. Solo «Ayudame a empezar» envía un mensaje. Con «Solo mi mensaje» no menciona la actividad, porque en ese modo no usa la historia.

El servidor guarda solamente identificadores de respuestas que existen en el contexto de esa persona. Si la IA no indica ninguno válido, no se muestra ninguno: una etiqueta nunca sugiere un respaldo que nadie comprobó.

### Qué pasa con esto

Cada paso del recorrido tiene un enlace chico con ese nombre. Abre una sola pieza de cinco renglones, siempre en el mismo orden: «Qué hacés», «Adónde va», «Qué se procesa», «Qué se infiere» y «Qué no se infiere». El renglón de lo que se infiere va en negro solo cuando una IA saca una conclusión. El último lleva borde punteado. Cerrado no mueve nada de la pantalla. Los textos viven en `lib/steps/step-details.ts` y tienen que coincidir con el código: si cambia un paso, cambian juntos.

## Cómo habla

- Frases cortas, en español rioplatense, con palabras de todos los días. Primero lo que la persona puede hacer; después, por qué.
- Los botones llevan un verbo y su objeto: «Descargar PDF», «Ver el cálculo», «Pensarlo en el chat».
- Toda afirmación dice de dónde sale: «Lo dijiste vos», «Lo da una cuenta», «Lo propone la IA».
- La metáfora de la luz vive en las imágenes. En ingreso, cuenta, privacidad y errores se habla de forma directa. Las metáforas nunca son el único nombre de un destino.
- No promete bienestar, no diagnostica, no felicita por usarla y no cuenta rachas.
- Las comillas «» dentro de una respuesta del asistente se reservan para citar palabras textuales de la persona. El servidor rechaza una cita que no coincida.

## Un nombre por concepto

La misma cosa se llama igual en todas las pantallas, en el informe y en el PDF.

| Se dice | No se dice |
| --- | --- |
| Ideas y curiosidad · Hábitos y tareas · Energía y vida social · Trato y confianza · Ánimo y preocupación | Apertura de mente, responsabilidad, extraversión, cordialidad, emocionalidad negativa. El nombre técnico aparece solo donde se explica la clave: «En el cuestionario se llama…». |
| Identidad, Cambios, Tiempo… con su ícono | Resp. 3, R3. Las entrevistas anteriores, sin temas, conservan «Respuesta N». |
| Modelo experimental | ML, módulo, modelo en prueba |
| La entrevista propuso | El motor sugiere |
| Consigna | Prompt |
| Email · enlace. En el ingreso, «Correo o usuario», porque ahí se acepta también un nombre corto | Mail, correo, link |

Los nombres de los cinco aspectos salen de `lib/dimensions/labels.ts` y los de los ocho temas, de `lib/onboarding/portrait.ts`. Lo que recibe la IA conserva los nombres publicados del cuestionario; `readableAnswer` los traduce para la pantalla. Los textos de acceso y consentimiento salen de `messages/`, que guarda solo lo que alguna pantalla usa: `lib/i18n/dict.test.ts` avisa si sobra o falta uno.

## Lenguaje visual

**Una persona y su sombra.** La persona es siempre la misma y siempre está nítida. La sombra es lo que contó. En «Otras miradas» la sombra toma la forma de un personaje y se desenfoca: es una figura que imaginó alguien más. Cada escena responde a una sola idea y ninguna se repite con otro significado. Hay un ícono fijo por concepto.

**La luna** se llena con cantidades que no son un resultado: cuántas frases van respondidas o cuánto acuerdo marcó la persona. El tamaño, el brillo y la posición de un dibujo nunca representan un puntaje.

**Blanco, negro y papel.** No hay colores de acento ni de aprobación. Los errores se distinguen por la palabra, el ícono y el lugar.

**Bricolage Grotesque** para todo, en redonda. La diferencia la dan el peso, el tamaño y el espacio. La lectura va de 18 a 20,5 px, en columnas de hasta 62 caracteres, y se puede agrandar. La interfaz no baja de 13 px, salvo la barra inferior y el aviso permanente en el celular y las pestañas del perfil en pantallas muy angostas, que usan 12 a 12,5 px.

Las imágenes se modelaron para este proyecto con Blender y three.js, sin generación de imágenes ni bancos. Son decorativas para el lector de pantalla: el texto de al lado dice lo mismo. Ver [procedencia](public/umbra/README.md) y [procedencia de marca](public/brand/README.md).

Los colores, las piezas y la voz viven en `app/system.css`. Cada pantalla agrega solo su composición.

## Movimiento

Tres gestos, y ninguno se repite solo:

- **Prender y apagar.** Un círculo de luz se abre o se cierra. Se usa en el interruptor de la portada, al llegar al área personal desde otra página (la luz nace en la escena que llega) y al cambiar entre las dos opciones del chat.
- **Enfocar.** Lo que llega entra borroso y se define. Sirve para capítulos, respuestas y paneles.
- **Conectar.** Una línea o una flecha une lo que la persona contó con lo que sale de ahí.

Nada se mueve de forma continua, así que no hace falta un botón de pausa. Cualquier toque o tecla termina la animación de entrada. La preferencia de movimiento reducido del sistema quita los tres gestos y deja el resultado final.

## Del dibujo al cálculo

Cada aspecto del BFI-2-S reúne seis respuestas. En la portada y en la guía se ven como seis puntos del mismo tamaño sobre la escala de 1 a 5, ya orientados con la clave. Los empates se apilan sin expresar un segundo valor. El promedio se escribe con su cuenta: «4 + 3 + 5 + 3 + 2 + 3 = 20; 20 ÷ 6 ≈ 3,33».

En Perfil, cada tarjeta empieza por dos respuestas en palabras sencillas. Al abrirla aparecen las seis frases tal como fueron marcadas y una pregunta para pensar. «Ver el cálculo» muestra la clave directa o invertida, operación por operación, el redondeo y la fuente. En el informe se conservan los promedios y la explicación. Se evitan calificaciones, comparaciones con terceros, barras de progreso para rasgos y porcentajes de personalidad.

El análisis del texto se explica por separado. Se parte de la ambigüedad de una frase. El detalle técnico introduce DistilBERT y Ridge y los límites de la evaluación en español. La lectura de IA requiere una acción expresa para generarla. La persona puede revisar o discutir lo que le dice y distinguir sus palabras de una hipótesis.

## Cuando algo falla

El mensaje dice qué pasó y qué se puede hacer, en español y sin códigos. Una falla de conexión no se confunde con una contraseña equivocada. Si no se pudo cargar un dato guardado, la pantalla lo avisa y no permite guardar encima. Las páginas de error, de enlace vencido y de eliminación de cuenta comparten la misma hoja (`LonePage`) y siempre tienen una salida.

Si alguien escribe algo que preocupa, la conversación se detiene. La pantalla deja a la vista los teléfonos de ayuda y nada compite con ellos.

## Celular, teclado y espacio

- En el celular la navegación baja al pulgar y las ventanas suben desde abajo. La respuesta y sus fuentes entran juntas en la primera vista.
- De 320 px en adelante no hay desplazamiento horizontal. En pantallas bajas o apaisadas las hojas de la portada dejan de superponerse, para que ninguna tape su final.
- Todo se recorre con teclado. Las pestañas y los modos admiten flechas y Escape cierra los paneles. Hay botones para quien no usa gestos.
- El avatar se elige entre ocho animales en Mi cuenta y se guarda en la pestaña. No entra en el cálculo, la lectura ni el modelo.

## Cómo se comprueba

Las pruebas de `e2e/` recorren la portada, la guía, el ejemplo de Ana, la entrevista, el cuestionario, la lectura y las descargas en Chromium y en WebKit de teléfono, con control de accesibilidad. `node scripts/export-app.mjs <archivo.html>` arma la aplicación entera en un solo archivo que abre sin conexión, y `e2e/offline-app.spec.ts` lo recorre. WebKit móvil es una simulación de navegador. Saber si las personas la entienden y les sirve requiere observarlas usarla.
