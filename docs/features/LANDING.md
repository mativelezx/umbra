# Portada e ingreso

Estado al 23 de diciembre de 2026. Reemplaza a la especificación inicial de la Fase 2, que queda en el historial de git. La regla visual está en [DESIGN.md](../../DESIGN.md) y las referencias, en [Patrones y referencias](../patrones-escritorio.md).

## Qué tiene que lograr la portada

Que alguien entienda la idea antes de leer una explicación: **la misma pregunta, con o sin tu historia**. Después, que pueda probarla sin dejar un dato.

| Parte | Qué muestra | Componente |
| --- | --- | --- |
| Titular | «La misma pregunta, con tu historia». «Con» es un interruptor: cambia la luz, la sombra y la respuesta. | `Hero` |
| Cuatro niveles | Lo dijiste vos, lo da una cuenta, lo propone la IA y lo que no tiene respaldo. De lo nítido a lo borroso; el último, sin número. | `Levels` |
| Tres pasos | «Contás. Umbra propone. Decidís.» Hojas que se apilan: negras las de la persona, blanca la de Umbra. | `Steps` |
| La cuenta de Ana | Un personaje ficticio con el día, el chat, el perfil y el informe completos. | `app/page.tsx` |
| Lo que no hace | No es terapia. No da diagnósticos. No te pone una etiqueta. | `app/page.tsx` |
| Lecturas y preguntas | Cuatro temas de la guía y cinco respuestas cortas. | `Questions` |
| Cierre | «Tu cabeza, en palabras.», la marca grande y los teléfonos de ayuda. | `app/page.tsx` |

Hay tres maneras de probar sin cuenta: el ejemplo de Ana (`/interior`), el cuestionario (`/cuestionario`) y la entrevista (`/recorrido`).

La pregunta y las dos respuestas del titular son del ejemplo de Ana y se identifican como ficticias debajo del botón. La portada no dice que una respuesta con historia sea mejor: en la tesis no se midió esa ventaja.

## Ingreso, registro y contraseña

Las tres pantallas comparten `Room`: de un lado una escena, del otro el formulario. Quien vuelve encuentra la escena en negro («Lo que contaste sigue acá»). Quien crea la cuenta, en blanco («Empezás en blanco»). El texto del formulario es directo.

- Registro: nombre opcional, email y contraseña. Al enviarlo se avisa que falta confirmar el email.
- Ingreso: email y contraseña. `lib/auth/auth-error-key.ts` traduce cada falla: una de conexión no se confunde con una contraseña equivocada.
- El middleware lleva a `/consent` a quien todavía no aceptó y a `/login` a quien no tiene sesión. Ver [tech/AUTH.md](../tech/AUTH.md) y [CONSENT.md](CONSENT.md).

## Celular y accesibilidad

- En el celular, la persona y la pregunta entran en la primera vista, con el interruptor al alcance del pulgar.
- El interruptor es un `switch` con nombre («Usar tu historia») y funciona con teclado.
- Con movimiento reducido la luz cambia sin animación. En pantallas bajas las hojas de los pasos dejan de superponerse.

## Cómo se comprueba

`e2e/landing.spec.ts`, `e2e/hero-motion.spec.ts`, `e2e/landing-education.spec.ts`, `e2e/viewport.spec.ts`, `e2e/a11y.spec.ts`, `e2e/protected-routes.spec.ts` y las pruebas de `components/landing`.
