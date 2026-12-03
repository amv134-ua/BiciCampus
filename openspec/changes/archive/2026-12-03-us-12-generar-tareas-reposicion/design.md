# Design

## Context

E1 a E4 y CR1 están archivadas y fusionadas. Existen las tablas `estacion` (con `capacidad` y `activa`) y `vehiculo`, el reloj inyectable `createApp(db, { ahora })`, la identificación por `X-Usuario-Id` (`usuarioActual` en `app.ts`) y, en `domain/vehiculos.ts`, la definición de `reservable` (E1 R6: `DISPONIBLE`, y patinete con batería ≥ 20). Los ids con contador siguen el patrón de `siguienteIdIncidencia` (`INC-0001`). Decisiones de la Puerta 1 de CR2 (1, 2, 3, 4, 9, 13) ya incorporadas.

## Goals / Non-Goals

**Goals:** esquema de `Tarea`, endpoint del proceso y generación de `REPONER` (US-12), con reglas puras y reloj inyectable.

**Non-Goals:** horario y W5 (US-14), `RETIRAR` (US-13), `RECOGER` y `RECARGAR` (US-15), cancelación (US-21), cola, toma y completado (US-16 a US-20), pantalla.

## Decisions

1. **Ruta y roles (decisión 3):** `POST /api/rebalanceo/ejecutar`, 200 con `{ tareasCreadas, tareasCanceladas }`; `OPERARIO` y `GESTOR`, el resto `ROL_NO_AUTORIZADO` 422 antes de evaluar nada (patrón de `/api/mantenimiento/ejecutar`). `tareasCanceladas` vale 0 hasta US-21.
2. **Esquema completo desde ahora:** tabla `tarea(id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)` con los `CHECK` de los cuatro tipos, tres prioridades y cuatro estados del diccionario, y claves foráneas a `estacion`, `vehiculo` y `usuario`. Se crea con `CREATE TABLE IF NOT EXISTS`; así US-13 a US-21 no migran el esquema. La semilla no la rellena (CA4 y US-14 CA9 exigen cero tareas de partida).
3. **Id `TA-NNNN`:** `siguienteIdTarea(ids)` (puro) toma el máximo numérico + 1 con al menos cuatro cifras, igual que las incidencias; el alta se hace en la misma transacción que la lectura.
4. **Dominio puro en `domain/rebalanceo.ts`:** `reservablesDe(vehiculos)` reutiliza la función `reservable` de `domain/vehiculos.ts` (no se duplica R6, decisión 5 de E1) y cuenta solo los `DISPONIBLE` presentes en la estación; `evaluarReposicion({ capacidad, reservables })` devuelve `null` si `4 × reservables ≥ capacidad` o `{ cantidad, prioridad }` con `cantidad = ⌊(capacidad + 1) ÷ 2⌋ − reservables` (equivale a `⌈capacidad ÷ 2⌉` con enteros) y prioridad `ALTA` solo con 0 reservables. Ninguna usa el reloj ni coma flotante (decisión 4).
5. **Solo estaciones activas ya en US-12:** CA4 (semilla sin cambios, «no se crea ninguna tarea `REPONER`») lo exige, porque ST-09 (inactiva, 0 vehículos, capacidad 8) generaría una. La regla de W1 de US-14 queda cubierta por su propio escenario (CA5); aquí es una condición de la consulta.
6. **Alta atómica:** `ejecutarRebalanceo(db, ahora)` lee estaciones activas y vehículos y crea las tareas en una sola transacción (síncrona en `better-sqlite3`). Sin W5: dos ejecuciones seguidas duplicarían la tarea hasta que US-14 añada la idempotencia; no se expone la cola hasta US-16.
7. **Cómo se comprueba una tarea (decisión 12 de la Puerta 1 de E2):** no hay `GET /api/tareas` hasta US-16, así que los tests de dominio y de API leen la tabla con una función `listarTareas(db)` de `repositorio.ts` (también la usarán US-14 a US-21). Los datos de partida distintos de la semilla se preparan en el «Dado» con SQL directo (decisión 8 de E1).
8. **Escenarios añadidos (a aprobar en la Puerta 2):** `[US-12] CA5` (rol) y `CA6` (recuento), porque el endpoint nace aquí y su rol y su respuesta no tendrían test hasta US-14. Los de US-14 los repiten con otros datos sin contradecirlos. Las historias quedan intactas.
9. **Sin pantalla:** US-12 no muestra ni pide datos al usuario (decisión 1 de «Interfaz»); la sección de tareas en «Cola del operario» es de US-16 y el botón de ejecutar el proceso se decide al llegar a US-14 si hace falta.

## Risks / Trade-offs

- [Dos ejecuciones duplican la tarea hasta US-14] → el endpoint no tiene interfaz y solo lo usan los tests; conviene fusionar US-14 justo después.
- [Reservables de ST-07 en la semilla] → ST-07 tiene 5 `DISPONIBLE` reservables (B-051 a B-055) y P-018 con 19 %: los escenarios los preparan con `EN_USO` en el «Dado».
- [Tabla nueva en bases existentes] → `CREATE TABLE IF NOT EXISTS` y `sembrarSiVacia` no la tocan; una base anterior la gana al arrancar.
