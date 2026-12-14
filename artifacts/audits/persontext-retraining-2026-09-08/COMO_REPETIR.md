# Cómo comprobar y repetir el experimento

## Verificaciones sin datos personales

El directorio de este archivo contiene los programas, el protocolo y los resultados agregados. Desde la raíz del repositorio, con las dependencias instaladas en un entorno virtual, se pueden ejecutar los siguientes controles.

```bash
node scripts/defense/verify.mjs
cd artifacts/audits/persontext-retraining-2026-09-08
python -m unittest -v test_retrain
```

El primero coteja los valores de la presentación con las métricas publicadas. Las quince pruebas del segundo emplean casos ficticios para verificar la separación por participante, los cálculos y el ajuste. El recálculo con las predicciones individuales se documentó en [verification.json](verification.json).

## Entorno y archivos

El experimento original usó Python 3.11, NumPy 2.1.1, scikit-learn 1.5.2, torch 2.4.1, transformers 4.44.2, MLflow 2.16.2 y DVC 3.55.2. [training-manifest.json](training-manifest.json) identifica los archivos por su SHA-256. Las entradas que comienzan con `original/` se resuelven desde `ml/` en la raíz del repositorio. El archivo auxiliar es `../evaluacion-persontext-2026-09-08/evaluation.py`.

Para volver a calcular las métricas y los intervalos se necesitan los datos autorizados de PersonText, los archivos DVC, los parámetros ajustados, las matrices, las predicciones, el manifiesto de entrenamiento y los registros de MLflow del experimento. El repositorio público excluye los datos de los participantes y los modelos derivados.

El comando siguiente se ejecuta desde una copia de esta carpeta para preservar el registro agregado original. Definí `RUTA_PRIVADA` como la ubicación absoluta de los archivos privados del experimento y `RUTA_ML` como la de la carpeta `ml` que coincide con el manifiesto. Se requieren ambos directorios completos.

```bash
python verify_evidence.py --private "${RUTA_PRIVADA:?}" --ml-root "${RUTA_ML:?}"
```

Se comprueban las huellas, los grupos de participantes y los resultados guardados. El programa escribe `verification.json` en el directorio de trabajo. No vuelve a entrenar ni modifica el servicio publicado.

## Repetir el entrenamiento en un directorio privado nuevo

1. Conservar una copia de este informe. Crear un directorio nuevo con permisos 700, fuera de Git; no reutilizar el del examen terminado.
2. Obtener los CSV desde los enlaces oficiales del protocolo y comprobar sus SHA-256. Sólo uso académico local; no redistribuirlos. No cambiar el archivo para hacer coincidir resultados.
3. Inicializar DVC con `--no-scm` en ese directorio; fijar `DVC_SITE_CACHE_DIR` dentro de él y ejecutar `dvc add persontext-v1.csv persontext-v2.csv`. El primer intento sin ese ajuste falló porque DVC buscó caché en `/Library/Caches`; no hace falta modificar esa carpeta del sistema.
4. Verificar los archivos de ml según el manifiesto y preparar las dependencias exactas y el codificador documentado en la caché local. El programa trabaja sin conexión y utiliza CPU.
5. Ejecutar `python run_retraining.py train --private RUTA_PRIVADA_NUEVA --ml-root RUTA_DEL_SNAPSHOT_ML`.
6. Verificar que se generó `training-manifest.json` y que dice `test_predictions_computed: false`.
7. Ejecutar `python run_retraining.py evaluate --private RUTA_PRIVADA_NUEVA --ml-root RUTA_DEL_SNAPSHOT_ML` en una copia nueva de esta carpeta de scripts, sin `results.json` ni los otros resultados generados. El programa rechaza sobrescribir evidencia del test.

Repetir exactamente los mismos datos y método comprueba reproducibilidad, **no agrega otra muestra independiente ni autoriza ajustar parámetros mirando este examen**. Para una mejora metodológica posterior, estas 30 personas dejan de ser un test desconocido y hará falta otra reserva de evaluación.

No se llaman APIs pagas, no se despliega, no se migra la base, no se publica ningún CSV ni modelo y no se modifica el estado productivo de confianza.
