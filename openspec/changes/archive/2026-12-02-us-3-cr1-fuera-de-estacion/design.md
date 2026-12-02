# Design

## Context

El change original de US-3 está archivado: la spec vigente `openspec/specs/vehiculos/spec.md` y el código (`buscarVehiculos` en `apps/api/src/domain/vehiculos.ts`, `GET /api/vehiculos`, `todosLosVehiculos`) existen. El esquema ya tiene `zona` y `vehiculo.zona_id` con FK (US-1). Fuentes: `docs/trabajo/historias-CR1.md` (US-3 CA7 a CA10), Puerta 1 · CR1 decisiones 8 y 9.

## Goals / Non-Goals

**Goals:**
- Filtro `estado` combinable con Y y campos `zonaId` y `zonaNombre` en el catálogo.
- Un `FUERA_DE_ESTACION` no aparece al filtrar por estación ni en ninguna ficha.

**Non-Goals:**
- Validación del `estado` y `FILTRO_INVALIDO` (US-5 CA7 de CR1), crear zonas, devolver y recoger, UI.

## Decisions

- **Delta MODIFIED sobre `vehiculos`**: se reescriben los dos requisitos existentes con sus escenarios previos intactos (CA1 a CA6) y se añaden CA7 a CA10. No hay capacidad nueva.
- **Dominio**: `Filtros` gana `estado?: EstadoVehiculo`; `buscarVehiculos` añade `v.estado !== filtros.estado` al filtrado con Y. `VehiculoConBateria` gana `zonaId` y `zonaNombre` (null por defecto); el resultado `VehiculoBusqueda` los incluye. La ficha usa `representarVehiculo` y no cambia.
- **Zona solo si `FUERA_DE_ESTACION`**: `zonaId` y `zonaNombre` salen null si el estado no es `FUERA_DE_ESTACION`, aunque la fila tuviera `zona_id`. Así se cumple la decisión 9 sin depender del dato.
- **Repositorio**: `todosLosVehiculos` añade `LEFT JOIN zona z ON z.id = v.zona_id` y selecciona `v.zona_id AS zonaId`, `z.nombre AS zonaNombre`. La condición de estaciones inactivas se mantiene; un `FUERA_DE_ESTACION` tiene `estacion_id` NULL y se incluye.
- **`soloDisponibles`**: sin cambios de código (`estado = DISPONIBLE` ya excluye `FUERA_DE_ESTACION`); CA8 lo fija con un test.
- **`estado` con `soloDisponibles`**: se combinan con Y; `estado=FUERA_DE_ESTACION&soloDisponibles=true` da lista vacía. Es consecuencia de la regla, sin caso propio.
- **Parseo**: `estado` solo se interpreta si es uno de los cinco valores válidos; si no, se ignora. El 422 `FILTRO_INVALIDO` queda para US-5 y no se testea aquí.
- **Tests**: los "Dado" preparan `P-017` fuera de estación con `UPDATE` (Puerta 1 · E1 decisión 8): `estado = 'FUERA_DE_ESTACION'`, `estacion_id = NULL`, `zona_id = 'Z-01'`. La semilla no se toca.

## Risks / Trade-offs

- [Valores inválidos de `estado` se ignoran hasta US-5] → está fuera de alcance explícito y el estado no válido no rompe nada.
- [Campos `zonaId` y `zonaNombre` en la búsqueda pero no en la ficha] → coherente con la decisión 9: la ficha no muestra vehículos fuera de estación.
- [El `Purpose` de `vehiculos` sigue como `TBD`] → ajeno a este change; se puede rellenar aparte.
