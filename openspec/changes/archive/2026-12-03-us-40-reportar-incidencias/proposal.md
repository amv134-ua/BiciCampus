# Proposal

## Why

Hoy un vehículo con los frenos rotos sigue apareciendo «disponible» y nadie puede avisar. E4 pide que cualquiera reporte una incidencia sobre un vehículo, que una avería grave lo saque de circulación y que el viaje afectado no se cobre. Este es el primer bloque de E4 (US-40 a US-45, issues #53 a #58): reportar. La cola del operario (change B) y el panel de flota (change C) se construyen encima.

## What Changes

- `POST /api/vehiculos/:id/incidencias` con `{ tipo, descripcion }`: crea una incidencia `ABIERTA` (201) con la gravedad derivada del tipo (`FRENOS` y `PINCHAZO` son `GRAVE`; `BATERIA`, `LUCES`, `CADENA` y `OTRO`, `LEVE`). Cualquier usuario identificado, incluidos OPERARIO y GESTOR, sobre cualquier vehículo existente.
- Validaciones por este orden: usuario identificado → vehículo existe → petición (`PETICION_INVALIDA`) → descripción de 5 a 200 caracteres tras recortar (`DESCRIPCION_INVALIDA`) → `BATERIA` solo en patinete (`TIPO_NO_APLICABLE`) → duplicada (`INCIDENCIA_DUPLICADA`) → máximo 5 al día por usuario (`LIMITE_INCIDENCIAS`). Un rechazo no crea nada ni cambia ningún estado.
- Avería grave: el vehículo pasa a `AVERIADO`; si estaba `RESERVADO`, su reserva pasa al estado nuevo `CANCELADA`; si estaba `EN_USO`, el préstamo sigue y **al devolverlo** queda `AVERIADO`. Una avería leve no cambia nada.
- Devolución: si el titular reportó una incidencia `GRAVE` sobre ese vehículo durante su préstamo, el viaje se registra con `importeCent` 0 y `recargoCent` 0 (R7). `excedido` sigue la regla de E2 sin excepciones.
- La semilla incluye la incidencia de E4: `FRENOS`, `GRAVE`, `ABIERTA` sobre B-060, de u2, el 29-nov-2026, «Freno trasero sin respuesta».
- Interfaz: «Reportar incidencia» en cada vehículo y en el panel «Tu préstamo» (el vehículo en uso no sale en ninguna ficha) (desplegable de tipo y descripción), confirmación y errores con su `code`; los vehículos `AVERIADO` muestran «Desbloquear» deshabilitado (además del «Reservar» que ya lo está).

## Capabilities

### New Capabilities
- `incidencias`: reportar una incidencia sobre un vehículo (tipo, gravedad, validaciones R1 a R4, efecto en el estado del vehículo y en la reserva, semilla).

### Modified Capabilities
- `reservas`: requisito ADDED con el estado `CANCELADA` de la reserva anulada por una avería grave.
- `devoluciones`: requisito ADDED con el estado del vehículo al devolver (`AVERIADO` si hay avería grave sin resolver; `DISPONIBLE` si no).
- `tarifas`: requisito ADDED con el viaje sin cobro cuando el titular reporta una avería grave en marcha (R7).
- `interfaz-web`: requisitos ADDED con el formulario de reportar incidencia, los vehículos averiados con «Desbloquear» deshabilitado y el catálogo de mensajes de E4.

## Impact

- `apps/api/src/domain/incidencias.ts` (nuevo: tipos, gravedad, validaciones puras), `repositorio.ts` (alta atómica, consultas de duplicada/límite/avería grave, cambios en `devolverPrestamo`), `app.ts` (una ruta), `db/schema.ts` (tabla `incidencia`, estado `CANCELADA` en `reserva`), `db/seed.ts`, `domain/reservas.ts` (tipo `Reserva`), `domain/tarifas.ts` (parámetro de viaje sin cobro).
- `apps/web`: formulario en `TarjetaVehiculo`, `api.ts`, `errores.ts`.
- Sin dependencias nuevas. Fuera de alcance de este change: cola del operario y cambio de estado (change B, US-46 a US-48), panel (change C, US-49 a US-52), fotos adjuntas.
