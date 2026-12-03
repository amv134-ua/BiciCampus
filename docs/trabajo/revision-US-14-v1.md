# Revisión US-14 · vuelta 1

**VEREDICTO: APROBADO**

Historia: US-14 · change `us-14-ejecutar-rebalanceo` · rama `us-14-ejecutar-rebalanceo` · vuelta 1
Revisor: `revisor-independiente` (guardado por el orquestador; el revisor no tiene Write).

## Previos
La Puerta 2 consta para este change en `decisiones.md`. Rama correcta y árbol limpio. Los commits `25a7e48` y `0c176c4` llevan el prefijo `[US-14]`.

## Tests y build
- `npm test` en `apps/api`: 59 ficheros, 645 pasan / 0 fallan.
- `npm run build` en `apps/api` (`tsc --noEmit`): OK.
- `npm test` y `npm run build` desde la raíz fallan solo en `apps/web`: faltan `@testing-library/react` y `@testing-library/jest-dom` (no se ha ejecutado `npm install`). Problema de entorno, no del código; no hay cambios en `apps/web`. Debe confirmarlo el CI. La casilla 3.1 de `tasks.md` sigue sin marcar.

## Cobertura de criterios
(todos en `apps/api/test/rebalanceo.horario.api.test.ts` salvo que se indique)
| Escenario | Test | Estado |
|---|---|---|
| CA1 | `[US-14] CA1` (dos ejecuciones: una sola `REPONER` de ST-07 y `PENDIENTE`), también en `idempotencia.domain.test.ts` | OK |
| CA2 | `[US-14] CA2` (`ASIGNADA` no duplica, 0 creadas) y test de dominio | OK |
| CA3 | `[US-14] CA3` (23:00, 200 con 0/0, sin tareas) | OK |
| CA4 | `[US-14] CA4` (06:59, 200 con 0/0, sin tareas) | OK |
| CA5 | `[US-14] CA5` (ST-09 sin tareas) | OK |
| CA6 | `[US-14] CA6` (07:00 crea `REPONER` `PENDIENTE` en ST-07) | OK |
| CA7 | `[US-14] CA7` (22:00, 200 con 0/0, sin tareas) | OK |
| CA8 (mismo caso que `[US-12] CA5`) | `[US-14] CA8` (u1 a las 23:00 recibe 422 `ROL_NO_AUTORIZADO`, sin tareas) | OK; los tests de `[US-12] CA5` y `CA6` siguen en verde |
| CA9 | `[US-14] CA9` (u5 recibe 200 con 1/0; desviación aceptada en la Puerta 2) | OK |
| CA10 | `[US-14] CA10` (`HECHA` no bloquea; quedan `HECHA` y `PENDIENTE`) y test de dominio | OK |

Sin `.skip`, `.only` ni `.todo`. No se han tocado tests de US-12.

## Comprobaciones pedidas
- **Rol antes que horario:** `apps/api/src/app.ts:148-154` comprueba el rol y solo después llama a `ejecutarRebalanceo`. CA8 lo demuestra a las 23:00.
- **Fuera de horario no lee ni escribe:** `repositorio.ts:785` devuelve 0/0 antes de abrir la transacción y antes de `listarTareas`.
- **Límites:** `domain/horario.ts` usa `Europe/Madrid` con `[7, 22)`. Los tests a las 07:00, 06:59 y 22:00 pasan (horas UTC+1).
- **`hayTareaAbierta`** (`rebalanceo.ts:25-45`): bloquea solo `PENDIENTE` y `ASIGNADA` y es pura. Un test cubre `HECHA` y `CANCELADA`, otro tipo, otra estación y la búsqueda por vehículo.
- **Una misma ejecución no duplica:** cada tarea creada se añade a `abiertas` (`repositorio.ts:806-817`).
- **Estaciones inactivas:** siguen sin evaluarse (`estacionesActivas`).

## Hallazgos
- BLOQUEANTE: ninguno. MAYOR: ninguno.
- **M1 · MENOR:** el test CA1 de la API no comprueba la respuesta de la primera ejecución; basta porque verifica que queda una sola tarea y que la segunda devuelve 0/0.
- **M2 · MENOR:** `TareaAbierta` y `abiertas.push` duplican campos de `TareaGuardada`. No incumple ninguna norma.

## Integridad
Solo se tocan `domain/rebalanceo.ts`, `repositorio.ts`, dos tests y las casillas 1.1 y 2.1 de `tasks.md`. Sin cambios en specs, proposal, design, `package*.json`, settings, hooks, workflows, épicas ni semilla. Las casillas marcadas corresponden a trabajo real. Sin funcionalidad extra. `new Date()` no aparece en las reglas.

## Seguridad
Entrada (el endpoint no recibe cuerpo, query ni parámetros), SQL (`INSERT` con `prepare` y parámetros), autorización por rol (solo `OPERARIO` y `GESTOR`; sin cabecera o usuario desconocido, 422 `ROL_NO_AUTORIZADO`), web, secretos, `eval`, mensajes de error y dependencias: sin hallazgos. `npm audit` no procede (`package-lock.json` sin cambios). Web local: no verificada (faltan dependencias; lo confirmará el CI).

## Spec desviada
Ninguna. La desviación de CA9 (1 hoy, 3 con US-15) está aceptada en la Puerta 2 y la spec la declara.

## Para la PR
Anotar que la web no se comprobó en local y que lo confirmará el CI. La PR #88 de US-12 debe fusionarse antes.
