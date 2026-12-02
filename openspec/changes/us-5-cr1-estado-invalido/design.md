# Design

## Context

El change original de US-5 está archivado: la query de `GET /api/vehiculos` se valida con `zod` (`queryVehiculos` en `apps/api/src/app.ts`) para `tipo` y `bateriaMin`; el `estado` se lee aparte e ignora valores inválidos (lo añadió el change de CR1 de US-3). Fuente: `docs/trabajo/historias-CR1.md` (US-5 CA7) y Puerta 1 · CR1 decisión 8.

## Goals / Non-Goals

**Goals:**
- `estado` inválido → 422 `FILTRO_INVALIDO`, con el mismo mensaje genérico.

**Non-Goals:**
- Validar `estacionId` y `soloDisponibles`, UI.

## Decisions

- **Delta MODIFIED** sobre "Filtros inválidos rechazados": se reescribe el requisito completo con CA4 a CA6 intactos y se añade CA7.
- **Esquema**: `estado: z.enum(['DISPONIBLE','RESERVADO','EN_USO','AVERIADO','FUERA_DE_ESTACION']).optional()` en `queryVehiculos`; se elimina la lectura manual con `ESTADOS.includes`. Mismo 422 y mismo mensaje fijo, sin eco del valor.
- **`estacionId` y `soloDisponibles`** se quedan como están: ningún valor es inválido según la épica (un `estacionId` inexistente da lista vacía y un `soloDisponibles` distinto de `true` es ausente). Se responde así al hallazgo m1 sin cambiar contrato.
- **Test**: `[US-5] CA7` con `estado=ROTO`, comprobando 422, código exacto y que el cuerpo no contiene "ROTO".

## Risks / Trade-offs

- [Un `estado` vacío (`estado=`) pasa a 422] → coherente con `bateriaMin=` vacío del change original.
