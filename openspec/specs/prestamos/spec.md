# prestamos Specification

## Purpose

Permite empezar un préstamo desbloqueando un vehículo disponible, con las reglas de estado del vehículo, límite por usuario y batería mínima.

## Requirements

### Requirement: Desbloquear un vehículo disponible
`POST /api/vehiculos/:id/desbloquear` SHALL, para un usuario identificado y un vehículo `DISPONIBLE` que cumpla las reglas, responder 201 con el préstamo `{ id, codigo, vehiculoId, usuarioId, estacionOrigenId, estacionDestinoId, zonaDestinoId, inicio, fin, minutos, estado, excedido }`. El préstamo SHALL quedar `EN_CURSO` y el vehículo SHALL pasar a `EN_USO` sin estación.

#### Scenario: CA1 · Desbloqueo directo feliz (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 desbloquea B-001 con `POST /api/vehiculos/B-001/desbloquear`
- **THEN** la respuesta es 201 con un código de préstamo `BC-XXXX` y B-001 queda `EN_USO`
- **AND** el préstamo queda `EN_CURSO` con `inicio` 09:10, `estacionOrigenId` ST-01, `estacionDestinoId` nulo, `zonaDestinoId` nulo, `fin` nulo y `excedido` false

### Requirement: Datos del préstamo creado
El préstamo SHALL tener `inicio` igual a la hora del reloj, `estacionOrigenId` igual a la estación que tenía el vehículo, `estacionDestinoId`, `zonaDestinoId`, `fin` y `minutos` nulos y `excedido` false.

#### Scenario: Préstamo en curso de B-001
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 desbloquea B-001
- **THEN** el préstamo creado tiene `inicio` 09:10, `estacionOrigenId` ST-01, `estacionDestinoId` nulo, `zonaDestinoId` nulo, `fin` nulo, `minutos` nulo y `excedido` false

### Requirement: Código del préstamo
El `codigo` de cada préstamo SHALL ser `BC-` seguido de 4 caracteres alfanuméricos en mayúsculas y MUST ser único entre todos los préstamos.

#### Scenario: Códigos distintos
- **GIVEN** el estado semilla de E1 y el reloj fijado a las 09:10
- **WHEN** u1 desbloquea B-001 y, una vez finalizado ese préstamo en la base de pruebas, u2 desbloquea B-002
- **THEN** ambos códigos cumplen `^BC-[A-Z0-9]{4}$` y son distintos

### Requirement: Una reserva o préstamo en curso por usuario
Un usuario SHALL tener como máximo una reserva vigente o un préstamo en curso. Si ya tiene una, desbloquear MUST responder `PRESTAMO_ACTIVO` con HTTP 409 y MUST NOT cambiar el vehículo solicitado. Una reserva está vigente mientras `ahora < expiraEn`.

#### Scenario: CA6 · Desbloquear con un préstamo en curso (R4)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 tiene B-001 en curso
- **WHEN** u1 desbloquea B-002
- **THEN** recibe el error `PRESTAMO_ACTIVO`
- **AND** B-002 sigue `DISPONIBLE`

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

#### Scenario: US-10 CA2 · Desbloquear un vehículo fuera de estación (C4)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:55 (Europe/Madrid), el estado semilla de E1 y que P-017 está `FUERA_DE_ESTACION` en la zona Z-01
- **WHEN** u2 desbloquea P-017
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** P-017 sigue `FUERA_DE_ESTACION` en Z-01 y u2 no tiene préstamo

### Requirement: Batería mínima al desbloquear un patinete
Un patinete SHALL tener batería mayor o igual que 20 % para desbloquearse. Con menos, desbloquear MUST responder `BATERIA_INSUFICIENTE` con HTTP 409 y el patinete MUST NOT cambiar. Una bici no tiene batería y no se somete a esta regla.

#### Scenario: CA2 · Batería insuficiente (R5)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 desbloquea P-018
- **THEN** recibe el error `BATERIA_INSUFICIENTE`
- **AND** P-018 sigue `DISPONIBLE` y u1 no tiene préstamo

#### Scenario: CA3 · Batería justo en el límite (R5)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 desbloquea P-017
- **THEN** la respuesta es 201 y P-017 queda `EN_USO`

### Requirement: Vehículo inexistente y usuario identificado
Desbloquear un vehículo que no existe SHALL responder `VEHICULO_NO_ENCONTRADO` con HTTP 404. Una petición sin cabecera `X-Usuario-Id` o con un usuario desconocido MUST responder `ROL_NO_AUTORIZADO` con HTTP 422. Ambas respuestas llevan `{ code, message }` y no crean ningún préstamo.

#### Scenario: Vehículo inexistente
- **GIVEN** el estado semilla de E1
- **WHEN** u1 desbloquea el vehículo X-999
- **THEN** la respuesta es 404 con `code` `VEHICULO_NO_ENCONTRADO` y no se crea ningún préstamo

#### Scenario: Usuario no identificado
- **GIVEN** el estado semilla de E1
- **WHEN** se desbloquea B-003 sin cabecera `X-Usuario-Id` o con `X-Usuario-Id: u9`
- **THEN** la respuesta es 422 con `code` `ROL_NO_AUTORIZADO`, B-003 sigue `DISPONIBLE` y no se crea ningún préstamo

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

### Requirement: Consultar el préstamo en curso
`GET /api/prestamos/en-curso` SHALL responder 200 con `{ "prestamo": <préstamo> }`, con el mismo formato que devuelve desbloquear, cuando el usuario identificado por `X-Usuario-Id` tiene un préstamo `EN_CURSO`. Si no tiene ninguno SHALL responder 200 con `{ "prestamo": null }`. La consulta MUST NOT modificar ningún dato.

#### Scenario: CA7 · Usuario con un préstamo en curso
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u1 desbloquea B-001
- **WHEN** u1 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 y `prestamo` es el préstamo de B-001 con el mismo `id` y el mismo `codigo` (`^BC-[A-Z0-9]{4}$`) que devolvió desbloquear
- **AND** `estado` es `EN_CURSO`, `estacionOrigenId` es ST-01, `inicio` es 09:10, `fin` es nulo y `excedido` es false

#### Scenario: CA8 · Usuario sin préstamo
- **GIVEN** el estado semilla de E1 y que u1 no tiene ningún préstamo
- **WHEN** u1 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 con `{ "prestamo": null }`

#### Scenario: CA9 · Un préstamo finalizado ya no está en curso
- **GIVEN** que u1 desbloqueó B-001 en ST-01 a las 09:10 y lo devolvió en ST-05 a las 09:50
- **WHEN** u1 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 con `{ "prestamo": null }`

#### Scenario: CA10 · Cada usuario ve solo su préstamo
- **GIVEN** que u1 tiene B-001 en curso y u2 no tiene ningún préstamo
- **WHEN** u2 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 con `{ "prestamo": null }`

#### Scenario: CA11 · Una reserva no es un préstamo en curso
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y que u1 reserva P-002
- **WHEN** u1 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 con `{ "prestamo": null }`

#### Scenario: CA12 · Usuario no identificado
- **GIVEN** el estado semilla de E1
- **WHEN** se consulta `GET /api/prestamos/en-curso` sin cabecera `X-Usuario-Id` o con `X-Usuario-Id: u9`
- **THEN** la respuesta es 422 con `code` `ROL_NO_AUTORIZADO` y `message`

### Requirement: Fin del bloqueo y excesos sembrados de u3
La semilla SHALL incluir dos préstamos `FINALIZADO` excedidos de u3, con `fin` el 2-nov-2026 y el 20-nov-2026 a las 10:00 (Europe/Madrid), con sus importes. El bloqueo SHALL empezar en el instante del segundo exceso y terminar 7 días después, sin incluir ese instante, según el requisito «Cálculo del bloqueo»; con 30 días exactos entre excesos bloquea, y con más de 30 no.

#### Scenario: CA1 · Bloqueo con su fecha de fin (US-36, R5)
- **GIVEN** el reloj fijado en el miércoles 25-nov-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1 con los dos excesos de u3
- **WHEN** u3 desbloquea B-001
- **THEN** recibe el error `USUARIO_BLOQUEADO`

#### Scenario: CA2 · Un minuto antes de acabar el bloqueo (US-36, R5)
- **GIVEN** el reloj fijado en el viernes 27-nov-2026 a las 09:59 y los dos excesos de u3
- **WHEN** u3 desbloquea B-001
- **THEN** recibe el error `USUARIO_BLOQUEADO`

#### Scenario: CA3 · A los 7 días ya no está bloqueada (US-36, R5)
- **GIVEN** el reloj fijado en el viernes 27-nov-2026 a las 10:00 y los dos excesos de u3
- **WHEN** u3 desbloquea B-001
- **THEN** la respuesta es 201 y B-001 queda `EN_USO`

#### Scenario: CA4 · Un solo exceso no bloquea (US-36, R5)
- **GIVEN** el reloj fijado en el miércoles 25-nov-2026 a las 09:10 y que u1 tiene un único préstamo excedido el 20-nov a las 10:00
- **WHEN** u1 desbloquea B-003
- **THEN** la respuesta es 201 y B-003 queda `EN_USO`

#### Scenario: CA5 · Dos excesos a 30 días exactos bloquean (US-36, R5)
- **GIVEN** el reloj fijado en el domingo 1-nov-2026 a las 09:10 y que u1 tiene dos préstamos excedidos el 1-oct y el 31-oct a las 10:00
- **WHEN** u1 desbloquea B-003
- **THEN** recibe el error `USUARIO_BLOQUEADO`

#### Scenario: CA6 · Dos excesos a más de 30 días no bloquean (US-36, R5)
- **GIVEN** el reloj fijado en el lunes 2-nov-2026 a las 09:10 y que u1 tiene dos préstamos excedidos el 1-oct y el 1-nov a las 10:00
- **WHEN** u1 desbloquea B-003
- **THEN** la respuesta es 201 y B-003 queda `EN_USO`
