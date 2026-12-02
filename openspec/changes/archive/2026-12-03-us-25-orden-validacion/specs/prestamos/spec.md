# Spec Delta

## ADDED Requirements

### Requirement: Orden de validación al desbloquear
Si al desbloquear fallan varias reglas a la vez, `POST /api/vehiculos/:id/desbloquear` SHALL responder con el error de la primera según este orden: R1 `FUERA_DE_SERVICIO`, R2 `VEHICULO_NO_DISPONIBLE`, R3 `USUARIO_BLOQUEADO`, R4 `PRESTAMO_ACTIVO`, R5 `BATERIA_INSUFICIENTE`. Un rechazo MUST NOT cambiar el vehículo ni los préstamos.

#### Scenario: CA1 · La hora va antes que el estado del vehículo (R1 antes que R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 22:05 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 desbloquea B-060
- **THEN** recibe el error `FUERA_DE_SERVICIO`

#### Scenario: CA2 · La hora va antes que el bloqueo (R1 antes que R3)
- **GIVEN** que el reloj está fijado en el miércoles 25-nov-2026 a las 22:05 (Europe/Madrid), el estado semilla de E1 y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
- **WHEN** u3 desbloquea B-001
- **THEN** recibe el error `FUERA_DE_SERVICIO`

#### Scenario: CA3 · El estado del vehículo va antes que el bloqueo (R2 antes que R3)
- **GIVEN** que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
- **WHEN** u3 desbloquea B-060
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`

#### Scenario: CA4 · El estado del vehículo va antes que el préstamo activo (R2 antes que R4)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 en curso
- **WHEN** u1 desbloquea B-060
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`

#### Scenario: CA5 · El préstamo activo va antes que la batería (R4 antes que R5)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 en curso
- **WHEN** u1 desbloquea P-018
- **THEN** recibe el error `PRESTAMO_ACTIVO`
