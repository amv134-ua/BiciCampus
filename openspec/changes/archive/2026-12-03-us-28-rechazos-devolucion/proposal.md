# Proposal

## Why

Devolver en estación debe rechazar con un error claro lo que no se puede hacer, sin perder el préstamo (épica E2, historia US-28, issue #26, reglas R7, R8 y R9). US-27 dejó el camino feliz sin comprobar titular, estación ni dock, y el revisor anotó tres menores (M1 a M3) que esta historia cubre.

## What Changes

- R7: solo el titular devuelve; otro usuario recibe `NO_ES_TITULAR` (HTTP 422) (CA1).
- R8: la estación debe existir y estar activa; si no, `ESTACION_NO_OPERATIVA` (HTTP 409), también para una estación inexistente (decisión 5 de E2) (CA3, CA4). Cubre el menor M1 de US-27.
- R9: la estación debe tener al menos un dock libre; si no, `ESTACION_LLENA` (HTTP 409) (CA2).
- Un préstamo que ya no está en curso responde `PRESTAMO_NO_EN_CURSO` (HTTP 409) (CA6, decisión 6 de E2). Cubre el menor M3.
- Orden de validación: petición → `NO_ES_TITULAR` → `PRESTAMO_NO_EN_CURSO` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA` (CA5: titular antes que estación).
- Todas las comprobaciones y la finalización ocurren en una sola transacción; un rechazo no cambia el préstamo ni el vehículo (decisión 7 de E2).
- Fuera de alcance: batería (US-29), excedidos (US-30), devolución libre y sus códigos (US-7, US-8, US-11) y UI.

## Capabilities

### New Capabilities

(Ninguna.)

### Modified Capabilities
- `devoluciones`: se añaden los requisitos de rechazo y su orden.

## Impact

- Código: `apps/api/src/domain/` (función pura `validarDevolucion`), `repositorio.ts` (validar y finalizar en la misma transacción) y `app.ts` (mapeo de errores). Sin cambios de esquema.
- Contrato: `NO_ES_TITULAR`, `ESTACION_NO_OPERATIVA` y `ESTACION_LLENA` son de la épica; `PRESTAMO_NO_EN_CURSO` es la decisión 6 de E2.
- Decisiones aplicadas: Puerta 1 · E2 (4, 5, 6, 7), Puerta 1 · CR1 (3) y Puerta 3 · US-27 (M1 a M3).
