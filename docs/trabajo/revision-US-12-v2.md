# Revisión US-12 · vuelta 2 (corrección del estado de `Tarea`)

**VEREDICTO: APROBADO**

Historia: US-12 · change `2026-12-03-us-12-generar-tareas-reposicion` (archivado) · rama `us-12-generar-tareas-reposicion` · vuelta 2 (commit `56bfa70`)
Revisor: `revisor-independiente` (guardado por el orquestador; el revisor no tiene Write).
Revisión anterior: `docs/trabajo/revision-US-12-v1.md` (APROBADO, no detectó que el estado de la tarea era `EN_CURSO` y no `ASIGNADA`).

## Previos
Árbol limpio, rama correcta. La Puerta 2 de US-12 consta en `decisiones.md`.

## Tests y build
- `apps/api`: `npx tsc --noEmit` sin errores. `npx vitest run`: 57 ficheros, 630 pasan / 0 fallan. `rebalanceo*`: 14 pasan / 0 fallan.
- `npm run build` y `npm test` de la raíz: no verificado para `apps/web`: no tiene dependencias instaladas (falta `@testing-library/react`) y no se ejecutó `npm install`. Es un problema de entorno, no del commit, que solo toca `apps/api`.

## Comprobaciones pedidas
- CHECK y tipo usan `ASIGNADA` (`apps/api/src/db/schema.ts:86`, `apps/api/src/repositorio.ts:766`). No queda `EN_CURSO` como estado de tarea; los restantes son de préstamo, salvo el comentario y la condición de migración de `schema.ts:5-10` y los 2 tests nuevos.
- Migración: solo hace `DROP TABLE tarea` si el SQL de `tarea` en `sqlite_master` contiene `EN_CURSO` y la recrea con el CHECK nuevo. No toca otras tablas ni sus datos, es idempotente y respeta las claves foráneas (`tarea` es tabla hija y nada la referencia). La premisa del comentario («solo `PENDIENTE`, regenerables») es coherente con el código previo.
- Tests nuevos (`rebalanceo.api.test.ts:92` y `:107`) significativos: aceptan `ASIGNADA` con `asignada_a = 'u4'`, rechazan `EN_CURSO` con error `CHECK`, y comprueban la migración de una tabla antigua y su idempotencia. No cubren una tabla antigua con filas existentes (limitación menor).
- `[US-12] CA1` a `CA6` siguen cubiertos y en verde; el commit solo añade líneas de test.
- Esquema y tipos de `tarea` frente al diccionario de CR2: sin otras discrepancias (`tipo`, `prioridad`, nulabilidad de `estacionId`, `vehiculoId`, `cantidad`, `asignadaA`, `hechaEn`; `creadaEn` obligatorio).

## Hallazgos
- Ningún BLOQUEANTE ni MAYOR.
- **M1 · MENOR** · `schema.ts:10`: el `DROP` descarta también las tareas `CANCELADA` o `PENDIENTE` de bases locales antiguas. Aceptable porque son regenerables.

## Integridad
El commit solo toca `schema.ts`, `repositorio.ts` y un test. Sin cambios en dependencias, `.claude`, `.github`, `docs/epicas` ni en las specs vivas (solo aparece el alta de `openspec/specs/tareas/spec.md` del archivado de la historia). Mensaje del commit con prefijo `[US-12]`.

## Seguridad
Entrada, SQL (el `DROP` es estático; los tests usan consultas parametrizadas), autorización por rol, web, secretos, `eval`, mensajes de error y dependencias: sin cambios o sin hallazgos. OK.

## Spec desviada
Ninguna: spec y código coinciden ahora con CR2 (`ASIGNADA`).
