# Proposal

## Why

Un patinete devuelto en una zona libre queda `FUERA_DE_ESTACION`, sin dock y sin poder reservarse. El operario debe poder recogerlo y llevarlo a una estación para que vuelva a estar disponible (CR1 C7; historia US-9, issue #9).

## What Changes

- Nueva operación `POST /api/vehiculos/:id/recoger` con `{ estacionId }`, solo para el `OPERARIO`: el vehículo `FUERA_DE_ESTACION` pasa a `DISPONIBLE` en esa estación, sin zona. Su batería no cambia: un patinete por debajo del 20 % sigue sin ser reservable y con la marca «batería baja» (CA1).
- Otro rol, o sin usuario identificado, recibe `ROL_NO_AUTORIZADO` (HTTP 422) (CA2).
- Una estación llena responde `ESTACION_LLENA` (409) y una no operativa o inexistente `ESTACION_NO_OPERATIVA` (409) (CA3, CA4). Solo se recoge un vehículo `FUERA_DE_ESTACION`; si no, `VEHICULO_NO_DISPONIBLE` (409) (CA5, decisión 7 de CR1).
- Orden de validación: `ROL_NO_AUTORIZADO` → `VEHICULO_NO_DISPONIBLE` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA`. Un vehículo inexistente responde `VEHICULO_NO_ENCONTRADO` (404, decisión 6 de E2) y un cuerpo sin `estacionId` de texto `PETICION_INVALIDA` (422).
- Un rechazo no cambia el vehículo (decisión 6 de CR1). La recogida se valida y se escribe en una sola transacción.
- Fuera de alcance: la cola de incidencias y las reparaciones del operario (E4), reservar fuera de estación (US-10), el límite de devoluciones libres (US-11) y UI.

## Capabilities

### New Capabilities
- `recogida`: el operario recoge un vehículo fuera de estación y lo deja disponible en una estación.

### Modified Capabilities

(Ninguna.)

## Impact

- Código: nueva función pura `validarRecogida` en `apps/api/src/domain/recogida.ts`, `recogerVehiculo` transaccional en `repositorio.ts` y la ruta en `app.ts`. Sin cambios de esquema.
- Contrato: `ROL_NO_AUTORIZADO`, `ESTACION_LLENA`, `ESTACION_NO_OPERATIVA` y `VEHICULO_NO_DISPONIBLE` son de la épica y de CR1; `VEHICULO_NO_ENCONTRADO` y `PETICION_INVALIDA` ya existen en el contrato del proyecto.
- Decisiones aplicadas: Puerta 1 · CR1 (2, 6, 7) y Puerta 1 · E2 (6).
