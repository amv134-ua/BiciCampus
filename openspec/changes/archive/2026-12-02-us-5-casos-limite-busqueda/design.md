# Design

## Context

`GET /api/vehiculos` (US-3) parsea la query a mano e ignora valores inválidos (`apps/api/src/app.ts`). La consulta SQL ya excluye vehículos de estaciones inactivas y filtra por `estacionId` exacto, de modo que CA1 a CA3 ya se cumplen. `zod` ya es dependencia de `apps/api`. La revisión de US-3 (M1) pidió introducir `zod` aquí.

## Goals / Non-Goals

**Goals:**
- Rechazar `tipo` y `bateriaMin` inválidos con 422 `FILTRO_INVALIDO`.
- Fijar con tests los casos límite de estación inactiva y `EN_USO`.

**Non-Goals:**
- Filtro `estado` (CR1), `soloDisponibles` estricto, UI.

## Decisions

- **Esquema `zod` de la query**: `tipo` enum `BICI|PATINETE` opcional; `bateriaMin` cadena numérica convertida a número entre 0 y 100 opcional; `estacionId` y `soloDisponibles` como hasta ahora. Un fallo de validación produce 422 `{ code: 'FILTRO_INVALIDO', message }`.
- **Mensaje genérico**: `message` fijo en castellano ("Algún filtro de búsqueda no es válido."), sin volcar el error de `zod` ni el valor recibido.
- **Extensión CR1**: el esquema es un objeto al que el change de CR1 añadirá `estado` (valores válidos y `FILTRO_INVALIDO` para el resto). Hasta entonces el `estado` se sigue leyendo como ahora.
- **`soloDisponibles` y `estacionId`**: sin cambios; un `soloDisponibles` distinto de `true` se trata como ausente (supuesto: no está en la decisión 4).
- **Vacío**: `bateriaMin=` (cadena vacía) se trata como inválido, no como ausente (supuesto, evita ceros implícitos).
- **CA1 a CA3**: sin código; solo tests. Los "Dado" preparan P-001 `EN_USO` con `UPDATE` (decisión 8).
- **Códigos HTTP**: 422 para violaciones de la petición, como fija la decisión 2 de la Puerta 1 de CR1.

## Risks / Trade-offs

- [El 422 cambia un comportamiento que antes era permisivo] → es lo que pide la épica; los tests de US-3 usan solo valores válidos.
- [`bateriaMin=` vacío pasa de "ignorado" a 422] → supuesto marcado para la Puerta 2.
