# Spec Delta

## ADDED Requirements

### Requirement: Orden de validación al reservar
Si al reservar fallan varias reglas a la vez, `POST /api/vehiculos/:id/reservar` SHALL responder con el error de la primera según el mismo orden que al desbloquear: R1 `FUERA_DE_SERVICIO`, R2 `VEHICULO_NO_DISPONIBLE`, R3 `USUARIO_BLOQUEADO`, R4 `PRESTAMO_ACTIVO`, R5 `BATERIA_INSUFICIENTE`. Un rechazo MUST NOT cambiar el vehículo ni las reservas. Los escenarios de cada par de reglas están en la capacidad `prestamos` (requisito «Orden de validación al desbloquear»).

#### Scenario: La hora va antes que el estado del vehículo al reservar (R1 antes que R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 22:05 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 reserva B-060
- **THEN** recibe el error `FUERA_DE_SERVICIO`
- **AND** B-060 sigue `AVERIADO` y no se crea ninguna reserva
