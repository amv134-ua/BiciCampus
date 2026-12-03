# Design

## Context

Ver `proposal.md` (Why). Estado actual, ya en la rama de la PR #92: `tomarTarea` deja las tareas `ASIGNADA` con `asignadaA`; `recogerVehiculo` (CR1, US-9) valida y mueve un vehículo `FUERA_DE_ESTACION` a una estación en una transacción; `validarRecogida` es una función pura. `createApp` tiene el reloj inyectado (`ahora`). `SeccionTareas.tsx` pinta las tareas abiertas con «Tomar». Decisiones de CR2 aplicadas: 5 a 8, 10 y 11 de la Puerta 1 (`.claude/memory/decisiones.md`).

## Goals / Non-Goals

**Goals:**
- Un solo endpoint de completar, con el cuerpo que exige el tipo de la tarea, atómico y sin efectos si se rechaza.
- Reutilizar la recogida de CR1 tal cual para `RECOGER`.

**Non-Goals:**
- W11 sobre US-49, reabrir o deshacer una tarea hecha, selección de vehículos con casillas en la interfaz.

## Decisions

1. **Ruta única `POST /api/tareas/:id/completar`.** La épica fija el cuerpo por tipo (W8) pero no la ruta; se elige `completar` por simetría con `tomar` (US-17). El tipo lo decide la tarea, no el cuerpo. Alternativa descartada: una ruta por tipo (`/reponer`, `/retirar`…): cuatro rutas con el mismo orden de validación.
2. **Orden: rol → existe → `ASIGNADA` → titular → petición → vehículos → docks.** La historia dice «rol, tarea, petición, vehículos y docks» y los escenarios `[US-18] CA10` (tarea `PENDIENTE` completada por u4: `TAREA_NO_ASIGNADA`) y `CA11` (ajena: `NO_ES_TITULAR`) cuelgan de «tarea»; se decide `TAREA_NO_ASIGNADA` antes que `NO_ES_TITULAR`. Supuesto a confirmar en la Puerta 2.
3. **Validación pura, aplicación en el repositorio.** En `domain/rebalanceo.ts`, `validarCompletarMovimiento` recibe la tarea, el cuerpo ya parseado, los vehículos y la capacidad del destino y devuelve el primer fallo; el repositorio solo carga datos, valida y hace los `UPDATE` en una transacción. Para `RECOGER` el repositorio llama a `recogerVehiculo` (transacción anidada, un savepoint en `better-sqlite3`) con el rol `OPERARIO`; si responde un fallo no hay escrituras y se devuelve ese código. Alternativa descartada: duplicar `validarRecogida` (se desincronizaría de CR1).
4. **Forma del cuerpo con `zod` por tipo**, `strict`: `REPONER` `{ origenId: string, vehiculoIds: string[] }`, `RETIRAR` `{ destinoId, vehiculoIds }`, `RECOGER` `{ estacionId }`, `RECARGAR` cualquier cuerpo ignorado (no lleva datos). Un array vacío es válido para el esquema y lo rechaza la regla de vehículos (`VEHICULOS_INSUFICIENTES`, `[US-18] CA4`); un cuerpo mal formado, ids repetidos u origen o destino igual a la estación de la tarea son `PETICION_INVALIDA`.
5. **Estación inexistente o inactiva.** Es un supuesto fuera de los escenarios de la historia, que a la vez sigue la decisión 5 de la Puerta 1 de E2 y el CR1 C7: el destino de `RETIRAR` o la estación de `RECOGER` inexistente o inactiva da `ESTACION_NO_OPERATIVA` (`[US-19] CA7`). Un origen de `REPONER` inexistente no se valida aparte: ningún vehículo está allí, `VEHICULO_NO_DISPONIBLE`.
6. **Docks.** `presentes + n ≤ capacidad` con `vehiculosPresentes` del destino (los `EN_USO` y `FUERA_DE_ESTACION` no cuentan); la estación de la tarea es el destino en `REPONER`, `destinoId` en `RETIRAR`.
7. **Efectos.** Mover = `UPDATE vehiculo SET estacion_id = destino, zona_id = NULL` (siguen `DISPONIBLE`); `RECARGAR` = `UPDATE vehiculo SET bateria = 100` solo si es patinete `DISPONIBLE` con estación; la tarea pasa a `HECHA` con `hecha_en = ahora`. Respuesta 200 con la tarea.
8. **HTTP:** 404 `TAREA_NO_ENCONTRADA`; 409 `TAREA_NO_ASIGNADA`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA`, `ESTACION_NO_OPERATIVA`; 422 `ROL_NO_AUTORIZADO`, `NO_ES_TITULAR`, `PETICION_INVALIDA`, `VEHICULOS_INSUFICIENTES`.
9. **Interfaz sencilla.** El botón abre un formulario en la propia fila (`FormularioCompletar.tsx`): selectores de estación (con `api.estaciones()`) y un campo de texto con ids separados por comas, todo con etiqueta. Alternativa descartada: casillas con los vehículos de la ficha (más llamadas y estado; el jurado evalúa el sistema de agentes, no la interfaz). `SeccionTareas` necesita saber el usuario elegido para decidir quién ve «Completar».

## Risks / Trade-offs

- [Los ids escritos a mano admiten errores] → la API los rechaza con `VEHICULO_NO_DISPONIBLE` y el aviso queda a la vista.
- [Los escenarios de la historia dan por hecho estados preparados (ST-07 con 11 vehículos, un segundo operario)] → los tests insertan filas en su «Dado»; la semilla no se toca (decisión 8 de la Puerta 1 de E1).
- [El orden `TAREA_NO_ASIGNADA` → `NO_ES_TITULAR` y `ESTACION_NO_OPERATIVA` en `RETIRAR` son interpretaciones] → se marcan como supuestos y se confirman en la Puerta 2; si se rechazan se quita `[US-19] CA7` o se cambia el orden.
- [`RECARGAR` ignora el cuerpo] → documentado en la spec; no inventa datos.
