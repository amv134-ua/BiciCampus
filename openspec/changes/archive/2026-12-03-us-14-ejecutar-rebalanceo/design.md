# Design

## Context

US-12 (PR #88, sin fusionar al escribir esto; la rama de este change parte de la suya) creó la capacidad `tareas`: tabla `tarea`, `domain/rebalanceo.ts` (`reservablesDe`, `evaluarReposicion`, `siguienteIdTarea`), `ejecutarRebalanceo(db, ahora)` en `repositorio.ts` y la ruta `POST /api/rebalanceo/ejecutar` (rol antes de evaluar). `domain/horario.ts` ya tiene `dentroDeHorario(ahora)` con el intervalo `[07:00, 22:00)` en `Europe/Madrid` (decisión 2 de la Puerta 1 de E2). Decisiones de la Puerta 1 de CR2 (2, 3, 13) incorporadas.

## Goals / Non-Goals

**Goals:** horario (W1) e idempotencia (W5) del proceso.

**Non-Goals:** `RETIRAR`, `RECOGER`, `RECARGAR`, cancelación W10 y cualquier consulta, toma o completado de tareas.

## Decisions

1. **Horario en el repositorio, rol antes (decisión 2):** `ejecutarRebalanceo` devuelve `{ tareasCreadas: 0, tareasCanceladas: 0 }` sin leer nada si `!dentroDeHorario(ahora)`. La ruta no cambia: el rol se sigue comprobando antes (un USUARIO a las 23:00 recibe `ROL_NO_AUTORIZADO`, no el 200 vacío). No hay error ni código nuevo.
2. **Idempotencia con una función pura:** `hayTareaAbierta(tareas, { tipo, estacionId?, vehiculoId? })` en `domain/rebalanceo.ts`: verdadera si existe una tarea `PENDIENTE` o `ASIGNADA` con ese tipo y esa estación (o ese vehículo). Con `estacionId` y `vehiculoId` ausentes no coincide con nada. US-13 la reutilizará con `RETIRAR` por estación y US-15 con `RECOGER` y `RECARGAR` por vehículo (la cláusula «mismo vehículo» queda soportada pero sin escenario propio hasta US-15). El repositorio lee las tareas abiertas una vez dentro de la transacción y va añadiendo las que crea, para que una misma ejecución tampoco duplique.
3. **Solapamiento con US-12:** el requisito «Ejecutar el proceso de rebalanceo» de `tareas` se **modifica** (se copia íntegro con sus escenarios `[US-12] CA5` y `CA6`, sin perder ninguno) para añadir el horario. `[US-14] CA8` es el mismo caso que `[US-12] CA5`: la spec conserva un solo escenario (`[US-12] CA5`, con su título intacto, porque un MODIFIED no puede perder escenarios) y se añade un test con el id `[US-14] CA8` para cumplir «un test por criterio». `[US-14] CA9` (GESTOR y recuento) amplía US-12 CA6 con otro rol.
4. **Desviación de `[US-14] CA9` respecto de la historia (a aprobar en la Puerta 2):** la historia espera 3 tareas creadas (`REPONER` de ST-07 y `RECARGAR` de P-019 y P-020), pero `RECARGAR` no existe hasta US-15. Con el código de US-12 y US-14 la respuesta es 1. El escenario del change afirma 1 y deja anotado que serán 3 con US-15; el change de US-15 lo modificará a 3. La historia no cambia.
5. **Estación inactiva (CA5):** ya se cumple desde US-12 (solo se leen estaciones activas); aquí solo gana su test con el id `[US-14] CA5`.
6. **Datos de los tests:** la tarea `ASIGNADA` de CA2 y la `HECHA` de CA10 se insertan con SQL en el «Dado» (decisión 8 de E1); el reloj se fija con `ahora` inyectado (23:00, 06:59, 07:00 y 22:00, en hora de Madrid: 1-dic-2026 es invierno, UTC+1, así que 07:00 local = 06:00Z).
7. **Sin botón ni pantalla:** US-14 no muestra ni pide datos al usuario y el wireframe de CR2 («Mis tareas») no tiene un botón de ejecutar. Si el equipo quiere uno para la demo, se decide en el change de US-16 (cola del operario). Hasta entonces el proceso se invoca por la API.

## Risks / Trade-offs

- [US-14 depende de US-12 sin fusionar] → la rama parte de la de US-12 y la PR #88 debe fusionarse primero.
- [Fuera de horario el 200 vacío es indistinguible de «no hacía falta nada»] → es lo aprobado (decisión 2); la respuesta no incluye un motivo.
- [Cambio de hora (octubre y marzo)] → `dentroDeHorario` ya usa `Intl.DateTimeFormat` con `Europe/Madrid`; los tests fijan instantes de diciembre.
