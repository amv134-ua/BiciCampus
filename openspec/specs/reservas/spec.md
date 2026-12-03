# reservas Specification

## Purpose

Permite reservar un vehículo disponible durante 10 minutos antes de desbloquearlo, con las reglas de estado del vehículo, límite por usuario y batería mínima.

## Requirements

### Requirement: Reservar un vehículo disponible
`POST /api/vehiculos/:id/reservar` SHALL, para un usuario identificado y un vehículo `DISPONIBLE` que cumpla las reglas, responder 201 con la reserva `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado }`. La reserva SHALL quedar `ACTIVA` con `expiraEn` igual a `creadaEn` más 10 minutos, y el vehículo SHALL pasar a `RESERVADO` manteniendo su estación.

#### Scenario: CA1 · Reserva de un patinete (R2, R6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 reserva P-002 con `POST /api/vehiculos/P-002/reservar`
- **THEN** la respuesta es 201 y P-002 queda `RESERVADO` hasta las 09:20
- **AND** existe una reserva `ACTIVA` de u1 sobre P-002 con `creadaEn` 09:10 y `expiraEn` 09:20

### Requirement: Una reserva o préstamo en curso por usuario
Un usuario SHALL tener como máximo una reserva vigente o un préstamo en curso. Si ya tiene una, reservar MUST responder `PRESTAMO_ACTIVO` con HTTP 409 y MUST NOT cambiar el vehículo solicitado. Una reserva está vigente mientras `ahora < expiraEn`.

#### Scenario: CA2 · Reservar con un préstamo en curso (R4)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 tiene B-001 en curso
- **WHEN** u1 reserva B-002
- **THEN** recibe el error `PRESTAMO_ACTIVO`
- **AND** B-002 sigue `DISPONIBLE`

#### Scenario: CA6 · Reservar teniendo ya una reserva activa (R4)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 tiene una reserva `ACTIVA` sobre P-002
- **WHEN** u1 reserva B-002
- **THEN** recibe el error `PRESTAMO_ACTIVO`
- **AND** B-002 sigue `DISPONIBLE` y P-002 sigue `RESERVADO`

### Requirement: Solo se reserva un vehículo disponible
El vehículo SHALL estar `DISPONIBLE`. En cualquier otro estado (`RESERVADO`, `EN_USO`, `AVERIADO`, `FUERA_DE_ESTACION`) reservar MUST responder `VEHICULO_NO_DISPONIBLE` con HTTP 409 y el vehículo MUST NOT cambiar.

#### Scenario: CA3 · Reservar un vehículo ya reservado por otro usuario (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 tiene reservado P-003
- **WHEN** u2 reserva P-003
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** P-003 sigue `RESERVADO` por u1

#### Scenario: CA4 · Reservar un vehículo averiado (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u2 reserva B-060
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** B-060 sigue `AVERIADO`

#### Scenario: US-10 CA1 · Reservar un vehículo fuera de estación (C4)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:55 (Europe/Madrid), el estado semilla de E1 y que P-017 está `FUERA_DE_ESTACION` en la zona Z-01
- **WHEN** u2 reserva P-017
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** P-017 sigue `FUERA_DE_ESTACION` en Z-01 y no se crea ninguna reserva

### Requirement: Batería mínima al reservar un patinete
Un patinete SHALL tener batería mayor o igual que 20 % para reservarse. Con menos, reservar MUST responder `BATERIA_INSUFICIENTE` con HTTP 409 y el patinete MUST NOT cambiar. Una bici no tiene batería y no se somete a esta regla.

#### Scenario: CA5 · Reservar un patinete con batería insuficiente (R5)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 reserva P-018
- **THEN** recibe el error `BATERIA_INSUFICIENTE`
- **AND** P-018 sigue `DISPONIBLE`

### Requirement: Vehículo inexistente
Reservar un vehículo que no existe SHALL responder `VEHICULO_NO_ENCONTRADO` con HTTP 404 y `{ code, message }`.

#### Scenario: Vehículo inexistente
- **GIVEN** el estado semilla de E1
- **WHEN** u1 reserva el vehículo X-999
- **THEN** la respuesta es 404 con `code` `VEHICULO_NO_ENCONTRADO` y no se crea ninguna reserva

### Requirement: Usuario identificado
El usuario SHALL indicarse con la cabecera `X-Usuario-Id`. Una petición sin cabecera o con un usuario desconocido MUST responder `ROL_NO_AUTORIZADO` con HTTP 422 y no crear ninguna reserva.

#### Scenario: Usuario no identificado
- **GIVEN** el estado semilla de E1
- **WHEN** se reserva B-003 sin cabecera `X-Usuario-Id` o con `X-Usuario-Id: u9`
- **THEN** la respuesta es 422 con `code` `ROL_NO_AUTORIZADO`, B-003 sigue `DISPONIBLE` y no se crea ninguna reserva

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
Un usuario bloqueado SHALL NOT poder reservar: `POST /api/vehiculos/:id/reservar` MUST responder `USUARIO_BLOQUEADO` con HTTP 409, y el vehículo y las reservas MUST NOT cambiar. Esta regla se evalúa después del estado del vehículo y antes del límite de una reserva o préstamo por usuario. El bloqueo se calcula como indica la capacidad `prestamos` (requisito «Cálculo del bloqueo»).

#### Scenario: CA6 · Usuario bloqueado intenta reservar (R3)
- **GIVEN** que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
- **WHEN** u3 reserva B-001
- **THEN** recibe el error `USUARIO_BLOQUEADO`
- **AND** B-001 sigue `DISPONIBLE`

### Requirement: Orden de validación al reservar
Si al reservar fallan varias reglas a la vez, `POST /api/vehiculos/:id/reservar` SHALL responder con el error de la primera según el mismo orden que al desbloquear: R1 `FUERA_DE_SERVICIO`, R2 `VEHICULO_NO_DISPONIBLE`, R3 `USUARIO_BLOQUEADO`, R4 `PRESTAMO_ACTIVO`, R5 `BATERIA_INSUFICIENTE`. Un rechazo MUST NOT cambiar el vehículo ni las reservas. Los escenarios de cada par de reglas están en la capacidad `prestamos` (requisito «Orden de validación al desbloquear»).

#### Scenario: La hora va antes que el estado del vehículo al reservar (R1 antes que R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 22:05 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 reserva B-060
- **THEN** recibe el error `FUERA_DE_SERVICIO`
- **AND** B-060 sigue `AVERIADO` y no se crea ninguna reserva

### Requirement: Una reserva caducada no cuenta como en curso
Una reserva `CADUCADA`, o `ACTIVA` con `expiraEn <= ahora`, SHALL NOT contar como reserva o préstamo en curso del usuario: el usuario puede reservar otro vehículo.

#### Scenario: CA4 · Reservar tras caducar una reserva (R4, R6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:22 (Europe/Madrid), el estado semilla de E1 y que la reserva de u1 sobre P-002 ya está `CADUCADA`
- **WHEN** u1 reserva B-001
- **THEN** la respuesta es 201 y B-001 queda `RESERVADO`

### Requirement: Estado CANCELADA de la reserva
Una reserva SHALL poder estar `ACTIVA`, `CONSUMIDA`, `CADUCADA` o `CANCELADA`. `CANCELADA` es el estado de una reserva `ACTIVA` anulada porque el vehículo reservado tuvo una avería grave. Una reserva `CANCELADA` MUST NOT contar como reserva vigente (R4) ni se puede desbloquear, y MUST NOT cambiar a otro estado por el mantenimiento.

#### Scenario: [US-42] CA3 · La reserva cancelada ya no ocupa al usuario
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que la reserva `ACTIVA` de u2 sobre B-020 fue anulada por una avería grave y está `CANCELADA`
- **WHEN** u2 reserva B-021
- **THEN** la respuesta es 201 (no recibe `PRESTAMO_ACTIVO`)
- **AND** al ejecutar el mantenimiento la reserva sobre B-020 sigue `CANCELADA`
