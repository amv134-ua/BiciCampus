# Tasks

## 1. Dominio de la idempotencia (US-14)

- [x] 1.1 Añadir en `apps/api/src/domain/rebalanceo.ts` la función pura `hayTareaAbierta` (`PENDIENTE` o `ASIGNADA`, mismo tipo y misma estación o vehículo) y su test `apps/api/test/idempotencia.domain.test.ts` (`[US-14] CA1`, `CA2` y `CA10` con datos preparados, y que una tarea de otro tipo u otra estación no bloquea); verificar con `npx vitest run apps/api/test/idempotencia.domain.test.ts`.

## 2. Horario e idempotencia en el proceso (US-14)

- [x] 2.1 En `repositorio.ts`, `ejecutarRebalanceo`: devolver `{ tareasCreadas: 0, tareasCanceladas: 0 }` si `!dentroDeHorario(ahora)` (importado de `domain/horario.ts`) y, dentro, leer las tareas abiertas y no crear una `REPONER` si `hayTareaAbierta` (añadiendo cada tarea creada a la lista); la ruta `app.ts` no cambia (rol antes que horario); verificar con `apps/api/test/rebalanceo.horario.api.test.ts` (`[US-14] CA1` a `CA7`, `CA8`, `CA9` y `CA10`; fuera de horario no escribe nada) y que `rebalanceo.api.test.ts` (`[US-12]`) sigue en verde.

## 3. Cierre del change

- [x] 3.1 Ejecutar `npm test` y `npm run build` y verificar que ambos terminan en verde (si `apps/web` no tiene sus dependencias instaladas en el entorno, anotarlo en la PR en vez de marcar la web como verificada). Nota (Puerta 3, 2026-12-03): la API está en verde (645 tests y build); la web no se comprobó en local por faltar dependencias; lo confirmará el CI.
