# Proposal

## Why

US-12 dejó el proceso de rebalanceo funcionando sin dos protecciones que CR2 exige (W1, W5): se puede ejecutar a cualquier hora y dos ejecuciones seguidas duplican las tareas. US-14 (issue #80) las añade para que el operario no reciba avisos repetidos ni fuera de horario. Debe fusionarse justo después de US-12 (PR #88).

## What Changes

- **Horario (W1):** fuera de `[07:00, 22:00)` en `Europe/Madrid` (las 07:00 dentro, las 22:00 fuera) el proceso no evalúa nada y responde 200 `{ tareasCreadas: 0, tareasCanceladas: 0 }`, sin error (decisión 2 de la Puerta 1 de CR2). Reutiliza `dentroDeHorario` (`domain/horario.ts`). El rol se comprueba antes que el horario.
- **Idempotencia (W5):** no se crea una tarea si ya hay otra abierta (`PENDIENTE` o `ASIGNADA`) del mismo tipo para la misma estación; las `HECHA` y `CANCELADA` no bloquean (decisión 13). La regla es una función pura reutilizable por `RETIRAR`, `RECOGER` y `RECARGAR` (por vehículo en US-15).
- Escenarios de US-14 cubiertos: CA1 a CA7 y CA10 con tests propios; CA5 (estación inactiva) ya lo cumple US-12 y solo gana su test; CA8 (rol) es el mismo caso que `[US-12] CA5` (escenario único en la spec, test propio con el id `[US-14] CA8`) y CA9 (GESTOR y recuento) se adapta a lo que existe hoy (ver design).
- Sin pantalla: US-14 no muestra ni pide datos.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `tareas`: MODIFIED «Ejecutar el proceso de rebalanceo» (añade el horario, conserva sus escenarios de US-12) y ADDED «Idempotencia del proceso de rebalanceo».

## Impact

- `apps/api/src/domain/rebalanceo.ts` (función pura `hayTareaAbierta`), `repositorio.ts` (`ejecutarRebalanceo`: horario y consulta de tareas abiertas) y, si procede, `app.ts` (sin cambios de ruta).
- Sin cambios de esquema, de semilla, de `apps/web` ni dependencias nuevas.
- Fuera de alcance: `RETIRAR` (US-13), `RECOGER` y `RECARGAR` (US-15), cancelación W10 (US-21), consulta, toma y completado (US-16 a US-20).
