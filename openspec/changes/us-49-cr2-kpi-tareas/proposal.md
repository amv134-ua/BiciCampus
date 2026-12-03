# Proposal

## Why

El panel de flota (US-49 a US-52, entregado en E4) no dice nada del rebalanceo: el GESTOR no sabe cuántas tareas de campo siguen abiertas ni cuánto se tarda en resolverlas. CR2 (`docs/epicas/CR2.md`, regla W11) añade al panel dos indicadores, **Tareas abiertas** y **Tiempo medio de resolución**, sin renombrar ningún campo existente. Es la única historia existente que CR2 modifica (US-49, issue #62, ya cerrado; escenarios CA9 a CA14 en `docs/trabajo/historias-CR2.md`, sección «Modifica US-49»).

## What Changes

- `GET /api/panel` (solo `GESTOR`) gana dos campos enteros: `tareasAbiertas` (número de tareas `PENDIENTE` y `ASIGNADA`) y `tiempoMedioResolucionMin` (media, en minutos enteros con la mitad hacia arriba, de `hechaEn − creadaEn` de las tareas `HECHA` con `hechaEn` estrictamente posterior a ahora − 168 h; 0 si no hay ninguna). Los campos existentes no cambian de nombre ni de valor.
- Interfaz: la fila de indicadores de «Panel de flota» muestra «Tareas abiertas 3» y «Tiempo medio de resolución 45 min» junto a «Disponibilidad», «Viajes hoy», «Ingresos» e «Incidencias».
- Cambio en tests existentes, previsto y aceptado por ser el cambio de requisitos: la aserción de `[US-49] CA1` sobre el cuerpo completo (`panel.api.test.ts`: lista `CAMPOS` y `toEqual` del cuerpo) incluye los dos campos nuevos con valor 0; el valor de los campos existentes no cambia.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `panel`: requisito MODIFIED «Forma de la respuesta del panel» (dos campos más; escenario nuevo de la semilla) y requisitos ADDED para «Tareas abiertas» y «Tiempo medio de resolución».
- `interfaz-web`: requisito ADDED con los dos indicadores nuevos en la fila del panel.

## Impact

- `apps/api/src/domain/panel.ts` (dos funciones puras), `repositorio.ts` (`datosDelPanel` lee la tabla `tarea`) y `app.ts` sin cambios de ruta.
- `apps/web`: tipo `Panel` en `api.ts` y `PanelFlota.tsx`.
- Sin cambios de esquema, semilla ni dependencias. No depende de que US-18 esté fusionada: solo lee `tarea`; los tests insertan las filas de su «Dado».
- Fuera de alcance: filtros por tipo de tarea, histórico, gráficas, tiempo medio por operario.
