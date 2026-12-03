# Design

## Context

`devolverPrestamo` (US-27 a US-31) valida titular, préstamo en curso, estación y dock, finaliza, calcula la tarifa con `calcularTarifa` (que ya acepta `otrosRecargosCent`), baja la batería y deja el vehículo `DISPONIBLE` en la estación. El esquema ya tiene `vehiculo.zona_id` y `prestamo.zona_destino_id`, y las zonas semilla Z-01 (libre), Z-02 (prohibida) y Z-03 (libre). Motivación y alcance: ver `proposal.md`; requisitos en `specs/devoluciones/spec.md`. Decisiones aplicadas: Puerta 1 · CR1 (2, 3, 4, 6, 10, 11).

## Goals / Non-Goals

**Goals:**
- Devolver un patinete en una zona, con estado `FUERA_DE_ESTACION`, recargo de 1,00 € separado y batería descontada.

**Non-Goals:**
- Zona inexistente o prohibida y petición con ambos destinos (US-8), límite de devoluciones libres (US-11), recoger (US-9), reservar fuera de estación (US-10), UI.

## Decisions

- **Cuerpo**: zod acepta `{ estacionId }` o `{ zonaId }` (exactamente uno, texto); cualquier otra combinación, `PETICION_INVALIDA` 422. La ruta pasa a `devolverPrestamo` un destino `{ tipo: 'ESTACION', id } | { tipo: 'ZONA', id }`.
- **Regla pura**: `validarDevolucion` recibe el destino y el tipo de vehículo; el orden es titular → préstamo en curso → (zona) `DEVOLUCION_LIBRE_NO_PERMITIDA` si el vehículo no es patinete → estación operativa → dock. El código nuevo se mapea a 422 (decisión 2 de CR1).
- **Finalización en zona**: nueva función pura que devuelve el préstamo con `zonaDestinoId` y `estacionDestinoId` nulo, con los mismos `minutos` y `excedido`; `finalizarPrestamo` conserva su comportamiento en estación.
- **Efecto en el vehículo**: el `UPDATE` deja `estado = 'FUERA_DE_ESTACION'`, `estacion_id = NULL` y `zona_id` con la zona; no cuenta como presente en ninguna estación (`OCUPAN_DOCK` ya excluye este estado).
- **Tarifa**: `calcularTarifa` se llama con `otrosRecargosCent: 100` en la devolución libre; el importe, el bono y el tope no cambian, así que el recargo no se descuenta ni cuenta para el tope. Se registra en `prestamo.recargo_cent` como el de estación.
- **Atomicidad**: todo en la misma transacción de `devolverPrestamo`; un rechazo no escribe nada.
- **Tests**: `[US-7] CA1` a `CA5` (CA4 con un préstamo previo finalizado de 600 céntimos hoy) y tests de dominio de la regla de tipo y del orden.

## Risks / Trade-offs

- [Hasta US-8 una zona inexistente o prohibida no se rechaza] → US-7 y US-8 se fusionan juntas; se avisa en la PR.
- [La batería se descuenta igual que en estación] → Es la regla R11 de E2, sin cambio por CR1.
