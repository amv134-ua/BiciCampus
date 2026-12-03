# Design

## Context

E2 y E3 están archivados: reservar, desbloquear y devolver (`devolverPrestamo`, transacción única), tarifas (`calcularTarifa`), bloqueo y «Mi cuenta». Usuario por `X-Usuario-Id` (sin él, `ROL_NO_AUTORIZADO` 422); errores `409`/`422` con `{ code, message }`; la semilla ya deja B-060 `AVERIADO` pero sin incidencia que lo justifique; `reserva.estado` solo admite `ACTIVA`, `CONSUMIDA` y `CADUCADA`; un vehículo `AVERIADO` ya no es reservable ni desbloqueable y sigue ocupando dock. Decisiones de la Puerta 1 de E4 (1 a 17) ya incorporadas; ver `proposal.md`.

## Goals / Non-Goals

**Goals:** reportar incidencias (US-40 a US-45) con reglas puras, efecto en vehículo y reserva, devolución con avería grave sin cobro (R7), semilla y formulario en la ficha.

**Non-Goals:** cola del operario, `PATCH` de estado y `GET /incidencias` (change B); panel (change C); endpoint para listar incidencias; fotos.

## Decisions

1. **Dominio puro en `domain/incidencias.ts`:** `gravedadDeTipo(tipo)`, `validarReporte({ tipo, descripcion, vehiculoTipo, duplicada, reportadasHoy })` con el orden petición → descripción → tipo aplicable → duplicada → límite, `validarDescripcion` (recorta y cuenta caracteres con `[...texto].length`, de modo que un emoji cuenta como uno) y `siguienteIdIncidencia(ids)` (`INC-NNNN`, como `RES-`/`PR-`). Constantes `LIMITE_DIARIO = 5`, `MIN = 5`, `MAX = 200`.
2. **Orden y HTTP** (decisiones 2 y 3 de la Puerta 1 de E4): usuario → vehículo (reutiliza `usuarioYVehiculo` de `app.ts`) → `PETICION_INVALIDA` (cuerpo ausente, mal formado o no objeto; `tipo` ausente, no textual o fuera de los seis valores; 422) → `DESCRIPCION_INVALIDA` (422; ausente, no textual o fuera de 5–200 tras recortar) → `TIPO_NO_APLICABLE` (422) → `INCIDENCIA_DUPLICADA` (409) → `LIMITE_INCIDENCIAS` (409). Una descripción inválida junto a un tipo no aplicable da `DESCRIPCION_INVALIDA` (escenario añadido `[US-40] CA10`).
3. **Alta atómica** (`reportarIncidencia` en `repositorio.ts`, una transacción): relee el vehículo, valida (duplicada: misma `usuario_id`, `vehiculo_id`, `tipo` con `estado IN ('ABIERTA','EN_REPARACION')`; límite: incidencias del usuario cuyo `creada_en` cae en `diaMadrid(ahora)`, de cualquier estado; mismo patrón que `importePagadoEnElDia`), inserta y aplica R5. Un rechazo no escribe nada. Cierra el patrón de M2 de US-22 también aquí.
4. **R5 al reportar `GRAVE`:** `RESERVADO` → `AVERIADO` y la reserva `ACTIVA` de ese vehículo → `CANCELADA`; `DISPONIBLE` → `AVERIADO`; `AVERIADO` y `EN_USO` no cambian. La estación no se toca. `LEVE` no escribe nada más que la incidencia (R6).
5. **Estado `CANCELADA`:** se añade al tipo `Reserva` y al `CHECK` de `reserva.estado`. Como `CREATE TABLE IF NOT EXISTS` no modifica una base ya creada, `crearEsquema` detecta si el SQL de `reserva` en `sqlite_master` no contiene `CANCELADA` y reconstruye la tabla (renombrar, crear, copiar, borrar) en una transacción; ninguna otra tabla la referencia. Descartado: exigir borrar `data/bicicampus.db` a cada persona del equipo.
6. **Tabla `incidencia`:** `id`, `vehiculo_id` (FK), `usuario_id` (FK), `tipo` y `gravedad` y `estado` con `CHECK`, `descripcion`, `creada_en`, `resuelta_en` nulo. `creada_en` en ISO UTC como el resto. La semilla borra `incidencia` antes que `vehiculo` (FK) e inserta `INC-0001`: u2, B-060, `FRENOS`, `GRAVE`, `ABIERTA`, `2026-11-29T09:00:00.000Z` (la hora no la fija la épica; se elige 09:00 UTC), «Freno trasero sin respuesta».
7. **Devolución (R5 al devolver y R7):** `devolverPrestamo` ya valida y escribe en una transacción; se añaden dos consultas en ella. (a) **`AVERIADO` si el vehículo tiene alguna incidencia `GRAVE` sin resolver**, en lugar del `DISPONIBLE` fijo: es la regla más simple y coherente con R11 («AVERIADO mientras quede una grave») y cubre sola el caso sin escenario «resolver la última grave con el vehículo aún `EN_USO`» (queda `EN_USO` y al devolver sale `DISPONIBLE`; escenario `[US-43] CA9`). (b) **Sin cobro** si existe una incidencia `GRAVE` con `usuario_id` = titular, `vehiculo_id` = el del préstamo y `creada_en >= inicio` del préstamo. `calcularTarifa` recibe un parámetro opcional `sinCobro` que fuerza `importeCent` 0, `recargoCent` 0 y `totalCent` 0 y deja `bonoAplicado` como lo calcularía (suposición, sin escenario que lo fije); `excedido` no se toca (decisión 8).
8. **Los dos casos sin escenario (decisión 13 de la Puerta 1), para aprobar en la Puerta 2:**
   - *Avería grave sobre un vehículo `FUERA_DE_ESTACION`:* pasa a `AVERIADO` conservando `zona_id` y sin estación (R5 literal, sin excepción de estado); escenario añadido `[US-42] CA9`. La salida de ese estado (volver a `DISPONIBLE` al resolver) la fija el change B, que tendrá que decidir dónde queda un vehículo sin estación.
   - *Resolver la última grave con el vehículo `EN_USO`:* se resuelve con el punto 7(a): no hace falta lógica en el cambio de estado; el change B solo pasa a `DISPONIBLE` si el vehículo está `AVERIADO`.
9. **Interfaz:** botón «Reportar incidencia» en `TarjetaVehiculo` (ficha y búsqueda) que despliega un formulario con `label` en «Tipo de incidencia» y «Descripción». `api.ts` gana `reportarIncidencia`; los errores usan `AvisoError` (scroll y foco, decisión 4 de «Interfaz»); `errores.ts` añade `DESCRIPCION_INVALIDA`, `TIPO_NO_APLICABLE`, `INCIDENCIA_DUPLICADA` y `LIMITE_INCIDENCIAS`. La descripción no se valida en el cliente (como el filtro de batería, decisión 1 de la Puerta 2 de `ui-e1-e2`). «Desbloquear» pasa a deshabilitarse solo con `AVERIADO` (`US-42`: «Reservar» ya se deshabilita por `reservable`). Tras guardar se recargan los datos visibles (la ficha muestra el vehículo averiado).
10. **Escenarios añadidos a los de las historias** (no cambian ningún Gherkin aprobado): `[US-40] CA10` (orden descripción antes que tipo), `[US-40] CA11` (semilla), `[US-42] CA9` (fuera de estación) y `[US-43] CA9` (resolver estando en uso). Las historias quedan intactas en `docs/trabajo/historias-E4.md`.

## Risks / Trade-offs

- [Reconstruir `reserva` en una base existente] → una sola transacción, solo si falta `CANCELADA`, con test sobre una base creada con el esquema antiguo.
- [`devolverPrestamo` crece] → la lógica de decisión va en funciones puras (`estadoAlDevolver`, `sinCobroPorAveria`) con test de dominio; el repositorio solo consulta.
- [`AVERIADO` sin estación (fuera de estación)] → no es alcanzable hoy (la devolución libre, US-7, aún no existe); se documenta y queda para el change B.
- [Incidencia de otro usuario con avería grave antes del viaje] → imposible por R2 de E2 (un `AVERIADO` no se desbloquea); `creada_en >= inicio` basta.
- [Cuenta de 5 al día con zona horaria] → se usa `diaMadrid`, igual que el tope de tarifas; test en el cambio de día (CA3).
