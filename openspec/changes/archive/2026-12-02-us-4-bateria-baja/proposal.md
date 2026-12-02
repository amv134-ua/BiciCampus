# Proposal

## Why

El usuario debe ver qué patinetes tienen batería baja y no son reservables para no elegir uno que no puede usar (épica E1, US-4, regla R6). La ficha de estación ya lo muestra (US-2 CA4); falta fijarlo como comportamiento del catálogo de vehículos.

## What Changes

- Se especifica en `vehiculos` que `GET /api/vehiculos` muestra un patinete con batería menor que 20 con `reservable = false` y la marca "batería baja"; con 20 o más, `reservable = true` y sin marca (R6).
- No hay código de producción nuevo previsto: `representarVehiculo` (US-2) ya calcula `reservable` y `marca`, y `GET /api/vehiculos` (US-3) ya lo usa. El trabajo es la spec y los tests de aceptación CA1 a CA3 de US-4.
- Fuera de alcance: filtros inválidos (`FILTRO_INVALIDO`, US-5), UI.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vehiculos`: requisito de batería baja en el catálogo.

## Impact

- Spec: `openspec/specs/vehiculos/spec.md` (requisito nuevo).
- Tests: `apps/api/test/vehiculos.api.test.ts` con `it('[US-4] CAn …')` para CA1 a CA3.
- Código: ninguno si los tests pasan sin cambios; si alguno falla, ajuste mínimo en `apps/api/src/domain/estaciones.ts`.
- Decisiones aplicadas: Puerta 1 · E1 (5, 8), Puerta 2 · US-2 (2). CR1 deja US-4 sin cambio.
