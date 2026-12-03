# Proposal

## Why

Las estaciones se llenan justo cuando más gente necesita devolver, así que el CR1 permite devolver un patinete en una zona libre en lugar de una estación (CR1 C2, C4 y C5; historia US-7, issue #7). Hoy `POST /api/prestamos/:id/devolver` solo admite `{ estacionId }`.

## What Changes

- La devolución admite `{ zonaId }` en lugar de `{ estacionId }` (devolución libre). Con una zona, el préstamo queda `FINALIZADO` con `zonaDestinoId` igual a la zona y `estacionDestinoId` nulo (decisión 10 de CR1); el patinete queda `FUERA_DE_ESTACION` en esa zona, sin estación y sin ocupar dock (CA1).
- Solo los patinetes pueden hacer devolución libre: una bici recibe `DEVOLUCION_LIBRE_NO_PERMITIDA` (HTTP 422) y nada cambia (CA2).
- La devolución libre suma 1,00 € a `recargoCent`, separado de `importeCent`; el recargo no se descuenta con el bono ni cuenta para el tope diario, y se suma al de exceso (CA1, CA3, CA4, CA5; decisión 4 de CR1).
- La batería baja con la misma fórmula de E2 (CA1).
- El cuerpo debe llevar exactamente uno de `estacionId` o `zonaId`; si no, `PETICION_INVALIDA`. Los escenarios de ambos y de ninguno son de US-8.
- Fuera de alcance, para US-8 y US-11: `ZONA_NO_ENCONTRADA`, `ZONA_PROHIBIDA`, el control de 3 devoluciones libres (`DEVOLUCION_LIBRE_BLOQUEADA`) y sus escenarios de orden. Tampoco recoger (US-9), reservar fuera de estación (US-10) ni UI.
- **Aviso:** hasta que se fusione US-8, una devolución con `zonaId` no comprueba que la zona exista ni que no sea prohibida. US-7 y US-8 deben fusionarse juntas.

## Capabilities

### New Capabilities

(Ninguna.)

### Modified Capabilities
- `devoluciones`: devolución libre, recargo y cuerpo con estación o zona.

## Impact

- Código: `apps/api/src/domain/devoluciones.ts` (destino zona y regla de tipo de vehículo), `repositorio.ts` (`devolverPrestamo` admite zona, deja el vehículo `FUERA_DE_ESTACION` con su zona y pasa `otrosRecargosCent`), `app.ts` (esquema del cuerpo y mapeo del nuevo código). Sin cambios de esquema (ya existen `zona_id` y `zona_destino_id`).
- Contrato: `DEVOLUCION_LIBRE_NO_PERMITIDA` es del CR1.
- Decisiones aplicadas: Puerta 1 · CR1 (2, 3, 4, 6, 10, 11) y Puertas 2 de US-27 a US-30 y US-31.
