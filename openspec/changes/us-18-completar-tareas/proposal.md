# Proposal

## Why

El operario ya puede ver y tomar tareas (US-16, US-17, PR #92), pero ninguna se puede cerrar: una tarea `ASIGNADA` no pasa nunca a `HECHA`, los vehículos no se mueven y los patinetes no se recargan, así que el rebalanceo no tiene efecto real. Este change entrega W8 y W9 de CR2 (`docs/epicas/CR2.md`): completar las cuatro clases de tarea — `REPONER` (US-18, #84), `RETIRAR` (US-19, #85), `RECOGER` y `RECARGAR` (US-20, #86). Depende de US-16/US-17 (la tarea `ASIGNADA`) y reutiliza la recogida de CR1 (US-9). El KPI del panel (W11 sobre US-49, #62) queda para un change posterior.

## What Changes

- `POST /api/tareas/:id/completar` (solo `OPERARIO`) pasa una tarea `ASIGNADA` a `HECHA` con `hechaEn` igual al reloj inyectado y responde 200 con la tarea. El cuerpo depende del tipo de la tarea: `REPONER` `{ origenId, vehiculoIds }`, `RETIRAR` `{ destinoId, vehiculoIds }`, `RECOGER` `{ estacionId }`, `RECARGAR` sin cuerpo.
- Orden de validación: rol (`ROL_NO_AUTORIZADO` 422) → tarea existente (`TAREA_NO_ENCONTRADA` 404) → tarea `ASIGNADA` (`TAREA_NO_ASIGNADA` 409) → titular (`NO_ES_TITULAR` 422) → petición (`PETICION_INVALIDA` 422: forma del cuerpo, ids repetidos, origen o destino igual a la estación de la tarea) → vehículos (`VEHICULOS_INSUFICIENTES` 422 con lista vacía; `VEHICULO_NO_DISPONIBLE` 409) → docks (`ESTACION_LLENA` 409). Cualquier rechazo deja la tarea y los vehículos intactos (decisiones 5 a 8 y 11 de la Puerta 1 de CR2).
- `REPONER` y `RETIRAR` mueven los vehículos `DISPONIBLE` indicados, que deben estar en la estación de origen, hacia la estación de destino si caben todos; se puede mover menos o más vehículos que `cantidad` (US-18, US-19).
- `RECOGER` aplica la regla de recogida de CR1 (solo `FUERA_DE_ESTACION`; `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA`) y `RECARGAR` pone la batería de un patinete `DISPONIBLE` en estación al 100 %; una tarea obsoleta da `VEHICULO_NO_DISPONIBLE` (US-20, decisiones 10 y 11).
- Interfaz: las tareas `ASIGNADA` al usuario en la sección «Tareas» ganan un botón «Completar» con el formulario que pide su tipo, y los códigos nuevos tienen mensaje en castellano.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `tareas`: requisitos ADDED con las reglas comunes de completar y con completar cada tipo de tarea.
- `interfaz-web`: requisitos ADDED con el botón «Completar» y sus formularios.

## Impact

- `apps/api/src/domain/rebalanceo.ts` (validación pura de completar: titularidad, petición, vehículos y docks), `repositorio.ts` (completar atómico; reutiliza `recogerVehiculo`) y `app.ts` (una ruta nueva).
- `apps/web`: `SeccionTareas`, `api.ts` y `errores.ts`.
- Sin cambios de esquema (la tabla `tarea` ya tiene `hecha_en`), de semilla ni dependencias nuevas.
- Fuera de alcance: W11 sobre US-49, deshacer o reabrir una tarea hecha, completar la tarea de otro operario, un botón para ejecutar el rebalanceo.
