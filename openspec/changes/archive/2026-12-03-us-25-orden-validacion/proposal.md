# Proposal

## Why

Cuando fallan varias reglas a la vez, el USUARIO debe ver siempre el mismo error prioritario (épica E2, historia US-25, issue #23): la tabla de E2 dice «si fallan varias reglas, se devuelve la primera según el orden de la tabla». US-22, US-23 y US-24 dejaron implementadas las cinco reglas de reservar y desbloquear (R1 a R5) con una lista ordenada compartida, pero ningún criterio fija todavía el orden entre ellas. Este change lo convierte en requisito verificable.

## What Changes

- Requisito de orden de validación: al reservar y al desbloquear, si fallan varias reglas se devuelve el error de la primera según R1 (`FUERA_DE_SERVICIO`) → R2 (`VEHICULO_NO_DISPONIBLE`) → R3 (`USUARIO_BLOQUEADO`) → R4 (`PRESTAMO_ACTIVO`) → R5 (`BATERIA_INSUFICIENTE`).
- Escenarios de desbloquear para los cinco pares con datos realistas: R1 antes que R2 (CA1), R1 antes que R3 (CA2), R2 antes que R3 (CA3), R2 antes que R4 (CA4) y R4 antes que R5 (CA5).
- Un escenario equivalente de reservar, sin id de criterio (R1 antes que R2), para dejar el orden cubierto en las dos operaciones.
- Los pares R3 antes que R4 y R5 antes que R6 no tienen escenario Gherkin (Puerta 1 · E2, decisión 9): se prueban como tests de dominio con datos preparados en el «Dado».
- No se espera código de producción nuevo: la lista de reglas ya está ordenada así. Si algún test revela otro orden, se corrige el código para cumplir la spec.
- Fuera de alcance: caducidad (US-26), devolver (US-27 a US-30) y UI.

## Capabilities

### New Capabilities

(Ninguna.)

### Modified Capabilities
- `prestamos`: se añade el requisito de orden de validación al desbloquear.
- `reservas`: se añade el requisito de orden de validación al reservar.

## Impact

- Solo tests en `apps/api/test/` (`orden.api.test.ts` y, para los pares sin escenario, `orden.domain.test.ts`); código de producción solo si un test descubre una discrepancia.
- Contrato: sin códigos nuevos.
- Decisiones aplicadas: Puerta 1 · E2 (4, 7 y 9), Puerta 2 · US-22, Puerta 2 · US-23 y Puerta 2 · US-24.
