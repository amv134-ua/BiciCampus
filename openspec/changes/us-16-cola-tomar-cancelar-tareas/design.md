# Design

## Context

Ver `proposal.md` (Why). Estado actual: `ejecutarRebalanceo` (`repositorio.ts`) crea tareas en una transacción con el reloj inyectado y devuelve `tareasCanceladas: 0`; `listarTareas` lee toda la tabla `tarea` ordenada por id; las funciones puras de evaluación y de idempotencia viven en `domain/rebalanceo.ts`. La tabla `tarea` ya admite `ASIGNADA`, `asignada_a` y `hecha_en`. `app.ts` identifica al usuario con `X-Usuario-Id` y ya tiene un patrón de rutas solo para `OPERARIO` (`exigirOperario`, usado por las incidencias). La vista web «Cola del operario» (`ColaOperario.tsx`) solo pinta incidencias. Decisiones de CR2 aplicadas: 7, 8, 12, 13, 14 y 16 de la Puerta 1 (`.claude/memory/decisiones.md`).

## Goals / Non-Goals

**Goals:**
- Cola de tareas consultable por el operario con orden estable y filtro validado.
- Tomar una tarea con cupo de 3, atómico y sin efectos secundarios si se rechaza.
- Cancelar las `PENDIENTE` obsoletas dentro del mismo proceso, sin duplicar la lógica de las condiciones de creación.

**Non-Goals:**
- Completar tareas (US-18 a US-20) y el KPI del panel (W11): otro change.
- Botón para ejecutar el rebalanceo en la interfaz, soltar una tarea asignada, notificaciones.

## Decisions

1. **Condiciones de vigencia = las de creación, una sola vez.** Las funciones `evaluarReposicion`, `evaluarRetirada`, `vehiculosARecoger` y `patinetesARecargar` ya existentes deciden también si una `PENDIENTE` sigue vigente; se añade `tareaVigente(tarea, contexto)` en `domain/rebalanceo.ts` que las reutiliza. Alternativa descartada: reglas de cancelación duplicadas (se desincronizarían de las de creación).
2. **Cancelar antes de crear, en la misma transacción.** `ejecutarRebalanceo` calcula primero las canceladas y marca sus filas; después crea. Así una tarea cancelada no cuenta como abierta y el recuento de la respuesta es exacto. Fuera de horario devuelve antes de tocar nada (CA6 de US-21). Alternativa descartada: cancelar después de crear (una tarea recién creada no puede ser obsoleta, pero complica la lectura sin ganar nada).
3. **`RECARGAR` también se cancela** (W10 dice «las tareas `PENDIENTE` cuya condición ya no se cumple» y la historia solo da ejemplos de `REPONER`, `RECOGER` y `RETIRAR`). Se añade el escenario `[US-21] CA7`. Alternativa descartada: dejar `RECARGAR` obsoleta hasta completarla (devolvería `VEHICULO_NO_DISPONIBLE`, decisión 11, pero ensuciaría la cola).
4. **Estaciones inactivas: no se evalúan tampoco para cancelar** (W1: «solo evalúa las estaciones activas»). Una `PENDIENTE` de una estación inactiva queda como está (`[US-21] CA9`). Supuesto a confirmar en la Puerta 2; hoy la semilla no la produce porque las inactivas no generan tareas.
5. **Orden de la cola: función pura `ordenarTareas`** con rango de prioridad (`ALTA` 0, `MEDIA` 1, `BAJA` 2), instante de `creadaEn` (se parsea la fecha, no se compara el texto) y el id en el empate (comparación de texto: los ids son `TA-` + 4 cifras). Se ordena en memoria tras filtrar; el volumen es el de un campus (decenas de tareas), no merece SQL específico.
6. **Filtro con `zod`**, como en `/api/vehiculos` y `/api/incidencias`: enum de cuatro estados; `estado` vacío o desconocido es `FILTRO_INVALIDO` 422 con mensaje fijo sin eco. Orden: rol → filtro.
7. **Tomar: una transacción y una función pura.** `repositorio.tomarTarea(db, id, usuarioId)` relee la tarea y el recuento de `ASIGNADA` del usuario dentro de la transacción, valida con la función pura `validarToma(tarea, asignadas)` (existe → `PENDIENTE` → cupo < 3) y hace el `UPDATE`. Orden de la spec: rol (en la ruta) → existe (404) → pendiente → cupo. Respuesta 200 con la tarea actualizada, como el `PATCH` de incidencias. `:id` se valida con `zod` (cierra el hallazgo recurrente M1 de US-2/US-22).
8. **HTTP:** `TAREA_NO_ENCONTRADA` 404, `TAREA_NO_PENDIENTE` y `CUPO_OPERARIO` 409, `ROL_NO_AUTORIZADO` y `FILTRO_INVALIDO` 422 (decisión 2 de la Puerta 1 de CR1 y decisiones 5 y 8 de la de CR2).
9. **Interfaz:** `ColaOperario` pasa a mostrar dos secciones; la de tareas va primero (la urgencia manda) y se extrae a un componente propio (`SeccionTareas.tsx`) con su propio estado y su propio `AvisoError`, para no mezclar sus errores con los de incidencias. Tras tomar con éxito se actualiza la fila con la tarea devuelta, sin volver a pedir la lista (mismo patrón que «Tomar» de incidencias). Sin cambios de router ni dependencias.

## Risks / Trade-offs

- [El cupo se comprueba con la lectura de la transacción; con un solo proceso Node no hay carrera real] → una sola transacción de `better-sqlite3` (síncrona) que relee y actualiza.
- [El recuento con la semilla cambia si el escenario preparado añade tareas] → los tests preparan su «Dado» insertando filas en `tarea`; se comprueba con grep que ninguna aserción vigente sobre `tareasCanceladas` o `listarTareas` se rompe (lección de CR2).
- [`RECARGAR` y estaciones inactivas (decisiones 3 y 4) son interpretaciones, no texto literal de la historia] → se marcan como supuestos y se confirman en la Puerta 2; si se rechazan, se quitan `[US-21] CA7` y `CA9` y la rama correspondiente.
- [`GET /api/tareas` devuelve también tareas `CANCELADA` o `HECHA` si se pide el estado: sin paginación] → aceptable por el volumen; sin paginación en el alcance de CR2.
