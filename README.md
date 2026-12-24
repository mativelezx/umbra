# Umbra

Trabajo Final de Graduación de Ingeniería en Software, Universidad Siglo 21. El prototipo permite relacionar una consulta con situaciones que una persona escribió, examinar el origen de una sugerencia y elegir una actividad. Está destinado al autoconocimiento de adultos hispanohablantes. Su alcance es orientativo y excluye el diagnóstico y la atención clínica.

## Recorrido de la demostración

La [aplicación](https://umbra-sigma.vercel.app) y la [presentación](https://umbra-sigma.vercel.app/defensa) utilizan el caso ficticio de Ana. La cuenta preparada se entrega por separado. No ingreses información privada en la demostración.

La interfaz publicada es posterior a la entrega del escrito. La versión entregada corresponde a la revisión `8b02d22` y se conserva en [umbra-entrega.vercel.app](https://umbra-entrega.vercel.app). Los motivos del cambio están en las [decisiones 029 a 033](docs/DECISIONS.md).

[Umbra por dentro](https://umbra-sigma.vercel.app/por-dentro) muestra la misma aplicación con un panel al costado que indica qué hace cada componente: el código, la base, Claude o el modelo propio. El panel observa los pedidos; no cambia las respuestas ni guarda los textos. También se abre con el ícono de cuatro círculos de la barra superior.

La presentación tiene una [versión sin 3D](https://umbra-sigma.vercel.app/defensa/liviana) para equipos sin aceleración gráfica. La tecla **L** alterna entre las dos, **F** abre la pantalla completa, **V** reproduce la grabación de la demostración y un número seguido de **Enter** lleva a esa pantalla. El [PDF](https://umbra-sigma.vercel.app/defensa/Umbra-presentacion.pdf) tiene una página por cada paso.

1. Ana dibuja al volver a casa y le cuesta mostrar el cuaderno. En la respuesta 8 cuenta que acordó salir a dibujar con una amiga. En **Perfil**, la solapa **Tu entrevista** muestra las ocho respuestas, la idea que salió de ellas y otra explicación posible.
2. En **Tu cuestionario**, abrí **Hábitos y tareas** («responsabilidad» en el cuestionario) y elegí **Ver el cálculo**. Las seis respuestas, con las inversiones correspondientes, suman 20. Su promedio es 3,33 sobre 5.
3. En **Chat**, elegí **Solo mi mensaje** y pedí un paso para retomar el dibujo. Después tocá **Probar con mi historia**: la misma pregunta se responde con el contexto autorizado y las dos respuestas quedan lado a lado. **De dónde salió** abre las respuestas citadas.
4. En **Actividades**, elegí **Compartir un dibujo ese sábado**, marcá un paso y volvé a cargar la página. Podés desmarcarlo al terminar. En **Informe** se descarga el PDF personal.

La [vista de práctica](https://umbra-sigma.vercel.app/interior) permite recorrer el ejemplo preparado sin tener una cuenta. Una conversación nueva con el servicio conectado puede dar otra respuesta.

Para llevar la aplicación entera en un solo archivo que abre sin conexión usá `node scripts/export-app.mjs /ruta/existente/Umbra.html`. Para llevar solo la cuenta de Ana, `node scripts/export-interior.mjs /ruta/existente/Umbra-interior.html`. La presentación que acompañó la entrega se genera con `pnpm defense:export`; sus comandos y pruebas están en [scripts/defense](scripts/defense/README.md).

## Componentes

- El cuestionario opcional BFI-2-S calcula cinco promedios de 1 a 5 con treinta respuestas y la clave de corrección en español.
- El módulo de aprendizaje automático usa DistilBERT con parámetros fijos para transformar la escritura en vectores y cinco regresiones Ridge para estimar rasgos. Las cinco dimensiones indican evidencia insuficiente. Las cifras del modelo se excluyen de la devolución individual.
- Claude redacta interpretaciones y sugerencias a partir del contexto autorizado. Las referencias a Jung y Pearson orientan la lectura. La aplicación permite discutirla, retirarla y elegir qué hacer con ella.
- Supabase gestiona la identidad, el consentimiento, los permisos por cuenta y la persistencia en PostgreSQL.

El [experimento PersonText](artifacts/audits/persontext-retraining-2026-09-08/VEREDICTO.md) utilizó 210 transcripciones de 80 adultos para desarrollar los modelos y 89 de otros 30 para probarlos. El error de DistilBERT con Ridge fue mayor en los cinco rasgos que el obtenido al asignar a cada persona el promedio del grupo de desarrollo. Los datos proceden del corpus publicado. La utilidad de Umbra requiere una evaluación con usuarios.

## Requisitos

Node.js 24, pnpm 9.15.0 y Docker para Supabase local. La web utiliza Next.js 15.5.29, React 18, TypeScript en modo estricto y Tailwind 3.4. La integración del servicio de análisis se verificó con Python 3.12. El experimento original de PersonText documenta su entorno por separado.

```text
app/                   pantallas y APIs Next.js
components/            interfaz y pruebas de componentes
lib/                   lógica, cuestionario, prompts y controles
types/                 tipos compartidos
e2e/                   recorridos Playwright con opt-in
ml/                    cálculo, artefactos y evaluación experimental
supabase/migrations/   evolución de la base y permisos
supabase/templates/    correos de autenticación con la marca
public/                marca e imágenes con procedencia
```

## Poner en marcha la web

1. Instalá dependencias: `pnpm install --frozen-lockfile`.
2. Copiá `.env.local.example` a `.env.local` y completá los valores de tu entorno. El ejemplo no contiene claves válidas.
3. Prepará Supabase y el servicio ML antes de intentar un análisis.
4. Ejecutá `pnpm dev` y abrí http://localhost:3000.

Para compilar y ejecutar una versión optimizada:

```bash
pnpm build
pnpm start
```

La compilación necesita las variables públicas de Supabase. Las claves de servidor, Anthropic, ML y correo nunca deben llevar el prefijo `NEXT_PUBLIC_`. No usar credenciales de producción en capturas, ejemplos, tests públicos ni commits.

`NEXT_PUBLIC_DEMO_MODE=true` habilita un ejemplo ficticio de interfaz. Sus respuestas no generan el perfil preparado, no prueban persistencia ni proveedores y no habilitan el chat sin una cuenta. La versión de servicio real usa `false`.

## Base de datos

Usá un proyecto propio vacío o Supabase local. Revisá el destino antes de aplicar SQL; nunca uses `db reset` sobre una base compartida.

```bash
supabase start
supabase migration up --local
```

Para un proyecto remoto autorizado, las migraciones se aplican con la CLI y conexión privada. La CLI 2.84.2 falló al separar las sentencias de la migración de consentimiento durante esta publicación: se ejecutaron los archivos de consentimiento y retención con `psql --single-transaction -v ON_ERROR_STOP=1 -f ...`, se verificaron funciones y permisos y recién después se registraron como aplicados. No marcar una migración como aplicada sin ejecutar y comprobar su SQL.

La migración de retención conserva `analysis_raw.selfReport` y `analysis_raw.ml`; depura otros datos técnicos después de 30 días desde la última actualización del perfil. El cronograma de tareas se verifica en `cron.job`. Tener un archivo SQL no significa que el destino lo esté ejecutando.

Las copias de respaldo y una restauración probada son controles separados. No se promete respaldo automático por utilizar el plan gratuito.

## Ejecutar el ML local

Desde la raíz:

```bash
cd ml
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
export HF_HOME="$PWD/.hf_cache"
ML_EAGER_LOAD=1 python -m uvicorn src.api_server:app --host 127.0.0.1 --port 8000
```

La primera carga descarga los pesos públicos. `GET /health` distingue proceso vivo de pesos cargados. `POST /infer` acepta `{"text":"Texto sintético para comprobar el servicio."}` y devuelve valores, versión y estado por dimensión.

En el alojamiento público, `ML_API_KEY` debe coincidir en el servicio Python y el servidor Next.js; la inferencia rechaza llamadas sin esa clave. La administración también requiere la clave. No hay reemplazo automático de los puntajes ML por puntajes inventados por Claude.

No ejecutar entrenamiento, `make clean` o `dvc repro` para grabar la demo: pueden reemplazar artefactos. Hay una revisión fijada del extractor para próximas ejecuciones, pero no un historial completo que reconstruya todo el entrenamiento original.

## Pruebas y alcance

| Componente | Evidencia del prototipo |
|---|---|
| Aplicación web | 713 pruebas en 104 archivos con Vitest. Control de tipos y lint aprobados. La versión entregada con la tesis tenía 608 en 86. |
| Servicio de análisis | 37 pruebas con Python 3.12, incluida la codificación de dos textos con los pesos de DistilBERT. |
| Procedimientos experimentales | 10 pruebas de traducción y 15 de PersonText con datos de ensayo. El [registro agregado](artifacts/audits/persontext-retraining-2026-09-08/verification.json) documenta el recálculo de 110 métricas y 15 intervalos. |
| Recorrido publicado | Consentimiento, ocho respuestas, análisis, cuestionario completo, lectura, chat, guardado de pasos y descarga de informe en el navegador con cuentas ficticias. |
| Contexto | Con el mismo pedido de una actividad para retomar el dibujo, sin el perfil apareció una sugerencia sobre un objeto cercano. Con el perfil se sugirió una fachada y se pudieron abrir las respuestas 3 y 8. El resultado documenta una ejecución y no mide utilidad. |
| Mensajes sensibles | Al revisar los 100 ejemplos ficticios se identificaron los 25 casos previstos y hubo cuatro alertas adicionales. El chat interrumpe la respuesta si falla el clasificador. Se requiere evaluación independiente. |
| Respaldo | Se recuperaron 68 registros de nueve tablas de dos cuentas ficticias a partir de una copia cifrada en un soporte externo. En una instalación independiente se cotejaron los campos, se comprobó que cada cuenta accediera solo a sus datos y se volvió a solicitar el consentimiento para usar el chat. |
| Correo y baja | El titular recibió la bienvenida y el enlace de eliminación. En un servidor de correo aislado se probaron la confirmación del registro y el cambio de contraseña. La baja de la cuenta temporal impidió volver a ingresar. |

La importación y el cotejo llevaron 26,2 segundos con la base y la autenticación ya instaladas. Se crearon dos identidades nuevas y se probaron las tres tareas de limpieza en la instalación aislada. La medición excluye la preparación del entorno y las pruebas de la aplicación y del correo. La copia excluye credenciales, consentimientos, archivos externos y configuración del proveedor. Se prevén copias manuales semanales mientras haya datos de ensayo y antes de cambios de estructura. La conservación de copias automáticas diarias no se verificó.

```bash
pnpm typecheck
pnpm lint
pnpm test
node scripts/defense/verify.mjs
bash scripts/restore-drill.sh
cd ml
ML_RUN_MODEL_TESTS=1 HF_HOME="$PWD/.hf_cache" python -m pytest tests -q
```

El ensayo de `scripts/restore-drill.sh` usa un clúster local temporal de PostgreSQL 17 y datos de prueba. La ejecución con pesos requiere cargar el modelo indicado en la configuración. Las pruebas de errores simulados y la operación con proveedores reales se verifican por separado.

## Correo y operación

La [guía de correo](docs/EMAILS.md) distingue los mensajes de la aplicación de los de Supabase Auth. El entorno de demostración limita la bienvenida y el enlace de eliminación a la casilla del titular. El proveedor registró la entrega de ambos mensajes y se confirmó el enlace dentro de su vigencia de cinco minutos. En el entorno aislado se rechazó el acceso antes de confirmar el alta. Después del cambio de contraseña se pudo ingresar con la nueva y se rechazó la anterior. La demostración no ofrece envío a terceros.

El presupuesto diario por cuenta limita las solicitudes de generación. Los importes efectivos dependen de la facturación del proveedor. El corte automático de consumo global queda por implementar y comprobar. Si el servicio de generación falla, la aplicación informa el error. Las transcripciones de práctica se usan solo en el ejemplo preparado.

El autor empleó asistencia generativa en el código, los ejemplos ficticios, las pruebas, las ilustraciones y la preparación de los textos. Los resultados de software acreditan las operaciones ensayadas. La interpretación de las experiencias y el efecto sobre el autoconocimiento requieren una evaluación diferente.
