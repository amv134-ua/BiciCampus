# Proposal

## Why

Sin límite, un usuario podría dejar patinetes fuera de estación sin freno. CR1 (C6; E2 R10) limita las devoluciones libres a 3 por usuario en las últimas 168 horas y avisa al usuario de que debe devolver en una estación (historia US-11, issue #12).

## What Changes

- Una devolución libre (`{ zonaId }`) de un usuario que ya tiene 3 devoluciones libres aceptadas en las últimas 168 horas responde `DEVOLUCION_LIBRE_BLOQUEADA` (HTTP 409, decisión 2 de CR1). El préstamo sigue en curso y el patinete `EN_USO` (decisión 6) (CA1).
- Ventana móvil de 168 horas hasta el reloj: una devolución anterior cuenta si su fin es estrictamente posterior a `ahora − 168 h` (decisión 5). Con 2 previas, la actual es la tercera y se permite (CA2); la de exactamente 168 h no cuenta (CA5); un minuto dentro sí (CA6); fuera de ventana no cuenta (CA4).
- Solo cuentan las devoluciones libres aceptadas: las rechazadas (p. ej. `ZONA_PROHIBIDA`) no (CA7).
- Orden de validación: `ZONA_PROHIBIDA` va antes que `DEVOLUCION_LIBRE_BLOQUEADA` (CA3, decisión 3). Con destino estación el límite no se aplica.
- Fuera de alcance: UI y cualquier otro límite o gestión del bloqueo por el gestor.

## Capabilities

### New Capabilities

(Ninguna.)

### Modified Capabilities
- `devoluciones`: requisito «Orden de validación al devolver» (nuevo `DEVOLUCION_LIBRE_BLOQUEADA` tras `ZONA_PROHIBIDA`) y nuevo requisito del límite de devoluciones libres.

## Impact

- Código: nueva comprobación pura del límite en `apps/api/src/domain/devoluciones.ts`, consulta del número de devoluciones libres recientes en `devolverPrestamo` (`repositorio.ts`) y el código en la ruta (`app.ts`). Sin cambios de esquema: se cuentan los préstamos `FINALIZADO` del usuario con `zona_destino_id` no nulo.
- Contrato: `DEVOLUCION_LIBRE_BLOQUEADA` es de CR1 (409 por la decisión 2).
- Depende de US-7 (devolución libre) y US-8 (orden de validación): sus PR (#67, #69) deben fusionarse antes.
- Decisiones aplicadas: Puerta 1 · CR1 (2, 3, 5, 6).
