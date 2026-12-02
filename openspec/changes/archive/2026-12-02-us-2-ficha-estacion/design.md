# Design

## Context

US-1 está archivada: existen `createApp(db)`, el esquema SQLite, la semilla y `apps/api/src/domain/estaciones.ts` (`vehiculosPresentes`, `calcularDisponibilidad`). La épica E1 y la Puerta 1 · E1 fijan las reglas; la Puerta 1 · CR1 no cambia US-2.

## Goals / Non-Goals

**Goals:**
- Ficha correcta que reutilice la disponibilidad ya implementada, con lógica en funciones puras.
- Representación de vehículo única para ficha y búsqueda (decisión 5 de E1).

**Non-Goals:**
- `GET /api/vehiculos`, filtros, UI, reservar.

## Decisions

- **Reutilizar dominio**: `calcularDisponibilidad` calcula los campos de disponibilidad; se añade `fichaEstacion(estacion, vehiculos)` que los combina con `vehiculos`, sin acceso a BD ni reloj.
- **Vehículos presentes**: se reutiliza `vehiculosPresentes` (`DISPONIBLE`, `RESERVADO`, `AVERIADO` con `estacionId` = estación). Así `EN_USO` y `FUERA_DE_ESTACION` (con `estacionId` null) no aparecen (decisión 6 de E1 y CR1 decisión 9).
- **Representación de vehículo**: función pura `representarVehiculo(v)` → `{ id, tipo, estado, bateria, reservable, marca }`. Regla: batería baja si `tipo = PATINETE` y `bateria < 20`; `reservable = estado === 'DISPONIBLE' && !bateriaBaja`; `marca = 'batería baja'` o `null`. US-3 y US-4 la reutilizan.
- **Supuesto a confirmar en Puerta 2**: `reservable = false` también para `RESERVADO` y `AVERIADO` (la épica solo fija `reservable` por batería en R6). Motivo: E0 critica las bicis averiadas aún "disponibles".
- **Orden**: por id con comparación de cadenas (`B-` antes que `P-`, 3 dígitos), no con colación; los ids no llevan tildes.
- **Errores**: estación inexistente o inactiva → 404 `ESTACION_NO_ENCONTRADA`, mismo formato `{ code, message }` que el resto de errores de negocio. El repositorio solo devuelve estaciones activas por id.
- **Repositorio**: `estacionActivaPorId(db, id)` y `vehiculosDeEstacion(db, estacionId)` con `bateria`; consultas parametrizadas.

## Risks / Trade-offs

- [`reservable` para estados no disponibles es un supuesto] → marcado para la Puerta 2; si se rechaza, solo cambia `representarVehiculo` y su test.
- [US-4 solapa en CA de batería baja] → US-2 implementa la función compartida; US-4 añade sus tests y el borde 20 (`P-017`).
