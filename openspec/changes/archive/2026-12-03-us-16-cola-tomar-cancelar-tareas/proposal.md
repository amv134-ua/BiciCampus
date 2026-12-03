# Proposal

## Why

El proceso de rebalanceo ya crea tareas `REPONER`, `RETIRAR`, `RECOGER` y `RECARGAR` (US-12 a US-15, PR #88 a #90), pero el operario no puede verlas, quedárselas ni librarse de las que ya no hacen falta: la tabla `tarea` se llena y nadie la consume. Este change entrega las tres primeras piezas de la cola de tareas del CR2 (`docs/epicas/CR2.md`): consultarla por urgencia (US-16, #82), tomar una tarea (US-17, #83) y cancelar las pendientes obsoletas (US-21, #87). Completar tareas (US-18 a US-20) y el KPI del panel (W11 sobre US-49) quedan para un change posterior.

## What Changes

- `GET /api/tareas?estado=…` (solo `OPERARIO`; otro rol o sin usuario, `ROL_NO_AUTORIZADO` 422): lista las tareas ordenadas por prioridad (`ALTA`, `MEDIA`, `BAJA`), luego `creadaEn` ascendente y, en empate, por id. Sin `estado` devuelve las abiertas (`PENDIENTE` y `ASIGNADA`); con `estado` filtra por ese estado; un estado que no sea `PENDIENTE`, `ASIGNADA`, `HECHA` o `CANCELADA` da `FILTRO_INVALIDO` 422 (US-16, W6, decisión 12).
- `POST /api/tareas/:id/tomar` (solo `OPERARIO`): pasa una tarea `PENDIENTE` a `ASIGNADA` con `asignadaA` el usuario. Errores: `ROL_NO_AUTORIZADO` 422, `TAREA_NO_ENCONTRADA` 404, `TAREA_NO_PENDIENTE` 409 y `CUPO_OPERARIO` 409 (máximo 3 tareas `ASIGNADA` a la vez; las `HECHA` no cuentan). Un rechazo deja la tarea intacta (US-17, W7, decisiones 7 y 8).
- El proceso de rebalanceo cancela al principio de cada ejecución las tareas `PENDIENTE` cuya condición ya no se cumple (`REPONER`, `RETIRAR`, `RECOGER` y `RECARGAR`) y devuelve cuántas en `tareasCanceladas`. Las `ASIGNADA` no se tocan y una `PENDIENTE` que sigue vigente se deja como se creó. Fuera de horario no se cancela nada (US-21, W10, decisiones 13, 14 y 16).
- Interfaz: la vista «Cola del operario» gana una sección de tareas, encima de la cola de incidencias, con las tareas abiertas por urgencia y un botón «Tomar» en las `PENDIENTE`; los códigos nuevos tienen mensaje en castellano (US-16 CA9, US-17).

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `tareas`: requisito MODIFIED «Ejecutar el proceso de rebalanceo» (`tareasCanceladas` deja de ser 0 siempre: cuenta las canceladas); requisitos ADDED para la consulta de la cola, tomar una tarea y la cancelación de las obsoletas.
- `interfaz-web`: requisitos ADDED con la sección de tareas de la «Cola del operario» y el botón «Tomar».

## Impact

- `apps/api/src/domain/rebalanceo.ts` (ordenar la cola, validar el estado, decidir si una tarea sigue vigente y si se puede tomar: funciones puras), `repositorio.ts` (consulta, toma atómica y cancelación dentro de `ejecutarRebalanceo`) y `app.ts` (dos rutas).
- `apps/web`: componente de la sección de tareas dentro de `ColaOperario`, `api.ts` y `errores.ts`.
- Sin cambios de esquema (la tabla `tarea` ya tiene `asignada_a`, el estado `ASIGNADA` y `hecha_en`), de semilla ni dependencias nuevas.
- Fuera de alcance: completar tareas (US-18, US-19, US-20), el KPI «Tareas abiertas» y «Tiempo medio de resolución» del panel (W11, #62), un botón para ejecutar el rebalanceo desde la interfaz, soltar una tarea ya asignada y asignar a otro operario.
