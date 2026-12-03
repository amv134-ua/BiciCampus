# Proposal

## Why

El GESTOR no tiene forma de ver cómo está la flota hoy. E4 pide un panel de indicadores (disponibilidad, viajes e ingresos del día, incidencias abiertas y estaciones con más salidas). Es el tercer bloque de E4 (US-49 a US-52, issues #62 a #65) y se hace antes que la cola del operario porque CR2 (W11) le añade dos KPI y necesita el panel construido. El change A (`us-40-reportar-incidencias`, ya archivado) dejó la tabla `incidencia` y el estado `AVERIADO` que el panel lee.

## What Changes

- `GET /api/panel` (solo `GESTOR`; sin usuario o con otro rol, `ROL_NO_AUTORIZADO` 422) responde 200 con cuatro bloques calculados con el reloj inyectable y el día natural en `Europe/Madrid`:
  - **Disponibilidad:** vehículos `DISPONIBLE` ÷ (vehículos totales − `AVERIADO`) × 100 con 1 decimal; con denominador 0, 0,0 (US-49).
  - **Viajes e ingresos de hoy:** préstamos con `inicio` hoy (en curso y finalizados) y suma de `importeCent` + `recargoCent` de los `FINALIZADO` con `fin` hoy, en céntimos (US-50).
  - **Incidencias abiertas:** `ABIERTA` + `EN_REPARACION` con desglose `GRAVE`/`LEVE` (US-51).
  - **Top 3 estaciones:** las 3 con más salidas (`estacionOrigenId`) en los últimos 7 días (ventana estrictamente posterior a ahora − 7 días), empate por id ascendente, un préstamo en curso cuenta (US-52).
- Interfaz: vista «Panel de flota · hoy dd/mm» con los indicadores en fila, accesible desde la cabecera solo cuando el usuario elegido es GESTOR; ingresos en euros con coma y disponibilidad con coma decimal.

## Capabilities

### New Capabilities
- `panel`: consulta de los indicadores de la flota para el GESTOR (acceso por rol, disponibilidad, viajes e ingresos de hoy, incidencias abiertas, top 3 de estaciones por salidas).

### Modified Capabilities
- `interfaz-web`: requisitos ADDED con la vista «Panel de flota» (acceso solo para GESTOR, indicadores y formato) y con su catálogo de estados (cargando, error, sin salidas).

## Impact

- `apps/api/src/domain/panel.ts` (nuevo: funciones puras de disponibilidad, ingresos, desglose y top 3), `repositorio.ts` (una consulta que reúne los datos del panel), `app.ts` (una ruta).
- `apps/web`: componente `PanelFlota`, `api.ts`, botón en `Cabecera`/`App`.
- Sin cambios de esquema, de semilla ni dependencias nuevas. Fuera de alcance: la cola del operario (change B, US-46 a US-48), los KPI de CR2 (W11, tareas abiertas y tiempo medio de resolución), gráficas históricas de más de 7 días.
