# prestamos Specification

## Purpose

Permite empezar un préstamo desbloqueando un vehículo disponible, con las reglas de estado del vehículo, límite por usuario y batería mínima.

## Requirements

### Requirement: Desbloquear un vehículo disponible
`POST /api/vehiculos/:id/desbloquear` SHALL, para un usuario identificado y un vehículo `DISPONIBLE` que cumpla las reglas, responder 201 con el préstamo `{ id, codigo, vehiculoId, usuarioId, estacionOrigenId, estacionDestinoId, inicio, fin, minutos, estado, excedido }`. El préstamo SHALL quedar `EN_CURSO` y el vehículo SHALL pasar a `EN_USO` sin estación.

#### Scenario: CA1 · Desbloqueo directo feliz (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 desbloquea B-001 con `POST /api/vehiculos/B-001/desbloquear`
- **THEN** la respuesta es 201 con un código de préstamo `BC-XXXX` y B-001 queda `EN_USO`
- **AND** el préstamo queda `EN_CURSO` con `inicio` 09:10, `estacionOrigenId` ST-01, `estacionDestinoId` nulo, `fin` nulo y `excedido` false

### Requirement: Datos del préstamo creado
El préstamo SHALL tener `inicio` igual a la hora del reloj, `estacionOrigenId` igual a la estación que tenía el vehículo, `estacionDestinoId`, `fin` y `minutos` nulos y `excedido` false.

#### Scenario: Préstamo en curso de B-001
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 desbloquea B-001
- **THEN** el préstamo creado tiene `inicio` 09:10, `estacionOrigenId` ST-01, `estacionDestinoId` nulo, `fin` nulo, `minutos` nulo y `excedido` false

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
El vehículo SHALL estar `DISPONIBLE`. En cualquier otro estado (reservado por otro usuario, en uso, averiado o `FUERA_DE_ESTACION`) desbloquear MUST responder `VEHICULO_NO_DISPONIBLE` con HTTP 409 y el vehículo MUST NOT cambiar. El desbloqueo de un vehículo reservado por el propio usuario queda para US-26.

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
