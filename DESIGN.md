---
name: umbra
description: "Reflexión sobre situaciones cotidianas: tinta, papel y una lectura a tu ritmo."
colors:
  text-1: "#242424"
  text-2: "#53534F"
  text-3: "#62625C"
  text-4: "#696962"
  muted-paper: "#c4c4bc"
  reading-ink: "#45453f"
  personal-ink: "#1c201b"
  personal-paper: "#f4f3ec"
  umbra-void: "#F7F7F4"
  umbra-abyss: "#FFFFFF"
  umbra-fog: "#F0F0EB"
  umbra-shadow: "#E6E6E0"
  umbra-mist: "#DEDED8"
  control-stroke: "#4B4B47"
  landing-ink: "#0a0a0a"
  landing-paper: "#faf9f6"
  landing-muted: "#c9c9c9"
  landing-line: "#d4d3d0"
  landing-body: "#505050"
  accent-emerald: "#34624D"
  accent-amber: "#805720"
  accent-rose: "#A13D3D"
typography:
  display:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(48px, min(5.2vw, 8.2svh), 88px)"
    fontWeight: 510
    lineHeight: 1.06
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(2rem, 3.5vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  reading-title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(1.8rem, 3vw, 2.6rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: "2rem"
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  reading:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.85
  label:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: "1.25rem"
rounded:
  sm: "8px"
  focus: "12px"
  md: "14px"
  lg: "16px"
  full: "9999px"
spacing:
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.25rem"
  "6": "1.5rem"
  "8": "2rem"
  "10": "2.5rem"
components:
  button-primary:
    backgroundColor: "{colors.text-1}"
    textColor: "{colors.umbra-abyss}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 1.25rem"
  button-secondary:
    backgroundColor: "{colors.umbra-abyss}"
    textColor: "{colors.text-1}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 1.25rem"
  button-ghost:
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 1.25rem"
  button-danger:
    backgroundColor: "rgba(161, 61, 61, 0.9)"
    textColor: "{colors.umbra-abyss}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 1.25rem"
  input:
    backgroundColor: "rgba(230, 230, 224, 0.5)"
    textColor: "{colors.text-1}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1rem"
  card:
    backgroundColor: "{colors.umbra-abyss}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.lg}"
    padding: "{spacing.6}"
  badge-default:
    backgroundColor: "rgba(230, 230, 224, 0.5)"
    textColor: "{colors.text-2}"
    rounded: "{rounded.full}"
    padding: "0.25rem 0.75rem"
  navigation-item:
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    rounded: "{rounded.focus}"
    padding: "14px 12px"
  navigation-item-active:
    backgroundColor: "{colors.umbra-void}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.focus}"
    padding: "14px 12px"
  focus-button:
    backgroundColor: "{colors.text-1}"
    textColor: "{colors.umbra-void}"
    rounded: "{rounded.focus}"
    padding: "12px 20px"
  reading-panel:
    backgroundColor: "{colors.umbra-abyss}"
    textColor: "{colors.text-1}"
    padding: "24px 20px"
  activity-tile:
    backgroundColor: "{colors.umbra-abyss}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.md}"
  example-tabs:
    backgroundColor: "#e4e5de"
    rounded: "{rounded.sm}"
    padding: "4px"
---

# Umbra · diseño de la experiencia

Revisión del 12 de diciembre de 2026. El código, los recursos y las pruebas de esta rama describen el prototipo de demostración. El diseño anterior se conserva en el historial.

## Qué entiende una persona en cada paso

| Paso | Pregunta | Interacción y límite |
| --- | --- | --- |
| Contar | ¿Qué me pasa? | La persona escribe una situación o agrega contexto a una elección. El ejemplo no se incorpora a su respuesta. |
| Describirme | ¿Qué suelo hacer? | El cuestionario opcional resume 30 respuestas según una clave publicada. Quien quiera puede recorrer los seis aportes de cada grupo. |
| Explorar | ¿Qué otras explicaciones hay? | La lectura propone posibilidades. Los conceptos de Jung y las figuras de Pearson sirven como preguntas y metáforas. |
| Elegir | ¿Qué quiero probar? | La persona puede tomar una actividad, adaptarla o dejarla pasar. Marcar un paso documenta una acción. |

La portada presenta una situación ficticia con cinco temas intercambiables. En la aplicación se distingue la guía pública de lo que se guarda en la cuenta. Los cuatro verbos son una manera de aprender el recorrido. La navegación habitual conserva los nombres de los destinos.

## Lenguaje visual

La portada muestra un río que sale de un libro abierto. Los capítulos cambian de escena al cambiar de tarea. El contraste entre una plancha de tinta y la hoja clara organiza la atención. La superficie de escritura y el área de lectura dejan el protagonismo al texto. En el interior, una franja horizontal reúne la navegación y el acceso a la cuenta. A menos de 1024 px las cuatro rutas pasan al pie.

El símbolo incluye una luna sobre dos páginas. Las cinco letras minúsculas se dibujaron con trazos SVG en la misma geometría. Ver [procedencia de marca](public/brand/README.md). Bricolage Grotesque variable en redonda para títulos, texto y controles. Se diferencian con tamaño, peso, espacio y contraste. En la hoja, texto de lectura de 17 px y columnas de hasta 70 caracteres aproximados. Los nombres de las acciones permanecen cerca de los iconos. Las acciones principales redondeadas y los filetes finos separan acciones y contenido.

Los grabados digitales originales de paisaje y fauna argentina se prepararon con generación de imágenes y posproducción. El movimiento continuo se dibuja en una capa independiente. Los archivos de procedencia junto a cada WebP indican el origen. Las referencias de composición [Today](https://mobbin.com/screens/29d39126-9151-4e4b-9da7-dc0e1c9aad37), [Library](https://mobbin.com/screens/3edc30b5-7ef5-437f-b44c-821e908d9413) y [Writing](https://mobbin.com/screens/2bdb24e8-9df8-4d1d-80e5-9bebc7fc2172) de Stoic se consultaron en Mobbin. La portada y las escenas usan obra propia. La referencia orientó la jerarquía, el espacio para escribir y la elección de una acción por vez.

## Del dibujo al cálculo

Cada grupo del BFI-2-S aparece como seis puntos del mismo tamaño. Después de orientar los enunciados con la clave, el eje horizontal va de menor a mayor presencia declarada. Los empates se apilan sin expresar un segundo valor. Un rombo hueco ubica el promedio. Hay una alternativa textual y se pueden consultar los enunciados con teclado. Las ilustraciones identifican áreas del cuestionario. Su tamaño y brillo son independientes de los resultados.

Al abrir un grupo aparece su significado cotidiano, una pregunta para pensar y las seis frases con la respuesta tal como fue marcada. Tocar una frase rodea el punto correspondiente. «Ver el cálculo» muestra la clave directa o invertida, operación por operación, el redondeo y la fuente. En el informe exportado se preservan la distribución y la explicación. Se evitan calificaciones de desempeño, comparaciones con terceros, barras de progreso para rasgos, colores de aprobación y porcentajes de personalidad.

El análisis del texto se explica por separado. Se parte de la ambigüedad de una frase. El detalle técnico introduce DistilBERT y Ridge y los límites de la evaluación en español. La lectura de IA requiere una acción expresa para generarla. La persona puede revisar o discutir lo que le dice y distinguir sus palabras de una hipótesis.

## Movimiento, controles y espacio disponible

- Las escenas combinan WebP, SVG, un lienzo de hasta 24 cuadros por segundo y la animación tridimensional de páginas del interludio. Un botón permite inmovilizar la escena. Al perder visibilidad se suspende el dibujo. La preferencia de movimiento reducido del sistema tiene prioridad.
- React y Framer Motion acompañan los cambios de hoja. La numeración animada se reserva para pasos y recuentos. Se mantienen botones para quien no usa gestos y enlaces para volver al inicio.
- La altura se calcula con el espacio visible. El contenido largo se desplaza. Se conservan márgenes para la barra de navegación, el encabezado y las áreas seguras del dispositivo. Al revisar frases, el dibujo sigue visible mientras haya altura disponible.
- En el lector, la navegación cambia de capítulo, admite teclas y conserva el modo de lectura continua. La vista previa del informe se puede ajustar al ancho o consultar a tamaño real. Su descarga usa páginas A4 rasterizadas. El HTML de la aplicación sigue siendo la alternativa para leer texto seleccionable.
- El avatar se elige entre ocho animales en ajustes y se guarda en la pestaña. No entra en el cálculo, la lectura ni el modelo. Las primeras selecciones no producen etiquetas psicológicas en pantalla.
- Comprobaciones reproducibles en e2e/guided-experience.spec.ts, e2e/self-report.spec.ts, e2e/reading-experience.spec.ts y e2e/viewport.spec.ts. Las pruebas automatizadas con WebKit móvil son una simulación de navegador. Se requiere evaluación aparte para conocer la comprensión y la facilidad de uso en personas reales.
