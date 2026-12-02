# Spec Delta

## ADDED Requirements

### Requirement: Horario de servicio al reservar
Reservar SHALL permitirse solo de 07:00 a 22:00 en `Europe/Madrid`, todos los días, con el intervalo `[07:00, 22:00)`: a las 07:00 está permitido y a las 22:00 no. Fuera de horario, `POST /api/vehiculos/:id/reservar` MUST responder `FUERA_DE_SERVICIO` con HTTP 409, y el vehículo y las reservas MUST NOT cambiar. Esta regla se evalúa antes que el estado del vehículo.

#### Scenario: CA2 · Reservar de noche (R1)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 22:05 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 reserva B-003
- **THEN** recibe el error `FUERA_DE_SERVICIO`
- **AND** B-003 sigue `DISPONIBLE`

#### Scenario: CA3 · Reservar a las 07:00 en punto (R1)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 07:00 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 reserva B-003
- **THEN** la respuesta es 201

### Requirement: Usuario bloqueado al reservar
Un usuario bloqueado SHALL NOT poder reservar: `POST /api/vehiculos/:id/reservar` MUST responder `USUARIO_BLOQUEADO` con HTTP 409, y el vehículo y las reservas MUST NOT cambiar. Esta regla se evalúa después del estado del vehículo y antes del límite de una reserva o préstamo por usuario. El bloqueo se calcula como indica la capacidad `prestamos` (requisito «Usuario bloqueado al desbloquear»).

#### Scenario: CA6 · Usuario bloqueado intenta reservar (R3)
- **GIVEN** que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
- **WHEN** u3 reserva B-001
- **THEN** recibe el error `USUARIO_BLOQUEADO`
- **AND** B-001 sigue `DISPONIBLE`
