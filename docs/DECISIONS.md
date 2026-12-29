# Umbra — Architecture Decision Records (ADRs)

This file is the source of truth for major architectural decisions. Each ADR
is immutable once written: if a decision evolves materially, append a new ADR
that builds on it and reference the prior record explicitly.

Format: `ADR-NNN — Title` · `Status` · `Context` · `Decision` · `Consequences`.

> Numbering note: the sequence has gaps. Numbers reflect chronological order
> of authoring; missing identifiers were never published. Cross-references in
> the rest of the documentation always cite the ADR by number, so the gaps
> are intentional and stable.

---

## ADR-001 — Edge runtime for Claude-calling API routes
**Status**: Accepted (2026-04-12)
**Context**: Claude API calls can take 3-20s (analyze 4s, narrative 15s stream,
chat 3s first-byte). Node.js runtime on Vercel has a 10s timeout on free tier;
Edge runtime has up to 60s and costs less per invocation.
**Decision**: All routes under `/api/analyze*`, `/api/narrative`, `/api/chat`,
`/api/plan` use Edge runtime. Account management routes (`/api/account/*`) use
Node runtime for Supabase service-role operations that need Node APIs.
**Consequences**: Edge routes cannot use Node built-ins (`fs`, `child_process`)
or libraries that depend on them. html2pdf.js stays client-side (ADR-006).

## ADR-002 — Jung cognitive functions used DIRECTLY, not via MBTI
**Status**: Accepted (2026-04-12)
**Context**: MBTI is widely criticized as pseudoscience (Stein & Swan 2019,
Pittenger 2005). Jung's original cognitive function theory from *Tipos
Psicológicos* (1921) is theoretically coherent and remains in the public
domain.
**Decision**: `lib/knowledge/jung-functions.ts` cites Jung (1921) directly.
No MBTI terminology in code, prompts, or UI. The 8 functions (Se, Si, Ne, Ni,
Te, Ti, Fe, Fi) are primary. The Jung layer is interpretive, not measured by
the analytical module (see ADR-026 + ADR-027).
**Consequences**: We lose the recognizability of "INFJ / INTP" labels but gain
academic defensibility. The thesis cites Jung (1921) as source for the
narrative reading layer.

## ADR-003 — Supabase + RLS instead of NextAuth
**Status**: Accepted (2026-04-12)
**Context**: Need auth + database + row-level access control. NextAuth gives us
sessions but pushes access control into TypeScript. Supabase gives us all three
in one system with Row Level Security doing access control at the DB layer.
**Decision**: Supabase Auth for signup/login, Supabase PostgreSQL for data,
RLS policies on every table enforcing `auth.uid() = user_id` (or service-role-
only for `crisis_events`, `research_dataset`, `delete_confirmations`).
**Consequences**: Vendor lock-in to Supabase. No trivial path to self-hosting.
Gain: consistent auth model from DB to API to client, no drift.

## ADR-004 — `@supabase/ssr` over deprecated `@supabase/auth-helpers-nextjs`
**Status**: Accepted (2026-04-12)
**Context**: `@supabase/auth-helpers-nextjs` was deprecated by Supabase in
favor of `@supabase/ssr`. Phase 1 scaffolding used the deprecated package
because the master doc predated the deprecation.
**Decision**: Phase 1.5 migrates all files reading cookies to `@supabase/ssr`:
`lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/supabase/middleware.ts`,
`middleware.ts`, and any API route that trusts the session.
**Consequences**: Some debugging of RLS edge cases during migration.
Future-proof against further auth-helpers abandonment.

## ADR-005 — Claude model ID as environment variable, pinned SKU
**Status**: Accepted (2026-04-12)
**Context**: Master doc hardcoded `CLAUDE_MODEL = 'claude-sonnet-4-20250514'`.
Hardcoding a model creates a code change every time a new model lands, and
aliases can silently shift behind a fixed name.
**Decision**: `lib/claude/client.ts` reads `process.env.ANTHROPIC_MODEL_ID`
with a default of `claude-sonnet-4-6`. The thesis methods section cites the
exact SKU resolved at runtime so any reproduction step is unambiguous.
**Consequences**: Model can be swapped via env var without a code deploy.
The narrative layer is the only consumer of this variable; the analytical
module owns its own model artifacts (ADR-026).

## ADR-006 — `html2pdf.js` client-side only, PDF export is a client component
**Status**: Accepted (2026-04-12)
**Context**: Master doc specified `app/api/export/route.ts` (Edge runtime) to
generate PDFs via html2pdf.js. But html2pdf.js runs on html2canvas, which is
browser-only — it cannot execute in Edge runtime.
**Decision**: PDF export is implemented as `app/export/page.tsx` (client
component). `html2pdf.js` is imported via `next/dynamic({ ssr: false })`.
No API route is involved; data is loaded directly from Supabase via the
client. A dedicated `app/export/print.css` overrides the cosmic design with
a flat print-safe palette (no backdrop-filter, no gradients, page-break-inside
avoidance).
**Consequences**: Simpler architecture (one less route). PDF only works when
the user's browser is online. Print stylesheet is additional maintenance surface.

## ADR-007 — Archetypes sourced from Pearson applied system
**Status**: Accepted (2026-04-12)
**Context**: Jung's structural archetypes (Anima, Animus, Shadow, Self) are
intra-psychic and don't map cleanly to behavioral profiles. Pearson's "applied
archetypes" (Hero, Sage, Explorer, Creator, Caregiver, Rebel) are behavioral
and map cleanly to the Big Five.
**Decision**: `lib/knowledge/archetypes.ts` uses Pearson's 6-archetype system
(Pearson, *Awakening the Heroes Within*, 1991). The 6 archetypes are frozen
and match `types/index.ts` enum. Like Jung functions, archetypes are an
interpretive narrative reading, not a measured dimension of the analytical
module (ADR-026).
**Consequences**: Assignment criteria are heuristic (Big Five + Jung function
patterns → archetype). Prompts, narrative, SVG avatars all depend on this
choice; changing archetypes later is expensive.

## ADR-008 — `crisis_events` observability: salted hashes, 30-day rotation
**Status**: Accepted (2026-04-12)
**Context**: The chat safety system (regex + classifier) will have false
positives and false negatives. To debug the safety system you need visibility
into what triggered it — but storing raw message bodies of crisis events
creates a privacy risk worse than the one we're mitigating.
**Decision**: `crisis_events` stores `user_hash = HMAC(user_id, CRISIS_PEPPER)`,
`message_hash = HMAC(message, CRISIS_PEPPER)`, regex hits, classifier JSON,
severity, timestamp. No raw text. 30-day rotation via nightly cron. Disclosed
in consent text verbatim.
**Consequences**: Can debug patterns (which regex fires most, classifier
confidence distribution) but cannot retrieve original text for review. If a
user disputes a crisis classification, we can only show them regex hit terms
and classifier severity, not their original message.

## ADR-009 — Test runner is vitest, not jest
**Status**: Accepted (2026-04-12)
**Context**: Project needs a test runner for unit and integration tests. Jest
is mature but slow to start and has complex ESM handling. Vitest is
Vite-native, fast ESM, built-in coverage.
**Decision**: `vitest` + `@vitest/ui`. Test files colocated with source
(`*.test.ts` next to `*.ts`) for unit tests. Run via `pnpm test`.
**Consequences**: Faster CI. Simpler config. Any library that requires jest
specifically won't work. No such library in our stack.

## ADR-010 — i18n strategy is repo-local dictionaries
**Status**: Accepted (2026-04-12)
**Context**: Master doc mentions latinoamericano Spanish. For the TFG we ship only
ES-AR, but retrofit i18n later is painful (all strings inline to dictionary).
The first design considered `next-intl`, but the prototype does not need
locale routing or middleware yet.
**Decision**: Use repo-local dictionaries in `messages/es-AR.json` and
`messages/en.json`, accessed through `lib/i18n/dict.ts`. Locale `es-AR`
is primary; English remains a future stub. `next-intl` is not a runtime
dependency until route-level i18n is actually needed.
**Consequences**: Lower dependency surface and simpler App Router setup.
If multi-locale routing is added later, `next-intl` can be introduced
behind the same dictionary keys.

## ADR-013 — `research_dataset` is pseudonymization, not anonymization
**Status**: Accepted (2026-04-12)
**Context**: Consent forms often promise "anonymization," which implies
irreversibility. In practice, any scheme that lets us delete a specific
user's research rows on request (legal requirement under Ley 25.326 if the
consent is revocable) is by definition reversible by whoever holds the
linking key. We cannot promise both irreversibility AND right-to-delete.
**Decision**: `research_dataset.user_hash = HMAC(user_id, RESEARCH_PEPPER)`.
This is pseudonymization — the server with pepper access can re-link.
Consent text discloses this honestly. Research rows ARE included in
`/api/account/export` when `research_opt_in=true` (same code path that
enables delete-with-purge). Legal basis under Ley 25.326 is explicit
informed consent + data minimization + access control.
**Consequences**: Consent text is longer and less marketable. Legally honest
and ethically defensible.

## ADR-015 — Big Five content from IPIP-NEO (public domain), not NEO-PI-R
**Status**: Accepted (2026-04-12)
**Context**: The NEO-PI-R manual (Costa & McCrae 1992) is proprietary; PAR
Inc. licenses its use for commercial and some academic purposes. IPIP-NEO
(International Personality Item Pool, Goldberg 1999) is public domain, maps
to the same 5-factor structure, and its item content + scoring rationale can
be freely bundled with the repo and thesis.
**Decision**: `lib/knowledge/big-five.ts` cites IPIP-NEO, not NEO-PI-R. The
thesis methods section names IPIP-NEO as the Big Five instrument. Facet
names follow IPIP conventions where they differ from NEO-PI-R.
**Consequences**: Slight loss of brand recognition (NEO-PI-R is more famous
in psychology circles) but legal clarity. Academic defensibility is
actually stronger — IPIP is used in hundreds of peer-reviewed studies.

## ADR-016 — Global daily budget check via cached SQL sum (Edge-safe)
**Status**: Accepted (2026-04-12)
**Context**: Edge/serverless runtimes have no singleton startup — functions
are spawned on-demand. "Check GLOBAL_DAILY_BUDGET_USD at app startup" as
originally written is impossible in this architecture.
**Decision**: A cached SQL view `daily_cost_summary` computes `SUM(cost_usd_cents)
WHERE day = CURRENT_DATE` on-demand. Wrap in `unstable_cache` from Next.js
with `revalidate: 300` (5 min TTL). Every Edge route reads this before each
Claude call. If over budget, return 503 with maintenance message.
**Consequences**: 5-min TTL means worst-case overshoot is 5min × per-second
burn rate, which for a TFG with 1-10 concurrent users is cents. Acceptable.
Tighter cap requires a more sophisticated mechanism (e.g., Redis pub/sub).

## ADR-018 — Citation comment format for `lib/knowledge/` items
**Status**: Accepted (2026-04-12)
**Context**: KB content is "paraphrased-with-citation" as policy
but never had a defined comment format. Without enforcement, citations drift
into inconsistent styles and the thesis methods section becomes impossible to
audit.
**Decision**: Every item in `lib/knowledge/*.ts` arrays MUST have a JSDoc
comment block immediately above it with exactly these tags:
```ts
/**
 * @source Goldberg (1999) IPIP-NEO
 * @reference https://ipip.ori.org/newNEOFacetsKey.htm
 * @page_or_section "Openness — Imagination facet"
 * @verbatim false
 */
```
`@source` is the citation. `@reference` is a URL or DOI. `@page_or_section`
pinpoints the text. `@verbatim` is `true` if the text is a direct quote,
`false` if paraphrased. A CI test (`lib/knowledge/citation-check.test.ts`)
parses all KB files and fails if any item is missing the block.
**Consequences**: Strict enforcement. Adding a KB item requires citation
discipline. Thesis methods section becomes trivially auditable — grep for
`@verbatim false` to find all paraphrased content.

## ADR-019 — `analysis_raw` JSONB retention policy (30 days)
**Status**: Accepted (2026-04-12)
**Context**: `psychological_profiles.analysis_raw` stores the full Claude
response JSON (~5-10KB per row) for debugging. On Supabase free tier (500MB
total), this fills up at ~50k profiles. For a TFG this is fine but creates a
cliff post-launch.
**Decision**: A nightly Supabase cron job purges `analysis_raw` for rows
older than 30 days: `UPDATE psychological_profiles SET analysis_raw = NULL
WHERE created_at < NOW() - INTERVAL '30 days' AND analysis_raw IS NOT NULL`.
The profile itself (Big Five + Jung + archetype) remains — only the raw
debug payload is dropped.
**Consequences**: Can debug recent analysis issues (last 30 days) in detail,
older analyses only have the structured result. Trade-off: debug depth vs
storage cost.
**Implementación**: la migración `006_enable_pg_cron_purges.sql` agenda
los tres jobs (`purge-crisis-events`, `purge-analysis-raw`,
`purge-expired-delete-tokens`) vía `pg_cron`. Idempotente. Requiere
plan Supabase con `pg_cron` habilitado.

## ADR-021 — Pepper versioning for rotation safety
**Status**: Accepted (2026-04-12)
**Context**: HMAC peppers need to be rotatable on compromise. Without
versioning, rotating a pepper invalidates all existing hashes — crisis_events
become un-linkable, research_dataset can't be re-associated for export, etc.
**Decision**: Every table using HMAC gets a `pepper_version SMALLINT NOT NULL
DEFAULT 1` column. A `lib/security/peppers.ts` module maps version → env var:
```ts
export const PEPPERS = {
  crisis:       { 1: process.env.CRISIS_PEPPER_V1 },
  research:     { 1: process.env.RESEARCH_PEPPER_V1 },
  consent_ip:   { 1: process.env.CONSENT_IP_PEPPER_V1 },
  delete_token: { 1: process.env.DELETE_TOKEN_PEPPER_V1 },
};
export const CURRENT_PEPPER_VERSION = 1;
```
Rotation: add `CRISIS_PEPPER_V2` env var, increment `CURRENT_PEPPER_VERSION`
for new writes. Old rows still readable via their stored `pepper_version`.
**Consequences**: Migration-free rotation. Slightly more complex lookup code.
Future-proof against security incidents.

## ADR-022 — Rate limit: estimate-then-reconcile with finally-block cleanup
**Status**: Accepted (2026-04-12)
**Context**: The original spec charged tokens BEFORE the Claude call based on
estimates, then "reconciled on success." But if Claude times out at 10s, the
reconcile never runs and the user's cupo is permanently debited for tokens
that were never generated. A user with network issues agota su cupo diario
sin recibir respuestas.
**Decision**: The reconcile call runs in a `finally` block in the Edge route,
so it executes on success, error, AND timeout. On error, it passes
`actual_input = estimatedInput` (we did send the request) and
`actual_output = 0` (or the partial streaming tokens received). The
reconcile function subtracts the delta from rate_limits so the user is only
charged for actual consumption.
**Consequences**: Users never lose cupo to failed calls. Slightly more complex
error handling per route. The `reconcile_rate_limit` SQL function is in
Migration 002 alongside `charge_rate_limit`.

## ADR-024 — Consent text hash + locale en consent_records
**Status**: Accepted (2026-04-14)
**Context**: `supabase/migrations/002_core_tables.sql` crea la tabla
`consent_records` con `consent_version TEXT`, `accepted_at`, `ip_hash +
pepper_version`, y `user_agent`, pero **no almacena un hash verificable del
texto consentido verbatim ni el locale**. Para datos psicológicos sensibles
bajo Ley 25.326 (datos sensibles — art. 2 y art. 7), la autoridad de
aplicación (AAIP) exige que el consentimiento sea "preciso e informado", lo
cual requiere poder demostrar qué texto específico vio el usuario al
aceptar. El campo `consent_version TEXT` no es suficiente: si mañana se
corrige una tipografía manteniendo la versión, no hay forma de auditar qué
vio históricamente el usuario X. Adicionalmente, el `consent_records` schema
no captura `locale`, lo cual en un contexto multi-idioma futuro (ADR-010)
puede hacer imposible distinguir a un usuario
que consintió en español vs inglés.
**Decision**: Se agregan dos columnas a `consent_records` vía migration 004:
```sql
ALTER TABLE public.consent_records
  ADD COLUMN consent_text_hash TEXT NOT NULL DEFAULT '',
  ADD COLUMN locale TEXT NOT NULL DEFAULT 'es-AR';
```
`consent_text_hash` es SHA-256 del texto de consentimiento verbatim tal como
fue renderizado al usuario (computado client-side o server-side
deterministicamente). `locale` es BCP-47 (`es-AR`, `en`, etc.).
[app/api/consent/route.ts](../app/api/consent/route.ts) se actualiza para
aceptar ambos campos en el `ConsentSchema` Zod y persistirlos. El texto
verbatim de cada versión se mantiene en archivos versionados bajo
`content/consent/<version>-<locale>.md` para poder verificar hashes a
posteriori. El test `consent-text-integrity.test.ts` valida que el hash
computado sobre el archivo coincide con el que el cliente envía.
**Consequences**:
- **Ganancia**: auditabilidad completa del consentimiento bajo Ley 25.326;
  capacidad de probar ante la AAIP o ante el usuario mismo qué texto
  consintió; preparación para multi-idioma futuro.
- **Costo**: una migration adicional + actualización de copy en consent
  flow + mantenimiento de archivos verbatim en repo (`content/consent/`).
- **Migración de datos existentes**: los registros anteriores a la
  migration quedan con `consent_text_hash=''` y `locale='es-AR'` (defaults).
- **Linked to**: ADR-021 (pepper versioning — mismo patrón de immutable
  audit trail).

## ADR-026 — Módulo analítico propio (DistilBERT congelado + Ridge multi-output)
**Status**: Accepted (2026-04-14)
**Context**: La capa cuantitativa del perfil necesita inferir las cinco
dimensiones del modelo Big Five sobre texto introspectivo de manera
trazable, reproducible y sin depender de un proveedor externo en cada
inferencia. Las opciones consideradas fueron: (a) usar el LLM externo para
también inferir Big Five; (b) construir un módulo analítico propio basado
en embeddings preentrenados + un regresor clásico. La opción (a) hereda la
opacidad del proveedor y exige métricas reproducibles que dependen de su
catálogo. La opción (b) ofrece un instrumento auditable, con artefactos
serializables y métricas calculables por dimensión.
**Decision**: Se construye un módulo analítico propio en `ml/` con dos
etapas: (1) DistilBERT base multilingual cased (Sanh et al. 2019) usado en
modo *frozen embeddings* — sin fine-tuning, siguiendo la línea de Howard y
Ruder (2018) y Peters et al. (2019) — para extraer un vector de 768
dimensiones por texto; (2) cinco regresores Ridge (Hoerl & Kennard 1970)
multi-output, uno por dimensión Big Five, entrenados con scikit-learn
(Pedregosa et al. 2011) sobre la unión de los corpus Essays (Pennebaker &
King 1999) y el corpus latinoamericano propio. El módulo se sirve como API
HTTP via FastAPI; el frontend Next.js consume el endpoint via
`lib/ml-client.ts`. Versionado de datos via DVC, tracking de experimentos
via MLflow (Zaharia et al. 2018), CI con GitHub Actions verifica métricas
mínimas. La capa narrativa (Jung + arquetipo + retrato + plan + chat)
queda separada y delegada al proveedor externo de IA generativa.
**Consequences**:
- **Ganancia**: instrumento auditable, métricas (MSE, R², r) calculables y
  reportables por dimensión, artefactos serializables (joblib), pipeline
  reproducible (`make all` o `dvc repro`), independencia operativa de la
  API externa para el componente cuantitativo.
- **Costo**: complejidad operacional adicional (módulo Python separado,
  servir FastAPI, DVC remote). El módulo no corre en Vercel.
- **Riesgo**: heterogeneidad EN vs ES-AR de los datasets; mitigación con
  reporte por dimensión y umbrales (ADR-027).
- **Linked to**: ADR-027 (reporte por dimensión + per_dimension_status),
  ADR-028 (corpus latinoamericano), ADR-002 (Jung directo, lectura
  interpretativa).
- **Implementación operativa**: `lib/ml-client.ts` consume `POST /infer`
  del FastAPI; `app/api/analyze/route.ts` orquesta Pass 1 (módulo ML) +
  Pass 1.5 (`lib/prompts/interpret-narrative.ts`). Errores `503` del
  módulo se propagan como `MlUnavailableError` (NO degrada a Claude
  para Big Five). Variable de entorno: `ML_API_URL`.

## ADR-027 — Reporte por dimensión Big Five con umbrales R²>0.20, r>0.30
**Status**: Accepted (2026-04-14)
**Context**: El módulo analítico (ADR-026) entrena cinco regresores
independientes; nada garantiza que las cinco dimensiones alcancen el mismo
nivel de calidad de inferencia. La literatura de inferencia de personalidad
por texto reporta consistentemente que ciertas dimensiones (típicamente
extraversión y apertura) son más predecibles desde estilo lingüístico que
otras (amabilidad, neuroticismo). Reportar un único score global oculta esa
heterogeneidad y daría al usuario y al tribunal una falsa sensación de
uniformidad psicométrica.
**Decision**: Las métricas (MSE, R² de Pearson, r de Pearson) se calculan
y reportan **por dimensión Big Five**. Se adoptan dos umbrales mínimos
conservadores: **R² > 0.20** y **r > 0.30**, valores típicos de la
literatura para inferencia de rasgos a partir de texto libre. Las
dimensiones que **no** alcancen ambos umbrales en el split de test se
reportan honestamente como "no incluidas en el componente cuantitativo del
perfil"; en el contrato del módulo eso se traduce como
`per_dimension_status: "low_confidence"`. Las que pasan se marcan como
`"ok"`. La capa narrativa recibe ambas señales y, ante una dimensión
`low_confidence`, modera explícitamente su lectura interpretativa.
**Consequences**:
- **Ganancia**: honestidad psicométrica; el usuario ve qué dimensiones son
  fiables y cuáles no; el tribunal puede auditar dimensión por dimensión.
- **Costo**: el reporte público es más complejo que un single score.
- **Linked to**: ADR-026 (módulo analítico propio), ADR-002 (Jung directo,
  lectura interpretativa que se modera ante `low_confidence`),
  `lib/prompts/interpret-narrative.ts` (consume `per_dimension_status`).

## ADR-028 — Corpus latinoamericano construido con asistencia IA generativa + rúbrica manual
**Status**: Accepted (2026-04-14)
**Context**: El corpus Essays (Pennebaker & King 1999) está en inglés y
representa estudiantes universitarios estadounidenses; usarlo solo
introduciría un sesgo cultural/lingüístico inaceptable para una plataforma
que se presenta en español latinoamericano con voseo argentino. El proyecto
necesita un corpus complementario en español latinoamericano. Las opciones
fueron: (a) recolectar textos reales con consentimiento (timeline largo,
requiere ética formal); (b) usar un corpus académico latinoamericano
existente (no se identificó uno con etiquetas Big Five en la cantidad
necesaria); (c) construir el corpus con asistencia de IA generativa
guiada por un prompt explícito y validado manualmente con rúbrica.
**Decision**: Se construye un corpus latinoamericano propio inicial con
20 casos en `ml/data/latinoamericano/`, como validación cualitativa y
smoke test de transferencia local. Cada caso se redacta en voseo
argentino, dirigido por un prompt que especifica una dimensión Big Five
target con dirección alta o baja, y se valida manualmente contra una
rúbrica documentada en `ml/data/latinoamericano/rubrica_validacion.md`. La
rúbrica cubre: claridad de marcadores lingüísticos asociados a la
dimensión target (Pennebaker & King 1999), naturalidad del voseo, ausencia
de jerga clínica, longitud apropiada y diversidad temática. El versionado
del corpus es responsabilidad de DVC (ADR-026).
**Consequences**:
- **Ganancia**: corpus en idioma de uso real del producto, disponible en
  el repositorio y auditable.
- **Limitación**: n=20 no alcanza para sostener validez estadística
  fuerte; por eso `per_dimension_status` excluye dimensiones bajo umbral
  y `ml/DATASET_EXPANSION.md` fija una meta mínima de 300 casos es-AR
  para TP2-TP4.
  el timeline del TFG, controlable de punta a punta.
- **Riesgo declarado**: sesgo del modelo generador (los textos pueden
  reflejar el sesgo estilístico del LLM más que la diversidad real de la
  población). **Mitigación**: rúbrica documentada y aplicada
  manualmente; validación cruzada con muestras ciegas de textos humanos
  como trabajo posterior recomendado.
- **Reproducibilidad**: el prompt usado y la rúbrica se versionan con el
  corpus para que cualquier auditor pueda evaluar la construcción.
- **Linked to**: ADR-026 (módulo analítico), ADR-027 (umbrales por
  dimensión sobre el split test del corpus), Pennebaker & King (1999)
  como anclaje de "linguistic styles + personality" para justificar el
  enfoque text → Big Five.

## ADR-029 — Qué usa el asistente es una decisión visible en cada mensaje
**Status**: Accepted (2026-12-23). Propuesta el 2026-12-22 en la rama `umbra-despues-de-la-defensa`; el autor decidió publicarla antes de la defensa. La versión que acompañó la entrega de la tesis es el commit `8b02d22`.
**Context**: El control «con o sin tu historia» existía, pero estaba dentro de un diálogo. Las actividades no decían de qué respuestas salían y Hoy abría con un chat vacío. Las pruebas de la tesis no midieron una ventaja de usar el perfil (p. 67), así que la aplicación no puede dar por hecho que conviene usarlo.
**Decision**:
- El chat muestra las dos opciones junto al mensaje. Debajo de cada respuesta se lee qué usó: «De dónde salió:» con los temas de la entrevista y su ícono («Identidad», «Cambios»), o «Usó solo tu mensaje». Las entrevistas anteriores, sin temas, conservan «Respuesta N». Se puede pedir la misma pregunta de la otra manera y leer las dos juntas.
- `DevelopmentArea.sources` guarda los identificadores de las respuestas que motivaron cada tema. El prompt v7 los pide y `verifiedSources` descarta los que no existen en el contexto de esa persona. No hace falta migrar la base: es un campo opcional dentro del plan.
- Hoy empieza por la actividad elegida y ofrece tres salidas. Solo «Ayudame a empezar» envía un mensaje, después de que la persona lo toca.
- El cupo diario se avisa cuando quedan pocos mensajes y dice a qué hora se renueva.
**Consequences**:
- Los planes creados antes de este cambio no tienen etiquetas. La pantalla no muestra nada en su lugar.
- Comparar dos respuestas consume dos mensajes del cupo. La pantalla lo avisa.
- Que un identificador exista prueba que la respuesta existe, no que la actividad se deduzca bien de ella.
- No cambian el control de crisis, el consentimiento, las políticas de la base ni los modos Espejo, Guía y Reto.

## ADR-030 — Ilustración 3D propia y sin movimiento continuo
**Status**: Accepted (2026-12-23), junto con ADR-029.
**Context**: Los grabados mezclaban paisajes, animales y agua sin relación con cada pantalla, y el movimiento continuo obligaba a mantener un botón de pausa, un video y dos lienzos.
**Decision**: Un conjunto único de 92 imágenes modeladas para el proyecto: 42 figuras en dos capas (la figura y su sombra) y ocho animales para el avatar. Una escena por idea y un ícono fijo por concepto. La sombra va aparte para poder prenderla, apagarla o desenfocarla. Se retiran el video, los lienzos, las estrellas y el botón de pausa. Todas las direcciones pasan por `lib/artwork.ts`, que los exportadores sin conexión reemplazan por imágenes incrustadas.
**Consequences**:
- Menos código y ninguna animación infinita. Se respeta la preferencia de movimiento reducido.
- `public/sierras` y `public/retrato` ya no se usan en la aplicación. Se conservan en esta rama hasta que el autor confirme el cambio.

## ADR-031 — Un nombre por concepto y fallas que se entienden
**Status**: Accepted (2026-12-23), junto con ADR-029.
**Context**: Los cinco aspectos, el modelo propio y la propuesta de la entrevista tenían dos o tres nombres según la pantalla. El registro y la eliminación de cuenta mostraban códigos o mensajes en inglés, y una falla de red en el ingreso se leía como contraseña equivocada. El diccionario conservaba 175 textos que ninguna pantalla usaba, algunos con datos que ya no eran ciertos.
**Decision**:
- `lib/dimensions/labels.ts` es la única fuente de los cinco nombres. El modelo se llama «modelo experimental», como en la tesis.
- `lib/auth/auth-error-key.ts` traduce cada motivo de falla a un texto del diccionario. Ninguna pantalla muestra el mensaje original del proveedor.
- `messages/` guarda solo textos en uso, con las mismas claves en los dos idiomas. Una prueba lo verifica.
- Las pantallas que no pudieron cargar un dato guardado no permiten guardar encima.
**Consequences**:
- El texto legal del consentimiento no cambió, así que su huella sigue siendo la misma.
- Los planes y lecturas ya generados conservan las palabras con que se escribieron.
- `PageSlot` separa el marco de la pantalla que llega después. Sin eso, React 19.2 contaba dos veces una caja al reusar el HTML del servidor (error 418) en cerca de 8 de cada 100 aperturas de Perfil con la máquina exigida. Después del cambio hubo 0 en 640 aperturas. Quedaba una aparición en 1 a 4 de cada 100 recargas de Actividades con datos reales: el marco raíz, `app/layout.tsx`, también recibía la pantalla directo dentro de una caja. Next envía aparte la pantalla de error y, si ese archivo llega un instante después, React vuelve a empezar la caja. Medido con React instrumentado: antes, 2 reinicios de esa caja y 1 error en 66 recargas; después, 0 y 0 en 279. `PageSlot` lleva `'use client'` porque tiene que existir en el navegador. React se recuperaba solo y la persona no veía el cambio.

## ADR-032 — Una regla visual para toda la aplicación: negro lo tuyo, borroso lo supuesto
**Status**: Accepted (2026-12-23), junto con ADR-029.
**Context**: Cambiar las ilustraciones dejaba igual la estructura. Cada pantalla ordenaba la información a su manera, la portada describía el producto en lugar de mostrarlo, y lo que dijo la persona, lo que da una cuenta y lo que supone la IA tenían el mismo aspecto. El problema de la tesis es justamente distinguir esas tres cosas.
**Decision**:
- Negro donde está la historia de la persona o una decisión suya; blanco donde no hay nada suyo o lo propone Umbra. Nítido lo dicho o calculado; borroso lo supuesto. Sin respaldo, sin cifra. La regla vale para la portada, la guía, la entrevista, el cuestionario, las seis secciones de la cuenta y el archivo sin conexión. Siempre hay una palabra al lado: nadie necesita ver el color para entenderla.
- La portada demuestra la idea con un interruptor dentro del titular. Los patrones consultados y lo que se tomó de cada uno están en `docs/patrones-escritorio.md`.
- El movimiento se reduce a tres gestos (prender y apagar, enfocar, conectar). Al llegar al área personal, la luz nace en la escena de la página que llega.
- `BFI2S_DOMAINS` conserva los nombres publicados, que son los que recibe la IA. `readableAnswer` los traduce para la pantalla con `lib/dimensions/labels.ts`. El nombre técnico aparece donde se explica la clave.
- `scripts/offline-page.mjs` arma todos los archivos sin conexión y `scripts/export-app.mjs` reúne la aplicación entera en uno, con los mismos componentes. No hay una segunda versión de las pantallas que mantener.
**Consequences**:
- `PageRoot` envuelve a las páginas que muestran un solo componente de cliente. Sin eso, si el código llegaba tarde, React 19.2 reiniciaba el componente y sus `useId` no coincidían con el HTML del servidor: 2 avisos en 20 cargas. Después, 0 en 80.
- Con movimiento reducido las transiciones se quitan (`none`) en lugar de durar una fracción de milisegundo. Con una duración mínima, un color heredado llegaba de a un nivel por cuadro y el texto quedaba sin contraste (1,02 a 1,1) durante ese lapso.
- La crisis, el consentimiento, los permisos de la base, los modos y los textos legales no cambiaron.
- Quedan 17 módulos que ninguna pantalla importa. Ya estaban así en el original; se conservan para que esta rama se pueda comparar con él.
- Es una hipótesis de diseño. Que la regla se entienda sin explicarla requiere observar a personas usándola.

## ADR-033 — «Por dentro»: quién hace cada trabajo, al lado de la app y sin tocarla
**Status**: Accepted (2026-12-23). No forma parte de la entrega de la tesis: es una ayuda para mostrarla.
**Context**: En la defensa hay que poder ver qué hizo el código, qué trajo la base, qué redactó Claude y qué estimó el modelo propio, mientras ocurre. Una extensión del navegador no sirve: la presentación se hace en una computadora de la universidad, donde no se puede instalar nada. Meter esa explicación en cada pantalla ensuciaría la aplicación para quien la usa.
**Decision**:
- `/por-dentro?ver=/chat` abre la aplicación real en un marco y, al lado, un panel. Son archivos sueltos en `public/por-dentro`, sin dependencias, separados del paquete de la aplicación.
- La página mira qué pedido sale y cómo termina, y la pantalla abierta. No cambia pedidos ni respuestas y no guarda nada. Revisa la respuesta mientras pasa para saber qué se citó, y al panel le llegan solo señales (con o sin historia, resultado, qué respuestas se citaron), nunca un texto. `lib/inside/*.test.ts` lo comprueba.
- El orden de los pasos está escrito a partir de las rutas de `app/api`. El panel mide lo que puede ver: cuándo empieza y termina cada pedido, y los tres momentos que informa el chat. `POST /api/analyze` agrega `Server-Timing` con lo que tardaron el modelo y Claude, sin textos ni resultados.
- `X-Frame-Options` pasa de `DENY` a `SAMEORIGIN` para que la aplicación se pueda mostrar en su propio marco. Otro sitio sigue sin poder enmarcarla.
- El acceso está en la barra de la cuenta, en ventanas de 1024 px o más. Dentro del marco se oculta.
**Consequences**:
- Si cambia el orden de los pasos en una ruta, hay que cambiarlo también en `public/por-dentro/steps.js`. El panel no lo descubre solo.
- El panel explica cómo trabaja el sistema. No prueba que una interpretación sea cierta.
- Si el panel falla o se cierra, la aplicación sigue igual.

## ADR-034 — Si el control de citas rechaza un borrador, se escribe otro antes de mostrar un error
**Status**: Accepted (2026-12-26). Posterior a la entrega de la tesis.
**Context**: Con la historia prendida, el servidor retiene la respuesta de Claude hasta comprobar formato, fuentes y comillas. En unas 20 preguntas reales, 2 no pasaron: la persona veía un aviso y tenía que tocar «Intentar de nuevo». El control hacía lo correcto, pero trasladaba a la persona un error de redacción del modelo.
**Decision**:
- `POST /api/chat` pide un segundo borrador, una sola vez. Lleva las mismas instrucciones más la regla que falló, sin el texto rechazado (`buildRewriteNote`). Pasa por el mismo control, que no cambió. Si tampoco pasa, aparece el aviso de siempre.
- Cada borrador reserva su cupo antes de escribirse y los dos se cobran. Sin cupo para el segundo, no se escribe.
- La pantalla dice «Escribiendo de nuevo» y el panel «Por dentro», que la primera no pasó el control. No se oculta que hubo un rechazo.
- `AttributionError` indica qué regla falló. Es lo único que se anota.
**Consequences**:
- Un mensaje con dos borradores tarda alrededor del doble y usa el doble de cupo.
- Una cita comprobada sigue siendo eso: la respuesta existe en la entrevista. No prueba que la interpretación sea cierta.

## ADR-035 — Que una falla de alrededor no parezca otra cosa ni deje sin aplicación
**Status**: Accepted (2026-12-26). Sale de dos auditorías independientes hechas antes de la defensa. Posterior a la entrega de la tesis.
**Decision**:
- Si el clasificador de riesgo contesta que hay crisis pero gravedad «none», la revisión se considera fallida y el mensaje no sigue. Antes pasaba.
- Si la base no contesta al reservar cupo, el chat responde 503 `storage_unavailable`. Antes decía que se había terminado el cupo. En los dos casos no se llama a Claude.
- El control de consentimiento repite la lectura una vez antes de mandar a la página de aceptación. Si vuelve a fallar, no deja seguir.
- `/por-dentro` abre la aplicación aunque no llegue el archivo que la observa. Con menos de 600 px de alto la dibuja más chica, para que la historia siga al lado del chat.
- Recargar en la pantalla de ingreso conserva la página a la que la persona iba.
- `/defensa` baja los dos videos enteros al abrir y avisa cuando ya no necesita internet. La tecla L comprueba la otra versión antes de cambiar.
**Quedan para después**:
- `lib/supabase/middleware.ts` usa `get/set/remove`: si la sesión ocupa más de una cookie, al renovarla se pierde una parte. Hay que pasar a `getAll/setAll`.
- Dos pestañas con el mismo plan pueden pisarse. El plan se guarda entero.
- El control de citas comprueba que la fuente exista y que lo entrecomillado sea textual, no que una cifra dicha en prosa coincida con el cuestionario.

## ADR-036 — Comparar una pregunta con la historia exige una fuente comprobable

El 29 de diciembre de 2026 se revisó el caso en que una consulta sobre un viaje retomaba detalles de Ana sin mostrar la respuesta que los respaldaba. La regla rige en el ejemplo público y en el chat de cualquier cuenta. Es un cambio posterior a la entrega del escrito.

- Al repetir con historia desde el botón o al volver a enviar la misma pregunta después de activar el interruptor, el servidor conserva el perfil permitido y excluye del pedido de redacción la respuesta anterior. El control de riesgo se mantiene.
- Se comprueba una fuente habilitada y un detalle en el texto. Puede ser una cita breve de la escritura de la persona, una opción elegida, una dimensión del cuestionario o los dos pasajes verificados de una comparación de relatos. Se conserva el control de versión del perfil.
- Si una cita difiere solo en la mayúscula inicial, se recupera la grafía de la fuente citada antes de mostrarla y guardarla. El fragmento final debe existir completo en esa fuente. Un cambio de palabras o una fuente equivocada siguen invalidando el borrador.
- El primer borrador sin respaldo se retiene. Hay como máximo una reescritura, sujeta al cupo vigente. Si tampoco tiene respaldo se muestra un aviso de que no fue posible vincular la respuesta con la historia. El aviso queda fuera de futuros turnos de contexto. Ningún borrador rechazado se guarda como respuesta.
- Las preguntas generales fuera de una comparación pueden seguir sin fuente. En «Solo mi mensaje» se excluyen el perfil y el historial. Verificar una cita permite contrastarla con el original. La pertinencia de la interpretación sigue requiriendo juicio de la persona.

Se cubren el ejemplo de Bariloche, la cuenta autenticada con datos sintéticos, el reenvío manual, la retirada de la entrevista y las fuentes incorrectas. El segundo intento puede aumentar el costo y la demora dentro del límite de dos borradores ya previsto en ADR-034. El cambio se revierte recuperando la versión previa de la aplicación. No hay migración de datos.
