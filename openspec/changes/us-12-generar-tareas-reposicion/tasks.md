# Tasks

## 1. Esquema y dominio (US-12)

- [ ] 1.1 Añadir la tabla `tarea` en `apps/api/src/db/schema.ts` (diccionario de CR2, claves foráneas y `CHECK`s) y verificar con `npx vitest run apps/api/test/seed.test.ts` que la semilla no crea tareas.
- [ ] 1.2 Crear `apps/api/src/domain/rebalanceo.ts` con `reservablesDe`, `evaluarReposicion` (aritmética entera) y `siguienteIdTarea`, y su test `apps/api/test/rebalanceo.domain.test.ts` (`[US-12] CA1` a `CA4` con datos preparados, el umbral exacto del 25 % y el id `TA-0001`); verificar con `npx vitest run apps/api/test/rebalanceo.domain.test.ts`.

## 2. API del proceso (US-12)

- [ ] 2.1 Añadir en `repositorio.ts` `ejecutarRebalanceo(db, ahora)` (una transacción: estaciones activas, vehículos presentes, alta de tareas `REPONER`) y `listarTareas(db)`, y la ruta `POST /api/rebalanceo/ejecutar` en `app.ts` con el rol comprobado antes de evaluar; verificar con `apps/api/test/rebalanceo.api.test.ts` (`[US-12] CA1` a `CA6`; un rechazo no crea tareas).

## 3. Cierre del change

- [ ] 3.1 Ejecutar `npm test` y `npm run build` y verificar que ambos terminan en verde.
