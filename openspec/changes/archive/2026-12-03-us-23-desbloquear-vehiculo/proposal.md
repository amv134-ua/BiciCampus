# Proposal

## Why

El USUARIO quiere desbloquear un vehículo disponible, sin reservarlo antes, para empezar el préstamo en segundos (épica E2, historia US-23, issue #21). US-22 dejó las tablas `reserva` y `prestamo`, el reloj inyectable y la identificación por `X-Usuario-Id`, pero aún no se puede crear un préstamo. US-27 a US-30 (devolver, batería, excedido) y US-9 a US-11 de CR1 se apoyan en el préstamo que nace aquí.

## What Changes

- Nuevo `POST /api/vehiculos/:id/desbloquear` → 201 con el préstamo `{ id, codigo, vehiculoId, usuarioId, estacionOrigenId, estacionDestinoId, inicio, fin, minutos, estado, excedido }`. El préstamo queda `EN_CURSO` con `inicio` igual a la hora del reloj, `estacionOrigenId` la estación del vehículo, `estacionDestinoId`, `fin` y `minutos` nulos y `excedido` false; el vehículo pasa a `EN_USO` y deja de estar en la estación (E1: un vehículo `EN_USO` no tiene estación).
- Código legible del préstamo: `BC-` más 4 caracteres alfanuméricos en mayúsculas, único (diccionario de `Prestamo`).
- Reglas de este change, en el orden de la tabla de E2: R2 (el vehículo debe estar `DISPONIBLE`) → `VEHICULO_NO_DISPONIBLE`; R4 (una sola reserva o préstamo en curso por usuario) → `PRESTAMO_ACTIVO`; R5 (patinete con batería ≥ 20 %) → `BATERIA_INSUFICIENTE`. Se reutilizan las mismas reglas que al reservar.
- Estados HTTP según la decisión 4 de la Puerta 1 · E2: 409 para esos tres códigos; 404 `VEHICULO_NO_ENCONTRADO`; 422 `ROL_NO_AUTORIZADO` sin usuario identificado (igual que US-22).
- Un rechazo no cambia ni el vehículo ni los préstamos (decisión 7).
- Fuera de alcance: desbloquear un vehículo `RESERVADO` por el mismo usuario y consumir su reserva (R2 «mismo usuario», US-26), R1 y R3 (US-24), orden global de validación (US-25), caducidad (US-26), `FUERA_DE_ESTACION` (US-10), devolver (US-27 a US-30) y UI.

## Capabilities

### New Capabilities
- `prestamos`: creación del préstamo al desbloquear un vehículo disponible (US-27 a US-30 ampliarán esta capacidad al devolver).

### Modified Capabilities

(Ninguna. `reservas`, `vehiculos` y `estaciones` no cambian su contrato.)

## Impact

- Código nuevo en `apps/api`: `src/domain/prestamos.ts`, ampliación de `src/domain/reservas.ts` (reutiliza sus reglas), `src/repositorio.ts` y `src/app.ts`, y tests `test/prestamos.*.test.ts`. Sin cambios de esquema: las tablas existen desde US-22.
- Contrato: endpoint `POST /api/vehiculos/:id/desbloquear`; sin códigos nuevos.
- Decisiones aplicadas: Puerta 1 · E2 (4, 7, 8 y 14), Puerta 2 · US-6 y Puerta 2 · US-22.
