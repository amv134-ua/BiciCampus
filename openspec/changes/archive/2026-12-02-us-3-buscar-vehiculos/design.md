# Design

## Context

US-1 y US-2 están archivadas: `createApp(db)`, esquema, semilla y `apps/api/src/domain/estaciones.ts` (`representarVehiculo`, `vehiculosPresentes`). Fuente: `docs/epicas/E1.md` (R5, R7) y Puerta 1 · E1. El CR1 modifica US-3 (CA7 a CA10) en un change posterior.

## Goals / Non-Goals

**Goals:**
- `GET /api/vehiculos` correcto con filtros combinables y lógica en una función pura.
- Dejar abierta la extensión de CR1 (filtro `estado`, `zonaId`, `zonaNombre`) sin rehacer.

**Non-Goals:**
- Validación y 422 `FILTRO_INVALIDO` (US-5), UI, zonas.

## Decisions

- **Capacidad nueva `vehiculos`** (no se añade a `estaciones`): la búsqueda es un catálogo de vehículos, con límite propio frente a la ficha y al listado de estaciones, y el CR1 la modificará (`estado`, zona). Alternativa descartada: ampliar `estaciones`, que mezclaría estación y catálogo. **A confirmar en Puerta 2.**
- **Dominio puro**: `buscarVehiculos(vehiculos, filtros)` en `apps/api/src/domain/vehiculos.ts`; sin BD ni reloj. Filtra con Y, ordena por id (comparación de cadenas) y aplica `representarVehiculo`.
- **Filtros**: `tipo` exacto; `estacionId` exacto sobre el `estacionId` del vehículo (un `EN_USO` con `estacionId` null no aparece al filtrar por estación, decisión 6); `soloDisponibles` solo si vale `true` y deja `estado = DISPONIBLE`; `bateriaMin` descarta las bicis y los patinetes con `bateria < bateriaMin` o null.
- **Respuesta**: `{ id, tipo, estado, bateria, reservable, marca, estacionId }[]`. `estacionId` solo está en la búsqueda, para distinguir `EN_USO` y, tras el CR1, `FUERA_DE_ESTACION`; la ficha no cambia.
- **Estación inactiva (R1)**: los vehículos de una estación inactiva no se muestran. La semilla no los tiene, pero la consulta SQL los excluye (LEFT JOIN con `estacion.activa = 1` o `estacion_id IS NULL`).
- **Parseo de query**: solo se interpretan valores válidos (`tipo` en BICI o PATINETE, `bateriaMin` numérico). El comportamiento con valores inválidos es de US-5 y no se especifica ni se testea aquí.
- **Repositorio**: `todosLosVehiculos(db)` con consulta parametrizada.
- **Extensión CR1**: `Filtros` es un objeto abierto; `estado` y los campos de zona se añaden en el change de CR1 sobre la spec `vehiculos`.

## Risks / Trade-offs

- [Comportamiento con filtros inválidos sin definir hasta US-5] → fuera de alcance explícito.
- [`vehiculos` es una capacidad nueva que el CR1 modificará] → al archivar nace la spec vigente y el change de CR1 parte de ella.
- [`estacionId` extra frente a la ficha] → la decisión 5 exige los mismos campos de vehículo; los comunes coinciden y `estacionId` es adicional.
