# Spec Delta

## ADDED Requirements

### Requirement: Desbloquear la propia reserva
Un vehículo `RESERVADO` por el mismo usuario con reserva vigente (`ahora < expiraEn`) SHALL poder desbloquearse: la respuesta es 201, el vehículo pasa a `EN_USO`, la reserva pasa a `CONSUMIDA` y el préstamo nace `EN_CURSO` con la estación que tenía el vehículo. Esa reserva MUST NOT contar como `PRESTAMO_ACTIVO` (R4).

#### Scenario: CA2 · Desbloquear la propia reserva dentro de plazo (R2, R6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:15 (Europe/Madrid), el estado semilla de E1 y que u1 reservó P-002 a las 09:10
- **WHEN** u1 desbloquea P-002
- **THEN** la respuesta es 201 y P-002 queda `EN_USO`
- **AND** la reserva queda `CONSUMIDA` y el préstamo queda `EN_CURSO` con `estacionOrigenId` ST-01

### Requirement: Reserva caducada al desbloquear
Si la última reserva del usuario sobre el vehículo está caducada (`CADUCADA`, o `ACTIVA` con `expiraEn <= ahora`) y el vehículo no ha cambiado de estado desde entonces, desbloquear SHALL responder `RESERVA_CADUCADA` con HTTP 409 sin crear préstamo ni cambiar el vehículo. Esta regla (R6) se evalúa después de la batería (R5).

#### Scenario: CA3 · Desbloquear una reserva expirada antes del mantenimiento (R6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:21 (Europe/Madrid), el estado semilla de E1, que u1 reservó P-002 a las 09:10 y que no se ha ejecutado el mantenimiento
- **WHEN** u1 desbloquea P-002
- **THEN** recibe el error `RESERVA_CADUCADA`
- **AND** u1 no tiene préstamo

#### Scenario: Desbloquear tras el mantenimiento (R6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:21 y que u1 reservó P-002 a las 09:10 y el mantenimiento ya ha caducado la reserva
- **WHEN** u1 desbloquea P-002
- **THEN** recibe el error `RESERVA_CADUCADA` y P-002 sigue `DISPONIBLE`

## MODIFIED Requirements

### Requirement: Solo se desbloquea un vehículo disponible
El vehículo SHALL estar `DISPONIBLE`, o `RESERVADO` por el propio usuario. En cualquier otro estado (reservado por otro usuario, en uso, averiado o `FUERA_DE_ESTACION`) desbloquear MUST responder `VEHICULO_NO_DISPONIBLE` con HTTP 409 y el vehículo MUST NOT cambiar.

#### Scenario: CA4 · Vehículo averiado (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u2 desbloquea B-060
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** B-060 sigue `AVERIADO`

#### Scenario: CA5 · Vehículo reservado por otro usuario (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 reservó P-003 a las 09:10
- **WHEN** u2 desbloquea P-003
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** P-003 sigue `RESERVADO` por u1

### Requirement: Orden de validación al desbloquear
Si al desbloquear fallan varias reglas a la vez, `POST /api/vehiculos/:id/desbloquear` SHALL responder con el error de la primera según este orden: R1 `FUERA_DE_SERVICIO`, R2 `VEHICULO_NO_DISPONIBLE`, R3 `USUARIO_BLOQUEADO`, R4 `PRESTAMO_ACTIVO`, R5 `BATERIA_INSUFICIENTE`, R6 `RESERVA_CADUCADA`. Un rechazo MUST NOT cambiar el vehículo ni los préstamos.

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
