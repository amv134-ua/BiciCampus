# Spec Delta

## ADDED Requirements

### Requirement: Horario de servicio al desbloquear
Desbloquear SHALL permitirse solo de 07:00 a 22:00 en `Europe/Madrid`, todos los días, con el intervalo `[07:00, 22:00)`: a las 22:00 ya no está permitido. Fuera de horario, `POST /api/vehiculos/:id/desbloquear` MUST responder `FUERA_DE_SERVICIO` con HTTP 409, y el vehículo y los préstamos MUST NOT cambiar. Esta regla se evalúa antes que el estado del vehículo.

#### Scenario: CA1 · Desbloquear de noche (R1)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 22:05 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 desbloquea B-003
- **THEN** recibe el error `FUERA_DE_SERVICIO`
- **AND** B-003 sigue `DISPONIBLE`

#### Scenario: CA4 · Desbloquear a las 22:00 en punto (R1)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 22:00 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 desbloquea B-003
- **THEN** recibe el error `FUERA_DE_SERVICIO`

### Requirement: Usuario bloqueado al desbloquear
Un usuario bloqueado SHALL NOT poder desbloquear: `POST /api/vehiculos/:id/desbloquear` MUST responder `USUARIO_BLOQUEADO` con HTTP 409, y el vehículo y los préstamos MUST NOT cambiar. Esta regla se evalúa después del estado del vehículo y antes del límite de una reserva o préstamo por usuario.

#### Scenario: CA5 · Usuario bloqueado intenta desbloquear (R3)
- **GIVEN** que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
- **WHEN** u3 desbloquea B-001
- **THEN** recibe el error `USUARIO_BLOQUEADO`
- **AND** B-001 sigue `DISPONIBLE`

### Requirement: Cálculo del bloqueo
El bloqueo no se guarda como estado: se calcula a partir de los préstamos `excedido` del usuario. El instante de exceso de un préstamo SHALL ser su `fin` si lo tiene o, si sigue en curso, su `inicio` más 4 horas. Dos préstamos excedidos con instantes de exceso a no más de 30 días entre sí SHALL bloquear al usuario desde el instante del segundo exceso hasta 7 días después; el bloqueo está activo mientras `ahora` esté en `[segundo exceso, segundo exceso + 7 días)`.

#### Scenario: Un solo exceso no bloquea
- **GIVEN** que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10 (Europe/Madrid) y que u3 tiene un único préstamo excedido el 20-nov
- **WHEN** u3 desbloquea B-001
- **THEN** la respuesta es 201

#### Scenario: El bloqueo termina a los 7 días
- **GIVEN** que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov a las 10:00 y que el reloj está fijado el viernes 27-nov-2026 a las 10:00 (Europe/Madrid)
- **WHEN** u3 desbloquea B-001
- **THEN** la respuesta es 201
