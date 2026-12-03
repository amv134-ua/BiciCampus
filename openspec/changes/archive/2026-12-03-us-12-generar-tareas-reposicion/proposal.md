# Proposal

## Why

CR2 pide que el sistema avise al operario de dónde faltan vehículos. US-12 (issue #78) es la primera pieza: el proceso de rebalanceo evalúa cada estación activa y crea una tarea `REPONER` cuando los vehículos reservables bajan del 25 % de la capacidad (W2, W6). Crea también el esquema de `Tarea` y el endpoint del proceso, sobre los que se apoyan US-13 a US-21.

## What Changes

- Tabla `tarea` con el diccionario completo de CR2 (los cuatro tipos, prioridades y estados), sin filas en la semilla.
- `POST /api/rebalanceo/ejecutar` (solo `OPERARIO` y `GESTOR`; otro rol o sin usuario, `ROL_NO_AUTORIZADO` 422): evalúa las estaciones **activas** con el reloj inyectado y responde 200 `{ tareasCreadas, tareasCanceladas }` (`tareasCanceladas` es 0 hasta US-21).
- Regla `REPONER` (W2, W6): reservables = vehículos `DISPONIBLE` presentes en la estación con `reservable = true` (un patinete con batería < 20 % no cuenta). Se crea si `4 × reservables < capacidad` (aritmética entera, sin redondeos); `cantidad = ⌈capacidad ÷ 2⌉ − reservables`; prioridad `ALTA` con 0 reservables y `MEDIA` en el resto. La tarea nace `PENDIENTE`, sin `asignadaA`, con `creadaEn` del reloj.
- Escenarios añadidos a los de la historia (a aprobar en la Puerta 2): `[US-12] CA5` (rol no autorizado) y `CA6` (recuento de la respuesta).
- Sin pantalla: US-12 no muestra ni pide datos; la cola de tareas y el botón de ejecutar llegan con US-16 y US-14.

## Capabilities

### New Capabilities
- `tareas`: cola de tareas del operario generadas por el proceso de rebalanceo. Este change solo añade la generación de `REPONER` y el endpoint del proceso; US-13 a US-21 la ampliarán.

### Modified Capabilities
- Ninguna.

## Impact

- `apps/api/src/db/schema.ts` (tabla `tarea`), `domain/rebalanceo.ts` (funciones puras `reservablesDe`, `evaluarReposicion`, `siguienteIdTarea`), `repositorio.ts` (lectura de estaciones activas con sus vehículos y alta de tareas en una transacción; consulta de tareas para los tests) y `app.ts` (una ruta).
- Sin cambios en la semilla, en `apps/web` ni dependencias nuevas.
- Fuera de alcance: horario 07:00–22:00 e idempotencia (W5) (US-14; aquí solo se evalúan las estaciones activas porque CA4 lo exige con la semilla), `RETIRAR` (US-13), `RECOGER` y `RECARGAR` (US-15), cancelación (US-21), consulta, toma y completado (US-16 a US-20) y KPI del panel (US-49).
