# Defensa de Umbra

La ruta pública [defensa](https://umbra-sigma.vercel.app/defensa) abre un HTML autocontenido. La compilación local y Vercel lo generan con Node 24 y las dependencias bloqueadas del proyecto. Bricolage Grotesque, los iconos Phosphor, las ilustraciones y la copia de React del caso ficticio se incluyen en el archivo. La versión para el aula funciona desde el disco. Usá **F** para pantalla completa, **M** para el índice, **D** para el caso ficticio y **P** para pausar el movimiento.

Los enlaces a la cuenta, los materiales externos y las fuentes bibliográficas requieren conexión. «Ensayar sin conexión» abre el caso ficticio de Ana. Conserva las ocho preguntas y respuestas, las 30 elecciones del cuestionario, la lectura y las seis actividades del ensayo con cuenta. En el chat local, «¿Y lo que escribí?» recupera la respuesta guardada y permite abrir los dos fragmentos citados. Las demás consultas usan ejemplos y reglas locales. El ensayo funciona sin llamar al modelo ni guardar el progreso. La cuenta real requiere iniciar sesión. El sitio ofrece [el PDF](https://umbra-sigma.vercel.app/defensa.pdf) y [el recorrido grabado](https://umbra-sigma.vercel.app/defensa-recorrido.mp4). El PDF y el video son copias de la revisión de diciembre. Revisalos si cambia la aplicación o la exposición.

El [guion breve](https://umbra-sigma.vercel.app/defensa?ritmo=breve#1) recorre 21 pantallas en unos 26 minutos y medio. El completo organiza 30 pantallas en 35 minutos. Son tiempos de ensayo. **H** permite cambiar de guion y **M** abre el índice con las 38 pantallas, incluidos los ocho anexos. Los números de página remiten al escrito de 103 hojas, cuya portada va sin numerar.

## Reproducir desde la raíz del repositorio

```sh
pnpm install --frozen-lockfile
pnpm defense:export
node scripts/defense/verify.mjs
PLAYWRIGHT_BASE_URL=https://umbra-sigma.vercel.app UMBRA_OFFLINE_DEFENSE="$PWD/public/defensa.html" pnpm exec playwright test e2e/defense.spec.ts --workers=1
```

El segundo comando genera `public/defensa.html`. En la prueba sin conexión, la URL base evita que se inicie un servidor de desarrollo. La prueba abre el archivo local y bloquea el tráfico web. Para probar la versión publicada, omití la variable `UMBRA_OFFLINE_DEFENSE`.

## Comprobaciones con el servicio conectado

En la pantalla 11 se resumen dos conversaciones nuevas iniciadas con el mismo pedido ficticio. Se solicitó un paso concreto para retomar el dibujo el sábado y el fundamento de la propuesta. Se alternó el control de contexto. En el segundo caso se cotejaron las referencias con las respuestas 3 y 8. La redacción de una nueva consulta puede variar. La pantalla 14 presenta otro intercambio guardado que se puede revisar en la demostración.

La pantalla 28 resume el ensayo de recuperación en una instalación independiente. Se cotejaron 68 registros de dos cuentas y se verificó que cada una solo accediera a sus datos. Los 26,2 segundos corresponden a la importación y al cotejo con los servicios ya instalados. El titular recibió la bienvenida y el enlace de baja. El registro y la recuperación de contraseña se verificaron en un buzón local. Quedan fuera de estas pruebas la recuperación de toda la infraestructura y la evaluación de utilidad con participantes.

## Evidencia reproducible

- `example.json` corresponde a cuatro textos ficticios, a dos representaciones del extractor de Umbra y a una regresión con tres observaciones inventadas. Ejecutá `python scripts/defense/reproduce.py` desde la raíz con las versiones de NumPy, scikit-learn, PyTorch y Transformers indicadas en `ml/requirements.txt`. El extractor utiliza la revisión local de DistilBERT fijada en `ml/src/extract_embeddings.py`. La ejecución es sin red y necesita que los pesos estén en caché. Puede haber diferencias de redondeo entre equipos.
- `results.json` contiene los resultados agregados para la exposición. Se comprueban con `node scripts/defense/verify.mjs` frente al [resultado experimental](../../artifacts/audits/persontext-retraining-2026-09-08/results.json). Se expresa el error en puntos de la escala del corpus. La diferencia de error se calcula antes de redondear. El candidato permaneció en evaluación. El servicio de producción conserva `ridge_v1`.
- La pantalla 12 y el anexo A reproducen el cálculo de responsabilidad de Ana, explicado en la página 26 del escrito. La serie 4, 3, 5, 3, 4, 3 aporta 20 puntos al aplicar la clave de corrección. El promedio es 3,33. La simulación permite modificar cada ítem y volver a los datos originales. La muestra sintética compartida está en [ana.json](../../lib/demo/ana.json).
- El caso de una edición concurrente se reproduce en `lib/assessment/self-report-route.test.ts`. La implementación de los límites del predictor se verifica en `lib/profile/dimension-display.test.ts`.
- Las ilustraciones y la preparación del material tuvieron asistencia generativa. Los datos de las demostraciones son ficticios. Las credenciales, los ensayos personales, la rúbrica y el manuscrito quedan fuera de esta publicación.
