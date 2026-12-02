# Proposal

## Why

El CR1 añade el filtro `estado` a la búsqueda (US-3). Un `estado` desconocido debe tratarse como los demás filtros erróneos y no ignorarse en silencio (CR1 C8; US-5 CA7 de CR1; Puerta 1 · CR1 decisión 8).

## What Changes

- `GET /api/vehiculos` responde 422 `{ code: "FILTRO_INVALIDO", message }` si `estado` no es uno de `DISPONIBLE`, `RESERVADO`, `EN_USO`, `AVERIADO` o `FUERA_DE_ESTACION`.
- El `estado` pasa al esquema `zod` de la query, junto a `tipo` y `bateriaMin` (hallazgo m1 de la revisión de US-5).
- Nuevo criterio CA7 de US-5; CA1 a CA6 no cambian.
- Fuera de alcance: validar `estacionId` y `soloDisponibles` (la decisión 4 de E1 no los trata como inválidos), UI.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vehiculos`: el requisito "Filtros inválidos rechazados" incluye `estado`.

## Impact

- Código: `apps/api/src/app.ts` (esquema `zod` con `estado`).
- Spec: requisito modificado en `vehiculos`.
- Tests: `apps/api/test/vehiculos.api.test.ts` con `it('[US-5] CA7 …')`.
- Decisiones aplicadas: Puerta 1 · CR1 (decisión 8), Puerta 3 · US-5 (m1).
